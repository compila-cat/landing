import type { ImageMetadata } from "astro";
import centre from "../assets/mostra-centre.png";
import comandes from "../assets/mostra-comandes.png";
import tallers from "../assets/mostra-tallers.png";
import web from "../assets/web-compila.png";
import { mostres } from "./mostres";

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
  // Mostres: negocis inventats, fets per ensenyar com treballem. Sempre amb «Mostra» al davant.
  {
    name: mostres.centre.nom,
    kind: "Mostra · Pàgina web",
    text: "El web d’un rocòdrom inventat. Diu si ara és obert i quines places queden, i qui hi treballa canvia activitats i preus sense trencar res.",
    image: centre,
    alt: "Web de La Xorrera: la paraula «Obert» en gran, l’horari de la setmana i una paret d’escalada en 3D amb les preses de colors.",
    link: { href: mostres.centre.href, text: "Obre la mostra" },
  },
  {
    name: mostres.comandes.nom,
    kind: "Mostra · Eina interna",
    text: "El seguiment de comandes d’un torrador inventat, en lloc del full de càlcul. Cadascú hi veu el que li toca, i queda escrit qui ha canviat què.",
    image: comandes,
    alt: "Eina de Cafès Brunzit: les comandes d’avui per ordre de sortida, amb dues que van tard a dalt i un botó per marcar-les com a preparades.",
    link: { href: mostres.comandes.href, text: "Obre la mostra" },
  },
  {
    name: mostres.tallers.nom,
    kind: "Mostra · Primera versió",
    text: "Trobar un taller d’artesania amb places i reservar-lo. Res més: la llista del que hem deixat fora també hi és.",
    image: tallers,
    alt: "Web de Deu Dits: el taller «Un bol al torn» amb un bol en 3D, les dates amb les places que queden i el total de la reserva.",
    link: { href: mostres.tallers.href, text: "Obre la mostra" },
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
