import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Quaternion,
  RepeatWrapping,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { ATLAS_COLUMNS, ATLAS_ROWS, CHOSEN, NAMES, paintAtlas } from "./tiles";

const { clamp, damp, lerp, smoothstep } = MathUtils;
const FOV = 35;
const VIEW = 2 * Math.tan(MathUtils.degToRad(FOV / 2)); // alçada visible per unitat de distància
const WALL_Z = -20;
const WALL_DISTANCE = 11;

/** Tub amb extrems rodons al llarg d'un arc del símbol (unitats del vector original, caixa de 80). */
function arcGeometry(cx: number, cy: number, startDeg: number, along = 160, around = 40) {
  const R = 2.6;
  const r = 0.45;
  const sweep = MathUtils.degToRad(169);
  const start = MathUtils.degToRad(startDeg);
  const length = R * sweep;
  const caps = 16;
  const rings: { at: number; radius: number }[] = [];
  for (let i = 0; i <= caps; i++) {
    const a = (i / caps) * (Math.PI / 2);
    rings.push({ at: -r * Math.cos(a), radius: r * Math.sin(a) });
  }
  for (let i = 1; i < along; i++) rings.push({ at: (i / along) * length, radius: r });
  for (let i = 0; i <= caps; i++) {
    const a = (i / caps) * (Math.PI / 2);
    rings.push({ at: length + r * Math.sin(a), radius: r * Math.cos(a) });
  }

  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (const ring of rings) {
    const inside = clamp(ring.at, 0, length);
    const angle = start + inside / R;
    const over = ring.at - inside;
    // L'eix y del vector va cap avall; aquí es capgira.
    const nx = Math.cos(angle);
    const ny = -Math.sin(angle);
    const tx = -Math.sin(angle);
    const ty = -Math.cos(angle);
    const px = (cx - 40) / 10 + nx * R + tx * over;
    const py = -(cy - 40) / 10 + ny * R + ty * over;
    for (let j = 0; j <= around; j++) {
      const v = (j / around) * Math.PI * 2;
      const out = Math.cos(v) * ring.radius;
      position.push(px + nx * out, py + ny * out, Math.sin(v) * ring.radius);
      uv.push(ring.at, (j / around) * 3);
    }
  }
  const row = around + 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * row + j;
      index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Gra fi, com de pedra o ceràmica sense esmaltar. */
function grain() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d")!;
  const image = c.createImageData(size, size);
  let seed = 7;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    image.data.fill(90 + (seed % 130), i, i + 3);
    image.data[i + 3] = 255;
  }
  c.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Plató amb pantalles de llum, només per als reflexos del símbol. */
function studio(renderer: WebGLRenderer) {
  const room = new Scene();
  const box = new BoxGeometry();
  const add = (color: string, power: number, scale: number[], at: number[]) => {
    const mesh = new Mesh(box, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }));
    mesh.scale.fromArray(scale);
    mesh.position.fromArray(at);
    room.add(mesh);
  };
  const walls = new Mesh(box, new MeshBasicMaterial({ color: "#0c0a09", side: BackSide }));
  walls.scale.setScalar(24);
  room.add(walls);
  add("#fff3e4", 14, [9, 0.2, 5], [0, 10, 2]);
  add("#ffe2c4", 9, [0.2, 9, 2.4], [-10, 1, 4]);
  add("#ff8a5c", 8, [0.2, 6, 3], [10, -1, -3]);
  add("#ffffff", 10, [3, 5, 0.2], [5, 4, 11]);
  add("#ff573a", 4, [8, 0.2, 3], [0, -10, 0]);
  const generator = new PMREMGenerator(renderer);
  const map = generator.fromScene(room, 0.03).texture;
  generator.dispose();
  return map;
}

/** Peça amb les cantonades rodones i gruix; el text només és a la cara del davant. */
function tileGeometry() {
  const h = 0.5;
  const r = 0.13;
  const shape = new Shape();
  shape.moveTo(-h + r, -h).lineTo(h - r, -h).quadraticCurveTo(h, -h, h, -h + r).lineTo(h, h - r);
  shape.quadraticCurveTo(h, h, h - r, h).lineTo(-h + r, h).quadraticCurveTo(-h, h, -h, h - r);
  shape.lineTo(-h, -h + r).quadraticCurveTo(-h, -h, -h + r, -h);
  const geometry = new ExtrudeGeometry(shape, { depth: 0.12, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 6 });
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const front = normal.getZ(i) > 0.9;
    uv.setXY(i, front ? position.getX(i) * 0.96 + 0.5 : 0.5, front ? position.getY(i) * 0.96 + 0.5 : 0.9);
  }
  return geometry;
}

type Tile = {
  from: Vector3;
  grid: Vector3;
  spin: Euler;
  drift: number;
  delay: number;
  size: number;
  tint: Color;
  chosen: number;
};

export async function createScene(canvas: HTMLCanvasElement) {
  const small = innerWidth < 760;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping;

  const scene = new Scene();
  const background = new Color("#151618");
  scene.background = background;
  const envMap = studio(renderer);
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 80);
  const key = new DirectionalLight("#ffffff", 1.6);
  key.position.set(-4, 7, 9);
  scene.add(key);

  // Símbol
  const symbol = new Group();
  const bumpMap = grain();
  const matte = (color: string) =>
    new MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, bumpMap, bumpScale: 0.7, envMap, envMapIntensity: 0.5 });
  const upper = new Mesh(arcGeometry(32, 36, 151), matte("#f7f5f0"));
  const lower = new Mesh(arcGeometry(48, 44, 40), matte("#ff573a"));
  symbol.add(upper, lower);
  scene.add(symbol);

  // Funcions
  await document.fonts.load('600 66px "Plus Jakarta Sans"');
  const atlas = new CanvasTexture(paintAtlas());
  atlas.colorSpace = SRGBColorSpace;
  atlas.anisotropy = 8;
  const count = NAMES.length;
  const columns = small ? 4 : 7;
  const rows = count / columns;
  const geometry = tileGeometry();
  const cells = new Float32Array(count * 2);
  const material = new MeshLambertMaterial({ map: atlas, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 cell;")
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>\nvMapUv = (vMapUv + cell) / vec2(${ATLAS_COLUMNS}.0, ${ATLAS_ROWS}.0);`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.62;",
    );
  };
  const tiles = new InstancedMesh(geometry, material, count);
  tiles.instanceMatrix.setUsage(DynamicDrawUsage);
  tiles.frustumCulled = false;
  scene.add(tiles);

  let seed = 11;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const tints = ["#f7f5f0", "#fadacb", "#dcd7cd"].map((value) => new Color(value));
  const list: Tile[] = NAMES.map((_, i) => {
    cells[i * 2] = i % ATLAS_COLUMNS;
    cells[i * 2 + 1] = ATLAS_ROWS - 1 - Math.floor(i / ATLAS_COLUMNS);
    // Al principi suren darrere del símbol i per sobre del text.
    const x = ((((i * 11) % count) + random()) / count - (small ? 0.5 : 0.56)) * (small ? 8 : 24);
    const low = small || x < 1 ? 1.6 : -2;
    return {
      from: new Vector3(x, low + random() * 5.4, -10 + random() * 6.5),
      grid: new Vector3(),
      spin: new Euler(random() * 1.4 - 0.7, random() * 1.4 - 0.7, random() * 1.2 - 0.6),
      drift: random() * 100,
      delay: random(),
      size: 1 + random() * 0.35,
      tint: tints[i % tints.length],
      chosen: CHOSEN.indexOf(i),
    };
  });
  geometry.setAttribute("cell", new InstancedBufferAttribute(cells, 2));

  // Al final, el símbol abraça les quatre peces: mides en unitats del símbol.
  const home = new Vector3(0, 0, WALL_Z + 0.4);
  let homeScale = 0.66;
  let gridSize = 1.4;
  const arrange = () => {
    const tall = VIEW * WALL_DISTANCE;
    const broad = tall * aspect;
    const gap = Math.max(broad / (columns - 0.35), small ? 0 : tall / (rows + 0.2));
    gridSize = gap * 0.88;
    list.forEach(({ grid }, i) =>
      grid.set(
        ((i % columns) - (columns - 1) / 2) * gap,
        ((rows - 1) / 2 - Math.floor(i / columns)) * gap + (small ? 0.2 : 0),
        WALL_Z,
      ),
    );
    homeScale = Math.min(0.66, broad / 7.6);
    home.y = small ? 0.9 : 0.62;
  };

  const matrix = new Matrix4();
  const place = new Vector3();
  const goal = new Vector3();
  const turn = new Quaternion();
  const straight = new Quaternion();
  const euler = new Euler();
  const scale = new Vector3();
  const tint = new Color();
  const hot = new Color("#ff573a");
  const dim = new Color("#3a3b3e");

  const moveTiles = (p: number, time: number) => {
    list.forEach((tile, i) => {
      const start = 0.05 + tile.delay * 0.09;
      const align = smoothstep(p, start, start + 0.22);
      const loose = 1 - align;
      place.lerpVectors(tile.from, tile.grid, align);
      place.y += Math.sin(time * 0.5 + tile.drift) * 0.2 * loose;
      euler.set(
        tile.spin.x + Math.sin(time * 0.23 + tile.drift) * 0.3,
        tile.spin.y + Math.cos(time * 0.19 + tile.drift) * 0.35,
        tile.spin.z,
      );
      turn.setFromEuler(euler).slerp(straight, align);
      let size = lerp(tile.size, gridSize, align);
      tint.copy(tile.tint);

      const pick = smoothstep(p, 0.47, 0.53);
      if (tile.chosen >= 0) {
        tint.lerp(hot, pick);
        const join = smoothstep(p, 0.66 + tile.chosen * 0.015, 0.8 + tile.chosen * 0.015);
        goal.set(
          home.x + (0.85 + ((tile.chosen % 2) - 0.5) * 1.26) * homeScale,
          home.y + (-0.35 + (tile.chosen < 2 ? 0.63 : -0.63)) * homeScale,
          home.z,
        );
        place.lerp(goal, join);
        place.z += Math.sin(join * Math.PI) * 1.2;
        size = lerp(size * (1 + pick * 0.05), 1.18 * homeScale, join);
      } else {
        // La resta s'apaga i cau.
        tint.lerp(dim, pick);
        const fall = clamp((p - 0.57 - tile.delay * 0.06) / 0.12, 0, 1) ** 2;
        place.y -= fall * 11;
        place.z += fall * 2;
        euler.set(fall * (tile.delay - 0.5) * 4, 0, fall * (tile.delay - 0.5) * 3);
        if (fall > 0) turn.setFromEuler(euler);
      }
      tiles.setMatrixAt(i, matrix.compose(place, turn, scale.setScalar(size)));
      tiles.setColorAt(i, tint);
    });
    tiles.instanceMatrix.needsUpdate = true;
    tiles.instanceColor!.needsUpdate = true;
  };

  const night = new Color("#151618");
  const day = new Color("#f7f5f0");
  const ink = new Color("#26272a");

  const pointer = { x: 0, y: 0 };
  const eased = { x: 0, y: 0, story: 0, finale: 0 };
  let aspect = 1;
  let width = 0;
  let height = 0;

  // Si l'equip no arriba a uns 40 fotogrames per segon, es dibuixa amb menys resolució.
  let quality = 1;
  let slow = 0;
  const watchSpeed = (delta: number) => {
    slow = delta > 0.026 ? slow + 1 : Math.max(0, slow - 2);
    if (slow < 30 || quality < 0.5) return;
    slow = 0;
    quality *= 0.75;
    width = 0;
  };

  const resize = () => {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    aspect = width / height;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75) * quality);
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    arrange();
  };

  const render = (time: number, delta: number, story: number, finale: number | null, still = false) => {
    if (!still) watchSpeed(delta);
    resize();
    const ease = (from: number, to: number, speed: number) => (still ? to : damp(from, to, speed, delta));
    eased.x = ease(eased.x, pointer.x, 3);
    eased.y = ease(eased.y, pointer.y, 3);
    eased.story = ease(eased.story, story, 5);
    const wide = aspect > 1;

    upper.material.color.copy(day);
    if (finale !== null) {
      eased.finale = ease(eased.finale, finale, 4);
      const arrive = smoothstep(eased.finale, 0, 1);
      tiles.visible = false;
      symbol.position.set(0, 0, 0);
      symbol.scale.setScalar(1);
      background.set("#151618");
      const distance = wide ? 15 : 10 / (VIEW * aspect);
      const visible = VIEW * distance;
      camera.position.set(wide ? -visible * aspect * 0.245 : 0, wide ? 0 : -visible * 0.3, distance);
      camera.rotation.set(0, 0, 0);
      symbol.rotation.set(
        eased.y * 0.22 + (1 - arrive) * 0.6,
        eased.x * 0.4 - (1 - arrive) * 2.6 + Math.sin(time * 0.5) * 0.12,
        0,
      );
      // Els arcs arriben separats i acaben a la posició exacta del símbol.
      upper.position.set(-3 * (1 - arrive), 2 * (1 - arrive), 0);
      lower.position.set(3 * (1 - arrive), -2 * (1 - arrive), 0);
    } else {
      const p = eased.story;
      eased.finale = 0;
      tiles.visible = true;
      moveTiles(p, time);
      background.lerpColors(night, day, smoothstep(p, 0.69, 0.76));

      // La càmera travessa el símbol i es planta davant de les funcions.
      const far = wide ? 12.6 : 8.6 / (VIEW * aspect);
      const travel = smoothstep(p, 0.05, 0.36);
      const pan = 1 - smoothstep(p, 0.04, 0.24);
      const calm = 1 - smoothstep(p, 0.2, 0.36) * 0.75;
      camera.position.set(
        lerp(0.2, 0, travel) + (wide ? -VIEW * far * aspect * 0.17 : 0) * pan + eased.x * 0.5 * calm,
        lerp(0.12, 0, travel) - VIEW * far * (wide ? 0.13 : 0.17) * pan - eased.y * 0.35 * calm,
        lerp(far, WALL_Z + WALL_DISTANCE, travel),
      );
      camera.rotation.set(0, 0, 0);

      const settle = smoothstep(p, 0.04, 0.26);
      const breathe = (1 - settle) * 0.16;
      if (p < 0.5) {
        symbol.position.set(0, 0, 0);
        symbol.scale.setScalar(1);
        symbol.rotation.set(
          lerp(-0.18 + eased.y * 0.25 + Math.sin(time * 0.4) * 0.06, 0, settle),
          lerp(-0.42 + eased.x * 0.45 + Math.sin(time * 0.31) * 0.12, 0, settle),
          0,
        );
        upper.position.set(0, 0, Math.sin(time * 0.6) * breathe);
        lower.position.set(0, 0, -Math.sin(time * 0.6) * breathe + (1 - settle) * 0.35);
      } else {
        upper.material.color.copy(ink);
        // Els dos arcs tornen i es tanquen al voltant de les quatre peces.
        const open = 1 - smoothstep(p, 0.68, 0.87);
        symbol.position.copy(home);
        symbol.scale.setScalar(homeScale);
        symbol.rotation.set(eased.y * 0.1, eased.x * 0.16, 0);
        upper.position.set(0, 13 * open, 0); // per dalt, lluny del logotip
        lower.position.set(14 * open, -5 * open, 0);
      }
    }
    renderer.render(scene, camera);
  };

  return { render, pointer, get progress() { return eased.story; } };
}
