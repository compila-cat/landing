import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://compila.cat",
  // El mode per defecte d'Astro 7 elimina els espais entre línies i enganxa
  // paraules amb enllaços o negretes. Aquest mode els conserva.
  compressHTML: true,
});
