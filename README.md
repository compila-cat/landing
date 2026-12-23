# Compila Landing

Web estàtic de `compila.cat`, fet amb Astro.

## Desenvolupament

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
npm run preview
```

El build final es genera a `dist/`.

A Windows, els scripts de npm necessiten un shell POSIX perquè defineixen una variable d'entorn. Des de PowerShell també es pot fer servir `npx astro dev`, `npx astro build` i `npx astro preview`.

## Concepte

Dues peces que encaixen. L'escultura de la portada són els dos arcs de la marca, en metall raspallat i vidre vermelló. Comença suspesa, se separa amb la idea i acaba formant el símbol quan el projecte es posa en marxa. A les fitxes, la tinta és el client i el vermelló és la feina de Compila.

## On és cada cosa

| Fitxer | Contingut |
| --- | --- |
| `src/data/serveis.ts` | Noms, descriptors, metadades, punts que demanem i relacions dels serveis |
| `src/data/productes.ts` | Productes propis |
| `src/data/contacte.ts` | Adreça, xarxes, raó social i enllaç a la pàgina de contacte |
| `src/pages/contacte.astro` | Enllaç `mailto:` amb l’assumpte segons el servei o producte |
| `src/pages/equip.astro` | Pàgina de l'equip: trajectòries, enllaços a LinkedIn i dades estructurades |
| `src/pages/serveis/` | Catàleg amb tres diorames (`index.astro`, amb les fotos de `src/assets/escenes/`) i contingut propi de cada servei |
| `src/components/Escultura.astro` | Moviment de l'escultura amb el desplaçament, el punter i el dit |
| `src/lib/sequencia.js` | Fotogrames i moments de l'escultura |
| `src/lib/so.ts` | So de marca, sintetitzat amb Web Audio |
| `src/components/Banc.astro` | Simulació dels dotze clients, a la fitxa de revisió d'apps |
| `src/lib/linies.ts` | Geometria dels dibuixos dels serveis |

## Recursos generats

El build no els crea. Cal executar els generadors en aquest ordre i desar-ne el resultat al repositori:

```sh
node scripts/escultura.mjs --prova  # full de contacte ràpid, a .astro/escultura-prova.png
node scripts/escultura.mjs          # public/escultura/: 72 fotogrames en dues mides i la imatge fixa
node scripts/social.mjs             # public/social/compila.png, de 1200 × 630
```

L'escultura es renderitza amb un traçador de rajos propi, a la CPU. Qui visita el web en rep imatges i la peça gira sola, amb un botó de pausa: el motor fa servir WebGL2 si n'hi ha i, si no, un canvas 2D. Els materials, la llum i la coreografia són a `scripts/escultura.mjs`. Si no hi ha JavaScript o hi ha l'estalvi de dades activat, es veu la imatge fixa. Amb moviment reduït, cada etapa mostra la seva posició sense transició.

## So

Està apagat per defecte i s'activa amb el botó de la cantonada. L'elecció es desa a `sessionStorage` fins que es tanca la pestanya.

## Afegir un producte

Afegiu un element a la llista de `src/data/productes.ts`. La fitxa, l'índex, el menú, la secció de la portada i el sitemap es generen sols. Amb la llista buida no se'n publica res.

```ts
export const productes: Producte[] = [
  {
    slug: "nom-del-producte",
    nom: "Nom del producte",
    descriptor: "Què és, en una frase",
    situacio: "Què diria qui el necessita.",
    descripcio: "Descripció per a cercadors, d'uns 150 caràcters.",
    text: ["Entrada de la fitxa.", "Un paràgraf més, si cal."],
    fa: ["Una cosa que ja fa avui"],
    limits: ["Una cosa per a la qual no serveix"],
  },
];
```

## Afegir un servei

Afegiu l'entrada a `src/data/serveis.ts` i creeu `src/pages/serveis/<slug>.astro` amb el contingut.

## Desplegament

El workflow de GitHub Actions publica `dist/` a GitHub Pages quan hi ha push a `main`.
