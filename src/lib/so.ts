/**
 * So de marca, sintetitzat al navegador: una barra de metall i una copa de vidre.
 * Està apagat fins que algú prem el botó, i l'elecció dura el que dura la sessió.
 */
export type Nota = "metall" | "vidre" | "encaix" | "fregada" | "etapa";

const CLAU = "compila-so";
let ctx: AudioContext | undefined;
let sortida: GainNode | undefined;
let actiu = false;
let darrera = 0;

/** Torna a llegir la tria: pot haver canviat en una altra pàgina de la sessió. */
export function rellegeix(): boolean {
  try {
    actiu = sessionStorage.getItem(CLAU) === "1";
  } catch {
    // Sense emmagatzematge, es queda com estava: en silenci si és l'inici.
  }
  if (!actiu) void ctx?.suspend();
  return actiu;
}
rellegeix();

export const esActiu = () => actiu;

/** Només es crida des d'un gest de l'usuari. */
function desperta() {
  if (!actiu) return;
  if (!ctx) {
    ctx = new AudioContext();
    const limit = ctx.createDynamicsCompressor();
    sortida = ctx.createGain();
    sortida.gain.value = 0.11;
    sortida.connect(limit).connect(ctx.destination);
  }
  if (ctx.state !== "running") ctx.resume().catch(() => {});
}

export function commuta(): boolean {
  actiu = !actiu;
  try {
    sessionStorage.setItem(CLAU, actiu ? "1" : "0");
  } catch {
    // La tria val només per a aquesta pàgina.
  }
  if (actiu) {
    desperta();
    sona("encaix");
  } else {
    void ctx?.suspend();
  }
  return actiu;
}

function cos(to: number, parcials: [raó: number, força: number, cua: number][], força: number, retard = 0) {
  const t = ctx!.currentTime + retard;
  for (const [raó, f, cua] of parcials) {
    const osc = ctx!.createOscillator();
    const env = ctx!.createGain();
    osc.frequency.value = to * raó;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(f * força, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + cua);
    osc.connect(env).connect(sortida!);
    osc.start(t);
    osc.stop(t + cua + 0.05);
  }
}

// Els parcials no són harmònics: és el que fa que sonin a matèria i no a piano.
const metall = (to: number, f = 1, r = 0) =>
  cos(to, [[1, 0.9, 1.5], [2.756, 0.42, 0.9], [5.404, 0.18, 0.45], [8.933, 0.07, 0.2]], f, r);
const vidre = (to: number, f = 1, r = 0) =>
  cos(to, [[1, 0.8, 1.1], [2.32, 0.3, 0.6], [4.25, 0.16, 0.3], [6.63, 0.06, 0.14]], f, r);

export function sona(nota: Nota, etapa = 0) {
  if (!actiu || !ctx || ctx.state === "closed") return;
  const ara = performance.now();
  if (ara - darrera < 90) return;
  darrera = ara;
  if (ctx.state === "running") {
    toca(nota, etapa);
    return;
  }
  // Encara s'està despertant: sona si és immediat, però no s'acumulen notes velles.
  ctx
    .resume()
    .then(() => {
      if (actiu && darrera === ara && performance.now() - ara < 400) toca(nota, etapa);
    })
    .catch(() => {});
}

function toca(nota: Nota, etapa: number) {
  if (nota === "metall") metall(293.7);
  else if (nota === "vidre") vidre(880, 0.8);
  else if (nota === "fregada") vidre(1174.7, 0.16);
  else if (nota === "encaix" || etapa === 3) {
    metall(293.7, 0.8);
    vidre(880, 0.55, 0.11);
  } else if (etapa === 1) vidre(659.3, 0.45);
  else metall([220, 0, 246.9][etapa] ?? 220, 0.45);
}

// Si ja s'havia activat en una altra pàgina, espera el primer gest.
// Amb el dit, el navegador només dona permís en aixecar-lo. La fase de captura fa
// que el so estigui a punt abans que respongui l'element que s'ha tocat.
for (const gest of ["pointerdown", "pointerup", "click", "keydown"]) {
  addEventListener(gest, desperta, { passive: true, capture: true });
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) void ctx?.suspend();
  else if (actiu) void ctx?.resume();
});
