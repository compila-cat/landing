import type { APIRoute } from "astro";
import { hasExamples as exampleTeam } from "../data/equip";
import { hasExamples as exampleProjects } from "../data/portfoli";
import { services, serviceUrl } from "../data/serveis";

export const GET: APIRoute = ({ site }) => {
  const paths = ["/", "/serveis/", ...services.map(serviceUrl), "/contacte/"];
  // Les pàgines amb dades d'exemple no es donen als cercadors.
  if (!exampleProjects) paths.push("/portfoli/");
  if (!exampleTeam) paths.push("/equip/");
  const urls = paths.map((path) => `  <url><loc>${new URL(path, site).href}</loc></url>`).join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml" } },
  );
};
