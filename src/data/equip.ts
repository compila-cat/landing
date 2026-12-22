import type { ImageMetadata } from "astro";

export type Member = {
  name: string;
  role: string;
  text?: string;
  /** import foto from "../assets/equip/nom.jpg" */
  photo?: ImageMetadata;
  link?: string;
  /** Dades d'exemple: mentre n'hi hagi, la pàgina no surt als cercadors. */
  example?: boolean;
};

export const members: Member[] = [
  { name: "Nom Cognom", role: "Càrrec", text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit sed do eiusmod.", example: true },
  { name: "Nom Cognom", role: "Càrrec", text: "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi.", example: true },
  { name: "Nom Cognom", role: "Càrrec", text: "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum.", example: true },
];

export const hasExamples = members.some((member) => member.example);
