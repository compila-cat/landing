// Servidor de producció de l'API de contacte. Només escolta a loopback:
// hi ha d'arribar el proxy invers que serveix dist/.
import { creaServidor, directoriContactes, preparaDirectori } from "./contacte.mjs";

const port = Number(process.env.COMPILA_CONTACT_PORT || 8787);
const origens = (process.env.COMPILA_CONTACT_ORIGIN || "https://compila.cat")
  .split(",")
  .map((origen) => origen.trim())
  .filter(Boolean);
const directori = directoriContactes();

try {
  await preparaDirectori(directori);
} catch (error) {
  console.error(`[contacte] Directori no vàlid: ${error.code ?? error.message}`);
  process.exit(1);
}

const servidor = creaServidor({ directori, origens, rereProxy: true });
servidor.on("error", (error) => {
  console.error(`[contacte] El servidor ha fallat (${error.code ?? "error"})`);
  process.exit(1);
});
servidor.listen(port, "127.0.0.1", () => {
  console.log(`[contacte] Escoltant a http://127.0.0.1:${port}/api/contacte`);
});

for (const senyal of ["SIGINT", "SIGTERM"]) {
  process.once(senyal, () => servidor.close(() => process.exit(0)));
}
