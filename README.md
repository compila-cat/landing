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
| `src/data/contacte.ts` | Adreça, xarxes, raó social i enllaç al formulari |
| `src/pages/contacte.astro` | Formulari de contacte. Envia JSON a `POST /api/contacte` |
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

## API de contacte

`POST /api/contacte` (també amb barra final) desa les sol·licituds del formulari. Funciona sola amb `astro dev` i `astro preview`. Cal Node 22 i no té dependències ni fa servir serveis externs.

El cos és JSON, amb `Content-Type: application/json`, i s'ha d'enviar des del mateix origen:

| Camp | Regla (després de treure els espais dels extrems) |
| --- | --- |
| `nom` | Obligatori, d'1 a 100 caràcters |
| `email` | Obligatori, adreça vàlida de 254 caràcters com a màxim |
| `missatge` | Obligatori, d'1 a 4000 caràcters |
| `servei` | Opcional, text de 120 caràcters com a màxim |
| `web` | Camp trampa: ha d'arribar buit |

La resposta és `{"ok":true}`, amb estat 200, només quan el fitxer ja és al disc. Qualsevol error respon `{"ok":false}`:

| Estat | Motiu |
| --- | --- |
| 400 | JSON o dades no vàlides, o camp trampa ple |
| 403 | Origen absent o diferent |
| 405 | Mètode diferent de POST |
| 413 | Cos de més de 32 KiB |
| 415 | El contingut no és JSON |
| 429 | Més de 10 intents per IP o de 100 en total en 10 minuts |
| 500 | No s'ha pogut desar |

Els intents no vàlids també compten per al límit. El recompte és en memòria i es reinicia amb el procés. A `astro dev`, el mateix Astro pot blocar abans una petició d'un altre origen i respondre 403 en text pla.

### On es desen

Cada sol·licitud és un fitxer `<uuid>.json` a `~/.compila/contactes`, amb l'identificador, la data en UTC i els camps. No s'hi desa la IP, i el registre del servidor no mostra cap dada del formulari. No hi ha avisos ni esborrat automàtic: cal revisar la carpeta i eliminar-ne el que ja no calgui.

A Linux i macOS els fitxers es creen amb permisos `600` i la carpeta, si no existia, amb `700`. Windows no aplica aquests modes: hi compten els permisos heretats de la carpeta de l'usuari.

| Variable | Per defecte | Ús |
| --- | --- | --- |
| `COMPILA_CONTACT_DIR` | `~/.compila/contactes` | Carpeta de destinació. Es rebutja si és dins del repositori; tampoc no pot ser dins de cap carpeta pública del servidor web |
| `COMPILA_CONTACT_PORT` | `8787` | Port del servidor de producció |
| `COMPILA_CONTACT_ORIGIN` | `https://compila.cat` | Orígens admesos a producció, separats per comes i sense barra final |

Són variables d'entorn del procés: no es llegeixen de cap fitxer `.env`.

### Proves

```sh
node --test scripts/contacte.test.mjs
```

Escriuen en un directori temporal i l'esborren en acabar.

### Producció

```sh
node scripts/contacte-servidor.mjs
```

Aquest servidor només escolta a `127.0.0.1` i només atén l'API. Cal mantenir-lo actiu amb un gestor de processos, com ara systemd, amb un usuari sense privilegis. El servidor web ha de servir `dist/` i reenviar-hi la ruta des del mateix domini. Amb Nginx:

```nginx
location ~ ^/api/contacte/?$ {
    proxy_pass http://127.0.0.1:8787;
    proxy_set_header X-Forwarded-For $remote_addr;
}
```

La capçalera `X-Forwarded-For` és necessària: sense aquesta línia, tots els visitants comparteixen el límit per IP.

## Desplegament

El workflow de GitHub Actions publica `dist/` a GitHub Pages quan hi ha push a `main`.

GitHub Pages només serveix fitxers estàtics i no admet `POST`: **l'API de contacte no hi funciona**. Perquè el formulari desi sol·licituds a `compila.cat`, el domini ha d'apuntar a un servidor propi configurat com s'explica a [Producció](#producció).
