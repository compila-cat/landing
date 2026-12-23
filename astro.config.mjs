import { defineConfig } from "astro/config";
import { contacteLocal } from "./scripts/contacte.mjs";

const contacte = contacteLocal();

export default defineConfig({
  site: "https://compila.cat",
  // El mode per defecte d'Astro 7 elimina els espais entre línies i enganxa
  // paraules amb enllaços o negretes. Aquest mode els conserva.
  compressHTML: true,
  // POST /api/contacte en local. Astro preview no carrega vite.plugins i per
  // això hi entra pel proxy. A producció hi ha scripts/contacte-servidor.mjs.
  vite: {
    plugins: [contacte.plugin],
    preview: { proxy: contacte.proxy },
  },
});
