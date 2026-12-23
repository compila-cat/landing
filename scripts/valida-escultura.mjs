/**
 * Comprova amb números la interpolació de l'escultura, sense navegador.
 *
 *   node scripts/valida-escultura.mjs            totes les proves
 *   node scripts/valida-escultura.mjs --imatges  a més, desa comparacions a .astro/
 *
 * 1. La geometria del web és la del generador, també entre fotogrames.
 * 2. La distància de cada ombra que troba el shader és la bona, comparada amb una
 *    cerca exhaustiva al llarg de l'arc.
 * 3. Reconstrueix els ARCS de fotogrames reals a partir dels veïns i - 1 i i + 1, i els
 *    compara amb el render. És la separació màxima que fa servir el web.
 *
 * Abast de la prova 3: només els píxels coberts del tot pels arcs. La taula, l'ombra i
 * la llum del vidre es calculen al shader amb un aspecte propi, diferent del render a
 * propòsit, i no es mesuren. Per això els dB no es poden comparar amb els d'abans, que
 * eren de la imatge sencera.
 *
 * Les proves 2 i 3 són un port a JavaScript del shader de src/lib/escultura-pintor.js:
 * validen el mètode, no la GPU. Si canvia el shader, cal canviar-lo aquí.
 */
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { CAMP, DISTANCIA, MITJA, postura, SOL, TUB } from "../src/lib/escultura-geometria.js";
import { FOTOGRAMES, MIDES } from "../src/lib/sequencia.js";

const arrel = new URL("../", import.meta.url);
const cami = (relatiu) => fileURLToPath(new URL(relatiu, arrel));
let errors = 0;
const comprova = (be, text) => {
  console.log(`${be ? "✓" : "✗"} ${text}`);
  if (!be) errors++;
};

/* ───────────── 1. Geometria ───────────── */

const font = (await readFile(cami("scripts/escultura.mjs"), "utf8")).replace(/\r\n/g, "\n");
const tros = font.slice(font.indexOf("const CENTRES ="), font.indexOf("/* ───────────── Geometria"));
const { escena } = new Function(`${tros}\nreturn { escena };`)();
const diu = (patro) => font.match(patro)?.[1];

let error = 0;
for (let f = 0; f <= FOTOGRAMES - 1; f += 0.125) {
  const a = escena(f);
  const b = postura(f);
  a.arcs.forEach((arc, k) => {
    arc.R.forEach((v, i) => (error = Math.max(error, Math.abs(v - b.arcs[k].R[i]))));
    arc.p.forEach((v, i) => (error = Math.max(error, Math.abs(v - b.arcs[k].p[i]))));
  });
  a.camera.forEach((v, i) => (error = Math.max(error, Math.abs(v - b.camera[i]))));
}
comprova(error < 1e-9, `Geometria igual que la del generador (error màxim ${error.toExponential(1)})`);
comprova(
  Number(diu(/const CAMP = ([\d.]+);/)) === CAMP &&
    Number(diu(/const DISTANCIA = ([\d.]+);/)) === DISTANCIA &&
    diu(/const SOL = unitat\(\[([^\]]+)\]\)/) === SOL.join(", "),
  "Càmera i sol iguals que els del generador",
);

/* ───────────── Peces del shader ───────────── */

const [SX, SY] = [Math.sin(MITJA), Math.cos(MITJA)];
const RADI2 = (1 + TUB + 0.02) ** 2;
const MIDA = MIDES.petit;
const TEXEL = (2 * CAMP) / MIDA;
const PAS = 2; // un de cada dos píxels en cada eix

const punt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const avanca = (o, d, t) => [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
const llarg = (a) => Math.hypot(a[0], a[1], a[2]);
const unitat = (a) => a.map((v) => v / (llarg(a) || 1));
const local = (R, p) => [0, 1, 2].map((i) => R[i] * p[0] + R[i + 3] * p[1] + R[i + 6] * p[2]);
const mon = ({ R, p }, q) =>
  [0, 3, 6].map((f, i) => R[f] * q[0] + R[f + 1] * q[1] + R[f + 2] * q[2] + p[i]);
const suau = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function distancia(x, y, z) {
  const ax = Math.abs(x);
  const r2 = ax * ax + y * y;
  const k = SY * ax > SX * y ? ax * SX + y * SY : Math.sqrt(r2);
  return Math.sqrt(Math.max(r2 + z * z + 1 - 2 * k, 0)) - TUB;
}
function eix([x, y]) {
  if (SY * Math.abs(x) > SX * y) return [x < 0 ? -SX : SX, SY, 0];
  const r = Math.max(Math.hypot(x, y), 1e-5);
  return [x / r, y / r, 0];
}
function talla(arc, o, d) {
  const x = resta(o, arc.p);
  const b = punt(x, d);
  const disc = b * b - punt(x, x) + RADI2;
  if (disc < 0) return [1e3, 1];
  let r = -b - Math.sqrt(disc);
  const fi = -b + Math.sqrt(disc);
  const l = local(arc.R, x);
  const m = local(arc.R, d);
  let millor = [r, 1];
  for (let i = 0; i < 48; i++) {
    const h = distancia(l[0] + m[0] * r, l[1] + m[1] * r, l[2] + m[2] * r);
    if (h < millor[1]) millor = [r, h];
    if (h < 0.0004) break;
    r += h;
    if (r > fi) break;
  }
  return millor;
}
function projecta(e, p) {
  const r = resta(p, e.O);
  const k = DISTANCIA / -punt(r, e.K[2]);
  return [punt(r, e.K[0]) * k, punt(r, e.K[1]) * k];
}
function llegeix(imatge, [px, py]) {
  const limit = (v) => Math.min(MIDA - 1.001, Math.max(0, v));
  const x = limit((0.5 + px / (2 * CAMP)) * MIDA - 0.5);
  const y = limit((0.5 - py / (2 * CAMP)) * MIDA - 0.5);
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - i, y - j];
  const k = (j * MIDA + i) * 3;
  const w = MIDA * 3;
  return [0, 1, 2].map(
    (c) =>
      (imatge[k + c] * (1 - a) + imatge[k + 3 + c] * a) * (1 - b) +
      (imatge[k + w + c] * (1 - a) + imatge[k + w + 3 + c] * a) * b,
  );
}
function mostra(fonts, t, X, C, dins, propi) {
  const suma = [0, 0, 0];
  let total = 0;
  fonts.forEach(({ e, imatge }, s) => {
    let pes = s ? t : 1 - t;
    if (pes <= 0) return;
    const v = resta(X[s], e.O);
    const l = llarg(v);
    const d = unitat(v);
    let vist = 1;
    const q = projecta(e, X[s]);
    e.arcs.forEach((arc, j) => {
      if (j === propi) return;
      const h = talla(arc, e.O, d);
      if (h[0] < l - 0.03) vist *= suau(0.5 * TEXEL, 3 * TEXEL, h[1]);
    });
    if (dins > 0) {
      const c = projecta(e, C[s]);
      const [ex, ey] = [c[0] - q[0], c[1] - q[1]];
      const k = Math.min(1, (dins * 2.5 * TEXEL) / Math.max(Math.hypot(ex, ey), 1e-5));
      q[0] += ex * k;
      q[1] += ey * k;
    }
    pes *= vist + 0.002;
    llegeix(imatge, q).forEach((c, i) => (suma[i] += pes * c));
    total += pes;
  });
  return suma.map((c) => c / Math.max(total, 1e-7));
}

/** Color dels arcs en un píxel, o null si no el cobreixen del tot (és taula o vora). */
function pixel(e, fonts, t, vx, vy) {
  const o = e.O;
  const d = unitat(
    [0, 1, 2].map((i) => e.K[0][i] * vx + e.K[1][i] * vy - e.K[2][i] * DISTANCIA),
  );
  const h = e.arcs.map((arc) => talla(arc, o, d));
  const prop = h[0][0] <= h[1][0] ? 0 : 1;
  const color = [0, 0, 0];
  let queda = 1;
  for (let c = 0; c < 2; c++) {
    const a = c ? 1 - prop : prop;
    const [r, min] = h[a];
    const px = (TEXEL * r) / DISTANCIA;
    if (min > px) continue;
    const { R, p: centre } = e.arcs[a];
    const p = local(R, resta(avanca(o, d, r), centre));
    const m = eix(p);
    const nor = unitat(resta(p, m));
    const f = Math.min(1, Math.max(0, -punt(nor, local(R, d))));
    const fons = TUB * (1 - Math.sqrt(Math.max(0, 1 - f * f)));
    const cobert = Math.min(1, Math.max(0, 0.5 + (fons - Math.max(min, 0)) / px));
    if (cobert <= 0) continue;
    const q = avanca(m, nor, TUB);
    const X = fonts.map((s) => mon(s.e.arcs[a], q));
    const C = fonts.map((s) => mon(s.e.arcs[a], m));
    mostra(fonts, t, X, C, 1 - suau(0.2, 0.55, f), a).forEach(
      (v, i) => (color[i] += queda * cobert * v),
    );
    queda *= 1 - cobert;
    if (queda < 0.004) break;
  }
  return queda < 0.004 ? color.map((v) => v / (1 - queda)) : null;
}

/** Distància del raig de sol al tub, com la funció `ombra` del shader. */
function ombra(o, s) {
  const limit = (v, m) => Math.min(m, Math.max(-m, v));
  const TRAM = MITJA / 8;
  const [gx, gy] = [Math.sin(TRAM), Math.cos(TRAM)];
  const pla = (x, y) => {
    const w = resta([x, y, 0], o);
    return avanca(w, s, -punt(w, s));
  };
  let [mx, my] = [-SX, SY];
  let a = pla(mx, my);
  let prop = 1e6;
  let phi = 0;
  for (let i = 0; i < 16; i++) {
    [mx, my] = [mx * gy + my * gx, my * gy - mx * gx];
    const b = pla(mx, my);
    const c = resta(b, a);
    const u = Math.min(1, Math.max(0, -punt(a, c) / Math.max(punt(c, c), 1e-6)));
    const q = avanca(a, c, u);
    const d = punt(q, q);
    if (d < prop) {
      prop = d;
      phi = (i + u) * TRAM - MITJA;
    }
    a = b;
  }
  let millor = alRaig(o, s, phi);
  for (let i = 0; i < 2; i++) {
    const m = [Math.sin(phi), Math.cos(phi), 0];
    const g = [m[1], -m[0], 0];
    const w = resta(o, m);
    const ws = punt(w, s);
    const gs = punt(g, s);
    const f1 = ws * gs - punt(w, g);
    const f2 = 1 + punt(w, m) - gs * gs - ws * punt(m, s);
    phi = limit(phi - limit(f1 / Math.max(f2, 0.12), TRAM), MITJA);
    millor = Math.min(millor, alRaig(o, s, phi));
  }
  return millor;
}
function alRaig(o, s, phi) {
  const w = resta([Math.sin(phi), Math.cos(phi), 0], o);
  return llarg(avanca(w, s, -punt(w, s))) - TUB;
}

/* ───────────── 2. Ombres ───────────── */

let pitjor = 0;
for (let f = 0; f <= FOTOGRAMES - 1; f += 2.5) {
  for (const { R, p } of postura(f).arcs) {
    const s = local(R, unitat(SOL));
    for (let y = -CAMP; y <= CAMP; y += 0.11) {
      for (let x = -CAMP; x <= CAMP; x += 0.11) {
        const o = local(R, resta([x, y, 0], p));
        let bona = Infinity;
        for (let i = 0; i <= 300; i++) bona = Math.min(bona, alRaig(o, s, MITJA * (i / 150 - 1)));
        // Més enllà de la penombra més ampla, la distància ja no dibuixa cap vora.
        if (bona < 0.2) pitjor = Math.max(pitjor, Math.abs(ombra(o, s) - bona));
      }
    }
  }
}
comprova(pitjor < 0.01, `Contorn de les ombres (error màxim ${pitjor.toFixed(4)}; el tub fa ${TUB})`);

/* ───────────── 3. Reconstrucció dels arcs ───────────── */

const costat = Math.floor(MIDA / PAS);
const obre = (i) =>
  sharp(cami(`public/escultura/petit/${String(i).padStart(2, "0")}.webp`))
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer();
const psnr = (suma, pixels) => 10 * Math.log10(255 ** 2 / (suma / (pixels * 3)));

const desa = process.argv.includes("--imatges");
if (desa) await mkdir(cami(".astro/"), { recursive: true });
console.log("\nReconstrucció NOMÉS DELS ARCS amb els veïns i - 1 i i + 1 (PSNR en dB, més és millor)");
console.log("La taula i les ombres són calculades i no entren a la mesura.");
console.log("  fotograma   reprojecció   fosa   el més proper");
let mitjana = 0;
const proves = [6, 13, 20, 30, 33, 42, 54, 66];
for (const i of proves) {
  const [a, real, b] = await Promise.all([obre(i - 1), obre(i), obre(i + 1)]);
  const fonts = [
    { e: postura(i - 1), imatge: a },
    { e: postura(i + 1), imatge: b },
  ];
  const e = postura(i);
  const suma = [0, 0, 0];
  let pixels = 0;
  const surt = Buffer.alloc(costat * costat * 3 * 2, 245);
  for (let y = 0; y < costat; y++) {
    for (let x = 0; x < costat; x++) {
      const vx = (((x * PAS + 0.5) / MIDA) * 2 - 1) * CAMP;
      const vy = (1 - ((y * PAS + 0.5) / MIDA) * 2) * CAMP;
      const color = pixel(e, fonts, 0.5, vx, vy);
      if (!color) continue;
      pixels++;
      const k = (y * PAS * MIDA + x * PAS) * 3;
      for (let c = 0; c < 3; c++) {
        const r = real[k + c];
        suma[0] += (color[c] - r) ** 2;
        suma[1] += ((a[k + c] + b[k + c]) / 2 - r) ** 2;
        suma[2] += (a[k + c] - r) ** 2;
        const s = (y * costat * 2 + x) * 3 + c;
        surt[s] = Math.round(Math.min(255, Math.max(0, color[c])));
        surt[s + costat * 3] = r;
      }
    }
  }
  const [nova, fosa, proper] = suma.map((s) => psnr(s, pixels));
  mitjana += (nova - fosa) / proves.length;
  console.log(
    `  ${String(i).padStart(9)}   ${nova.toFixed(1).padStart(11)}   ${fosa.toFixed(1).padStart(4)}   ${proper.toFixed(1).padStart(13)}`,
  );
  if (desa) {
    await sharp(surt, { raw: { width: costat * 2, height: costat, channels: 3 } })
      .png()
      .toFile(cami(`.astro/interpolacio-${i}.png`));
  }
}
comprova(mitjana > 1, `Als arcs, la reprojecció millora la fosa en ${mitjana.toFixed(1)} dB de mitjana`);
if (desa) {
  console.log("A .astro/interpolacio-*.png, només els arcs: a l'esquerra, reconstruïts; a la dreta, render real.");
}

if (errors) process.exitCode = 1;
