/**
 * Pinta l'escultura en qualsevol posició, també entre dos fotogrames renderitzats.
 *
 * Amb WebGL 2, cada píxel busca quin punt de l'arc hi cau a la posició exacta i en
 * llegeix el color als dos fotogrames veïns, allà on aquell mateix punt es veia. La
 * silueta es calcula, no es fon: per això no hi ha imatges dobles.
 * La taula, les ombres i la llum del vidre no surten mai dels fotogrames: es calculen
 * amb la distància exacta de cada arc al raig de sol. No poden parpellejar.
 *
 * Sense WebGL 2 per maquinari, fon només fotogrames consecutius en un canvas 2D.
 */
import { CAMP, DISTANCIA, MITJA, postura, SOL, TUB } from "./escultura-geometria.js";
import { FOTOGRAMES } from "./sequencia.js";

const n = (v) => v.toFixed(9);
const LLUM = SOL.map((v) => v / Math.hypot(...SOL));

const VERTEX = `#version 300 es
out vec2 v;
void main() {
  v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0;
  gl_Position = vec4(v, 0.0, 1.0);
}`;

// Postures: 0 és la que es pinta, 1 i 2 són les dels fotogrames A i B.
const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
in vec2 v;
out vec4 surt;
uniform sampler2D A, B;
uniform mat3 R[6];
uniform vec3 P[6];
uniform mat3 K[3];
uniform vec3 O[3];
uniform float t, pix, texel;
const float TUB = ${n(TUB)};
const float SX = ${n(Math.sin(MITJA))};
const float SY = ${n(Math.cos(MITJA))};
const float RADI2 = ${n((1 + TUB + 0.02) ** 2)};
const float CAMP = ${n(CAMP)};
const float DIST = ${n(DISTANCIA)};
const float MITJA = ${n(MITJA)};
const float TRAM = ${n(MITJA / 8)};
const vec2 GIRA = vec2(${n(Math.sin(MITJA / 8))}, ${n(Math.cos(MITJA / 8))});
const vec3 LLUM = vec3(${LLUM.map(n).join(", ")});
const vec3 MARFIL = vec3(247.0, 245.0, 240.0) / 255.0;

float distancia(vec3 p) {
  float ax = abs(p.x);
  float r2 = ax * ax + p.y * p.y;
  float k = SY * ax > SX * p.y ? ax * SX + p.y * SY : sqrt(r2);
  return sqrt(max(r2 + p.z * p.z + 1.0 - 2.0 * k, 0.0)) - TUB;
}
vec3 eix(vec3 p) {
  if (SY * abs(p.x) > SX * p.y) return vec3(p.x < 0.0 ? -SX : SX, SY, 0.0);
  return vec3(p.xy / max(length(p.xy), 1e-5), 0.0);
}

// Raig contra un arc: (recorregut, distància mínima) del punt on més s'hi acosta.
vec2 talla(int k, vec3 o, vec3 d) {
  vec3 x = o - P[k];
  float b = dot(x, d);
  float disc = b * b - dot(x, x) + RADI2;
  if (disc < 0.0) return vec2(1e3, 1.0);
  float s = sqrt(disc);
  float r = -b - s;
  float fi = -b + s;
  vec3 l = x * R[k];
  vec3 m = d * R[k];
  vec2 millor = vec2(r, 1.0);
  for (int i = 0; i < 48; i++) {
    float h = distancia(l + m * r);
    if (h < millor.y) millor = vec2(r, h);
    if (h < 0.0004) break;
    r += h;
    if (r > fi) break;
  }
  return millor;
}

vec2 projecta(int k, vec3 p) {
  vec3 r = (p - O[k]) * K[k];
  return r.xy * (DIST / -r.z);
}
vec3 llegeix(int s, vec2 q) {
  vec2 uv = 0.5 + vec2(q.x, -q.y) / (2.0 * CAMP);
  return s == 0 ? textureLod(A, uv, 0.0).rgb : textureLod(B, uv, 0.0).rgb;
}

// Raig de sol que arriba al punt \`o\` (en local de l'arc): (distància al tub, alçada
// fins a l'arc seguint el raig, cosinus de l'angle al llarg de l'arc).
// Vist des del sol, l'arc és mig el·lipse i la distància hi pot tenir més d'un mínim:
// primer es busca el tram bo entre 16 cordes (error màxim TRAM² / 4) i després s'afina.
vec3 alRaig(vec3 o, vec3 s, float phi) {
  vec3 w = vec3(sin(phi), cos(phi), 0.0) - o;
  float r = dot(w, s);
  return vec3(length(w - s * r) - TUB, max(r, 0.0), cos(phi));
}
vec3 ombra(vec3 o, vec3 s) {
  vec2 m = vec2(-SX, SY);
  vec3 a = vec3(m, 0.0) - o;
  a -= s * dot(a, s);
  float prop = 1e6;
  float phi = 0.0;
  for (int i = 0; i < 16; i++) {
    m = vec2(m.x * GIRA.y + m.y * GIRA.x, m.y * GIRA.y - m.x * GIRA.x);
    vec3 b = vec3(m, 0.0) - o;
    b -= s * dot(b, s);
    vec3 c = b - a;
    float u = clamp(-dot(a, c) / max(dot(c, c), 1e-6), 0.0, 1.0);
    vec3 q = a + c * u;
    float d = dot(q, q);
    if (d < prop) {
      prop = d;
      phi = (float(i) + u) * TRAM - MITJA;
    }
    a = b;
  }
  vec3 millor = alRaig(o, s, phi);
  for (int i = 0; i < 2; i++) {
    vec3 n = vec3(sin(phi), cos(phi), 0.0);
    vec3 g = vec3(n.y, -n.x, 0.0);
    vec3 w = o - n;
    float ws = dot(w, s);
    float gs = dot(g, s);
    float f1 = ws * gs - dot(w, g);
    float f2 = 1.0 + dot(w, n) - gs * gs - ws * dot(n, s);
    phi = clamp(phi - clamp(f1 / max(f2, 0.12), -TRAM, TRAM), -MITJA, MITJA);
    vec3 nou = alRaig(o, s, phi);
    if (nou.x < millor.x) millor = nou;
  }
  return millor;
}

// La taula: marfil exacte, ombra càlida i la llum corall que travessa el vidre.
vec3 taula(vec2 x) {
  vec3 h[2];
  float contacte = 0.0;
  for (int a = 0; a < 2; a++) {
    vec3 o = (vec3(x, 0.0) - P[a]) * R[a];
    h[a] = ombra(o, LLUM * R[a]);
    float prop = 1.0 - smoothstep(0.0, 0.6, length(o - eix(o)) - TUB);
    contacte += 0.18 * prop * prop * prop;
  }
  // Com més amunt és l'arc, més ampla és la penombra.
  vec2 vora = 0.025 + 0.1 * vec2(h[0].y, h[1].y);
  float metall = 1.0 - smoothstep(-vora.x, vora.x, h[0].x);
  float vidre = 1.0 - smoothstep(-vora.y, vora.y, h[1].x);
  float halo = 1.0 - smoothstep(-TUB, 0.45, h[1].x);
  float focus = 1.0 - smoothstep(0.0, 0.15 + 0.03 * h[1].y, h[1].x + TUB);
  focus *= 0.3 + 0.7 * smoothstep(0.0, 0.9, h[1].z);

  vec3 corall = mix(vec3(1.0), vec3(0.78, 0.63, 0.57), vidre);
  corall *= mix(vec3(1.0), vec3(1.0, 0.92, 0.89), halo * halo);
  corall += vec3(0.22, 0.11, 0.07) * focus;
  vec3 llum = mix(vec3(1.0), vec3(0.63, 0.595, 0.555), metall);
  llum *= mix(corall, vec3(1.0), 0.45 * metall);
  llum *= 1.0 - min(contacte, 0.3);

  // Cap a les vores tot torna al marfil de la pàgina, com al render.
  vec2 e = abs(v);
  float marge = pow(pow(e.x, 6.0) + pow(e.y, 6.0), 1.0 / 6.0);
  llum = mix(min(llum, 1.0), vec3(1.0), smoothstep(0.84, 0.985, marge));
  // Gra fix de mig nivell: els degradats suaus no fan esglaons.
  float gra = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  return MARFIL * pow(llum, vec3(1.0 / 2.2)) + gra / 255.0 * step(llum.b, 0.998);
}

// Un punt d'un arc, vist als dos fotogrames. Si en un quedava tapat, mana l'altre.
vec3 mostra(vec3 X[2], vec3 C[2], float dins, int propi) {
  vec3 suma = vec3(0.0);
  float total = 0.0;
  for (int s = 0; s < 2; s++) {
    float pes = s == 0 ? 1.0 - t : t;
    if (pes <= 0.0) continue;
    int k = s + 1;
    vec3 d = X[s] - O[k];
    float l = length(d);
    d /= l;
    float vist = 1.0;
    vec2 q = projecta(k, X[s]);
    for (int j = 0; j < 2; j++) {
      if (j == propi) continue;
      int i = k * 2 + j;
      vec2 h = talla(i, O[k], d);
      if (h.x < l - 0.03) vist *= smoothstep(0.5 * texel, 3.0 * texel, h.y);
    }
    if (dins > 0.0) {
      // A la vora, dos píxels i mig cap endins: el fons del render no taca la silueta.
      vec2 e = projecta(k, C[s]) - q;
      q += e * min(1.0, dins * 2.5 * texel / max(length(e), 1e-5));
    }
    pes *= vist + 0.002;
    suma += pes * llegeix(s, q);
    total += pes;
  }
  return suma / max(total, 1e-7);
}

void main() {
  vec3 o = O[0];
  vec3 d = normalize(K[0] * vec3(v * CAMP, -DIST));
  vec2 h[2];
  for (int a = 0; a < 2; a++) h[a] = talla(a, o, d);
  int prop = h[0].x <= h[1].x ? 0 : 1;

  vec3 color = vec3(0.0);
  float queda = 1.0;
  // De davant enrere: arc proper, arc llunyà i, on encara es vegi, la taula.
  for (int c = 0; c < 2; c++) {
    int a = c == 0 ? prop : 1 - prop;
    vec2 g = h[a];
    float px = pix * g.x / DIST;
    if (g.y > px) continue;
    vec3 p = (o + d * g.x - P[a]) * R[a];
    vec3 m = eix(p);
    vec3 nor = normalize(p - m);
    float f = clamp(-dot(nor, d * R[a]), 0.0, 1.0);
    float fons = TUB * (1.0 - sqrt(max(0.0, 1.0 - f * f)));
    float cobert = clamp(0.5 + (fons - max(g.y, 0.0)) / px, 0.0, 1.0);
    if (cobert <= 0.0) continue;
    vec3 q = m + nor * TUB;
    vec3 X[2];
    vec3 C[2];
    for (int s = 0; s < 2; s++) {
      int k = 2 + 2 * s + a;
      X[s] = R[k] * q + P[k];
      C[s] = R[k] * m + P[k];
    }
    color += queda * cobert * mostra(X, C, 1.0 - smoothstep(0.2, 0.55, f), a);
    queda *= 1.0 - cobert;
    if (queda < 0.004) break;
  }
  if (queda >= 0.004) color += queda * taula((o - d * (o.z / d.z)).xy);
  else color /= 1.0 - queda;
  surt = vec4(color, 1.0);
}`;

/**
 * @typedef {object} Pintor
 * @property {HTMLCanvasElement} canvas
 * @property {boolean} exacte  cert si reprojecta; fals si només fon veïns
 * @property {() => number[]} claus  fotogrames a punt per pintar
 * @property {(i: number) => boolean} te
 * @property {(i: number, imatge: ImageBitmap) => void} puja
 * @property {(i: number) => void} treu
 * @property {(a: number, b: number, x: number, costat: number) => void} pinta
 * @property {() => void} abandona  si alguna cosa falla: buida i, si pot, passa a 2D
 */

/** Canvas nou al mateix lloc: un canvas que ha estat WebGL no pot passar a 2D. */
function substitueix(canvas) {
  const nou = /** @type {HTMLCanvasElement} */ (canvas.cloneNode(false));
  nou.classList.remove("viu");
  canvas.replaceWith(nou);
  return nou;
}

/** @param {HTMLCanvasElement} canvas @returns {Pintor | null} */
function pintor2d(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return null;
  /** @type {Map<number, ImageBitmap>} */
  const imatges = new Map();
  return {
    canvas,
    exacte: false,
    claus: () => [...imatges.keys()],
    te: (i) => imatges.has(i),
    puja: (i, imatge) => void imatges.set(i, imatge),
    treu(i) {
      imatges.get(i)?.close();
      imatges.delete(i);
    },
    pinta(a, b, x, costat) {
      if (canvas.height !== costat) canvas.width = canvas.height = costat;
      const consecutius = b - a === 1;
      const primer = consecutius || x - a <= b - x ? a : b;
      ctx.globalAlpha = 1;
      ctx.drawImage(imatges.get(primer), 0, 0, costat, costat);
      if (consecutius && x > a) {
        ctx.globalAlpha = Math.min(1, x - a);
        ctx.drawImage(imatges.get(b), 0, 0, costat, costat);
      }
    },
    abandona() {
      imatges.forEach((imatge) => imatge.close());
      imatges.clear();
    },
  };
}

/** @returns {Promise<Pintor | null>} */
async function pintorGl(canvas, mida, enPerdre) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    // Un WebGL emulat per CPU aniria pitjor que el canvas 2D.
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;

  const programa = gl.createProgram();
  const parts = [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ].map(([tipus, font]) => {
    const s = gl.createShader(tipus);
    gl.shaderSource(s, font);
    gl.compileShader(s);
    gl.attachShader(programa, s);
    return s;
  });
  gl.linkProgram(programa);
  // La compilació va en paral·lel: no es demana el resultat fins que hi és.
  const paral = gl.getExtension("KHR_parallel_shader_compile");
  let espera = 0;
  while (paral && !gl.isContextLost() && !gl.getProgramParameter(programa, paral.COMPLETION_STATUS_KHR)) {
    // Si el controlador s'encalla, val més el canvas 2D que una peça quieta.
    if (++espera > 200) return null;
    await new Promise((fet) => setTimeout(fet, 30));
  }
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) {
      console.warn("Escultura: es fa servir el canvas 2D.", ...parts.map((s) => gl.getShaderInfoLog(s)));
    }
    return null;
  }

  gl.useProgram(programa);
  gl.bindVertexArray(gl.createVertexArray());
  const lloc = Object.fromEntries(
    ["A", "B", "R", "P", "K", "O", "t", "pix", "texel"].map((nom) => [
      nom,
      gl.getUniformLocation(programa, nom),
    ]),
  );
  gl.uniform1i(lloc.A, 0);
  gl.uniform1i(lloc.B, 1);
  gl.uniform1f(lloc.texel, (2 * CAMP) / mida);

  /** @type {Map<number, WebGLTexture>} */
  const textures = new Map();
  /** @type {WebGLTexture[]} */
  const lliures = [];
  const R = new Float32Array(54);
  const P = new Float32Array(18);
  const K = new Float32Array(27);
  const O = new Float32Array(9);
  const fixes = Array(FOTOGRAMES);

  const posa = (k, e) => {
    e.arcs.forEach((arc, a) => {
      const j = k * 2 + a;
      // GLSL vol les matrius per columnes.
      for (let i = 0; i < 9; i++) R[j * 9 + (i % 3) * 3 + Math.floor(i / 3)] = arc.R[i];
      P.set(arc.p, j * 3);
    });
    e.K.forEach((eix, i) => K.set(eix, k * 9 + i * 3));
    O.set(e.O, k * 3);
  };

  let provat = false;
  let perdut = false;
  const abandona = () => {
    if (perdut) return;
    perdut = true;
    textures.clear();
    lliures.length = 0;
    enPerdre();
    // Allibera la memòria de la GPU: aquest canvas ja no és a la pàgina.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
  canvas.addEventListener("webglcontextlost", abandona, { once: true });
  // Es pot haver perdut mentre compilava, abans d'escoltar-ho.
  if (gl.isContextLost()) return null;

  return {
    canvas,
    exacte: true,
    claus: () => [...textures.keys()],
    te: (i) => textures.has(i),
    puja(i, imatge) {
      gl.activeTexture(gl.TEXTURE0);
      const usada = lliures.pop();
      const textura = usada ?? gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, textura);
      if (usada) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, imatge);
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imatge);
      }
      imatge.close();
      textures.set(i, textura);
    },
    treu(i) {
      const textura = textures.get(i);
      if (textura) lliures.push(textura);
      textures.delete(i);
    },
    abandona,
    pinta(a, b, x, costat) {
      if (canvas.height !== costat) {
        canvas.width = canvas.height = costat;
        gl.viewport(0, 0, costat, costat);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures.get(a));
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures.get(b));
      posa(0, postura(x));
      posa(1, (fixes[a] ??= postura(a)));
      posa(2, (fixes[b] ??= postura(b)));
      gl.uniformMatrix3fv(lloc.R, false, R);
      gl.uniform3fv(lloc.P, P);
      gl.uniformMatrix3fv(lloc.K, false, K);
      gl.uniform3fv(lloc.O, O);
      gl.uniform1f(lloc.t, a === b ? 0 : (x - a) / (b - a));
      gl.uniform1f(lloc.pix, (2 * CAMP) / costat);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!provat) {
        // Prova única: la cantonada sempre és marfil. Si surt negra, la GPU no pinta bé.
        provat = true;
        const mostra = new Uint8Array(4);
        gl.readPixels(2, 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, mostra);
        if (gl.getError() !== gl.NO_ERROR || mostra[0] < 128) throw new Error("WebGL no pinta");
      }
    },
  };
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {number} mida costat dels fotogrames
 * @param {(nou: Pintor | null) => void} enCanviar si la GPU es perd, arriba el pintor 2D
 * @returns {Promise<Pintor | null>}
 */
export async function creaPintor(canvas, mida, enCanviar) {
  const gl = await pintorGl(canvas, mida, () => enCanviar(pintor2d(substitueix(canvas)))).catch(
    () => null,
  );
  return gl ?? pintor2d(substitueix(canvas));
}
