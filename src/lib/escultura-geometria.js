/**
 * Geometria de l'escultura per a qualsevol instant, també entre dos fotogrames.
 * És la mateixa coreografia que scripts/escultura.mjs: si allà canvien les claus o
 * la càmera, aquí també. Ho comprova scripts/valida-escultura.mjs.
 */
export const TUB = 0.19;
export const MITJA = Math.asin(25.88 / 26);
export const CAMP = 2.25;
export const DISTANCIA = 9;
export const SOL = [-0.62, 0.52, 0.98];

const CENTRES = [
  [-8 / 26, 4 / 26],
  [8 / 26, -4 / 26],
];
const DIRECCIO = [Math.atan2(0.8241, -0.5664), Math.atan2(-0.8241, -0.5664)];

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

/** Hermite cúbica entre claus, com al generador. */
function interpola(f, canal) {
  const n = CLAUS.length;
  let i = 0;
  while (i < n - 2 && f > CLAUS[i + 1][0]) i++;
  const h = CLAUS[i + 1][0] - CLAUS[i][0];
  const s = Math.min(1, Math.max(0, (f - CLAUS[i][0]) / h));
  const pendent = (j, k) =>
    j === 0 || j === n - 1
      ? 0
      : (CLAUS[j + 1][canal][k] - CLAUS[j - 1][canal][k]) / (CLAUS[j + 1][0] - CLAUS[j - 1][0]);
  const s2 = s * s;
  const s3 = s2 * s;
  return CLAUS[i][canal].map(
    (v, k) =>
      (2 * s3 - 3 * s2 + 1) * v +
      (s3 - 2 * s2 + s) * h * pendent(i, k) +
      (3 * s2 - 2 * s3) * CLAUS[i + 1][canal][k] +
      (s3 - s2) * h * pendent(i + 1, k),
  );
}

function matriu(rx, ry, rz) {
  const [cx, sx, cy, sy, cz, sz] = [
    Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz),
  ];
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

/**
 * Posició dels dos arcs i de la càmera. Les matrius `R` van per files; `K` són els
 * tres eixos de la càmera (dreta, dalt, enrere) i `O`, el seu centre.
 * @param {number} f fotograma, amb decimals
 */
export function postura(f) {
  const arcs = [1, 2].map((k) => {
    const [dx, dy, z, rx, ry, rz] = interpola(f, k);
    const R = multiplica(matriu(rx, ry, rz), matriu(0, 0, DIRECCIO[k - 1] - Math.PI / 2));
    const p = [CENTRES[k - 1][0] + dx, CENTRES[k - 1][1] + dy, z];
    // Cap arc no travessa la taula.
    let baix = Infinity;
    for (let i = 0; i <= 48; i++) {
      const a = -MITJA + (2 * MITJA * i) / 48;
      baix = Math.min(baix, R[6] * Math.sin(a) + R[7] * Math.cos(a) + p[2]);
    }
    if (baix < TUB) p[2] += TUB - baix;
    return { R, p };
  });
  const [incl, gir] = interpola(f, 3);
  const c = [Math.sin(incl) * Math.sin(gir), -Math.sin(incl) * Math.cos(gir), Math.cos(incl)];
  const dreta = [Math.cos(gir), Math.sin(gir), 0];
  const dalt = [
    c[1] * dreta[2] - c[2] * dreta[1],
    c[2] * dreta[0] - c[0] * dreta[2],
    c[0] * dreta[1] - c[1] * dreta[0],
  ];
  const alt = Math.min(0.45, (arcs[0].p[2] + arcs[1].p[2]) / 2);
  return {
    arcs,
    camera: [incl, gir],
    K: [dreta, dalt, c],
    O: [c[0] * DISTANCIA, c[1] * DISTANCIA, c[2] * DISTANCIA + alt],
  };
}
