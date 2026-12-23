import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { createServer, request } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  MAX_COS,
  MAX_PER_IP,
  MAX_TOTAL,
  contacteLocal,
  creaServidor,
  preparaDirectori,
} from "./contacte.mjs";

const ORIGEN = "https://compila.cat";
const BO = { nom: "Prova", email: "prova@example.com", missatge: "Hola", servei: "", web: "" };

async function temporal(t) {
  const directori = await mkdtemp(path.join(tmpdir(), "compila-contacte-"));
  t.after(() => rm(directori, { recursive: true, force: true }));
  return directori;
}

async function escolta(t, servidor) {
  await new Promise((fet) => servidor.listen(0, "127.0.0.1", fet));
  t.after(() => new Promise((fet) => servidor.close(fet)));
  return servidor.address().port;
}

async function engega(t, opcions = {}) {
  const directori = opcions.directori ?? (await temporal(t));
  const servidor = creaServidor({ directori, origens: [ORIGEN], rereProxy: true });
  return { directori, port: await escolta(t, servidor) };
}

function envia(port, cos, { ruta = "/api/contacte", metode = "POST", capcaleres = {} } = {}) {
  const dades = typeof cos === "string" || Buffer.isBuffer(cos) ? cos : JSON.stringify(cos);
  const headers = { "Content-Type": "application/json", Origin: ORIGEN, ...capcaleres };
  for (const nom of Object.keys(headers)) if (headers[nom] === undefined) delete headers[nom];
  headers["Content-Length"] = Buffer.byteLength(dades);
  return new Promise((fet, error) => {
    const req = request(
      { host: "127.0.0.1", port, path: ruta, method: metode, headers, agent: false },
      async (res) => {
        try {
          let rebut = "";
          for await (const tros of res) rebut += tros;
          assert.match(res.headers["content-type"], /^application\/json/);
          fet({ estat: res.statusCode, cos: JSON.parse(rebut) });
        } catch (e) {
          error(e);
        }
      },
    );
    req.on("error", error);
    req.end(dades);
  });
}

const falla = (estat) => ({ estat, cos: { ok: false } });
const correcte = { estat: 200, cos: { ok: true } };

test("desa la sol·licitud retallada, amb UUID, data i permisos", async (t) => {
  const { directori, port } = await engega(t);
  const cos = { ...BO, nom: "  Núria ", email: " nuria@example.com ", missatge: " Hola\nbon dia ", servei: " Web ", extra: "x" };
  assert.deepEqual(await envia(port, cos), correcte);

  const fitxers = await readdir(directori);
  assert.equal(fitxers.length, 1);
  assert.match(fitxers[0], /^[0-9a-f-]{36}\.json$/);
  const { id, data, ...resta } = JSON.parse(await readFile(path.join(directori, fitxers[0]), "utf8"));
  assert.equal(`${id}.json`, fitxers[0]);
  assert.equal(new Date(data).toISOString(), data);
  assert.deepEqual(resta, { nom: "Núria", email: "nuria@example.com", servei: "Web", missatge: "Hola\nbon dia" });
  // Windows no aplica els modes POSIX.
  if (process.platform !== "win32") {
    assert.equal((await stat(path.join(directori, fitxers[0]))).mode & 0o777, 0o600);
  }
});

test("accepta la barra final, els màxims i l'absència de servei", async (t) => {
  const { directori, port } = await engega(t);
  assert.deepEqual(await envia(port, BO, { ruta: "/api/contacte/" }), correcte);
  const { servei, ...senseServei } = BO;
  assert.deepEqual(await envia(port, senseServei), correcte);
  const maxim = { ...BO, nom: "n".repeat(100), servei: "s".repeat(120), missatge: "€".repeat(4000) };
  assert.deepEqual(await envia(port, maxim), correcte);
  assert.equal((await readdir(directori)).length, 3);
});

test("rebutja les dades no vàlides sense desar res", async (t) => {
  const { directori, port } = await engega(t);
  const dolents = [
    "{",
    "null",
    "[]",
    Buffer.from([0x22, 0xff, 0x22]),
    { ...BO, nom: "   " },
    { ...BO, nom: "n".repeat(101) },
    { ...BO, nom: 3 },
    { ...BO, email: "sense-arrova" },
    { ...BO, email: "a@localhost" },
    { ...BO, email: `${"a".repeat(250)}@b.cat` },
    { ...BO, missatge: "" },
    { ...BO, missatge: "m".repeat(4001) },
    { ...BO, servei: "s".repeat(121) },
    { ...BO, servei: {} },
    { ...BO, web: "https://example.com" },
  ];
  for (const [i, cos] of dolents.entries()) {
    const capcaleres = { "X-Forwarded-For": `192.0.2.${i + 1}` };
    assert.deepEqual(await envia(port, cos, { capcaleres }), falla(400), `cas ${i}`);
  }
  assert.deepEqual(await readdir(directori), []);
});

test("comprova mètode, origen, tipus, mida i ruta", async (t) => {
  const { directori, port } = await engega(t);
  assert.deepEqual(await envia(port, "", { metode: "GET" }), falla(405));
  assert.deepEqual(await envia(port, BO, { capcaleres: { Origin: "https://example.com" } }), falla(403));
  assert.deepEqual(await envia(port, BO, { capcaleres: { Origin: undefined } }), falla(403));
  assert.deepEqual(await envia(port, BO, { capcaleres: { "Content-Type": "text/plain" } }), falla(415));
  assert.deepEqual(await envia(port, "x".repeat(MAX_COS + 1)), falla(413));
  assert.deepEqual(await envia(port, BO, { ruta: "/api/altra" }), falla(404));
  assert.deepEqual(await readdir(directori), []);
});

test("limita per l'última adreça de X-Forwarded-For", async (t) => {
  const { port } = await engega(t);
  for (let i = 0; i < MAX_PER_IP; i++) {
    const capcaleres = { "X-Forwarded-For": `198.51.100.${i}, 192.0.2.1` };
    assert.equal((await envia(port, "{", { capcaleres })).estat, 400);
  }
  assert.deepEqual(await envia(port, BO, { capcaleres: { "X-Forwarded-For": "192.0.2.1" } }), falla(429));
  assert.deepEqual(await envia(port, BO, { capcaleres: { "X-Forwarded-For": "192.0.2.2" } }), correcte);
});

test("aplica el límit global", async (t) => {
  const { port } = await engega(t);
  for (let i = 0; i < MAX_TOTAL; i++) {
    const capcaleres = { "X-Forwarded-For": `192.0.2.${i}` };
    assert.equal((await envia(port, "{", { capcaleres })).estat, 400);
  }
  assert.deepEqual(await envia(port, BO, { capcaleres: { "X-Forwarded-For": "198.51.100.1" } }), falla(429));
});

test("retorna 500 si no pot desar, sense dades al registre", async (t) => {
  const fitxer = path.join(await temporal(t), "ocupat");
  await writeFile(fitxer, "");
  const registre = t.mock.method(console, "error", () => {});
  const { port } = await engega(t, { directori: fitxer });
  assert.deepEqual(await envia(port, BO), falla(500));
  assert.equal(registre.mock.callCount(), 1);
  const linia = registre.mock.calls[0].arguments.join(" ");
  for (const dada of [BO.nom, BO.email, BO.missatge, fitxer]) assert.ok(!linia.includes(dada));
});

test("no admet un directori dins del repositori", async () => {
  const dins = fileURLToPath(new URL("../public/contactes-prova", import.meta.url));
  await assert.rejects(preparaDirectori(dins), /fora del repositori/);
  assert.equal(existsSync(dins), false);
});

test("els connectors de dev i preview responen al mateix origen", async (t) => {
  const directori = await temporal(t);
  const { plugin, proxy } = contacteLocal({ directori });
  let middleware;
  plugin.configureServer({ middlewares: { use: (funcio) => (middleware = funcio) } });
  const [[patro, { bypass }]] = Object.entries(proxy);

  const dev = await escolta(t, createServer((req, res) => middleware(req, res, () => res.end())));
  const preview = await escolta(
    t,
    createServer(async (req, res) => {
      assert.equal(await bypass(req, res), req.url);
      assert.equal(res.writableEnded, true);
    }),
  );
  for (const port of [dev, preview]) {
    const capcaleres = { Origin: `http://127.0.0.1:${port}` };
    assert.deepEqual(await envia(port, BO, { capcaleres }), correcte);
    assert.deepEqual(await envia(port, BO), falla(403));
  }
  assert.equal((await readdir(directori)).length, 2);

  for (const url of ["/api/contacte", "/api/contacte/", "/api/contacte?a=1"]) assert.match(url, new RegExp(patro));
  for (const url of ["/contacte/", "/api/contactes", "/api/contacte/x"]) assert.doesNotMatch(url, new RegExp(patro));
});
