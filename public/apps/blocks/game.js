// 블록월드: 마크처럼 블록을 부수고 놓는 1인칭 게임. three.js 같은 라이브러리 없이 WebGL 로 직접 그린다
// (학교 크롬북에서도 가볍게 돌도록). 월드는 이 브라우저에 저장된다.
import { COVER_SHORTCUT_KEY, DEFAULT_COVER_SHORTCUT, loadShortcut, loadJump, matchesShortcut } from '/shortcuts.js';

// ---------- 블록 ----------

const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, LOG = 4, LEAVES = 5, SAND = 6, PLANK = 7, GLASS = 8, BRICK = 9, COBBLE = 10, BEDROCK = 11;
// 블록마다 [윗면, 옆면, 아랫면] 그림 번호, 이름, 투명한지
const BLOCKS = {
  [GRASS]: { tex: [0, 1, 2], name: '잔디' },
  [DIRT]: { tex: [2, 2, 2], name: '흙' },
  [STONE]: { tex: [3, 3, 3], name: '돌' },
  [LOG]: { tex: [5, 4, 5], name: '나무' },
  [LEAVES]: { tex: [6, 6, 6], name: '나뭇잎', clear: true },
  [SAND]: { tex: [7, 7, 7], name: '모래' },
  [PLANK]: { tex: [8, 8, 8], name: '판자' },
  [GLASS]: { tex: [9, 9, 9], name: '유리', clear: true },
  [BRICK]: { tex: [10, 10, 10], name: '벽돌' },
  [COBBLE]: { tex: [11, 11, 11], name: '조약돌' },
  [BEDROCK]: { tex: [12, 12, 12], name: '기반암' }
};
const HOTBAR = [GRASS, DIRT, STONE, COBBLE, LOG, PLANK, LEAVES, GLASS, BRICK, SAND];

// ---------- 그림 (16x16 픽셀 그림을 코드로 만들어 한 장에 모은다) ----------

const TILE = 16, ATLAS_COLS = 4, ATLAS_ROWS = 4;

function makeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = TILE * ATLAS_COLS;
  canvas.height = TILE * ATLAS_ROWS;
  const ctx = canvas.getContext('2d');
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const px = (t, x, y, rgb, a = 255) => {
    ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a / 255})`;
    ctx.fillRect((t % ATLAS_COLS) * TILE + x, Math.floor(t / ATLAS_COLS) * TILE + y, 1, 1);
  };
  const vary = (rgb, amount) => { const d = (rand() - 0.5) * amount; return rgb.map((c) => Math.max(0, Math.min(255, Math.round(c + d)))); };
  const fill = (t, base, amount) => { for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) px(t, x, y, vary(base, amount)); };

  fill(0, [96, 160, 56], 40); // 잔디 위
  fill(2, [134, 96, 67], 36); // 흙
  // 잔디 옆: 흙 위에 초록 띠
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const grassDepth = 3 + ((x * 7 + 3) % 3);
    px(1, x, y, y < grassDepth ? vary([96, 160, 56], 40) : vary([134, 96, 67], 36));
  }
  fill(3, [125, 125, 125], 30); // 돌
  // 나무 옆: 세로 줄무늬
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) px(4, x, y, vary(x % 4 === 0 ? [80, 58, 32] : [107, 80, 46], 18));
  // 나무 단면: 나이테
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const r = Math.hypot(x - 7.5, y - 7.5);
    px(5, x, y, x === 0 || y === 0 || x === 15 || y === 15 ? vary([107, 80, 46], 18) : vary(Math.floor(r) % 2 ? [176, 140, 88] : [150, 116, 70], 14));
  }
  // 나뭇잎: 구멍 숭숭
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) px(6, x, y, vary([58, 130, 40], 50), rand() < 0.18 ? 0 : 255);
  fill(7, [219, 207, 158], 22); // 모래
  // 판자: 가로 판
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) px(8, x, y, vary(y % 4 === 3 ? [120, 90, 52] : [168, 132, 80], 16));
  // 유리: 테두리만
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const edge = x === 0 || y === 0 || x === 15 || y === 15;
    const glint = (x === y + 3 || x === y + 4) && x > 4 && x < 12;
    px(9, x, y, edge ? [210, 230, 235] : [230, 245, 250], edge ? 255 : glint ? 200 : 0);
  }
  // 벽돌
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const row = Math.floor(y / 4), mortar = y % 4 === 3 || (x + (row % 2) * 4) % 8 === 7;
    px(10, x, y, mortar ? vary([200, 196, 186], 10) : vary([150, 70, 52], 24));
  }
  // 조약돌
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const n = Math.sin(x * 1.7 + y * 0.9) + Math.sin(x * 0.6 - y * 1.9);
    px(11, x, y, vary(n > 0.6 ? [150, 150, 150] : n < -0.8 ? [80, 80, 80] : [115, 115, 115], 24));
  }
  // 기반암
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) px(12, x, y, vary(rand() < 0.5 ? [40, 40, 40] : [90, 90, 90], 30));
  return canvas;
}

// ---------- 월드 ----------

const SX = 96, SY = 48, SZ = 96, CHUNK = 16;
const CX = SX / CHUNK, CZ = SZ / CHUNK;
const SAVE_KEY = 'blocksWorld';
let world = new Uint8Array(SX * SY * SZ);
let seed = 1;
const edits = new Map(); // 처음 지형에서 바뀐 블록만 저장한다 (index → id)

const idx = (x, y, z) => (y * SZ + z) * SX + x;
const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < SX && y < SY && z < SZ;
const get = (x, y, z) => (inside(x, y, z) ? world[idx(x, y, z)] : AIR);
const solid = (id) => id !== AIR;
const clear = (id) => id === AIR || !!BLOCKS[id]?.clear;

function hash2(x, z) {
  let h = (x * 374761393 + z * 668265263 + seed * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function noise2(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return a + (b - a) * s(xf) + (c - a) * s(zf) + (a - b - c + d) * s(xf) * s(zf);
}

function heightAt(x, z) {
  const n = noise2(x / 28, z / 28) * 0.6 + noise2(x / 11, z / 11) * 0.3 + noise2(x / 5, z / 5) * 0.1;
  return Math.floor(12 + n * 16);
}

function generate() {
  world = new Uint8Array(SX * SY * SZ);
  for (let x = 0; x < SX; x++) for (let z = 0; z < SZ; z++) {
    const h = heightAt(x, z);
    const beach = h <= 15;
    for (let y = 0; y <= h; y++) {
      let id = STONE;
      if (y === 0) id = BEDROCK;
      else if (y === h) id = beach ? SAND : GRASS;
      else if (y > h - 3) id = beach ? SAND : DIRT;
      world[idx(x, y, z)] = id;
    }
  }
  // 나무
  for (let x = 3; x < SX - 3; x++) for (let z = 3; z < SZ - 3; z++) {
    const h = heightAt(x, z);
    if (get(x, h, z) !== GRASS || hash2(x * 3 + 11, z * 5 + 7) > 0.012) continue;
    const trunk = 4 + Math.floor(hash2(x, z * 2) * 2);
    for (let y = 1; y <= trunk; y++) world[idx(x, h + y, z)] = LOG;
    const top = h + trunk;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -1; dy <= 2; dy++) {
      const r = Math.abs(dx) + Math.abs(dz) + Math.max(0, dy);
      if (r > 3 || (dx === 0 && dz === 0 && dy < 1)) continue;
      if (inside(x + dx, top + dy, z + dz) && get(x + dx, top + dy, z + dz) === AIR) world[idx(x + dx, top + dy, z + dz)] = LEAVES;
    }
  }
}

// ---------- 저장 ----------

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 1500);
}
function saveNow() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      seed, edits: [...edits], player: { x: player.x, y: player.y, z: player.z, yaw, pitch, fly: player.fly }
    }));
  } catch {}
}
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (data && Number.isInteger(data.seed)) return data;
  } catch {}
  return null;
}

function setBlock(x, y, z, id) {
  if (!inside(x, y, z)) return;
  const i = idx(x, y, z);
  world[i] = id;
  edits.set(i, id);
  // 고친 블록이 있는 조각과, 경계면이면 옆 조각도 다시 그린다
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  markDirty(cx, cz);
  if (x % CHUNK === 0) markDirty(cx - 1, cz);
  if (x % CHUNK === CHUNK - 1) markDirty(cx + 1, cz);
  if (z % CHUNK === 0) markDirty(cx, cz - 1);
  if (z % CHUNK === CHUNK - 1) markDirty(cx, cz + 1);
  save();
}

// ---------- WebGL ----------

const canvas = document.getElementById('game');
const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
const SKY = [0.55, 0.75, 0.98];

function shader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function program(vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  return p;
}

const blockProgram = program(`
  attribute vec3 aPos; attribute vec2 aUv; attribute float aShade;
  uniform mat4 uMvp; uniform vec3 uEye;
  varying vec2 vUv; varying float vShade; varying float vDist;
  void main() { vUv = aUv; vShade = aShade; vDist = distance(aPos, uEye); gl_Position = uMvp * vec4(aPos, 1.0); }`, `
  precision mediump float;
  uniform sampler2D uTex; uniform vec3 uSky; uniform float uFog;
  varying vec2 vUv; varying float vShade; varying float vDist;
  void main() {
    vec4 c = texture2D(uTex, vUv);
    if (c.a < 0.5) discard;
    float f = clamp((vDist - uFog * 0.55) / (uFog * 0.45), 0.0, 1.0);
    gl_FragColor = vec4(mix(c.rgb * vShade, uSky, f), 1.0);
  }`);
const lineProgram = program(`
  attribute vec3 aPos; uniform mat4 uMvp;
  void main() { gl_Position = uMvp * vec4(aPos, 1.0); }`, `
  precision mediump float; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 0.7); }`);

const loc = {
  pos: gl.getAttribLocation(blockProgram, 'aPos'),
  uv: gl.getAttribLocation(blockProgram, 'aUv'),
  shade: gl.getAttribLocation(blockProgram, 'aShade'),
  mvp: gl.getUniformLocation(blockProgram, 'uMvp'),
  eye: gl.getUniformLocation(blockProgram, 'uEye'),
  tex: gl.getUniformLocation(blockProgram, 'uTex'),
  sky: gl.getUniformLocation(blockProgram, 'uSky'),
  fog: gl.getUniformLocation(blockProgram, 'uFog'),
  linePos: gl.getAttribLocation(lineProgram, 'aPos'),
  lineMvp: gl.getUniformLocation(lineProgram, 'uMvp')
};

const atlas = makeAtlas();
const texture = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, texture);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

// 면: [바깥 방향, 네 꼭짓점, 밝기]. 위가 제일 밝고 아래가 제일 어둡게 해서 입체감을 준다
const FACES = [
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1.0, side: 0 },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.5, side: 2 },
  { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], shade: 0.8, side: 1 },
  { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], shade: 0.8, side: 1 },
  { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], shade: 0.65, side: 1 },
  { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], shade: 0.65, side: 1 }
];
const UV = [[0, 1], [1, 1], [1, 0], [0, 0]];

const chunks = []; // [cx][cz] = { buf, count, dirty }
for (let cx = 0; cx < CX; cx++) {
  chunks.push([]);
  for (let cz = 0; cz < CZ; cz++) chunks[cx].push({ buf: gl.createBuffer(), count: 0, dirty: true });
}
function markDirty(cx, cz) {
  if (cx >= 0 && cz >= 0 && cx < CX && cz < CZ) chunks[cx][cz].dirty = true;
}

function buildChunk(cx, cz) {
  const data = [];
  const eps = 0.001; // 그림 경계가 옆 그림과 섞이지 않게
  for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++) for (let y = 0; y < SY; y++) {
    const id = world[idx(x, y, z)];
    if (id === AIR) continue;
    for (const f of FACES) {
      const nb = get(x + f.n[0], y + f.n[1], z + f.n[2]);
      // 옆이 막혀 있으면 안 그린다 (투명한 블록 옆이면 그림, 같은 투명 블록끼리는 안 그림)
      if (!clear(nb) || (nb === id && BLOCKS[id].clear)) continue;
      const t = BLOCKS[id].tex[f.side];
      const u0 = (t % ATLAS_COLS) / ATLAS_COLS, v0 = Math.floor(t / ATLAS_COLS) / ATLAS_ROWS;
      const corner = (k) => [x + f.v[k][0], y + f.v[k][1], z + f.v[k][2],
        u0 + (eps + UV[k][0] * (1 - 2 * eps)) / ATLAS_COLS, v0 + (eps + UV[k][1] * (1 - 2 * eps)) / ATLAS_ROWS, f.shade];
      for (const k of [0, 1, 2, 0, 2, 3]) data.push(...corner(k));
    }
  }
  const c = chunks[cx][cz];
  gl.bindBuffer(gl.ARRAY_BUFFER, c.buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  c.count = data.length / 6;
  c.dirty = false;
}

// 행렬 (열 우선 4x4)
function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}
function multiply(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
function viewMatrix(eye, yawA, pitchA) {
  const cp = Math.cos(pitchA), sp = Math.sin(pitchA), cy = Math.cos(yawA), sy = Math.sin(yawA);
  const f = [sy * cp, sp, -cy * cp]; // 앞
  const s = [cy, 0, sy]; // 오른쪽
  const u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]]; // 위
  const dot = (a) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
  return [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s), -dot(u), dot(f), 1];
}

// ---------- 플레이어 ----------

const player = { x: SX / 2 + 0.5, y: 30, z: SZ / 2 + 0.5, vx: 0, vy: 0, vz: 0, onGround: false, fly: false };
const W = 0.3, H = 1.8, EYE = 1.62;
let yaw = 0, pitch = -0.2;
const keys = new Set();
let selected = 0;

function spawn() {
  const x = Math.floor(SX / 2), z = Math.floor(SZ / 2);
  let y = SY - 1;
  while (y > 0 && !solid(get(x, y, z))) y--;
  Object.assign(player, { x: x + 0.5, y: y + 1, z: z + 0.5, vx: 0, vy: 0, vz: 0 });
}

function collides(px, py, pz) {
  for (let x = Math.floor(px - W); x <= Math.floor(px + W); x++)
    for (let y = Math.floor(py); y <= Math.floor(py + H - 0.001); y++)
      for (let z = Math.floor(pz - W); z <= Math.floor(pz + W); z++)
        if (solid(get(x, y, z)) || x < 0 || z < 0 || x >= SX || z >= SZ) return true;
  return false;
}

function physics(dt) {
  const speed = player.fly ? 10 : keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.2 : 4.3;
  let fx = 0, fz = 0;
  if (keys.has('KeyW')) { fx += Math.sin(yaw); fz -= Math.cos(yaw); }
  if (keys.has('KeyS')) { fx -= Math.sin(yaw); fz += Math.cos(yaw); }
  if (keys.has('KeyD')) { fx += Math.cos(yaw); fz += Math.sin(yaw); }
  if (keys.has('KeyA')) { fx -= Math.cos(yaw); fz -= Math.sin(yaw); }
  const len = Math.hypot(fx, fz) || 1;
  player.vx = (fx / len) * speed;
  player.vz = (fz / len) * speed;
  if (player.fly) {
    player.vy = keys.has('Space') ? 8 : keys.has('ShiftLeft') || keys.has('ShiftRight') ? -8 : 0;
  } else {
    player.vy -= 28 * dt;
    if (player.vy < -40) player.vy = -40;
    if (keys.has('Space') && player.onGround) player.vy = 8.6;
  }
  // 축마다 따로 움직여서 벽에 미끄러지듯 막히게
  const step = (axis, amount) => {
    const next = { x: player.x, y: player.y, z: player.z };
    next[axis] += amount;
    if (!collides(next.x, next.y, next.z)) { player[axis] = next[axis]; return false; }
    return true;
  };
  step('x', player.vx * dt);
  step('z', player.vz * dt);
  const hit = step('y', player.vy * dt);
  player.onGround = hit && player.vy < 0;
  if (hit) {
    if (player.vy < 0) player.y = Math.floor(player.y + 0.001);
    player.vy = 0;
  }
  if (player.y < -10) spawn();
}

// 보고 있는 블록 찾기 (격자를 한 칸씩 따라가는 방식)
function raycast(maxDist = 6) {
  const ox = player.x, oy = player.y + EYE, oz = player.z;
  const dx = Math.sin(yaw) * Math.cos(pitch), dy = Math.sin(pitch), dz = -Math.cos(yaw) * Math.cos(pitch);
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz);
  const tdx = Math.abs(1 / dx), tdy = Math.abs(1 / dy), tdz = Math.abs(1 / dz);
  let tx = (sx > 0 ? x + 1 - ox : ox - x) * tdx, ty = (sy > 0 ? y + 1 - oy : oy - y) * tdy, tz = (sz > 0 ? z + 1 - oz : oz - z) * tdz;
  let normal = [0, 0, 0], t = 0;
  while (t <= maxDist) {
    if (solid(get(x, y, z))) return { x, y, z, normal };
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; normal = [-sx, 0, 0]; }
    else if (ty < tz) { y += sy; t = ty; ty += tdy; normal = [0, -sy, 0]; }
    else { z += sz; t = tz; tz += tdz; normal = [0, 0, -sz]; }
  }
  return null;
}

function breakBlock() {
  const hit = raycast();
  if (!hit || get(hit.x, hit.y, hit.z) === BEDROCK) return;
  setBlock(hit.x, hit.y, hit.z, AIR);
}

function placeBlock() {
  const hit = raycast();
  if (!hit) return;
  const x = hit.x + hit.normal[0], y = hit.y + hit.normal[1], z = hit.z + hit.normal[2];
  if (!inside(x, y, z) || get(x, y, z) !== AIR) return;
  // 내 몸이 있는 자리에는 못 놓는다
  if (x + 1 > player.x - W && x < player.x + W && y + 1 > player.y && y < player.y + H && z + 1 > player.z - W && z < player.z + W) return;
  setBlock(x, y, z, HOTBAR[selected]);
}

// ---------- 화면 ----------

const overlay = document.getElementById('overlay');
const hotbar = document.getElementById('hotbar');
const blockName = document.getElementById('blockName');
let locked = false;

function drawHotbar() {
  hotbar.replaceChildren(...HOTBAR.map((id, i) => {
    const slot = document.createElement('div');
    slot.className = `slot${i === selected ? ' on' : ''}`;
    const c = document.createElement('canvas');
    c.width = c.height = TILE;
    const t = BLOCKS[id].tex[1];
    c.getContext('2d').drawImage(atlas, (t % ATLAS_COLS) * TILE, Math.floor(t / ATLAS_COLS) * TILE, TILE, TILE, 0, 0, TILE, TILE);
    const n = document.createElement('span');
    n.textContent = i === 9 ? '0' : String(i + 1);
    slot.append(c, n);
    slot.addEventListener('click', () => select(i));
    return slot;
  }));
}

let nameTimer = null;
function select(i) {
  selected = (i + HOTBAR.length) % HOTBAR.length;
  drawHotbar();
  blockName.textContent = BLOCKS[HOTBAR[selected]].name;
  blockName.classList.add('show');
  clearTimeout(nameTimer);
  nameTimer = setTimeout(() => blockName.classList.remove('show'), 1200);
}

canvas.addEventListener('click', () => { if (!locked) canvas.requestPointerLock(); });
overlay.addEventListener('click', (e) => { if (e.target.closest('button')) return; canvas.requestPointerLock(); });
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  overlay.hidden = locked;
  if (!locked) { keys.clear(); saveNow(); }
});
document.addEventListener('mousemove', (e) => {
  if (!locked) return;
  yaw += e.movementX * 0.0025;
  pitch = Math.max(-1.55, Math.min(1.55, pitch - e.movementY * 0.0025));
});
canvas.addEventListener('mousedown', (e) => {
  if (!locked) return;
  if (e.button === 0) breakBlock();
  if (e.button === 2) placeBlock();
});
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
  if (!locked) return;
  if (/^Digit[0-9]$/.test(e.code)) select(e.code === 'Digit0' ? 9 : Number(e.code.slice(5)) - 1);
  if (e.code === 'KeyF') { player.fly = !player.fly; player.vy = 0; }
  if (e.code === 'Space') e.preventDefault();
  keys.add(e.code);
});
document.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
window.addEventListener('pagehide', saveNow);

document.getElementById('newWorld').addEventListener('click', () => {
  if (!confirm('지금 월드를 지우고 새 월드를 만들까요? 지은 건 다 없어져요.')) return;
  startWorld(Math.floor(Math.random() * 1e9), [], null);
  saveNow();
});

// ---------- 시작·그리기 ----------

function startWorld(newSeed, savedEdits, savedPlayer) {
  seed = newSeed;
  edits.clear();
  generate();
  for (const [i, id] of savedEdits) {
    if (i >= 0 && i < world.length && (id === AIR || BLOCKS[id])) { world[i] = id; edits.set(i, id); }
  }
  for (let cx = 0; cx < CX; cx++) for (let cz = 0; cz < CZ; cz++) chunks[cx][cz].dirty = true;
  if (savedPlayer && Number.isFinite(savedPlayer.x)) {
    Object.assign(player, { x: savedPlayer.x, y: savedPlayer.y, z: savedPlayer.z, vx: 0, vy: 0, vz: 0, fly: !!savedPlayer.fly });
    yaw = savedPlayer.yaw || 0;
    pitch = savedPlayer.pitch || 0;
  } else {
    spawn();
  }
}

const outline = gl.createBuffer();
function drawOutline(mvp, hit) {
  const e = 0.002, [x, y, z] = [hit.x - e, hit.y - e, hit.z - e], s = 1 + 2 * e;
  const p = (a, b, c) => [x + a * s, y + b * s, z + c * s];
  const lines = [];
  for (const [a, b] of [[[0, 0, 0], [1, 0, 0]], [[0, 0, 0], [0, 1, 0]], [[0, 0, 0], [0, 0, 1]], [[1, 1, 1], [0, 1, 1]], [[1, 1, 1], [1, 0, 1]], [[1, 1, 1], [1, 1, 0]],
    [[1, 0, 0], [1, 1, 0]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [1, 1, 0]], [[0, 1, 0], [0, 1, 1]], [[0, 0, 1], [1, 0, 1]], [[0, 0, 1], [0, 1, 1]]]) {
    lines.push(...p(...a), ...p(...b));
  }
  gl.useProgram(lineProgram);
  gl.bindBuffer(gl.ARRAY_BUFFER, outline);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(loc.linePos);
  gl.vertexAttribPointer(loc.linePos, 3, gl.FLOAT, false, 0, 0);
  gl.uniformMatrix4fv(loc.lineMvp, false, mvp);
  gl.drawArrays(gl.LINES, 0, lines.length / 3);
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5); // 너무 크게 그리면 느려서 조금 줄인다
  canvas.width = Math.floor(canvas.clientWidth * dpr);
  canvas.height = Math.floor(canvas.clientHeight * dpr);
}
window.addEventListener('resize', resize);

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (locked) physics(dt);

  // 바뀐 조각은 한 프레임에 몇 개씩만 다시 만든다 (멈칫하지 않게)
  let built = 0;
  for (let cx = 0; cx < CX && built < 4; cx++) for (let cz = 0; cz < CZ && built < 4; cz++) {
    if (chunks[cx][cz].dirty) { buildChunk(cx, cz); built++; }
  }

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(...SKY, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  const eye = [player.x, player.y + EYE, player.z];
  const mvp = multiply(perspective(70 * Math.PI / 180, canvas.width / canvas.height, 0.05, 160), viewMatrix(eye, yaw, pitch));

  gl.useProgram(blockProgram);
  gl.uniformMatrix4fv(loc.mvp, false, mvp);
  gl.uniform3fv(loc.eye, eye);
  gl.uniform3fv(loc.sky, SKY);
  gl.uniform1f(loc.fog, 90);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(loc.tex, 0);
  for (let cx = 0; cx < CX; cx++) for (let cz = 0; cz < CZ; cz++) {
    const c = chunks[cx][cz];
    if (!c.count) continue;
    gl.bindBuffer(gl.ARRAY_BUFFER, c.buf);
    gl.enableVertexAttribArray(loc.pos);
    gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(loc.uv);
    gl.vertexAttribPointer(loc.uv, 2, gl.FLOAT, false, 24, 12);
    gl.enableVertexAttribArray(loc.shade);
    gl.vertexAttribPointer(loc.shade, 1, gl.FLOAT, false, 24, 20);
    gl.drawArrays(gl.TRIANGLES, 0, c.count);
  }
  gl.disableVertexAttribArray(loc.uv);
  gl.disableVertexAttribArray(loc.shade);

  const hit = locked ? raycast() : null;
  if (hit) drawOutline(mvp, hit);
  requestAnimationFrame(frame);
}

const saved = load();
startWorld(saved?.seed ?? Math.floor(Math.random() * 1e9), saved?.edits || [], saved?.player);
resize();
drawHotbar();
requestAnimationFrame(frame);

// 테스트·디버그용 (화면에는 안 보임)
window.__blocks = { get player() { return player; }, get selected() { return selected; }, get: (x, y, z) => get(x, y, z), raycast, look: (y, p) => { yaw = y; pitch = p; }, lock: () => { locked = true; overlay.hidden = true; } };
