/**
 * Productes propis de Compila.
 *
 * Mentre la llista és buida no es genera cap pàgina de productes ni apareix
 * cap enllaç. En afegir-ne un, surten sols la pàgina /productes/, la fitxa
 * /productes/<slug>/, l'entrada al menú, la secció de la portada i el sitemap.
 *
 * Només s'hi han de posar productes reals i confirmats.
 */
export interface Producte {
  /** Adreça de la fitxa, en minúscules i sense accents: "gestio-de-torns". */
  slug: string;
  nom: string;
  /** Què és, en una frase. */
  descriptor: string;
  /** Situació del client, en primera persona. Surt a la portada. */
  situacio: string;
  /** Descripció per a cercadors, d'uns 150 caràcters. */
  descripcio: string;
  /** Un paràgraf per element. */
  text: string[];
  /** Què fa avui, no què farà. */
  fa: string[];
  /** Per a què no serveix. */
  limits: string[];
  /** Web o demostració pública, si n'hi ha. */
  enllac?: string;
  /** Repositori, si el codi és obert. */
  codi?: string;
}

export const productes: Producte[] = [];
