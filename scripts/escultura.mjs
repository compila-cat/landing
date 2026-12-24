/**
 * Renderitza l'escultura de la portada: els dos arcs de la marca, en metall
 * raspallat i vidre vermelló, sobre marfil. És un traçador de rajos propi, sense
 * GPU ni dependències noves (sharp ja ve amb Astro).
 *
 *   node scripts/escultura.mjs --prova     full de contacte ràpid, a .astro/escultura-prova.png
 *   node scripts/escultura.mjs             seqüència i imatge fixa, a public/escultura/
 *
 * Opcions: --mostres=64  --fils=8  --des=0  --fins=71  --sense-fixa
 */
import { mkdir } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import sharp from "sharp";
import { FOTOGRAMES, MIDES, MOMENTS } from "../src/lib/sequencia.js";

/* ───────────── Coreografia ───────────── */

// Els centres surten del logotip: (32, 36) i (48, 44) en un radi de 26.
const CENTRES = [
  [-8 / 26, 4 / 26],
  [8 / 26, -4 / 26],
];
// Obertura mitjana de cada arc i direcció del seu punt mitjà.
const MITJA = Math.asin(25.88 / 26);
const DIRECCIO = [Math.atan2(0.8241, -0.5664), Math.atan2(-0.8241, -0.5664)];
const TUB = 0.19;

// [fotograma, metall [dx, dy, z, rx, ry, rz], vidre [...], càmera [inclinació, gir]]
const CLAUS = [
  [0, [0, 0, 1.0, 0.55, -0.6, 0.06], [0, 0, 0.8, -0.16, 0.6, -0.04], [0.5, -0.2]],
  [12, [0, 0, 0.94, 0.38, -0.3, 0], [0, 0, 0.7, -0.32, 0.34, 0], [0.46, 0]],
  [24, [0, 0.02, 0.92, 0.16, 0.24, -0.2], [0, -0.02, 0.76, -0.5, -0.08, 0.18], [0.42, 0.2]],
  [36, [-0.28, 0.02, 1.05, 0.66, 0.34, -0.9], [0.28, -0.04, 0.8, -0.5, -0.46, 0.8], [0.36, 0.12]],
  [48, [-0.1, 0.05, 0.9, 0.26, 0.5, -0.34], [0.1, -0.05, 0.76, -0.52, 0.2, 0.3], [0.28, -0.06]],
  [60, [0, 0, 0.5, 0.12, -0.1, -0.04], [0, 0, 0.44, -0.1, 0.12, 0.04], [0.16, 0]],
  [71, [0, 0, TUB, 0, 0, 0], [0, 0, TUB, 0, 0, 0], [0, 0]],
];

function interpola(f, valors) {
  const n = CLAUS.length;
  let i = 0;
  while (i < n - 2 && f > CLAUS[i + 1][0]) i++;
  const t0 = CLAUS[i][0];
  const t1 = CLAUS[i + 1][0];
  const h = t1 - t0;
  const s = Math.min(1, Math.max(0, (f - t0) / h));
  const a = valors(CLAUS[i]);
  const b = valors(CLAUS[i + 1]);
  const pendent = (j) =>
    j === 0 || j === n - 1
      ? a.map(() => 0)
      : valors(CLAUS[j + 1]).map(
          (v, k) => (v - valors(CLAUS[j - 1])[k]) / (CLAUS[j + 1][0] - CLAUS[j - 1][0]),
        );
  const ma = pendent(i);
  const mb = pendent(i + 1);
  const s2 = s * s;
  const s3 = s2 * s;
  return a.map(
    (v, k) =>
      (2 * s3 - 3 * s2 + 1) * v +
      (s3 - 2 * s2 + s) * h * ma[k] +
      (3 * s2 - 2 * s3) * b[k] +
      (s3 - s2) * h * mb[k],
  );
}

function matriu(rx, ry, rz) {
  const [cx, sx, cy, sy, cz, sz] = [
    Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz),
  ];
  // Rz · Ry · Rx, per files.
  return [
    cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
    sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
    -sy, cy * sx, cy * cx,
  ];
}

const multiplica = (a, b) =>
  Array.from({ length: 9 }, (_, i) => {
    const f = Math.floor(i / 3) * 3;
    const c = i % 3;
    return a[f] * b[c] + a[f + 1] * b[c + 3] + a[f + 2] * b[c + 6];
  });

function punts(arc) {
  const surt = [];
  for (let i = 0; i <= 48; i++) {
    const a = -MITJA + (2 * MITJA * i) / 48;
    const [x, y] = [Math.sin(a), Math.cos(a)];
    surt.push([0, 3, 6].map((f, k) => arc.R[f] * x + arc.R[f + 1] * y + arc.p[k]));
  }
  return surt;
}

function escena(f) {
  const arcs = [1, 2].map((k) => {
    const [dx, dy, z, rx, ry, rz] = interpola(f, (c) => c[k]);
    const [cx, cy] = CENTRES[k - 1];
    const arc = {
      p: [cx + dx, cy + dy, z],
      R: multiplica(matriu(rx, ry, rz), matriu(0, 0, DIRECCIO[k - 1] - Math.PI / 2)),
    };
    // Cap arc no travessa la taula.
    const baix = Math.min(...punts(arc).map((p) => p[2]));
    if (baix < TUB) arc.p[2] += TUB - baix;
    return arc;
  });
  const [a, b] = arcs.map(punts);
  let separacio = Infinity;
  for (const p of a) {
    for (const q of b) {
      separacio = Math.min(separacio, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - 2 * TUB);
    }
  }
  return { arcs, camera: interpola(f, (c) => c[3]), separacio };
}

/* ───────────── Geometria ───────────── */

const EPS = 6e-4;
const SX = Math.sin(MITJA);
const SY = Math.cos(MITJA);
const RADI2 = (1 + TUB + 0.02) ** 2;

/** Distància exacta a un tor obert amb els extrems rodons (en local, obert cap a -y). */
function distancia(x, y, z) {
  const ax = x < 0 ? -x : x;
  const r2 = ax * ax + y * y;
  const k = SY * ax > SX * y ? ax * SX + y * SY : Math.sqrt(r2);
  const q = r2 + z * z + 1 - 2 * k;
  return Math.sqrt(q > 0 ? q : 0) - TUB;
}

// Estat compartit: evita crear objectes a cada raig.
let R0, R1, P0, P1;
let T = 0;
let ID = 0;
let NX = 0, NY = 0, NZ = 0; // normal
let TX = 0, TY = 0, TZ = 0; // direcció del tub
let FI = 0, TH = 0; // angle al voltant del tub i al llarg de l'arc

/** Primer impacte amb un arc abans de `max`. Deixa T i ID. */
function talla(ox, oy, oz, dx, dy, dz, max) {
  T = max;
  ID = 0;
  for (let a = 1; a <= 2; a++) {
    const R = a === 1 ? R0 : R1;
    const P = a === 1 ? P0 : P1;
    const x = ox - P[0];
    const y = oy - P[1];
    const z = oz - P[2];
    const b = x * dx + y * dy + z * dz;
    const disc = b * b - (x * x + y * y + z * z - RADI2);
    if (disc < 0) continue;
    const s = Math.sqrt(disc);
    let t = -b - s;
    let fi = -b + s;
    if (fi <= 0) continue;
    if (t < 0) t = 0;
    if (fi > T) fi = T;
    const lx = R[0] * x + R[3] * y + R[6] * z;
    const ly = R[1] * x + R[4] * y + R[7] * z;
    const lz = R[2] * x + R[5] * y + R[8] * z;
    const mx = R[0] * dx + R[3] * dy + R[6] * dz;
    const my = R[1] * dx + R[4] * dy + R[7] * dz;
    const mz = R[2] * dx + R[5] * dy + R[8] * dz;
    for (let i = 0; i < 90 && t < fi; i++) {
      const h = distancia(lx + mx * t, ly + my * t, lz + mz * t);
      if (h < EPS) {
        T = t;
        ID = a;
        break;
      }
      t += h;
    }
  }
  return ID;
}

/** Normal i tangent al punt donat, sobre l'arc `a`. */
function superficie(a, wx, wy, wz) {
  const R = a === 1 ? R0 : R1;
  const P = a === 1 ? P0 : P1;
  const x = wx - P[0];
  const y = wy - P[1];
  const z = wz - P[2];
  const lx = R[0] * x + R[3] * y + R[6] * z;
  const ly = R[1] * x + R[4] * y + R[7] * z;
  const lz = R[2] * x + R[5] * y + R[8] * z;
  const ax = Math.abs(lx);
  let cx, cy;
  if (SY * ax > SX * ly) {
    cx = lx < 0 ? -SX : SX;
    cy = SY;
  } else {
    const r = Math.hypot(lx, ly) || 1;
    cx = lx / r;
    cy = ly / r;
  }
  let nx = lx - cx;
  let ny = ly - cy;
  let nz = lz;
  const n = Math.hypot(nx, ny, nz) || 1;
  nx /= n;
  ny /= n;
  nz /= n;
  FI = Math.atan2(nz, nx * cx + ny * cy);
  TH = Math.atan2(cx, cy);
  NX = R[0] * nx + R[1] * ny + R[2] * nz;
  NY = R[3] * nx + R[4] * ny + R[5] * nz;
  NZ = R[6] * nx + R[7] * ny + R[8] * nz;
  TX = -R[0] * cy + R[1] * cx;
  TY = -R[3] * cy + R[4] * cx;
  TZ = -R[6] * cy + R[7] * cx;
}

/* ───────────── Atzar estratificat ───────────── */

const ALFA = [
  0.7548776662, 0.569840291, 0.41421356, 0.73205081, 0.23606798, 0.64575131, 0.31662479, 0.60555128,
  0.12310563, 0.35889894, 0.79583152, 0.38516481,
];
const GIR = new Float64Array(ALFA.length);
let LLAVOR = 1;
let MOSTRA = 0;
let DIM = 0;

function atzar() {
  LLAVOR ^= LLAVOR << 13;
  LLAVOR ^= LLAVOR >>> 17;
  LLAVOR ^= LLAVOR << 5;
  return (LLAVOR >>> 0) / 4294967296;
}
function u() {
  if (DIM >= ALFA.length) return atzar();
  const v = MOSTRA * ALFA[DIM] + GIR[DIM];
  DIM++;
  return v - Math.floor(v);
}
function sembra(n) {
  LLAVOR = (Math.imul(n + 1, 2654435761) ^ 0x5bd1e995) | 0 || 1;
  atzar();
  atzar();
  for (let i = 0; i < GIR.length; i++) GIR[i] = atzar();
}

function soroll(x, y) {
  const h = (i, j) => {
    const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const i = Math.floor(x);
  const j = Math.floor(y);
  const a = x - i;
  const b = y - j;
  const s = a * a * (3 - 2 * a);
  const t = b * b * (3 - 2 * b);
  return (
    (h(i, j) * (1 - s) + h(i + 1, j) * s) * (1 - t) +
    (h(i, j + 1) * (1 - s) + h(i + 1, j + 1) * s) * t
  );
}

/* ───────────── Llum ───────────── */

const unitat = (v) => v.map((c) => c / Math.hypot(...v));
const creu = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const SOL = unitat([-0.62, 0.52, 0.98]);
const SOL_U = unitat(creu(SOL, [0, 0, 1]));
const SOL_V = creu(SOL_U, SOL);
const SOL_RADI = 0.06;

const lineal = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const MARFIL = [0xf7, 0xf5, 0xf0].map((v) => lineal(v / 255));
// Pes del sol per canal: l'ombra queda càlida.
const PES = [0.55, 0.585, 0.625];

/** Caixes de llum de l'estudi: les fan servir els reflexos. */
const caixa = (dir, inclina, ample, alt, vora, forca, color) => {
  const d = unitat(dir);
  const x = unitat(creu(d, inclina));
  return { d, x, y: creu(x, d), ample, alt, vora, c: color.map((v) => v * forca) };
};
const CAIXES = [
  caixa([-0.55, 0.62, 0.85], [0.2, 0.1, 1], 0.46, 0.2, 0.05, 7.5, [1, 0.97, 0.92]),
  caixa([0.95, -0.12, 0.5], [0, 0, 1], 0.09, 0.75, 0.03, 4.6, [1, 0.98, 0.95]),
  caixa([0.15, 0.95, 0.38], [0, 0, 1], 0.95, 0.13, 0.05, 2.6, [1, 0.96, 0.9]),
  caixa([-0.7, -0.75, 0.62], [0, 0, 1], 0.12, 0.5, 0.06, 1.6, [1, 0.93, 0.86]),
];

let CR = 0, CG = 0, CB = 0;

function suau(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function cel(dx, dy, dz) {
  const z = dz > 0 ? dz : 0;
  // Estudi fosc: el metall agafa contrast i són les caixes de llum les que el dibuixen.
  const base = 0.035 + 0.27 * suau(0.25, 1, z);
  CR = base;
  CG = base * 0.97;
  CB = base * 0.93;
  for (const c of CAIXES) {
    const w = dx * c.d[0] + dy * c.d[1] + dz * c.d[2];
    if (w <= 0.05) continue;
    const a = Math.abs(dx * c.x[0] + dy * c.x[1] + dz * c.x[2]) / w;
    const b = Math.abs(dx * c.y[0] + dy * c.y[1] + dz * c.y[2]) / w;
    if (a > c.ample + c.vora || b > c.alt + c.vora) continue;
    const m =
      (1 - suau(c.ample - c.vora, c.ample + c.vora, a)) *
      (1 - suau(c.alt - c.vora, c.alt + c.vora, b));
    CR += c.c[0] * m;
    CG += c.c[1] * m;
    CB += c.c[2] * m;
  }
}

/* ───────────── Càustiques ───────────── */

// Llum del sol que travessa el vidre i arriba a la taula, en una graella.
const COSTAT = 640;
const MIG = 3.2;
let CAUSTICA = [];

const IOR = 1.47;
const ABS = [0.05, 5.8, 6.7];

let DX = 0, DY = 0, DZ = 0;
/** Refracta (dx,dy,dz) contra N. Retorna fals si hi ha reflexió total. */
function refracta(dx, dy, dz, nx, ny, nz, eta) {
  const c = -(dx * nx + dy * ny + dz * nz);
  const k = 1 - eta * eta * (1 - c * c);
  if (k < 0) return false;
  const q = eta * c - Math.sqrt(k);
  DX = eta * dx + q * nx;
  DY = eta * dy + q * ny;
  DZ = eta * dz + q * nz;
  return true;
}
function fresnel(cos, ior) {
  const r0 = ((1 - ior) / (1 + ior)) ** 2;
  return r0 + (1 - r0) * (1 - Math.min(1, Math.max(0, cos))) ** 5;
}

let OX = 0, OY = 0, OZ = 0, CAMI = 0;
/** Recorre l'interior del vidre des d'un punt de la superfície fins que en surt. */
function travessa(ox, oy, oz, dx, dy, dz) {
  CAMI = 0;
  for (let rebot = 0; rebot < 7; rebot++) {
    const x = ox - P1[0];
    const y = oy - P1[1];
    const z = oz - P1[2];
    const lx = R1[0] * x + R1[3] * y + R1[6] * z;
    const ly = R1[1] * x + R1[4] * y + R1[7] * z;
    const lz = R1[2] * x + R1[5] * y + R1[8] * z;
    const mx = R1[0] * dx + R1[3] * dy + R1[6] * dz;
    const my = R1[1] * dx + R1[4] * dy + R1[7] * dz;
    const mz = R1[2] * dx + R1[5] * dy + R1[8] * dz;
    let t = 4e-3;
    for (let i = 0; i < 120; i++) {
      const h = -distancia(lx + mx * t, ly + my * t, lz + mz * t);
      if (h < EPS) break;
      t += h;
    }
    CAMI += t;
    ox += dx * t;
    oy += dy * t;
    oz += dz * t;
    superficie(2, ox, oy, oz);
    if (refracta(dx, dy, dz, -NX, -NY, -NZ, IOR)) {
      OX = ox + NX * 3e-3;
      OY = oy + NY * 3e-3;
      OZ = oz + NZ * 3e-3;
      return true;
    }
    const k = 2 * (dx * NX + dy * NY + dz * NZ);
    dx -= k * NX;
    dy -= k * NY;
    dz -= k * NZ;
    ox -= NX * 2e-3;
    oy -= NY * 2e-3;
    oz -= NZ * 2e-3;
  }
  return false;
}

function difumina(g, sigma) {
  const r = Math.ceil(sigma * 2.5);
  const pes = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma ** 2)));
  const suma = pes.reduce((a, b) => a + b);
  for (const [pas, linia] of [[1, COSTAT], [COSTAT, 1]]) {
    const copia = g.slice();
    for (let j = 0; j < COSTAT; j++) {
      for (let i = r; i < COSTAT - r; i++) {
        let v = 0;
        for (let k = -r; k <= r; k++) v += copia[j * linia + (i + k) * pas] * pes[k + r];
        g[j * linia + i * pas] = v / suma;
      }
    }
  }
}

function caustiques(fotons) {
  CAUSTICA = [0, 1, 2].map(() => new Float32Array(COSTAT * COSTAT));
  const radi = 1 + TUB + 0.02;
  const cella = (2 * MIG) / COSTAT;
  const unitari = (Math.PI * radi * radi) / fotons / (cella * cella) / SOL[2];
  sembra(77);
  for (let i = 0; i < fotons; i++) {
    MOSTRA = i;
    DIM = 0;
    const r = radi * Math.sqrt(u());
    const a = 2 * Math.PI * u();
    const pu = r * Math.cos(a);
    const pv = r * Math.sin(a);
    const jr = SOL_RADI * 0.45 * Math.sqrt(atzar());
    const ja = 2 * Math.PI * atzar();
    const ju = jr * Math.cos(ja);
    const jv = jr * Math.sin(ja);
    let dx = -SOL[0] + SOL_U[0] * ju + SOL_V[0] * jv;
    let dy = -SOL[1] + SOL_U[1] * ju + SOL_V[1] * jv;
    let dz = -SOL[2] + SOL_U[2] * ju + SOL_V[2] * jv;
    const l = Math.hypot(dx, dy, dz);
    dx /= l;
    dy /= l;
    dz /= l;
    const ox = P1[0] + SOL_U[0] * pu + SOL_V[0] * pv - dx * 4;
    const oy = P1[1] + SOL_U[1] * pu + SOL_V[1] * pv - dy * 4;
    const oz = P1[2] + SOL_U[2] * pu + SOL_V[2] * pv - dz * 4;
    if (talla(ox, oy, oz, dx, dy, dz, 20) !== 2) continue;
    const hx = ox + dx * T;
    const hy = oy + dy * T;
    const hz = oz + dz * T;
    superficie(2, hx, hy, hz);
    const f = fresnel(-(dx * NX + dy * NY + dz * NZ), IOR);
    if (!refracta(dx, dy, dz, NX, NY, NZ, 1 / IOR)) continue;
    if (!travessa(hx - NX * 2e-3, hy - NY * 2e-3, hz - NZ * 2e-3, DX, DY, DZ)) continue;
    if (DZ > -0.02 || OZ < 0) continue;
    const cami = CAMI;
    const [ex, ey, ez, vx, vy, vz] = [OX, OY, OZ, DX, DY, DZ];
    const terra = -ez / vz;
    if (talla(ex, ey, ez, vx, vy, vz, terra)) continue;
    const gx = Math.floor((ex + vx * terra + MIG) / cella);
    const gy = Math.floor((ey + vy * terra + MIG) / cella);
    if (gx < 0 || gy < 0 || gx >= COSTAT || gy >= COSTAT) continue;
    const p = unitari * (1 - f);
    for (let c = 0; c < 3; c++) CAUSTICA[c][gy * COSTAT + gx] += p * Math.exp(-ABS[c] * cami);
  }
  for (const g of CAUSTICA) difumina(g, 1.3);
}

function mostraCaustica(c, x, y) {
  const fx = ((x + MIG) / (2 * MIG)) * COSTAT - 0.5;
  const fy = ((y + MIG) / (2 * MIG)) * COSTAT - 0.5;
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  if (i < 0 || j < 0 || i >= COSTAT - 1 || j >= COSTAT - 1) return 0;
  const a = fx - i;
  const b = fy - j;
  const g = CAUSTICA[c];
  const k = j * COSTAT + i;
  return (
    (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + COSTAT] * (1 - a) + g[k + COSTAT + 1] * a) * b
  );
}

/* ───────────── Camins ───────────── */

/** Color de la taula. Sense ombra és exactament el marfil de la pàgina. */
function taula(x, y) {
  const a = 2 * Math.PI * u();
  const r = SOL_RADI * Math.sqrt(u());
  const p = r * Math.cos(a);
  const q = r * Math.sin(a);
  let sx = SOL[0] + SOL_U[0] * p + SOL_V[0] * q;
  let sy = SOL[1] + SOL_U[1] * p + SOL_V[1] * q;
  let sz = SOL[2] + SOL_U[2] * p + SOL_V[2] * q;
  const l = Math.hypot(sx, sy, sz);
  sx /= l;
  sy /= l;
  sz /= l;
  const directa = talla(x, y, 1e-3, sx, sy, sz, 20) ? 0 : 1;

  const b = 2 * Math.PI * u();
  const v = u();
  const h = Math.sqrt(v);
  const id = talla(x, y, 1e-3, h * Math.cos(b), h * Math.sin(b), Math.sqrt(1 - v), 20);
  const ar = id === 0 ? 1 : id === 1 ? 0.5 : 0.85;
  const ag = id === 0 ? 1 : id === 1 ? 0.48 : 0.3;
  const ab = id === 0 ? 1 : id === 1 ? 0.45 : 0.19;

  CR = MARFIL[0] * ((1 - PES[0]) * ar + PES[0] * (directa + mostraCaustica(0, x, y)));
  CG = MARFIL[1] * ((1 - PES[1]) * ag + PES[1] * (directa + mostraCaustica(1, x, y)));
  CB = MARFIL[2] * ((1 - PES[2]) * ab + PES[2] * (directa + mostraCaustica(2, x, y)));
}

const METALL = [0.76, 0.745, 0.725];
// La taula, vista al metall, queda bandejada: si no, les vores es fonen amb el fons.
const BANDERA = 0.42;
let OBJECTE = false;

function cami(ox, oy, oz, dx, dy, dz) {
  let r = 1;
  let g = 1;
  let b = 1;
  let darrer = 0;
  OBJECTE = false;
  for (let pas = 0; pas < 7; pas++) {
    const terra = dz < -1e-4 ? -oz / dz : Infinity;
    const id = talla(ox, oy, oz, dx, dy, dz, Math.min(terra, 40));
    if (id === 0) {
      if (terra < 40) taula(ox + dx * terra, oy + dy * terra);
      else cel(dx, dy, dz);
      const m = darrer === 1 && terra < 40 ? BANDERA : 1;
      CR *= r * m;
      CG *= g * m;
      CB *= b * m;
      return;
    }
    OBJECTE = true;
    darrer = id;
    const hx = ox + dx * T;
    const hy = oy + dy * T;
    const hz = oz + dz * T;
    superficie(id, hx, hy, hz);
    const [gx, gy, gz] = [NX, NY, NZ];

    if (id === 1) {
      // Raspallat al llarg del tub: el reflex s'estira de través.
      const ratlla = soroll(FI * 34, TH * 2.2) - 0.5 + 0.6 * (soroll(FI * 90, TH * 5) - 0.5);
      const bx = NY * TZ - NZ * TY;
      const by = NZ * TX - NX * TZ;
      const bz = NX * TY - NY * TX;
      const s = Math.sqrt(-2 * Math.log(1 - 0.995 * u()));
      const a = 2 * Math.PI * u();
      const kb = 0.17 * s * Math.cos(a) + 0.07 * ratlla;
      const kt = 0.09 * s * Math.sin(a);
      let nx = NX + bx * kb + TX * kt;
      let ny = NY + by * kb + TY * kt;
      let nz = NZ + bz * kb + TZ * kt;
      const n = Math.hypot(nx, ny, nz);
      nx /= n;
      ny /= n;
      nz /= n;
      const c = dx * nx + dy * ny + dz * nz;
      dx -= 2 * c * nx;
      dy -= 2 * c * ny;
      dz -= 2 * c * nz;
      const fora = dx * gx + dy * gy + dz * gz;
      if (fora < 0.01) {
        dx += gx * (0.02 - fora);
        dy += gy * (0.02 - fora);
        dz += gz * (0.02 - fora);
        const m = Math.hypot(dx, dy, dz);
        dx /= m;
        dy /= m;
        dz /= m;
      }
      const f = (1 - Math.min(1, Math.abs(c))) ** 5;
      const to = 1 + 0.12 * ratlla;
      r *= (METALL[0] + (1 - METALL[0]) * f) * to;
      g *= (METALL[1] + (1 - METALL[1]) * f) * to;
      b *= (METALL[2] + (1 - METALL[2]) * f) * to;
      ox = hx + gx * 3e-3;
      oy = hy + gy * 3e-3;
      oz = hz + gz * 3e-3;
      continue;
    }

    const cos = -(dx * gx + dy * gy + dz * gz);
    const f = fresnel(cos, IOR);
    const p = 0.2 + 0.6 * f;
    if (u() < p) {
      dx += 2 * cos * gx;
      dy += 2 * cos * gy;
      dz += 2 * cos * gz;
      ox = hx + gx * 3e-3;
      oy = hy + gy * 3e-3;
      oz = hz + gz * 3e-3;
      r *= f / p;
      g *= f / p;
      b *= f / p;
      continue;
    }
    const w = (1 - f) / (1 - p);
    refracta(dx, dy, dz, gx, gy, gz, 1 / IOR);
    const surt = travessa(hx - gx * 2e-3, hy - gy * 2e-3, hz - gz * 2e-3, DX, DY, DZ);
    r *= w * Math.exp(-ABS[0] * CAMI);
    g *= w * Math.exp(-ABS[1] * CAMI);
    b *= w * Math.exp(-ABS[2] * CAMI);
    if (!surt) {
      CR = r * 0.4;
      CG = g * 0.4;
      CB = b * 0.4;
      return;
    }
    ox = OX;
    oy = OY;
    oz = OZ;
    dx = DX;
    dy = DY;
    dz = DZ;
  }
  CR = r * 0.3;
  CG = g * 0.3;
  CB = b * 0.3;
}

/** Comprimeix només les llums altes, sense tocar els mitjos tons. */
const espatlla = (v) => (v < 0.75 ? v : 0.75 + 0.25 * (1 - Math.exp(-(v - 0.75) / 0.25)));
const codifica = (v) => {
  const c = Math.min(1, Math.max(0, v));
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
};

const CAMP = 2.25;
const DISTANCIA = 9;

function renderitza(f, mida, mostres, fotons) {
  const e = escena(f);
  [R0, R1] = e.arcs.map((a) => a.R);
  [P0, P1] = e.arcs.map((a) => a.p);
  caustiques(fotons);

  const [incl, gir] = e.camera;
  const c = [Math.sin(incl) * Math.sin(gir), -Math.sin(incl) * Math.cos(gir), Math.cos(incl)];
  const dreta = [Math.cos(gir), Math.sin(gir), 0];
  const dalt = creu(c, dreta);
  const alt = Math.min(0.45, (P0[2] + P1[2]) / 2);
  const cam = [c[0] * DISTANCIA, c[1] * DISTANCIA, c[2] * DISTANCIA + alt];

  const surt = Buffer.alloc(mida * mida * 3);
  for (let y = 0; y < mida; y++) {
    for (let x = 0; x < mida; x++) {
      sembra(y * mida + x);
      let r = 0;
      let g = 0;
      let b = 0;
      for (let i = 0; i < mostres; i++) {
        MOSTRA = i;
        DIM = 0;
        const px = (((x + u()) / mida) * 2 - 1) * CAMP;
        const py = (1 - ((y + u()) / mida) * 2) * CAMP;
        let dx = -c[0] * DISTANCIA + dreta[0] * px + dalt[0] * py;
        let dy = -c[1] * DISTANCIA + dreta[1] * px + dalt[1] * py;
        let dz = -c[2] * DISTANCIA + dreta[2] * px + dalt[2] * py;
        const l = Math.hypot(dx, dy, dz);
        dx /= l;
        dy /= l;
        dz /= l;
        cami(cam[0], cam[1], cam[2], dx, dy, dz);
        if (OBJECTE) {
          r += espatlla(Math.min(CR, 8));
          g += espatlla(Math.min(CG, 8));
          b += espatlla(Math.min(CB, 8));
        } else {
          r += Math.min(CR, 1);
          g += Math.min(CG, 1);
          b += Math.min(CB, 1);
        }
      }
      // Les vores acaben en marfil pur i la imatge es fon amb la pàgina.
      const nx = Math.abs((x + 0.5) / mida - 0.5) * 2;
      const ny = Math.abs((y + 0.5) / mida - 0.5) * 2;
      const vora = suau(0.84, 0.985, (nx ** 6 + ny ** 6) ** (1 / 6));
      const k = (y * mida + x) * 3;
      surt[k] = Math.round(codifica((r / mostres) * (1 - vora) + MARFIL[0] * vora));
      surt[k + 1] = Math.round(codifica((g / mostres) * (1 - vora) + MARFIL[1] * vora));
      surt[k + 2] = Math.round(codifica((b / mostres) * (1 - vora) + MARFIL[2] * vora));
    }
  }
  return surt;
}

/* ───────────── Repartiment de feina ───────────── */

if (!isMainThread) {
  parentPort.on("message", ({ f, mida, mostres, fotons, tipus }) => {
    const dades = renderitza(f, mida, mostres, fotons);
    parentPort.postMessage({ f, mida, tipus, dades });
  });
} else {
  const opcions = Object.fromEntries(
    process.argv.slice(2).map((a) => {
      const [k, v] = a.replace(/^--/, "").split("=");
      return [k, v ?? true];
    }),
  );
  const prova = Boolean(opcions.prova);
  const fils = Number(opcions.fils) || Math.max(1, availableParallelism() - 1);
  const mostres = Number(opcions.mostres) || (prova ? 32 : 64);

  for (let f = 0; f < FOTOGRAMES; f++) {
    const { separacio } = escena(f);
    if (separacio < 0.01) console.warn(`Atenció: al fotograma ${f} els arcs es toquen (${separacio.toFixed(3)}).`);
  }

  const arrel = new URL("../", import.meta.url);
  const cami = (relatiu) => fileURLToPath(new URL(relatiu, arrel));
  await mkdir(cami(".astro/"), { recursive: true });
  for (const mida of Object.keys(MIDES)) {
    if (!prova) await mkdir(cami(`public/escultura/${mida}/`), { recursive: true });
  }

  const cua = [];
  if (prova) {
    for (const f of [0, 12, 24, 36, 48, 60, 66, 71]) {
      cua.push({ f, mida: 480, mostres, fotons: 400_000, tipus: "prova" });
    }
  } else {
    if (!opcions["sense-fixa"]) {
      cua.push({ f: MOMENTS.repos, mida: 1600, mostres: mostres * 2, fotons: 6_000_000, tipus: "fixa" });
    }
    const des = Number(opcions.des ?? 0);
    const fins = Number(opcions.fins ?? FOTOGRAMES - 1);
    for (let f = des; f <= fins; f++) {
      cua.push({ f, mida: MIDES.gran, mostres, fotons: 2_000_000, tipus: "sequencia" });
    }
  }

  const total = cua.length;
  const inici = Date.now();
  const proves = [];
  let fets = 0;
  console.log(`${total} imatges, ${mostres} mostres per píxel, ${Math.min(fils, total)} fils.`);

  async function desa({ f, mida, tipus, dades }) {
    const font = () => sharp(Buffer.from(dades), { raw: { width: mida, height: mida, channels: 3 } });
    if (tipus === "prova") {
      proves.push({ f, input: await font().png().toBuffer() });
    } else if (tipus === "fixa") {
      await font().avif({ quality: 68, effort: 6 }).toFile(cami("public/escultura/repos.avif"));
      await font().webp({ quality: 86, effort: 6, smartSubsample: true }).toFile(cami("public/escultura/repos.webp"));
    } else {
      const nom = `${String(f).padStart(2, "0")}.webp`;
      for (const [carpeta, costat] of Object.entries(MIDES)) {
        await font()
          .resize(costat, costat)
          .webp({ quality: 78, effort: 6, smartSubsample: true })
          .toFile(cami(`public/escultura/${carpeta}/${nom}`));
      }
    }
    fets++;
    const segons = (Date.now() - inici) / 1000;
    console.log(`${fets}/${total} · ${Math.round(segons)} s · en queden uns ${Math.round((segons / fets) * (total - fets))} s`);
  }

  await Promise.all(
    Array.from({ length: Math.min(fils, total) }, async () => {
      const fil = new Worker(new URL(import.meta.url));
      while (cua.length) {
        const feina = cua.shift();
        const resultat = await new Promise((be, mal) => {
          fil.once("message", be);
          fil.once("error", mal);
          fil.postMessage(feina);
        });
        fil.removeAllListeners("error");
        await desa(resultat);
      }
      await fil.terminate();
    }),
  );

  if (prova) {
    proves.sort((a, b) => a.f - b.f);
    await sharp({ create: { width: 1920, height: 960, channels: 3, background: "#F7F5F0" } })
      .composite(proves.map(({ input }, i) => ({ input, left: (i % 4) * 480, top: Math.floor(i / 4) * 480 })))
      .png()
      .toFile(cami(".astro/escultura-prova.png"));
    console.log(cami(".astro/escultura-prova.png"));
  } else {
    console.log(cami("public/escultura/"));
  }
}
