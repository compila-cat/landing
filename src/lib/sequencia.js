/**
 * Mides de la seqüència de l'escultura. Les comparteixen el generador
 * (scripts/escultura.mjs) i la portada, i per això és JavaScript sense dependències.
 */
export const FOTOGRAMES = 72;

/** Fotograma de cada moment. Entre 0 i 24 l'escultura gira amb el punter. */
export const MOMENTS = {
  repos: 12,
  idea: 36,
  prototip: 48,
  enginyeria: 60,
  marxa: 71,
};

export const MIDES = { gran: 1080, petit: 720 };

/** @param {"gran" | "petit"} mida @param {number} i */
export const fitxer = (mida, i) => `/escultura/${mida}/${String(i).padStart(2, "0")}.webp`;
