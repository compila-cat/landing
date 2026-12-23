// API del formulari de contacte: POST /api/contacte.
// La fan servir astro dev, astro preview i scripts/contacte-servidor.mjs.
import { randomUUID } from "node:crypto";
import { mkdir, open, realpath, rename, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { isIP } from "node:net";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ARREL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const MAX_COS = 32 * 1024;
export const MAX_PER_IP = 10;
export const MAX_TOTAL = 100;
export const FINESTRA_MS = 10 * 60 * 1000;
// Un cos massa gran es llegeix sense desar-lo fins aquí, perquè el client
// arribi a rebre el 413 en lloc d'un tall de connexió.
const MAX_DESCARTAT = 1024 * 1024;

const CORREU = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

class ErrorHttp extends Error {
  constructor(estat) {
    super(`HTTP ${estat}`);
    this.estat = estat;
  }
}

export function directoriContactes() {
  return path.resolve(
    process.env.COMPILA_CONTACT_DIR || path.join(homedir(), ".compila", "contactes"),
  );
}

function comprovaFora(directori, arrel) {
  const relatiu = path.relative(arrel, directori);
  const fora = relatiu === ".." || relatiu.startsWith(`..${path.sep}`) || path.isAbsolute(relatiu);
  if (!fora) throw new Error("El directori de contactes ha de ser fora del repositori");
}

// Crea el directori si cal. La segona comprovació detecta enllaços simbòlics.
export async function preparaDirectori(directori) {
  comprovaFora(directori, ARREL);
  await mkdir(directori, { recursive: true, mode: 0o700 });
  comprovaFora(await realpath(directori), await realpath(ARREL));
}

// Escriu en un fitxer temporal i el reanomena: un .json sempre és complet.
async function desa(directori, dades) {
  await preparaDirectori(directori);
  const id = randomUUID();
  const temporal = path.join(directori, `.${id}.tmp`);
  try {
    const fitxer = await open(temporal, "wx", 0o600);
    try {
      const registre = { id, data: new Date().toISOString(), ...dades };
      await fitxer.writeFile(`${JSON.stringify(registre, null, 2)}\n`, "utf8");
      await fitxer.sync();
    } finally {
      await fitxer.close();
    }
    await rename(temporal, path.join(directori, `${id}.json`));
  } catch (error) {
    await rm(temporal, { force: true }).catch(() => {});
    throw error;
  }
}

async function llegeixCos(req) {
  const trossos = [];
  let mida = 0;
  try {
    for await (const tros of req.iterator({ destroyOnReturn: false })) {
      mida += tros.length;
      if (mida <= MAX_COS) trossos.push(tros);
      else if (mida > MAX_DESCARTAT) break;
    }
  } catch {
    throw new ErrorHttp(400);
  }
  if (mida > MAX_COS) throw new ErrorHttp(413);
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(trossos)));
  } catch {
    throw new ErrorHttp(400);
  }
}

function text(valor, minim, maxim) {
  if (typeof valor !== "string") throw new ErrorHttp(400);
  const net = valor.trim();
  if (net.length < minim || net.length > maxim) throw new ErrorHttp(400);
  return net;
}

function valida(cos) {
  if (cos === null || typeof cos !== "object" || Array.isArray(cos)) throw new ErrorHttp(400);
  // Camp trampa: una persona no el veu i el deixa buit.
  if ((cos.web ?? "") !== "") throw new ErrorHttp(400);
  const dades = {
    nom: text(cos.nom, 1, 100),
    email: text(cos.email, 1, 254),
    servei: text(cos.servei ?? "", 0, 120),
    missatge: text(cos.missatge, 1, 4000),
  };
  if (!CORREU.test(dades.email)) throw new ErrorHttp(400);
  return dades;
}

function origenValid(req, origens) {
  const origen = req.headers.origin;
  if (!origen) return false;
  if (origens) return origens.includes(origen);
  try {
    return new URL(origen).host === req.headers.host;
  } catch {
    return false;
  }
}

function adrecaClient(req, rereProxy) {
  if (rereProxy) {
    // L'última adreça és la que hi posa el nostre proxy; les altres es poden falsejar.
    const ultima = String(req.headers["x-forwarded-for"] ?? "").split(",").at(-1).trim();
    if (isIP(ultima)) return ultima;
  }
  return req.socket.remoteAddress ?? "";
}

function creaLimit() {
  const perIp = new Map();
  let inici = Date.now();
  let total = 0;
  return (ip) => {
    if (Date.now() - inici >= FINESTRA_MS) {
      perIp.clear();
      total = 0;
      inici = Date.now();
    }
    const intents = perIp.get(ip) ?? 0;
    if (intents >= MAX_PER_IP || total >= MAX_TOTAL) throw new ErrorHttp(429);
    perIp.set(ip, intents + 1);
    total += 1;
  };
}

function respon(res, estat) {
  res.statusCode = estat;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (estat === 405) res.setHeader("Allow", "POST");
  if (estat === 413) res.setHeader("Connection", "close");
  if (estat === 429) res.setHeader("Retry-After", String(FINESTRA_MS / 1000));
  res.end(JSON.stringify({ ok: estat === 200 }));
}

export function esRutaContacte(url = "") {
  const ruta = url.split("?", 1)[0];
  return ruta === "/api/contacte" || ruta === "/api/contacte/";
}

// origens: llista d'orígens admesos. Sense llista, l'origen ha de coincidir amb Host.
// rereProxy: només si l'únic que hi pot arribar és el nostre proxy.
export function creaGestor({ directori = directoriContactes(), origens, rereProxy = false } = {}) {
  const limita = creaLimit();
  return async function gestorContacte(req, res) {
    try {
      if (req.method !== "POST") throw new ErrorHttp(405);
      if (!origenValid(req, origens)) throw new ErrorHttp(403);
      const tipus = (req.headers["content-type"] ?? "").split(";", 1)[0].trim().toLowerCase();
      if (tipus !== "application/json") throw new ErrorHttp(415);
      limita(adrecaClient(req, rereProxy));
      await desa(directori, valida(await llegeixCos(req)));
      respon(res, 200);
    } catch (error) {
      const estat = error instanceof ErrorHttp ? error.estat : 500;
      // Només el codi: el missatge d'error podria contenir rutes o dades.
      if (estat === 500) console.error(`[contacte] No s'ha pogut desar (${error?.code ?? "error"})`);
      respon(res, estat);
    }
  };
}

// Astro preview descarta vite.plugins, però conserva vite.preview.proxy.
// El bypass respon aquí mateix i no s'arriba a reenviar res.
export function contacteLocal(opcions) {
  const gestor = creaGestor(opcions);
  return {
    plugin: {
      name: "compila:contacte",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (esRutaContacte(req.url)) gestor(req, res);
          else next();
        });
      },
    },
    proxy: {
      "^/api/contacte/?(?:\\?.*)?$": {
        async bypass(req, res) {
          await gestor(req, res);
          return req.url;
        },
      },
    },
  };
}

export function creaServidor(opcions) {
  const gestor = creaGestor(opcions);
  const servidor = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, (req, res) => {
    if (esRutaContacte(req.url)) gestor(req, res);
    else respon(res, 404);
  });
  servidor.on("clientError", (_error, socket) => {
    if (!socket.writable) return socket.destroy();
    const cos = '{"ok":false}';
    socket.end(
      `HTTP/1.1 400 Bad Request\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: ${cos.length}\r\nConnection: close\r\n\r\n${cos}`,
    );
  });
  return servidor;
}
