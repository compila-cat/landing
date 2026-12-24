/**
 * Geometria de les línies de Compila.
 * Tot es calcula en compilar: al navegador només hi arriba SVG.
 */
export type Punt = readonly [number, number];

const arrodoneix = (v: number) => String(Math.round(v * 100) / 100);

/**
 * Camí que segueix `punts`, desplaçat `d` unitats cap a la dreta del sentit
 * de la marxa. Els girs són arcs concèntrics, de manera que diverses línies
 * amb `d` diferent es mantenen paral·leles. `radi` ha de ser més gran que `d`.
 */
export function via(
  punts: Punt[],
  d = 0,
  radi: number | number[] = 40,
): string {
  const sentits = punts.slice(1).map((p, i): Punt => {
    const dx = p[0] - punts[i][0];
    const dy = p[1] - punts[i][1];
    const llarg = Math.hypot(dx, dy);
    return [dx / llarg, dy / llarg];
  });
  const lloc = (x: number, y: number, s: Punt) =>
    `${arrodoneix(x - s[1] * d)} ${arrodoneix(y + s[0] * d)}`;

  let cami = `M${lloc(punts[0][0], punts[0][1], sentits[0])}`;
  for (let i = 1; i < punts.length - 1; i++) {
    const a = sentits[i - 1];
    const b = sentits[i];
    const gir = a[0] * b[1] - a[1] * b[0];
    if (Math.abs(gir) < 1e-6) continue;
    const r = Array.isArray(radi) ? radi[i - 1] : radi;
    const cosinus = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]));
    const t = r * Math.tan(Math.acos(cosinus) / 2);
    const rd = arrodoneix(r - d * Math.sign(gir));
    const [x, y] = punts[i];
    cami += `L${lloc(x - a[0] * t, y - a[1] * t, a)}`;
    cami += `A${rd} ${rd} 0 0 ${gir > 0 ? 1 : 0} ${lloc(x + b[0] * t, y + b[1] * t, b)}`;
  }
  const final = punts[punts.length - 1];
  return `${cami}L${lloc(final[0], final[1], sentits[sentits.length - 1])}`;
}

/** `n` línies paral·leles centrades sobre `punts`. */
export function feix(
  punts: Punt[],
  n: number,
  radi: number | number[] = 40,
  pas = 12,
): string[] {
  return Array.from({ length: n }, (_, i) =>
    via(punts, (i - (n - 1) / 2) * pas, radi),
  );
}
