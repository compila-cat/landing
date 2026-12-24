import type { ImageMetadata } from "astro";
import eric from "../assets/equip/eric.jpeg";
import isaac from "../assets/equip/isaac.jpeg";
import roger from "../assets/equip/roger.png";

export type Member = {
  name: string;
  role: string;
  text?: string;
  /** Què en treu el client, en una frase. */
  note?: string;
  /** import foto from "../assets/equip/nom.jpg" */
  photo?: ImageMetadata;
  alt?: string;
  /** Tros de la foto (800 × 800) que es veu: cantonada esquerra i superior, i alçada. Iguala la mida dels caps dins del marc de 4 × 5. */
  crop?: { x: number; y: number; h: number };
  /** Lluminositat de la foto, per igualar-les. */
  light?: number;
  /** Trajectòria i formació. */
  more?: string[];
  /** Temes que domina, per a les dades estructurades. */
  topics?: string[];
  link?: string;
  /** Dades d'exemple: mentre n'hi hagi, la pàgina no surt als cercadors. */
  example?: boolean;
};

// Només fets confirmats per cada persona.
export const members: Member[] = [
  {
    name: "Eric Roy",
    role: "Arquitectura i plataformes",
    text: "És enginyer de plataforma a ASDT i imparteix classes de criptografia i seguretat de xarxes sense fil en un màster de la UPC. A Codelearn va passar quatre anys integrant eines i desenvolupant la plataforma.",
    note: "Si una cosa és complicada, te la sabrà explicar.",
    photo: eric,
    alt: "Eric Roy, de mig perfil, a l’ombra d’uns arbres.",
    crop: { x: 170, y: 67, h: 565 },
    light: 1.1,
    more: [
      "Arquitectura, DevOps, desenvolupament full stack i R+D en la feina actual, des del 2026",
      "Màster en aprenentatge automàtic i ciberseguretat per a sistemes connectats, UPC",
      "Grau en sistemes TIC, UPC Manresa",
      "Docència de grau a la UPC, del 2024 al 2026",
      "Recerca en optimització i teoria de jocs, publicada a l’IEEE ITSC",
    ],
    topics: ["Arquitectura de programari", "DevOps", "Criptografia", "Optimització"],
    link: "https://www.linkedin.com/in/ericrooy/",
  },
  {
    name: "Isaac Iglesias Vila",
    role: "Seguretat i sistemes",
    text: "És responsable de seguretat i sistemes a ASDT. Ha auditat aplicacions web i infraestructures a DongIT, als Països Baixos, i té les certificacions OSCP+ (OffSec) i CPTS (Hack The Box).",
    note: "Busca les portes obertes abans que les trobi algú altre.",
    photo: isaac,
    alt: "Isaac Iglesias Vila, de cara, amb camisa clara i un somriure.",
    crop: { x: 50, y: 0, h: 800 },
    more: [
      "Disseny, desenvolupament i manteniment de programari antidrons en temps real",
      "Recerca en seguretat a Hawktesters, del 2024 al 2026",
      "Grau en enginyeria de sistemes TIC, UPC",
    ],
    topics: ["Ciberseguretat", "Auditoria d’aplicacions web", "Sistemes en temps real"],
    link: "https://www.linkedin.com/in/isaac-iglesias-vila/",
  },
  {
    name: "Roger Rodriguez",
    role: "Projectes i producte",
    text: "És director de projecte a ASDT, on va començar com a enginyer de programari el 2021. Ha dirigit el desenvolupament tècnic de SENDES, un sistema antidrons, i és cofundador de Ryval Solutions.",
    note: "Abans de decidir com ha de ser una eina, parla amb qui la farà servir.",
    photo: roger,
    alt: "Roger Rodriguez, amb expressió de concentració, mirant cap avall en un espai lluminós.",
    crop: { x: 265, y: 46, h: 440 },
    more: [
      "RyvalFit, el programari de Ryval Solutions per a professionals del fitnes: desenvolupament, converses i demostracions amb gimnasos",
      "Cap tècnic de projecte, abans d’assumir la direcció",
      "Formació en informàtica, UAB",
    ],
    topics: ["Direcció de projectes", "Desenvolupament de programari", "Producte digital"],
    link: "https://www.linkedin.com/in/rogerrodriguezes/",
  },
];

export const hasExamples = members.some((member) => member.example);
