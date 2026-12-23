import type { APIRoute } from "astro";
import { productes } from "../data/productes";
import { serveis } from "../data/serveis";

export const GET: APIRoute = ({ site }) => {
  const rutes = [
    "/",
    "/serveis/",
    ...serveis.map((s) => `/serveis/${s.slug}/`),
    ...(productes.length ? ["/productes/"] : []),
    ...productes.map((p) => `/productes/${p.slug}/`),
    "/com-treballem/",
    "/equip/",
    "/contacte/",
  ];
  const urls = rutes
    .map((ruta) => `  <url><loc>${new URL(ruta, site).href}</loc></url>`)
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
