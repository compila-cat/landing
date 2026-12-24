/**
 * Genera public/social/compila.png (1200 × 630), la imatge per compartir.
 *
 *   node scripts/social.mjs
 *
 * Necessita public/escultura/repos.webp, que fa scripts/escultura.mjs. Les lletres
 * es tracen amb les fonts de marca a través de fontkitten, que ja instal·la Astro,
 * i així el resultat no depèn de les fonts del sistema. No modifica cap original.
 */
import { access, mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { create } from "fontkitten";
import sharp from "sharp";

const arrel = new URL("../", import.meta.url);
const cami = (relatiu) => fileURLToPath(new URL(relatiu, arrel));
const TINTA = "#151618";
const MARFIL = "#F7F5F0";

const peca = cami("public/escultura/repos.webp");
await access(peca).catch(() => {
  throw new Error("Falta public/escultura/repos.webp. Executa abans: node scripts/escultura.mjs");
});

const jakarta = create(await readFile(cami("brand/v10/fonts/PlusJakartaSans.ttf")));
const instrument = create(await readFile(cami("brand/v10/fonts/InstrumentSerif-Italic.ttf")));

function text(font, contingut, x, y, cos, espai = 0) {
  const escala = cos / font.unitsPerEm;
  let ploma = x;
  return font
    .glyphsForString(contingut)
    .map((g) => {
      const d = g.path.toSVG();
      const surt = d
        ? `<path transform="translate(${ploma.toFixed(2)} ${y}) scale(${escala} ${-escala})" d="${d}"/>`
        : "";
      ploma += g.advanceWidth * escala + espai * cos;
      return surt;
    })
    .join("");
}

const seminegra = jakarta.getVariation({ wght: 600 });
const normal = jakarta.getVariation({ wght: 500 });
const logotip = (await readFile(cami("public/brand/v10/svg/compila-full-tinta.svg"), "utf8")).replace(
  /<svg[^>]*>/,
  '<svg x="64" y="54" width="207" height="48" viewBox="0 0 345 80">',
);

const lletres = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
${logotip}
<g fill="${TINTA}">
${text(seminegra, "Programari", 60, 268, 98, -0.035)}
${text(seminegra, "a mida,", 60, 362, 98, -0.035)}
${text(instrument, "de tu a tu.", 60, 458, 112, -0.012)}
${text(normal, "Consultoria tecnològica i desenvolupament", 64, 560, 25, -0.005)}
</g>
</svg>`;

const COSTAT = 860;
const DALT = (COSTAT - 630) / 2;
const escultura = await sharp(peca)
  .resize(COSTAT, COSTAT)
  .extract({ left: 0, top: DALT, width: 740, height: 630 })
  .toBuffer();

await mkdir(cami("public/social/"), { recursive: true });
const sortida = cami("public/social/compila.png");
const { width, height, size } = await sharp({
  create: { width: 1200, height: 630, channels: 3, background: MARFIL },
})
  .composite([
    { input: escultura, left: 460, top: 0 },
    { input: Buffer.from(lletres), left: 0, top: 0 },
  ])
  .png({ compressionLevel: 9 })
  .toFile(sortida);
console.log(`${sortida}\n${width} × ${height}, ${Math.round(size / 1024)} kB`);
