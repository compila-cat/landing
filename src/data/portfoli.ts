import type { ImageMetadata } from "astro";
import web from "../assets/web-compila.png";

export type Project = {
  name: string;
  kind: string;
  text: string;
  image?: ImageMetadata;
  alt?: string;
  link?: { href: string; text: string };
  /** Dades d'exemple: mentre n'hi hagi, la pàgina no surt als cercadors. */
  example?: boolean;
};

// Afegiu aquí els projectes, amb el permís del client. L'ordre de la llista és el de la pàgina.
const all: Project[] = [
  {
    name: "compila.cat",
    kind: "Web",
    text: "El web que estàs mirant. El text es llegeix de seguida i l’escena 3D arriba després. El codi és obert.",
    image: web,
    alt: "Portada de compila.cat, amb el símbol en 3D i el titular «El programari a mida pot ser assequible».",
    link: { href: "https://github.com/compila-cat/landing", text: "Mira’n el codi" },
  },
  { name: "Projecte 2", kind: "Eina interna", text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt.", example: true },
  { name: "Projecte 3", kind: "Integració", text: "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip.", example: true },
  { name: "Projecte 4", kind: "Web", text: "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore.", example: true },
  { name: "Projecte 5", kind: "Manteniment", text: "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt.", example: true },
];

// Els projectes d'exemple serveixen per veure la pàgina plena mentre es treballa (`astro dev`).
// Al build no es publiquen.
export const projects = import.meta.env.DEV ? all : all.filter((project) => !project.example);

export const hasExamples = projects.some((project) => project.example);
