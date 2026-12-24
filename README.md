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

## Com està muntat

Hi ha un sol esquelet, `src/layouts/Layout.astro`: capçalera, peu, botó de so i dades estructurades. La portada, el portfoli, l'equip i el contacte s'hi pinten directament, amb els estils de `src/styles/global.css`.

Les fitxes dels serveis, el mètode i els productes passen per `src/layouts/Base.astro`, que les embolcalla amb `.pagina`. Dins d'aquest embolcall valen els estils de `src/styles/pagines.css`, que no toquen res de fora.

## On és cada cosa

| Fitxer | Contingut |
| --- | --- |
| `src/components/Story.astro` i `src/scripts/scene.ts` | Portada: l'escena 3D i el relat que l'acompanya |
| `src/data/serveis.ts` | Noms, descriptors, metadades, punts que demanem i relacions dels serveis |
| `src/pages/serveis/` | Catàleg amb tres diorames (`index.astro`, amb les fotos de `src/assets/escenes/`) i contingut propi de cada servei |
| `src/layouts/Servei.astro` | Esquelet comú de les fitxes: capçalera, dibuix, primer pas i serveis relacionats |
| `src/components/Preguntes.astro` | Preguntes freqüents de les fitxes |
| `src/components/Banc.astro` | Simulació dels dotze clients, a la fitxa de revisió d'apps |
| `src/lib/linies.ts` | Geometria dels dibuixos dels serveis |
| `src/pages/com-treballem.astro` | Mètode: qui decideix què, preu, codi i IA |
| `src/data/equip.ts` | Persones de l'equip, amb les fotos a `src/assets/equip/` |
| `src/components/QuartaCadira.astro` | L'ofici de l'equip i el conte de la quarta cadira |
| `src/data/portfoli.ts` | Projectes del portfoli |
| `src/data/productes.ts` | Productes propis |
| `src/data/contacte.ts` | Adreça, xarxes, raó social i enllaç a la pàgina de contacte |
| `src/components/ContactForm.astro` | Formulari en tres passos que obre el correu de qui escriu. No envia res |
| `src/lib/so.ts` | So de marca, sintetitzat amb Web Audio |

## So

Està apagat per defecte i s'activa amb el botó de la cantonada. L'elecció es desa a `sessionStorage` fins que es tanca la pestanya.

## Afegir un servei

Afegiu l'entrada a `src/data/serveis.ts` i creeu `src/pages/serveis/<slug>.astro` amb el contingut.

Les preguntes freqüents d'una fitxa són una llista al mateix fitxer, que es passa a `<Preguntes preguntes={preguntes} />`.

## Afegir un producte

Afegiu un element a la llista de `src/data/productes.ts`. La fitxa, l'índex, el menú, el grup de la portada i el sitemap es generen sols. Amb la llista buida no se'n publica res.

## Afegir un projecte al portfoli

Afegiu un element a la llista de `src/data/portfoli.ts`. Mentre hi hagi algun projecte marcat amb `example: true`, `/portfoli/` porta `noindex` i no surt al sitemap.

## Imatge per a xarxes

`node scripts/social.mjs` genera `public/social/compila.png` (1200 × 630) a partir de `public/escultura/repos.webp`, que fa `node scripts/escultura.mjs`. El web fa servir ara `public/brand/v10/social/og.png`.

## Desplegament

El workflow de GitHub Actions publica `dist/` a GitHub Pages quan hi ha push a `main`.
