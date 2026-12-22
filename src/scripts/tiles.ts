/** Funcions típiques d'un programa estàndard. Les quatre triades són les que es fan a mida. */
export const NAMES = [
  "Xat", "Nòmines", "Estoc", "Cupons", "Fòrum", "Clients", "Enquestes",
  "Rutes", "Comandes", "Arxiu", "Ofertes", "Factures", "Fitxatge", "Wiki",
  "Etiquetes", "Subhastes", "Punts", "Vídeo", "Tràmits", "Blog", "Llistes",
  "Mapes", "Plantilles", "Concursos", "Butlletí", "Actius", "Torns", "Anuncis",
];
export const CHOSEN = [2, 5, 8, 11];
export const ATLAS_COLUMNS = 7;
export const ATLAS_ROWS = 4;

const CELL = 384;

export function paintAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = CELL * ATLAS_COLUMNS;
  canvas.height = CELL * ATLAS_ROWS;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = "#151618";
  c.font = '600 66px "Plus Jakarta Sans", sans-serif';
  c.letterSpacing = "-2px";
  NAMES.forEach((name, i) =>
    c.fillText(name, (i % ATLAS_COLUMNS) * CELL + 34, Math.floor(i / ATLAS_COLUMNS) * CELL + CELL - 42),
  );
  return canvas;
}
