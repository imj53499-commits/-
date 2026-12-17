// 블록월드: 마크처럼 블록을 부수고 놓는 1인칭 게임. three.js 같은 라이브러리 없이 WebGL 로 직접 그린다
// (학교 크롬북에서도 가볍게 돌도록). 끝없이 이어지는 맵, 야생(체력·배고픔·제작·몹)과 창작 모드, 낮과 밤.
// 월드는 이 브라우저에 저장된다.
import { COVER_SHORTCUT_KEY, DEFAULT_COVER_SHORTCUT, loadShortcut, loadJump, matchesShortcut } from '/shortcuts.js';

// ---------- 블록과 아이템 ----------

const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, LOG = 4, LEAVES = 5, SAND = 6, PLANK = 7, GLASS = 8, BRICK = 9, COBBLE = 10,
  BEDROCK = 11, WATER = 12, COAL_ORE = 13;
const STICK = 100, WOOD_PICK = 101, STONE_PICK = 102, WOOD_SWORD = 103, STONE_SWORD = 104, MEAT = 105, APPLE = 106, COAL = 107;

// tex: [윗면, 옆면, 아랫면] 그림 번호. hard: 맨손으로 부수는 데 걸리는 초. pick: 곡괭이가 있어야 나오는 블록
const BLOCKS = {
  [GRASS]: { tex: [0, 1, 2], name: '잔디', hard: 0.75, drop: DIRT },
  [DIRT]: { tex: [2, 2, 2], name: '흙', hard: 0.7 },
  [STONE]: { tex: [3, 3, 3], name: '돌', hard: 7.5, pick: true, drop: COBBLE },
  [LOG]: { tex: [5, 4, 5], name: '나무', hard: 3 },
  [LEAVES]: { tex: [6, 6, 6], name: '나뭇잎', hard: 0.35, clear: true, drop: null },
  [SAND]: { tex: [7, 7, 7], name: '모래', hard: 0.7 },
  [PLANK]: { tex: [8, 8, 8], name: '판자', hard: 2.5 },
  [GLASS]: { tex: [9, 9, 9], name: '유리', hard: 0.5, clear: true, drop: null },
  [BRICK]: { tex: [10, 10, 10], name: '벽돌', hard: 8, pick: true },
  [COBBLE]: { tex: [11, 11, 11], name: '조약돌', hard: 8, pick: true },
  [BEDROCK]: { tex: [12, 12, 12], name: '기반암', hard: Infinity },
  [WATER]: { tex: [13, 13, 13], name: '물', liquid: true },
  [COAL_ORE]: { tex: [14, 14, 14], name: '석탄 광석', hard: 8, pick: true, drop: COAL }
};
// icon: 그림 번호, food: 배고픔 회복, dmg: 공격력, pick: 곡괭이 단계(1 나무, 2 돌)
const ITEMS = {
  [STICK]: { name: '막대기', icon: 15 },
  [WOOD_PICK]: { name: '나무 곡괭이', icon: 16, pick: 1, tool: true },
  [STONE_PICK]: { name: '돌 곡괭이', icon: 17, pick: 2, tool: true },
  [WOOD_SWORD]: { name: '나무 검', icon: 18, dmg: 4, tool: true },
  [STONE_SWORD]: { name: '돌 검', icon: 19, dmg: 5, tool: true },
  [MEAT]: { name: '고기', icon: 20, food: 6 },
  [APPLE]: { name: '사과', icon: 21, food: 4 },
  [COAL]: { name: '석탄', icon: 22 }
};
const isBlock = (id) => id > 0 && id < 100;
const itemName = (id) => (isBlock(id) ? BLOCKS[id].name : ITEMS[id]?.name || '?');
const itemIcon = (id) => (isBlock(id) ? BLOCKS[id].tex[1] : ITEMS[id].icon);
const maxStack = (id) => (ITEMS[id]?.tool ? 1 : 64);

const RECIPES = [
  { out: [PLANK, 4], need: [[LOG, 1]] },
  { out: [STICK, 4], need: [[PLANK, 2]] },
  { out: [WOOD_PICK, 1], need: [[PLANK, 3], [STICK, 2]] },
  { out: [WOOD_SWORD, 1], need: [[PLANK, 2], [STICK, 1]] },
  { out: [STONE_PICK, 1], need: [[COBBLE, 3], [STICK, 2]] },
  { out: [STONE_SWORD, 1], need: [[COBBLE, 2], [STICK, 1]] },
  { out: [GLASS, 2], need: [[SAND, 2], [COAL, 1]] },
  { out: [BRICK, 2], need: [[DIRT, 2], [COAL, 1]] }
];
const CREATIVE_PALETTE = [GRASS, DIRT, STONE, COBBLE, LOG, PLANK, LEAVES, GLASS, BRICK, SAND, COAL_ORE, BEDROCK,
  WOOD_PICK, STONE_PICK, WOOD_SWORD, STONE_SWORD, MEAT, APPLE, STICK, COAL];

// ---------- 그림 (16x16 픽셀 그림을 코드로 만들어 한 장에 모은다) ----------

const TILE = 16, ATLAS_COLS = 8, ATLAS_ROWS = 4;

function makeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = TILE * ATLAS_COLS;
  canvas.height = TILE * ATLAS_ROWS;
  const ctx = canvas.getContext('2d');
  let s = 7;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const px = (t, x, y, rgb, a = 255) => {
    ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a / 255})`;
    ctx.fillRect((t % ATLAS_COLS) * TILE + x, Math.floor(t / ATLAS_COLS) * TILE + y, 1, 1);
  };
  const vary = (rgb, amount) => { const d = (rand() - 0.5) * amount; return rgb.map((c) => Math.max(0, Math.min(255, Math.round(c + d)))); };
  const each = (fn) => { for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) fn(x, y); };
  const fill = (t, base, amount) => each((x, y) => px(t, x, y, vary(base, amount)));

  fill(0, [96, 160, 56], 40);
  fill(2, [134, 96, 67], 36);
  each((x, y) => px(1, x, y, y < 3 + ((x * 7 + 3) % 3) ? vary([96, 160, 56], 40) : vary([134, 96, 67], 36)));
  fill(3, [125, 125, 125], 30);
  each((x, y) => px(4, x, y, vary(x % 4 === 0 ? [80, 58, 32] : [107, 80, 46], 18)));
  each((x, y) => {
    const r = Math.hypot(x - 7.5, y - 7.5);
    px(5, x, y, x === 0 || y === 0 || x === 15 || y === 15 ? vary([107, 80, 46], 18) : vary(Math.floor(r) % 2 ? [176, 140, 88] : [150, 116, 70], 14));
  });
  each((x, y) => px(6, x, y, vary([58, 130, 40], 50), rand() < 0.18 ? 0 : 255));
  fill(7, [219, 207, 158], 22);
  each((x, y) => px(8, x, y, vary(y % 4 === 3 ? [120, 90, 52] : [168, 132, 80], 16)));
  each((x, y) => {
    const edge = x === 0 || y === 0 || x === 15 || y === 15, glint = (x === y + 3 || x === y + 4) && x > 4 && x < 12;
    px(9, x, y, edge ? [210, 230, 235] : [230, 245, 250], edge ? 255 : glint ? 200 : 0);
  });
  each((x, y) => {
    const row = Math.floor(y / 4), mortar = y % 4 === 3 || (x + (row % 2) * 4) % 8 === 7;
    px(10, x, y, mortar ? vary([200, 196, 186], 10) : vary([150, 70, 52], 24));
  });
  each((x, y) => {
    const n = Math.sin(x * 1.7 + y * 0.9) + Math.sin(x * 0.6 - y * 1.9);
    px(11, x, y, vary(n > 0.6 ? [150, 150, 150] : n < -0.8 ? [80, 80, 80] : [115, 115, 115], 24));
  });
  each((x, y) => px(12, x, y, vary(rand() < 0.5 ? [40, 40, 40] : [90, 90, 90], 30)));
  each((x, y) => px(13, x, y, vary([48, 96, 200], 20), 170));
  each((x, y) => px(14, x, y, rand() < 0.16 ? vary([30, 30, 30], 10) : vary([125, 125, 125], 30)));
  // 아이템 그림 (투명 바탕)
  const line = (t, pts, rgb) => pts.forEach(([x, y]) => px(t, x, y, rgb));
  const diag = (from, to) => { const p = []; for (let i = from; i <= to; i++) p.push([i, 15 - i]); return p; };
  line(15, diag(3, 12), [120, 86, 48]);
  const pick = (t, head) => {
    line(t, diag(3, 11), [120, 86, 48]);
    line(t, [[4, 2], [5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 3], [12, 4], [13, 5], [13, 6], [13, 7], [3, 3], [2, 4], [2, 5]], head);
  };
  pick(16, [168, 132, 80]);
  pick(17, [130, 130, 130]);
  const sword = (t, blade) => {
    line(t, [[2, 13], [3, 12], [4, 11]], [120, 86, 48]);
    line(t, [[3, 10], [5, 12], [4, 9], [6, 11]], [90, 70, 40]);
    for (let i = 5; i <= 13; i++) line(t, [[i, 15 - i], [i + 1, 15 - i]], blade);
  };
  sword(18, [168, 132, 80]);
  sword(19, [150, 150, 150]);
  each((x, y) => { if (Math.hypot(x - 7.5, y - 8) < 6) px(20, x, y, Math.hypot(x - 9, y - 7) < 2 ? [240, 220, 220] : vary([220, 90, 90], 30)); });
  each((x, y) => { if (Math.hypot(x - 7.5, y - 9) < 5.5) px(21, x, y, vary([200, 30, 30], 30)); });
  line(21, [[8, 2], [8, 3], [9, 2]], [80, 60, 30]);
  each((x, y) => { if (Math.abs(x - 7.5) + Math.abs(y - 8) < 7) px(22, x, y, vary([35, 35, 35], 20)); });
  return canvas;
}

// ---------- 월드 (16x16 조각을 필요할 때 만들고, 멀어지면 버린다) ----------

const CS = 16, SY = 64, SEA = 18;
const RENDER = 4; // 내 주변 몇 조각까지 그리는지 (9x9 조각)
let seed = 1;
let mode = 'survival'; // 'survival' | 'creative'
const chunks = new Map(); // "cx,cz" → { cx, cz, blocks, buf, count, wbuf, wcount, dirty }
let edits = new Map(); // "cx,cz" → Map(조각 안 번호 → id). 처음 지형에서 바뀐 블록만

const ckey = (cx, cz) => `${cx},${cz}`;
const lidx = (x, y, z) => (y * CS + z) * CS + x;

function get(x, y, z) {
  if (y < 0) return BEDROCK;
  if (y >= SY) return AIR;
  const c = chunks.get(ckey(Math.floor(x / CS), Math.floor(z / CS)));
  if (!c) return AIR;
  return c.blocks[lidx(x - c.cx * CS, y, z - c.cz * CS)];
}
const solid = (id) => id !== AIR && !BLOCKS[id]?.liquid;
const seeThrough = (id) => id === AIR || !!BLOCKS[id]?.clear || !!BLOCKS[id]?.liquid;

function hash2(x, z, k = 0) {
  let h = (x * 374761393 + z * 668265263 + (seed + k * 1013) * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise2(x, z, k = 0) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, sm = (t) => t * t * (3 - 2 * t);
  const a = hash2(xi, zi, k), b = hash2(xi + 1, zi, k), c = hash2(xi, zi + 1, k), d = hash2(xi + 1, zi + 1, k);
  return a + (b - a) * sm(xf) + (c - a) * sm(zf) + (a - b - c + d) * sm(xf) * sm(zf);
}
function heightAt(x, z) {
  const base = noise2(x / 64, z / 64, 1) * 0.55 + noise2(x / 24, z / 24, 2) * 0.3 + noise2(x / 8, z / 8, 3) * 0.15;
  const hills = Math.max(0, noise2(x / 90, z / 90, 4) - 0.55) * 60; // 군데군데 높은 산
  return Math.floor(10 + base * 20 + hills);
}
const treeAt = (x, z) => hash2(x * 3 + 11, z * 5 + 7, 5) < 0.012;

function generateChunk(cx, cz) {
  const blocks = new Uint8Array(CS * SY * CS);
  const set = (lx, y, lz, id) => { if (lx >= 0 && lz >= 0 && lx < CS && lz < CS && y >= 0 && y < SY) blocks[lidx(lx, y, lz)] = id; };
  for (let lx = 0; lx < CS; lx++) for (let lz = 0; lz < CS; lz++) {
    const x = cx * CS + lx, z = cz * CS + lz, h = Math.min(heightAt(x, z), SY - 8);
    const beach = h <= SEA + 1;
    for (let y = 0; y <= h; y++) {
      let id = STONE;
      if (y === 0) id = BEDROCK;
      else if (y === h) id = beach ? SAND : GRASS;
      else if (y > h - 3) id = beach ? SAND : DIRT;
      else if (hash2(x * 7 + y, z * 13 - y, 6) < 0.012) id = COAL_ORE;
      blocks[lidx(lx, y, lz)] = id;
    }
    for (let y = h + 1; y <= SEA; y++) blocks[lidx(lx, y, lz)] = WATER;
  }
  // 나무: 옆 조각에 걸치는 나무도 보이게 2칸 바깥까지 살핀다
  for (let lx = -2; lx < CS + 2; lx++) for (let lz = -2; lz < CS + 2; lz++) {
    const x = cx * CS + lx, z = cz * CS + lz;
    if (!treeAt(x, z)) continue;
    const h = heightAt(x, z);
    if (h <= SEA + 1 || h > SY - 12) continue;
    const trunk = 4 + Math.floor(hash2(x, z * 2, 7) * 2), top = h + trunk;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -1; dy <= 2; dy++) {
      if (Math.abs(dx) + Math.abs(dz) + Math.max(0, dy) > 3 || (dx === 0 && dz === 0 && dy < 1)) continue;
      const lxx = lx + dx, lzz = lz + dz;
      if (lxx >= 0 && lzz >= 0 && lxx < CS && lzz < CS && blocks[lidx(lxx, top + dy, lzz)] === AIR) set(lxx, top + dy, lzz, LEAVES);
    }
    for (let y = 1; y <= trunk; y++) set(lx, h + y, lz, LOG);
  }
  const mine = edits.get(ckey(cx, cz));
  if (mine) for (const [i, id] of mine) blocks[i] = id;
  return blocks;
}

function ensureChunk(cx, cz) {
  const key = ckey(cx, cz);
  if (chunks.has(key)) return chunks.get(key);
  const c = { cx, cz, blocks: generateChunk(cx, cz), buf: null, count: 0, wbuf: null, wcount: 0, dirty: true };
  chunks.set(key, c);
  // 옆 조각의 경계 면을 다시 정리
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = chunks.get(ckey(cx + dx, cz + dz)); if (n) n.dirty = true; }
  return c;
}

// 내가 블록을 바꾸면 같이 하는 사람에게도 알린다 (방장은 모두에게, 손님은 방장에게)
const onLocalEdit = (x, y, z, id) => { if (net.role) net.broadcast({ t: 'e', x, y, z, id }); };

function setBlock(x, y, z, id, remote = false) {
  if (y < 1 || y >= SY) return;
  const cx = Math.floor(x / CS), cz = Math.floor(z / CS), c = ensureChunk(cx, cz), key = ckey(cx, cz);
  const lx = x - cx * CS, lz = z - cz * CS, i = lidx(lx, y, lz);
  c.blocks[i] = id;
  if (!edits.has(key)) edits.set(key, new Map());
  edits.get(key).set(i, id);
  c.dirty = true;
  const mark = (dx, dz) => { const n = chunks.get(ckey(cx + dx, cz + dz)); if (n) n.dirty = true; };
  if (lx === 0) mark(-1, 0);
  if (lx === CS - 1) mark(1, 0);
  if (lz === 0) mark(0, -1);
  if (lz === CS - 1) mark(0, 1);
  save();
  if (!remote) onLocalEdit?.(x, y, z, id);
}

// ---------- 저장 ----------

const SAVE_KEY = 'blocksWorld2';
let saveTimer = null;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 1500); }
function saveNow() {
  if (!started || net.role === 'guest') return; // 남의 방에서는 내 월드에 저장하지 않는다
  try {
    const e = {};
    for (const [k, m] of edits) e[k] = [...m];
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      v: 2, seed, mode, edits: e, time: dayTime, inv: inventory, sel: selected,
      player: { x: player.x, y: player.y, z: player.z, yaw, pitch, fly: player.fly, hp: player.hp, food: player.food }
    }));
  } catch {}
}
function loadSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (d?.v === 2 && Number.isInteger(d.seed)) return d;
  } catch {}
  return null;
}

// ---------- WebGL ----------

const canvas = document.getElementById('game');
const gl = canvas.getContext('webgl', { antialias: false, alpha: false });

function program(vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  return p;
}

const FOG_FS = `
  uniform vec3 uSky; uniform float uFog; uniform float uLight;
  vec3 fogged(vec3 rgb, float dist) { float f = clamp((dist - uFog * 0.5) / (uFog * 0.5), 0.0, 1.0); return mix(rgb * uLight, uSky, f); }`;
const blockProgram = program(`
  attribute vec3 aPos; attribute vec2 aUv; attribute float aShade;
  uniform mat4 uMvp; uniform vec3 uEye;
  varying vec2 vUv; varying float vShade; varying float vDist;
  void main() { vUv = aUv; vShade = aShade; vDist = distance(aPos, uEye); gl_Position = uMvp * vec4(aPos, 1.0); }`, `
  precision mediump float; uniform sampler2D uTex; uniform float uAlpha; ${FOG_FS}
  varying vec2 vUv; varying float vShade; varying float vDist;
  void main() {
    vec4 c = texture2D(uTex, vUv);
    if (c.a < 0.3) discard;
    gl_FragColor = vec4(fogged(c.rgb * vShade, vDist), uAlpha);
  }`);
const colorProgram = program(`
  attribute vec3 aPos; attribute vec3 aColor;
  uniform mat4 uMvp; uniform vec3 uEye; varying vec3 vColor; varying float vDist;
  void main() { vColor = aColor; vDist = distance(aPos, uEye); gl_Position = uMvp * vec4(aPos, 1.0); }`, `
  precision mediump float; ${FOG_FS} varying vec3 vColor; varying float vDist;
  void main() { gl_FragColor = vec4(fogged(vColor, vDist), 1.0); }`);
const lineProgram = program(`
  attribute vec3 aPos; uniform mat4 uMvp; void main() { gl_Position = uMvp * vec4(aPos, 1.0); }`, `
  precision mediump float; uniform vec4 uColor; void main() { gl_FragColor = uColor; }`);

const U = (p, n) => gl.getUniformLocation(p, n);
const A = (p, n) => gl.getAttribLocation(p, n);

const atlas = makeAtlas();
const texture = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, texture);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

const FACES = [
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1.0, side: 0 },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.5, side: 2 },
  { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], shade: 0.8, side: 1 },
  { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], shade: 0.8, side: 1 },
  { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], shade: 0.65, side: 1 },
  { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], shade: 0.65, side: 1 }
];
const UV = [[0, 1], [1, 1], [1, 0], [0, 0]];

function buildChunk(c) {
  const solidData = [], waterData = [];
  const eps = 0.001, x0 = c.cx * CS, z0 = c.cz * CS;
  for (let lx = 0; lx < CS; lx++) for (let lz = 0; lz < CS; lz++) for (let y = 0; y < SY; y++) {
    const id = c.blocks[lidx(lx, y, lz)];
    if (id === AIR) continue;
    const x = x0 + lx, z = z0 + lz, water = id === WATER;
    for (const f of FACES) {
      const nx = lx + f.n[0], ny = y + f.n[1], nz = lz + f.n[2];
      const nb = nx >= 0 && nz >= 0 && nx < CS && nz < CS ? (ny < 0 ? BEDROCK : ny >= SY ? AIR : c.blocks[lidx(nx, ny, nz)]) : get(x + f.n[0], y + f.n[1], z + f.n[2]);
      if (water) { if (nb !== AIR && !(BLOCKS[nb]?.clear)) continue; }
      else if (!seeThrough(nb) || (nb === id && BLOCKS[id].clear)) continue;
      const t = BLOCKS[id].tex[f.side];
      const u0 = (t % ATLAS_COLS) / ATLAS_COLS, v0 = Math.floor(t / ATLAS_COLS) / ATLAS_ROWS;
      const out = water ? waterData : solidData;
      const top = water && get(x, y + 1, z) !== WATER ? -0.12 : 0; // 물 윗면은 조금 낮게
      for (const k of [0, 1, 2, 0, 2, 3]) {
        out.push(x + f.v[k][0], y + f.v[k][1] + (f.v[k][1] === 1 ? top : 0), z + f.v[k][2],
          u0 + (eps + UV[k][0] * (1 - 2 * eps)) / ATLAS_COLS, v0 + (eps + UV[k][1] * (1 - 2 * eps)) / ATLAS_ROWS, f.shade);
      }
    }
  }
  if (!c.buf) { c.buf = gl.createBuffer(); c.wbuf = gl.createBuffer(); }
  gl.bindBuffer(gl.ARRAY_BUFFER, c.buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(solidData), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, c.wbuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(waterData), gl.STATIC_DRAW);
  c.count = solidData.length / 6;
  c.wcount = waterData.length / 6;
  c.dirty = false;
}

function dropChunk(key) {
  const c = chunks.get(key);
  if (c?.buf) { gl.deleteBuffer(c.buf); gl.deleteBuffer(c.wbuf); }
  chunks.delete(key);
}

// 행렬 (열 우선 4x4)
function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}
function multiply(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function viewMatrix(eye, yawA, pitchA) {
  const cp = Math.cos(pitchA), sp = Math.sin(pitchA), cy = Math.cos(yawA), sy = Math.sin(yawA);
  const f = [sy * cp, sp, -cy * cp], s = [cy, 0, sy];
  const u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
  const dot = (a) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
  return [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s), -dot(u), dot(f), 1];
}

// ---------- 플레이어 ----------

const player = { x: 0.5, y: 40, z: 0.5, vx: 0, vy: 0, vz: 0, onGround: false, fly: false, hp: 20, food: 20, fallStart: null, inWater: false };
const W = 0.3, H = 1.8, EYE = 1.62;
let yaw = 0, pitch = -0.2;
const keys = new Set();
let selected = 0;
let inventory = new Array(36).fill(null); // 0~8 이 아래 줄
let started = false;
let dead = false;
let hurtFlash = 0;
let foodTimer = 0, regenTimer = 0, starveTimer = 0;

const survival = () => mode === 'survival';

function columnTop(x, z) {
  for (let y = SY - 1; y > 0; y--) if (solid(get(x, y, z)) || get(x, y, z) === WATER) return { y, id: get(x, y, z) };
  return { y: 0, id: AIR };
}

// 물이 아닌 땅을 찾아 그 위에 선다
function findSpawn() {
  for (let r = 0; r < 200; r += 4) for (let a = 0; a < 8; a++) {
    const x = Math.round(Math.cos(a * Math.PI / 4) * r), z = Math.round(Math.sin(a * Math.PI / 4) * r);
    const h = heightAt(x, z);
    if (h > SEA + 1 && !treeAt(x, z)) return { x: x + 0.5, z: z + 0.5, h };
  }
  return { x: 0.5, z: 0.5, h: 40 };
}

function loadAround(x, z) {
  for (let cx = Math.floor(x / CS) - 1; cx <= Math.floor(x / CS) + 1; cx++) for (let cz = Math.floor(z / CS) - 1; cz <= Math.floor(z / CS) + 1; cz++) ensureChunk(cx, cz);
}

function respawn() {
  const sp = findSpawn();
  loadAround(sp.x, sp.z);
  const top = columnTop(Math.floor(sp.x), Math.floor(sp.z));
  Object.assign(player, { x: sp.x, y: top.y + 1, z: sp.z, vx: 0, vy: 0, vz: 0, hp: 20, food: 20, fallStart: null });
}

function boxHitsBlock(px, py, pz, w, h) {
  for (let x = Math.floor(px - w); x <= Math.floor(px + w); x++)
    for (let y = Math.floor(py); y <= Math.floor(py + h - 0.001); y++)
      for (let z = Math.floor(pz - w); z <= Math.floor(pz + w); z++)
        if (solid(get(x, y, z)) || !chunks.has(ckey(Math.floor(x / CS), Math.floor(z / CS)))) return true;
  return false;
}

// 축마다 따로 움직여서 벽에 미끄러지듯 막히게
function moveBox(e, dt, w, h) {
  const step = (axis, amount) => {
    const next = { x: e.x, y: e.y, z: e.z };
    next[axis] += amount;
    if (!boxHitsBlock(next.x, next.y, next.z, w, h)) { e[axis] = next[axis]; return false; }
    return true;
  };
  const hitX = step('x', e.vx * dt), hitZ = step('z', e.vz * dt);
  const hitY = step('y', e.vy * dt);
  const landed = hitY && e.vy < 0;
  if (hitY) { if (e.vy < 0) e.y = Math.floor(e.y + 0.001); e.vy = 0; }
  return { landed, hitWall: hitX || hitZ };
}

function damage(n, cause) {
  if (!survival() || dead || n <= 0) return;
  player.hp = Math.max(0, player.hp - n);
  hurtFlash = 1;
  if (player.hp <= 0) die(cause);
  drawStats();
}

function die(cause) {
  dead = true;
  mouseDown = false;
  document.exitPointerLock?.();
  inventory = new Array(36).fill(null); // 죽으면 가진 걸 잃는다
  document.getElementById('deathCause').textContent = cause;
  document.getElementById('death').hidden = false;
  overlay.hidden = true;
  drawHotbar();
}

function physics(dt) {
  player.inWater = get(Math.floor(player.x), Math.floor(player.y + 0.2), Math.floor(player.z)) === WATER;
  const shift = keys.has('ShiftLeft') || keys.has('ShiftRight');
  let fx = 0, fz = 0;
  if (keys.has('KeyW')) { fx += Math.sin(yaw); fz -= Math.cos(yaw); }
  if (keys.has('KeyS')) { fx -= Math.sin(yaw); fz += Math.cos(yaw); }
  if (keys.has('KeyD')) { fx += Math.cos(yaw); fz += Math.sin(yaw); }
  if (keys.has('KeyA')) { fx -= Math.cos(yaw); fz -= Math.sin(yaw); }
  const moving = fx !== 0 || fz !== 0;
  const sprint = shift && !player.fly && moving;
  const speed = player.fly ? 10 : player.inWater ? 2.6 : sprint ? 6.2 : 4.3;
  const len = Math.hypot(fx, fz) || 1;
  player.vx = (fx / len) * speed;
  player.vz = (fz / len) * speed;
  if (player.fly) player.vy = keys.has('Space') ? 8 : shift ? -8 : 0;
  else if (player.inWater) player.vy = keys.has('Space') ? 3.5 : Math.max(player.vy - 10 * dt, -2.5);
  else {
    player.vy = Math.max(player.vy - 28 * dt, -40);
    if (keys.has('Space') && player.onGround) player.vy = 8.6;
  }
  const wasOnGround = player.onGround;
  const { landed } = moveBox(player, dt, W, H);
  // 떨어진 높이만큼 다침 (3칸까지는 괜찮음)
  if (player.fly || player.inWater) player.fallStart = null;
  else if (!wasOnGround && player.vy < 0 && player.fallStart === null) player.fallStart = player.y;
  if (landed && player.fallStart !== null) {
    const dist = player.fallStart - player.y;
    if (dist > 3.5) damage(Math.floor(dist - 3), '높은 곳에서 떨어졌어요');
    player.fallStart = null;
  }
  player.onGround = landed;
  if (player.y < -20) { damage(100, '세상 밖으로 떨어졌어요'); if (!survival()) respawn(); }

  // 배고픔: 시간이 지나면 줄고(달리면 더 빨리), 꽉 차 있으면 체력이 차고, 0 이면 체력이 준다
  if (survival()) {
    foodTimer += dt * (sprint ? 3 : 1);
    if (foodTimer > 30) { foodTimer = 0; player.food = Math.max(0, player.food - 1); drawStats(); }
    if (player.food >= 18 && player.hp < 20) { regenTimer += dt; if (regenTimer > 3) { regenTimer = 0; player.hp++; drawStats(); } }
    if (player.food === 0) { starveTimer += dt; if (starveTimer > 4) { starveTimer = 0; damage(1, '배가 고파서 쓰러졌어요'); } }
  }
}

// ---------- 인벤토리 ----------

function addItem(id, n = 1) {
  if (!survival()) return true;
  for (let pass = 0; pass < 2 && n > 0; pass++) {
    for (let i = 0; i < inventory.length && n > 0; i++) {
      const s = inventory[i];
      if (pass === 0 && s && s.id === id && s.count < maxStack(id)) { const k = Math.min(n, maxStack(id) - s.count); s.count += k; n -= k; }
      if (pass === 1 && !s) { const k = Math.min(n, maxStack(id)); inventory[i] = { id, count: k }; n -= k; }
    }
  }
  drawHotbar();
  return n === 0;
}
function countItem(id) { return inventory.reduce((sum, s) => sum + (s?.id === id ? s.count : 0), 0); }
function takeItem(id, n) {
  for (let i = 0; i < inventory.length && n > 0; i++) {
    const s = inventory[i];
    if (s?.id !== id) continue;
    const k = Math.min(n, s.count);
    s.count -= k;
    n -= k;
    if (s.count === 0) inventory[i] = null;
  }
  drawHotbar();
}
const held = () => inventory[selected];

// ---------- 보고 있는 것 찾기 ----------

function lookDir() { return [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]; }

function raycast(maxDist = 5) {
  const ox = player.x, oy = player.y + EYE, oz = player.z, [dx, dy, dz] = lookDir();
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz);
  const tdx = Math.abs(1 / dx), tdy = Math.abs(1 / dy), tdz = Math.abs(1 / dz);
  let tx = (sx > 0 ? x + 1 - ox : ox - x) * tdx, ty = (sy > 0 ? y + 1 - oy : oy - y) * tdy, tz = (sz > 0 ? z + 1 - oz : oz - z) * tdz;
  let normal = [0, 0, 0], t = 0;
  while (t <= maxDist) {
    if (solid(get(x, y, z))) return { x, y, z, normal, t };
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; normal = [-sx, 0, 0]; }
    else if (ty < tz) { y += sy; t = ty; ty += tdy; normal = [0, -sy, 0]; }
    else { z += sz; t = tz; tz += tdz; normal = [0, 0, -sz]; }
  }
  return null;
}

function rayBox(o, d, min, max) {
  let tmin = 0, tmax = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < min[i] || o[i] > max[i]) return null; continue; }
    let t1 = (min[i] - o[i]) / d[i], t2 = (max[i] - o[i]) / d[i];
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  return tmin;
}

function targetMob(maxDist = 3.5) {
  const o = [player.x, player.y + EYE, player.z], d = lookDir();
  let best = null;
  for (const m of mobs) {
    const t = rayBox(o, d, [m.x - m.w, m.y, m.z - m.w], [m.x + m.w, m.y + m.h, m.z + m.w]);
    if (t !== null && t <= maxDist && (!best || t < best.t)) best = { mob: m, t };
  }
  return best;
}

// ---------- 부수기·놓기·때리기·먹기 ----------

let breaking = null; // { x, y, z, progress }
let mouseDown = false;
let attackCooldown = 0;

function breakTime(id) {
  const b = BLOCKS[id];
  if (!survival()) return 0;
  if (b.hard === Infinity) return Infinity;
  const tool = ITEMS[held()?.id]?.pick || 0;
  if (b.pick) return tool === 2 ? b.hard * 0.08 : tool === 1 ? b.hard * 0.15 : b.hard;
  return b.hard;
}

function finishBreak(x, y, z) {
  const id = get(x, y, z);
  const b = BLOCKS[id];
  setBlock(x, y, z, AIR);
  if (!survival()) return;
  if (b.pick && !ITEMS[held()?.id]?.pick) return; // 곡괭이 없이 부순 돌은 아무것도 안 나온다
  const drop = b.drop === undefined ? id : b.drop;
  if (drop) addItem(drop);
  if (id === LEAVES && Math.random() < 0.08) addItem(APPLE);
}

function attack() {
  if (attackCooldown > 0) return false;
  const hit = targetMob();
  const block = raycast();
  if (!hit || (block && block.t < hit.t)) return false;
  attackCooldown = 0.45;
  const [dx, , dz] = lookDir();
  const dmg = survival() ? ITEMS[held()?.id]?.dmg || 1 : 100;
  if (net.role === 'guest') net.send({ t: 'a', id: hit.mob.id, dmg, dx, dz }); // 몹은 방장 컴퓨터에서 움직인다
  else hitMob(hit.mob, dmg, dx, dz, null);
  return true;
}

function hitMob(m, dmg, dx, dz, byPeer) {
  m.hp -= dmg;
  m.hurt = 0.3;
  m.vx += dx * 6;
  m.vz += dz * 6;
  m.vy = 5;
  if (m.hp <= 0) killMob(m, byPeer);
}

function use() {
  const item = held();
  // 먹기
  if (item && ITEMS[item.id]?.food) {
    if (survival() && player.food >= 20) return;
    player.food = Math.min(20, player.food + ITEMS[item.id].food);
    player.hp = Math.min(20, player.hp + 2);
    if (survival()) takeItem(item.id, 1);
    drawStats();
    return;
  }
  // 놓기
  const hit = raycast();
  if (!hit || !item || !isBlock(item.id)) return;
  const x = hit.x + hit.normal[0], y = hit.y + hit.normal[1], z = hit.z + hit.normal[2];
  const here = get(x, y, z);
  if (here !== AIR && here !== WATER) return;
  const overlaps = (bx, by, bz, w, h) => x + 1 > bx - w && x < bx + w && y + 1 > by && y < by + h && z + 1 > bz - w && z < bz + w;
  if (overlaps(player.x, player.y, player.z, W, H) || mobs.some((m) => overlaps(m.x, m.y, m.z, m.w, m.h))) return;
  setBlock(x, y, z, item.id);
  if (survival()) takeItem(item.id, 1);
}

function updateBreaking(dt) {
  attackCooldown = Math.max(0, attackCooldown - dt);
  if (!mouseDown || dead) { breaking = null; return; }
  if (!breaking && attack()) { if (!survival()) mouseDown = false; return; }
  const hit = raycast();
  if (!hit) { breaking = null; return; }
  if (!breaking || breaking.x !== hit.x || breaking.y !== hit.y || breaking.z !== hit.z) breaking = { x: hit.x, y: hit.y, z: hit.z, progress: 0 };
  const t = breakTime(get(hit.x, hit.y, hit.z));
  if (t === Infinity) return;
  breaking.progress += t ? dt / t : 1;
  if (breaking.progress >= 1) {
    finishBreak(hit.x, hit.y, hit.z);
    breaking = null;
    if (!survival()) mouseDown = false; // 창작에서는 한 번 누르면 한 칸
  }
}

// ---------- 몹 ----------

const mobs = [];
const MOB_TYPES = {
  pig: { hp: 10, speed: 1.3, w: 0.45, h: 0.9, color: [0.95, 0.65, 0.68] },
  zombie: { hp: 20, speed: 2.3, w: 0.3, h: 1.8, color: [0.25, 0.55, 0.3] }
};
let spawnTimer = 0;
let mobSeq = 0;

function spawnMob(type, x, z) {
  const top = columnTop(Math.floor(x), Math.floor(z));
  if (top.id === WATER || top.y < 1) return null;
  const t = MOB_TYPES[type];
  const m = { id: ++mobSeq, type, x: Math.floor(x) + 0.5, y: top.y + 1, z: Math.floor(z) + 0.5, vx: 0, vy: 0, vz: 0, hp: t.hp, w: t.w, h: t.h,
    dir: Math.random() * Math.PI * 2, think: 0, walking: false, hurt: 0, hitCooldown: 0, onGround: false };
  mobs.push(m);
  return m;
}

function killMob(m, byPeer) {
  mobs.splice(mobs.indexOf(m), 1);
  if (m.type !== 'pig') return;
  const n = 1 + Math.floor(Math.random() * 2);
  if (byPeer) net.sendTo(byPeer, { t: 'g', item: MEAT, n }); // 잡은 사람에게 고기
  else addItem(MEAT, n);
}

// 몹 입장에서 가장 가까운 사람 (나 또는 같이 하는 친구)
function nearestPlayer(m) {
  let best = { x: player.x, y: player.y, z: player.z, peer: null, alive: !dead };
  let bd = Math.hypot(player.x - m.x, player.z - m.z);
  for (const [id, o] of others) {
    const d = Math.hypot(o.x - m.x, o.z - m.z);
    if (d < bd && net.peers.has(id)) { bd = d; best = { x: o.x, y: o.y, z: o.z, peer: id, alive: true }; }
  }
  return best;
}

function updateMobs(dt) {
  if (net.role === 'guest') { for (const m of mobs) m.hurt = Math.max(0, m.hurt - dt); return; }
  const night = dayLight() < 0.45;
  // 낳기: 낮에는 돼지, 밤에는 (야생에서) 좀비가 주변에 생긴다
  spawnTimer += dt;
  if (spawnTimer > 2) {
    spawnTimer = 0;
    const a = Math.random() * Math.PI * 2, r = 18 + Math.random() * 14;
    const x = player.x + Math.cos(a) * r, z = player.z + Math.sin(a) * r;
    if (chunks.has(ckey(Math.floor(x / CS), Math.floor(z / CS)))) {
      const pigs = mobs.filter((m) => m.type === 'pig').length, zombies = mobs.length - pigs;
      if (night && survival() && zombies < 6) spawnMob('zombie', x, z);
      else if (!night && pigs < 6 && columnTop(Math.floor(x), Math.floor(z)).id === GRASS) spawnMob('pig', x, z);
    }
  }
  for (const m of [...mobs]) {
    const t = MOB_TYPES[m.type];
    const target = nearestPlayer(m);
    const dx = target.x - m.x, dz = target.z - m.z, dist = Math.hypot(dx, dz);
    // 너무 멀어지거나, 낮이 되면 좀비는 사라진다
    if (dist > 70 || (m.type === 'zombie' && !night && Math.random() < dt * 0.2)) { mobs.splice(mobs.indexOf(m), 1); continue; }
    if (!chunks.has(ckey(Math.floor(m.x / CS), Math.floor(m.z / CS)))) continue;
    m.hurt = Math.max(0, m.hurt - dt);
    m.hitCooldown = Math.max(0, m.hitCooldown - dt);
    let speed = 0;
    if (m.type === 'zombie' && survival() && target.alive && dist < 18) {
      m.dir = Math.atan2(dz, dx);
      speed = t.speed;
      if (dist < 1.1 && Math.abs(target.y - m.y) < 1.5 && m.hitCooldown === 0) {
        m.hitCooldown = 1;
        if (target.peer) net.sendTo(target.peer, { t: 'h', n: 3, cause: '좀비에게 당했어요' });
        else damage(3, '좀비에게 당했어요');
      }
    } else {
      m.think -= dt;
      if (m.think <= 0) { m.think = 2 + Math.random() * 3; m.walking = Math.random() < 0.6; m.dir += (Math.random() - 0.5) * 2; }
      if (m.walking) speed = t.speed * 0.6;
    }
    // 맞아서 밀려난 속도는 점점 줄고, 걷는 속도로 돌아간다
    const k = Math.min(1, 6 * dt), walk = m.hurt > 0 ? 0 : speed;
    m.vx += (Math.cos(m.dir) * walk - m.vx) * k;
    m.vz += (Math.sin(m.dir) * walk - m.vz) * k;
    const water = get(Math.floor(m.x), Math.floor(m.y + 0.3), Math.floor(m.z)) === WATER;
    m.vy = water ? 2 : Math.max(m.vy - 28 * dt, -30);
    const { landed, hitWall } = moveBox(m, dt, m.w, m.h);
    m.onGround = landed;
    if (hitWall && landed && speed > 0) m.vy = 8; // 한 칸 높이는 뛰어넘는다
    if (m.y < -20) mobs.splice(mobs.indexOf(m), 1);
  }
}

// 몹은 색깔 상자 몇 개로 그린다 ([최소, 최대, 색], 앞쪽이 +x)
function mobBoxes(m) {
  const red = [1, 0.35, 0.35];
  const c = m.hurt > 0 ? red : MOB_TYPES[m.type].color;
  if (m.type === 'pig') {
    const dark = c.map((v) => v * 0.75);
    return [
      [[-0.45, 0.35, -0.3], [0.45, 0.85, 0.3], c],
      [[0.45, 0.45, -0.25], [0.85, 0.85, 0.25], c],
      [[0.85, 0.55, -0.12], [0.92, 0.72, 0.12], [0.9, 0.5, 0.55]],
      ...[[-0.35, -0.2], [-0.35, 0.1], [0.25, -0.2], [0.25, 0.1]].map(([a, b]) => [[a, 0, b], [a + 0.12, 0.35, b + 0.12], dark])
    ];
  }
  const skin = m.hurt > 0 ? red : [0.35, 0.65, 0.35], shirt = m.hurt > 0 ? red : [0.2, 0.55, 0.75];
  return [
    [[-0.12, 0, -0.22], [0.12, 0.75, -0.01], [0.25, 0.25, 0.6]],
    [[-0.12, 0, 0.01], [0.12, 0.75, 0.22], [0.25, 0.25, 0.6]],
    [[-0.13, 0.75, -0.25], [0.13, 1.4, 0.25], shirt],
    [[-0.22, 1.4, -0.22], [0.22, 1.84, 0.22], skin],
    [[0.0, 1.2, -0.38], [0.65, 1.38, -0.25], skin],
    [[0.0, 1.2, 0.25], [0.65, 1.38, 0.38], skin]
  ];
}

const mobBuf = gl.createBuffer();
function drawMobs(mvp, eye, list) {
  const data = [];
  for (const m of list) {
    const cs = Math.cos(m.dir), sn = Math.sin(m.dir);
    for (const [min, max, col] of m.boxes || mobBoxes(m)) {
      for (const f of FACES) for (const k of [0, 1, 2, 0, 2, 3]) {
        const v = f.v[k], x = v[0] ? max[0] : min[0], y = v[1] ? max[1] : min[1], z = v[2] ? max[2] : min[2];
        data.push(m.x + x * cs - z * sn, m.y + y, m.z + x * sn + z * cs, col[0] * f.shade, col[1] * f.shade, col[2] * f.shade);
      }
    }
  }
  if (!data.length) return;
  gl.useProgram(colorProgram);
  setFogUniforms(colorProgram, mvp, eye);
  gl.bindBuffer(gl.ARRAY_BUFFER, mobBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
  const pos = A(colorProgram, 'aPos'), col = A(colorProgram, 'aColor');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(col);
  gl.vertexAttribPointer(col, 3, gl.FLOAT, false, 24, 12);
  gl.disable(gl.CULL_FACE); // 몸통을 돌려 그려서 앞뒤 구분 없이 다 그린다
  gl.drawArrays(gl.TRIANGLES, 0, data.length / 6);
  gl.enable(gl.CULL_FACE);
  gl.disableVertexAttribArray(col);
}

// ---------- 낮과 밤 ----------

const DAY_LEN = 600; // 10분에 하루
let dayTime = 0.1; // 0 해 뜰 때, 0.5 해 질 때
function dayLight() { return Math.max(0.22, Math.min(1, 0.6 + Math.sin(dayTime * Math.PI * 2) * 0.9)); }
function skyColor() { const l = dayLight(); return [0.04 + 0.51 * l, 0.06 + 0.69 * l, 0.14 + 0.84 * l]; }

// ---------- 화면 ----------

const overlay = document.getElementById('overlay');
const hotbar = document.getElementById('hotbar');
const blockName = document.getElementById('blockName');
const stats = document.getElementById('stats');
const invPanel = document.getElementById('inventory');
const breakBar = document.getElementById('breakBar');
const flash = document.getElementById('flash');
let locked = false;
let invOpen = false;
let pickedSlot = null;

function iconCanvas(id, size = TILE) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const t = itemIcon(id);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(atlas, (t % ATLAS_COLS) * TILE, Math.floor(t / ATLAS_COLS) * TILE, TILE, TILE, 0, 0, size, size);
  return c;
}

function slotEl(item, cls, onClick) {
  const slot = document.createElement('div');
  slot.className = `slot ${cls}`;
  if (item) {
    slot.append(iconCanvas(item.id));
    if (item.count > 1) { const n = document.createElement('b'); n.textContent = item.count; slot.append(n); }
    slot.title = itemName(item.id);
  }
  if (onClick) slot.addEventListener('click', onClick);
  return slot;
}

function drawHotbar() {
  hotbar.replaceChildren(...inventory.slice(0, 9).map((item, i) => {
    const s = slotEl(item, i === selected ? 'on' : '', () => select(i));
    const k = document.createElement('span');
    k.textContent = i + 1;
    s.append(k);
    return s;
  }));
  if (invOpen) drawInventory();
}

function drawStats() {
  stats.hidden = !survival() || !started;
  if (stats.hidden) return;
  const row = (value, full, half, empty) => Array.from({ length: 10 }, (_, i) => (value >= (i + 1) * 2 ? full : value === i * 2 + 1 ? half : empty)).join('');
  stats.querySelector('.hp').textContent = row(player.hp, '♥', '♡', '·');
  stats.querySelector('.food').textContent = row(player.food, '●', '◐', '·');
}

let nameTimer = null;
function select(i) {
  selected = (i + 9) % 9;
  breaking = null;
  drawHotbar();
  const item = held();
  blockName.textContent = item ? itemName(item.id) : '';
  blockName.classList.add('show');
  clearTimeout(nameTimer);
  nameTimer = setTimeout(() => blockName.classList.remove('show'), 1200);
}

// 인벤토리 (E): 칸을 눌러 고르고 다른 칸을 누르면 바꾼다. 오른쪽은 제작(야생) 또는 블록 고르기(창작)
function drawInventory() {
  const grid = invPanel.querySelector('.grid');
  const side = invPanel.querySelector('.side');
  const click = (i) => () => {
    if (pickedSlot === null) { if (inventory[i]) pickedSlot = i; }
    else {
      const a = inventory[pickedSlot], b = inventory[i];
      if (a && b && a.id === b.id && pickedSlot !== i && b.count < maxStack(b.id)) {
        const k = Math.min(a.count, maxStack(b.id) - b.count);
        b.count += k;
        a.count -= k;
        if (!a.count) inventory[pickedSlot] = null;
      } else { inventory[pickedSlot] = b; inventory[i] = a; }
      pickedSlot = null;
    }
    drawHotbar();
  };
  grid.replaceChildren(
    ...inventory.slice(9).map((item, k) => slotEl(item, pickedSlot === k + 9 ? 'picked' : '', click(k + 9))),
    ...inventory.slice(0, 9).map((item, k) => slotEl(item, `bottom${pickedSlot === k ? ' picked' : ''}`, click(k))));
  if (survival()) {
    side.replaceChildren(...RECIPES.map((r) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'recipe';
      row.disabled = !r.need.every(([id, n]) => countItem(id) >= n);
      const txt = document.createElement('span');
      txt.textContent = `${itemName(r.out[0])}${r.out[1] > 1 ? ` ×${r.out[1]}` : ''} ← ${r.need.map(([id, n]) => `${itemName(id)} ${n}`).join(', ')}`;
      row.append(iconCanvas(r.out[0], 28), txt);
      row.addEventListener('click', () => {
        if (!r.need.every(([id, n]) => countItem(id) >= n)) return;
        for (const [id, n] of r.need) takeItem(id, n);
        addItem(r.out[0], r.out[1]);
      });
      return row;
    }));
  } else {
    side.replaceChildren(...CREATIVE_PALETTE.map((id) => {
      const s = slotEl({ id, count: 1 }, '', () => { inventory[selected] = { id, count: maxStack(id) }; drawHotbar(); });
      s.title = `${itemName(id)} (지금 고른 칸에 넣기)`;
      return s;
    }));
  }
}

function toggleInventory(open = !invOpen) {
  invOpen = open;
  pickedSlot = null;
  invPanel.hidden = !open;
  invPanel.querySelector('.side-title').textContent = survival() ? '만들기' : '블록 고르기 (고른 칸에 들어가요)';
  if (open) { document.exitPointerLock?.(); drawInventory(); overlay.hidden = true; }
  else canvas.requestPointerLock?.();
}

// ---------- 입력 ----------

canvas.addEventListener('click', () => { if (!locked && started && !invOpen && !dead) canvas.requestPointerLock(); });
overlay.addEventListener('click', (e) => { if (!e.target.closest('button') && started) canvas.requestPointerLock(); });
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  overlay.hidden = started && (locked || invOpen || dead);
  if (!locked) { keys.clear(); mouseDown = false; saveNow(); }
});
document.addEventListener('mousemove', (e) => {
  if (!locked) return;
  yaw += e.movementX * 0.0025;
  pitch = Math.max(-1.55, Math.min(1.55, pitch - e.movementY * 0.0025));
});
canvas.addEventListener('mousedown', (e) => {
  if (!locked) return;
  if (e.button === 0) mouseDown = true;
  if (e.button === 2) use();
});
document.addEventListener('mouseup', (e) => { if (e.button === 0) mouseDown = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('wheel', (e) => { if (locked) select(selected + Math.sign(e.deltaY)); }, { passive: true });

// 사이트의 가리기·이동 단축키는 게임 안에서도 동작한다 (게임이 키를 먼저 받아서 바깥에 알린다)
function siteShortcut(e) {
  const jump = loadJump();
  if (jump && matchesShortcut(e, jump.shortcut)) {
    saveNow();
    window.top.postMessage({ type: 'sy-jump' }, location.origin);
    return true;
  }
  if (matchesShortcut(e, loadShortcut(COVER_SHORTCUT_KEY, DEFAULT_COVER_SHORTCUT))) {
    document.exitPointerLock?.();
    window.top.postMessage({ type: 'sy-cover' }, location.origin);
    return true;
  }
  return false;
}

document.addEventListener('keydown', (e) => {
  if (window.top !== window && siteShortcut(e)) { e.preventDefault(); return; }
  if (e.target.closest?.('input')) return;
  if (e.code === 'KeyE' && started && !dead) { e.preventDefault(); toggleInventory(); return; }
  if (e.code === 'Escape' && invOpen) { toggleInventory(false); return; }
  if (!locked) return;
  if (/^Digit[1-9]$/.test(e.code)) select(Number(e.code.slice(5)) - 1);
  if (e.code === 'KeyF' && !survival()) { player.fly = !player.fly; player.vy = 0; }
  if (e.code === 'Space') e.preventDefault();
  keys.add(e.code);
});
document.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); mouseDown = false; });
window.addEventListener('pagehide', saveNow);

// ---------- 시작 ----------

function startWorld(opts) {
  seed = opts.seed;
  mode = opts.mode === 'creative' ? 'creative' : 'survival';
  for (const key of [...chunks.keys()]) dropChunk(key);
  mobs.length = 0;
  edits = new Map();
  for (const [k, list] of Object.entries(opts.edits || {})) edits.set(k, new Map(list));
  dayTime = Number.isFinite(opts.time) ? opts.time : 0.1;
  inventory = Array.isArray(opts.inv) && opts.inv.length === 36
    ? opts.inv.map((s) => (s && (isBlock(s.id) || ITEMS[s.id]) && s.count > 0 ? s : null))
    : new Array(36).fill(null);
  if (!opts.inv && mode === 'creative') CREATIVE_PALETTE.slice(0, 9).forEach((id, i) => { inventory[i] = { id, count: maxStack(id) }; });
  selected = Number.isInteger(opts.sel) ? opts.sel : 0;
  dead = false;
  document.getElementById('death').hidden = true;
  const p = opts.player;
  if (p && Number.isFinite(p.x)) {
    loadAround(p.x, p.z);
    Object.assign(player, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, fly: mode === 'creative' && !!p.fly, hp: p.hp ?? 20, food: p.food ?? 20, fallStart: null });
    yaw = p.yaw || 0;
    pitch = p.pitch || 0;
  } else {
    respawn();
    player.fly = false;
  }
  started = true;
  document.getElementById('modeLabel').textContent = mode === 'creative' ? '창작 모드' : '야생 모드';
  document.getElementById('menuNew').hidden = true;
  document.getElementById('menuPlay').hidden = false;
  drawHotbar();
  drawStats();
  drawBadge();
}

function newWorld(m) {
  startWorld({ seed: Math.floor(Math.random() * 1e9), mode: m });
  saveNow();
  canvas.requestPointerLock?.();
}
document.getElementById('startSurvival').addEventListener('click', () => newWorld('survival'));
document.getElementById('startCreative').addEventListener('click', () => newWorld('creative'));
document.getElementById('newWorld').addEventListener('click', () => {
  if (!confirm('지금 월드를 지우고 새 월드를 만들까요? 지은 건 다 없어져요.')) return;
  started = false;
  stats.hidden = true;
  document.getElementById('menuNew').hidden = false;
  document.getElementById('menuPlay').hidden = true;
});
document.getElementById('respawn').addEventListener('click', () => {
  dead = false;
  document.getElementById('death').hidden = true;
  respawn();
  drawStats();
  canvas.requestPointerLock?.();
});

// ---------- 그리기 ----------

function setFogUniforms(p, mvp, eye) {
  gl.uniformMatrix4fv(U(p, 'uMvp'), false, mvp);
  gl.uniform3fv(U(p, 'uEye'), eye);
  gl.uniform3fv(U(p, 'uSky'), skyColor());
  gl.uniform1f(U(p, 'uFog'), (RENDER - 0.5) * CS);
  gl.uniform1f(U(p, 'uLight'), dayLight());
}

function drawChunkBuffers(which, count) {
  const pos = A(blockProgram, 'aPos'), uv = A(blockProgram, 'aUv'), sh = A(blockProgram, 'aShade');
  for (const c of chunks.values()) {
    if (!c[count]) continue;
    gl.bindBuffer(gl.ARRAY_BUFFER, c[which]);
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(uv);
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 24, 12);
    gl.enableVertexAttribArray(sh);
    gl.vertexAttribPointer(sh, 1, gl.FLOAT, false, 24, 20);
    gl.drawArrays(gl.TRIANGLES, 0, c[count]);
  }
  gl.disableVertexAttribArray(uv);
  gl.disableVertexAttribArray(sh);
}

const lineBuf = gl.createBuffer();
function drawOutline(mvp, hit) {
  const e = 0.003, [x, y, z] = [hit.x - e, hit.y - e, hit.z - e], s = 1 + 2 * e;
  const p = (a, b, c) => [x + a * s, y + b * s, z + c * s];
  const lines = [];
  for (const [a, b] of [[[0, 0, 0], [1, 0, 0]], [[0, 0, 0], [0, 1, 0]], [[0, 0, 0], [0, 0, 1]], [[1, 1, 1], [0, 1, 1]], [[1, 1, 1], [1, 0, 1]], [[1, 1, 1], [1, 1, 0]],
    [[1, 0, 0], [1, 1, 0]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [1, 1, 0]], [[0, 1, 0], [0, 1, 1]], [[0, 0, 1], [1, 0, 1]], [[0, 0, 1], [0, 1, 1]]]) lines.push(...p(...a), ...p(...b));
  gl.useProgram(lineProgram);
  gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.DYNAMIC_DRAW);
  const pos = A(lineProgram, 'aPos');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 0, 0);
  gl.uniformMatrix4fv(U(lineProgram, 'uMvp'), false, mvp);
  gl.uniform4fv(U(lineProgram, 'uColor'), [0, 0, 0, 0.7]);
  gl.drawArrays(gl.LINES, 0, lines.length / 3);
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.25); // 너무 크게 그리면 느려서 조금 줄인다
  canvas.width = Math.floor(canvas.clientWidth * dpr);
  canvas.height = Math.floor(canvas.clientHeight * dpr);
}
window.addEventListener('resize', resize);

// 내 주변 조각을 만들고(가까운 것부터), 멀어진 조각은 버린다
function streamChunks() {
  const pcx = Math.floor(player.x / CS), pcz = Math.floor(player.z / CS);
  let made = 0;
  for (let r = 0; r <= RENDER && made < 2; r++) for (let dx = -r; dx <= r && made < 2; dx++) for (let dz = -r; dz <= r && made < 2; dz++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || chunks.has(ckey(pcx + dx, pcz + dz))) continue;
    ensureChunk(pcx + dx, pcz + dz);
    made++;
  }
  for (const [key, c] of chunks) if (Math.max(Math.abs(c.cx - pcx), Math.abs(c.cz - pcz)) > RENDER + 2) dropChunk(key);
  const dirty = [...chunks.values()].filter((c) => c.dirty).sort((a, b) => Math.hypot(a.cx - pcx, a.cz - pcz) - Math.hypot(b.cx - pcx, b.cz - pcz));
  for (const c of dirty.slice(0, 3)) buildChunk(c);
}

// 같이 하는 사람 몸: 좀비 모양에 셔츠 색만 사람마다 다르게
function otherBodies() {
  const list = [];
  for (const [id, o] of others) {
    let h = 0;
    for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const shirt = [[0.85, 0.3, 0.3], [0.95, 0.7, 0.2], [0.55, 0.35, 0.85], [0.2, 0.7, 0.9], [0.9, 0.45, 0.7]][h % 5];
    const skin = [0.93, 0.76, 0.62];
    list.push({ x: o.x, y: o.y, z: o.z, dir: o.yaw - Math.PI / 2, boxes: [
      [[-0.12, 0, -0.22], [0.12, 0.75, -0.01], [0.2, 0.25, 0.45]],
      [[-0.12, 0, 0.01], [0.12, 0.75, 0.22], [0.2, 0.25, 0.45]],
      [[-0.13, 0.75, -0.25], [0.13, 1.4, 0.25], shirt],
      [[-0.13, 0.75, -0.38], [0.13, 1.4, -0.25], skin],
      [[-0.13, 0.75, 0.25], [0.13, 1.4, 0.38], skin],
      [[-0.22, 1.4, -0.22], [0.22, 1.84, 0.22], skin],
      [[0.2, 1.62, -0.12], [0.23, 1.7, -0.04], [0.1, 0.1, 0.1]],
      [[0.2, 1.62, 0.04], [0.23, 1.7, 0.12], [0.1, 0.1, 0.1]]
    ] });
  }
  return list;
}

// 이름표: 머리 위 3D 위치를 화면 좌표로 바꿔서 글자를 띄운다
const namesBox = document.getElementById('names');
function drawNames(mvp) {
  const tags = [];
  for (const [, o] of others) {
    const x = o.x, y = o.y + 2.15, z = o.z;
    const cx = mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12], cy = mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13];
    const cw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
    if (cw <= 0.1) continue;
    const el = document.createElement('div');
    el.className = 'name';
    el.textContent = o.name || '친구';
    el.style.left = `${(cx / cw * 0.5 + 0.5) * 100}%`;
    el.style.top = `${(0.5 - cy / cw * 0.5) * 100}%`;
    tags.push(el);
  }
  namesBox.replaceChildren(...tags);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (started) {
    streamChunks();
    if (locked && !dead) physics(dt);
    if (!dead) { updateBreaking(dt); updateMobs(dt); }
    dayTime = (dayTime + dt / DAY_LEN) % 1;
    net.tick(now);
  }
  hurtFlash = Math.max(0, hurtFlash - dt * 2);
  flash.style.opacity = hurtFlash * 0.3;
  breakBar.hidden = !breaking || !survival();
  if (breaking) breakBar.firstElementChild.style.width = `${Math.min(100, breaking.progress * 100)}%`;

  gl.viewport(0, 0, canvas.width, canvas.height);
  const sky = skyColor();
  gl.clearColor(sky[0], sky[1], sky[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  const eye = [player.x, player.y + EYE, player.z];
  const mvp = multiply(perspective(70 * Math.PI / 180, canvas.width / canvas.height, 0.05, RENDER * CS * 1.6), viewMatrix(eye, yaw, pitch));

  gl.useProgram(blockProgram);
  setFogUniforms(blockProgram, mvp, eye);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(U(blockProgram, 'uTex'), 0);
  gl.uniform1f(U(blockProgram, 'uAlpha'), 1);
  drawChunkBuffers('buf', 'count');
  drawMobs(mvp, eye, [...mobs, ...otherBodies()]);
  drawNames(mvp);

  // 물은 반투명이라 마지막에
  gl.useProgram(blockProgram);
  gl.uniform1f(U(blockProgram, 'uAlpha'), 0.7);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  gl.disable(gl.CULL_FACE);
  drawChunkBuffers('wbuf', 'wcount');
  gl.depthMask(true);
  gl.disable(gl.BLEND);

  const hit = locked && !dead ? raycast() : null;
  if (hit) drawOutline(mvp, hit);
  document.body.classList.toggle('underwater', get(Math.floor(eye[0]), Math.floor(eye[1]), Math.floor(eye[2])) === WATER);
  requestAnimationFrame(frame);
}

// ---------- 멀티 (친구랑 같이) ----------
// 방장 컴퓨터가 월드를 가지고 있고, 친구는 방 코드로 들어온다. 서버는 처음 연결해 줄 때만 쓰고(WebRTC 연결 정보 전달),
// 그다음부터 움직임·블록·몹은 브라우저끼리 직접 주고받는다. 친구가 지은 것도 방장 월드에 저장된다.

const ICE = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }] };
const others = new Map(); // 같이 하는 사람: id → { name, x, y, z, yaw }
const netBadge = document.getElementById('netBadge');
const netStatus = document.getElementById('netStatus');
const toastBox = document.getElementById('toast');

async function api(path, body) {
  const res = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || `요청 실패 (${res.status})`); e.code = data.code; throw e; }
  return data;
}

let toastTimer = null;
function toast(text) {
  toastBox.textContent = text;
  toastBox.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.remove('show'), 3500);
}
function setNetStatus(text) { netStatus.textContent = text; }

// 연결 정보를 다 모을 때까지 기다린다 (한 번에 주고받으려고)
function waitIce(pc) {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', done); resolve(); } };
    pc.addEventListener('icegatheringstatechange', done);
    setTimeout(resolve, 4000);
  });
}

const net = {
  role: null, // 'host' | 'guest'
  code: null, peer: null, hostName: '', myName: '',
  peers: new Map(), // 방장: 손님 id → { pc, ch, name }
  host: null, // 손님: { pc, ch }
  pollTimer: null, lastPos: 0, lastMobs: 0, lastTime: 0, welcome: null,
  send(msg) { if (this.host?.ch?.readyState === 'open') this.host.ch.send(JSON.stringify(msg)); },
  sendTo(id, msg) { const p = this.peers.get(id); if (p?.ch?.readyState === 'open') p.ch.send(JSON.stringify(msg)); },
  broadcast(msg, except) {
    if (this.role === 'guest') return this.send(msg);
    const text = JSON.stringify(msg);
    for (const [id, p] of this.peers) if (id !== except && p.ch?.readyState === 'open') p.ch.send(text);
  },
  tick(now) {
    if (!this.role) return;
    if (now - this.lastPos > 100) { // 위치는 1초에 10번
      this.lastPos = now;
      const me = { x: +player.x.toFixed(2), y: +player.y.toFixed(2), z: +player.z.toFixed(2), yaw: +yaw.toFixed(2) };
      if (this.role === 'guest') this.send({ t: 'p', ...me });
      else {
        const list = [{ id: 'host', name: this.myName, ...me }, ...[...others].map(([id, o]) => ({ id, ...o }))];
        for (const [id] of this.peers) this.sendTo(id, { t: 'ps', list: list.filter((p) => p.id !== id) });
      }
    }
    if (this.role !== 'host') return;
    if (now - this.lastMobs > 200) {
      this.lastMobs = now;
      this.broadcast({ t: 'm', list: mobs.map((m) => [m.id, m.type, +m.x.toFixed(2), +m.y.toFixed(2), +m.z.toFixed(2), +m.dir.toFixed(2), m.hurt > 0 ? 1 : 0]) });
    }
    if (now - this.lastTime > 5000) { this.lastTime = now; this.broadcast({ t: 't', time: dayTime }); }
  }
};

function drawBadge() {
  netBadge.hidden = !net.role;
  document.getElementById('netIdle').hidden = !!net.role;
  document.getElementById('hostBtn').hidden = !started;
  if (!net.role) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  const text = document.createElement('span');
  if (net.role === 'host') {
    text.textContent = `방 코드 ${net.code} · 같이 하는 사람 ${net.peers.size}명`;
    btn.textContent = '방 닫기';
    btn.addEventListener('click', closeRoom);
  } else {
    text.textContent = `${net.hostName || '친구'}님 방에서 하는 중`;
    btn.textContent = '나가기';
    btn.addEventListener('click', () => leaveGuest(''));
  }
  netBadge.replaceChildren(text, btn);
}

// ---- 방장 ----

async function hostRoom() {
  if (!started) return setNetStatus('먼저 월드를 만들어 주세요.');
  setNetStatus('방을 여는 중…');
  try {
    const { code } = await api('/api/blocks/host', {});
    Object.assign(net, { role: 'host', code });
    clearInterval(net.pollTimer);
    net.pollTimer = setInterval(hostPoll, 2500);
    setNetStatus(`방을 열었어요. 친구에게 코드 ${code} 를 알려 주세요.`);
    drawBadge();
    hostPoll();
  } catch (e) { setNetStatus(e.message); }
}

async function hostPoll() {
  if (net.role !== 'host') return;
  let list;
  try { list = await api(`/api/blocks/signal?code=${net.code}&peer=host`); } catch (e) { if (e.code === 'NO_ROOM') closeRoom(); return; }
  for (const m of list) {
    let d;
    try { d = JSON.parse(m.data); } catch { continue; }
    if (d.type === 'join') startHostPeer(m.from, String(d.name || '친구').slice(0, 20));
    else if (d.type === 'answer') net.peers.get(m.from)?.pc.setRemoteDescription(d.sdp).catch(() => {});
  }
}

async function startHostPeer(id, name) {
  if (net.peers.has(id)) return;
  const pc = new RTCPeerConnection(ICE);
  const ch = pc.createDataChannel('game', { ordered: true });
  net.peers.set(id, { pc, ch, name });
  ch.onopen = () => { sendWelcome(id); drawBadge(); toast(`${name}님이 들어왔어요`); };
  ch.onmessage = (e) => fromGuest(id, e.data);
  ch.onclose = () => dropPeer(id);
  pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) dropPeer(id); };
  await pc.setLocalDescription(await pc.createOffer());
  await waitIce(pc);
  await api('/api/blocks/signal', { code: net.code, from: 'host', to: id, data: JSON.stringify({ type: 'offer', sdp: pc.localDescription }) }).catch(() => {});
}

function dropPeer(id) {
  const p = net.peers.get(id);
  if (!p) return;
  net.peers.delete(id);
  others.delete(id);
  try { p.pc.close(); } catch {}
  toast(`${p.name}님이 나갔어요`);
  drawBadge();
}

// 처음 들어온 친구에게 월드(씨앗·바뀐 블록·시간)를 나눠서 보낸다
function sendWelcome(id) {
  const e = {};
  for (const [k, m] of edits) e[k] = [...m];
  const text = JSON.stringify({ seed, mode, time: dayTime, edits: e, spawn: { x: player.x, y: player.y, z: player.z } });
  const size = 15000, n = Math.max(1, Math.ceil(text.length / size));
  for (let i = 0; i < n; i++) net.sendTo(id, { t: 'w', i, n, d: text.slice(i * size, (i + 1) * size) });
}

const validEdit = (m) => [m.x, m.y, m.z].every(Number.isInteger) && m.y >= 1 && m.y < SY && (m.id === AIR || (isBlock(m.id) && BLOCKS[m.id] && m.id !== BEDROCK));

function fromGuest(id, raw) {
  let m;
  try { m = JSON.parse(raw); } catch { return; }
  const p = net.peers.get(id);
  if (!p) return;
  if (m.t === 'p' && [m.x, m.y, m.z, m.yaw].every(Number.isFinite)) others.set(id, { name: p.name, x: m.x, y: m.y, z: m.z, yaw: m.yaw });
  else if (m.t === 'e' && validEdit(m)) { setBlock(m.x, m.y, m.z, m.id, true); net.broadcast(m, id); }
  else if (m.t === 'a') {
    const mob = mobs.find((x) => x.id === m.id);
    if (mob) hitMob(mob, Math.min(100, Math.max(0, +m.dmg || 1)), Math.max(-1, Math.min(1, +m.dx || 0)), Math.max(-1, Math.min(1, +m.dz || 0)), id);
  }
}

async function closeRoom() {
  const code = net.code;
  clearInterval(net.pollTimer);
  for (const [, p] of net.peers) { try { p.pc.close(); } catch {} }
  net.peers.clear();
  others.clear();
  Object.assign(net, { role: null, code: null });
  drawBadge();
  setNetStatus('');
  if (code) api('/api/blocks/close', { code }).catch(() => {});
}

// ---- 손님 ----

async function joinRoom(code) {
  code = code.trim().toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(code)) return setNetStatus('방 코드는 6자리예요.');
  setNetStatus('방에 들어가는 중…');
  try {
    const { peer, hostName } = await api('/api/blocks/join', { code });
    Object.assign(net, { role: 'guest', code, peer, hostName });
    const begun = Date.now();
    clearInterval(net.pollTimer);
    net.pollTimer = setInterval(async () => {
      if (net.host?.ch?.readyState === 'open') { clearInterval(net.pollTimer); return; }
      if (Date.now() - begun > 30000) { clearInterval(net.pollTimer); leaveGuest('연결하지 못했어요. 학교·회사 와이파이가 막는 경우가 있어요. 다른 인터넷으로 해 보세요.'); return; }
      let list;
      try { list = await api(`/api/blocks/signal?code=${code}&peer=${peer}`); } catch (e) { if (e.code === 'NO_ROOM') leaveGuest('방이 닫혔어요.'); return; }
      for (const m of list) {
        let d;
        try { d = JSON.parse(m.data); } catch { continue; }
        if (d.type === 'offer' && !net.host) acceptOffer(d.sdp);
      }
    }, 1000);
  } catch (e) { Object.assign(net, { role: null }); setNetStatus(e.message); }
}

async function acceptOffer(sdp) {
  const pc = new RTCPeerConnection(ICE);
  net.host = { pc, ch: null };
  pc.ondatachannel = (e) => {
    const ch = e.channel;
    net.host.ch = ch;
    ch.onmessage = (ev) => fromHost(ev.data);
    ch.onclose = () => leaveGuest('방장과 연결이 끊겼어요.');
  };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') leaveGuest('연결이 끊겼어요.'); };
  await pc.setRemoteDescription(sdp);
  await pc.setLocalDescription(await pc.createAnswer());
  await waitIce(pc);
  await api('/api/blocks/signal', { code: net.code, from: net.peer, to: 'host', data: JSON.stringify({ type: 'answer', sdp: pc.localDescription }) }).catch(() => {});
}

function fromHost(raw) {
  let m;
  try { m = JSON.parse(raw); } catch { return; }
  if (m.t === 'w') {
    if (!net.welcome || m.i === 0) net.welcome = new Array(m.n);
    net.welcome[m.i] = m.d;
    if (net.welcome.every((x) => x !== undefined)) {
      const w = JSON.parse(net.welcome.join(''));
      net.welcome = null;
      startWorld({ seed: w.seed, mode: w.mode, edits: w.edits, time: w.time, player: { x: w.spawn.x + 2, y: w.spawn.y + 1, z: w.spawn.z + 2 } });
      drawBadge();
      setNetStatus('');
      toast(`${net.hostName}님 방에 들어왔어요. 화면을 클릭하면 시작해요`);
    }
  } else if (m.t === 'ps' && Array.isArray(m.list)) {
    others.clear();
    for (const p of m.list) if ([p.x, p.y, p.z, p.yaw].every(Number.isFinite)) others.set(String(p.id), { name: String(p.name || '').slice(0, 20), x: p.x, y: p.y, z: p.z, yaw: p.yaw });
  } else if (m.t === 'e' && validEdit(m)) setBlock(m.x, m.y, m.z, m.id, true);
  else if (m.t === 'm' && Array.isArray(m.list)) {
    mobs.length = 0;
    for (const [id, type, x, y, z, dir, hurt] of m.list) if (MOB_TYPES[type]) mobs.push({ id, type, x, y, z, dir, hurt: hurt ? 0.3 : 0, w: MOB_TYPES[type].w, h: MOB_TYPES[type].h });
  } else if (m.t === 't' && Number.isFinite(m.time)) dayTime = m.time;
  else if (m.t === 'g' && (isBlock(m.item) || ITEMS[m.item])) addItem(m.item, Math.min(64, m.n | 0));
  else if (m.t === 'h') damage(Math.min(20, m.n | 0), String(m.cause || '').slice(0, 40));
}

// 손님이 나가면 내 월드로 돌아가도록 다시 불러온다
function leaveGuest(message) {
  if (net.role !== 'guest') return;
  net.role = null;
  clearInterval(net.pollTimer);
  try { net.host?.pc.close(); } catch {}
  try { sessionStorage.setItem('blocksNetMsg', message); } catch {}
  location.reload();
}

document.getElementById('hostBtn').addEventListener('click', hostRoom);
document.getElementById('joinForm').addEventListener('submit', (e) => { e.preventDefault(); joinRoom(document.getElementById('joinCode').value); });
window.addEventListener('pagehide', () => { if (net.role === 'host' && net.code) navigator.sendBeacon?.('/api/blocks/close', new Blob([JSON.stringify({ code: net.code })], { type: 'application/json' })); });
api('/api/auth/me').then((me) => { net.myName = me.name || me.username || ''; }).catch(() => {});
try {
  const msg = sessionStorage.getItem('blocksNetMsg');
  if (msg) { sessionStorage.removeItem('blocksNetMsg'); setTimeout(() => toast(msg), 300); }
} catch {}

const saved = loadSave();
if (saved) startWorld(saved);
resize();
drawHotbar();
drawBadge();
requestAnimationFrame(frame);

// 테스트·디버그용 (화면에는 안 보임)
window.__blocks = {
  get player() { return player; }, get selected() { return selected; }, get inventory() { return inventory; }, get mobs() { return mobs; },
  get mode() { return mode; }, get chunks() { return chunks.size; }, get dead() { return dead; },
  get: (x, y, z) => get(x, y, z), raycast, look: (y, p) => { yaw = y; pitch = p; },
  lock: () => { locked = true; overlay.hidden = true; }, setTime: (t) => { dayTime = t; }, spawnMob, damage, addItem,
  get net() { return net; }, get others() { return others; }, hostRoom, joinRoom, setBlock,
  teleport: (x, z) => { player.x = x; player.z = z; loadAround(x, z); player.y = columnTop(Math.floor(x), Math.floor(z)).y + 1; player.fallStart = null; }
};
