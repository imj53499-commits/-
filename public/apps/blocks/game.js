// 블록월드: 마크처럼 블록을 부수고 놓는 1인칭 게임. three.js 같은 라이브러리 없이 WebGL 로 직접 그린다
// (학교 크롬북에서도 가볍게 돌도록). 끝없이 이어지는 맵, 야생(체력·배고픔·제작·몹)과 창작 모드, 낮과 밤.
// 월드는 이 브라우저에 저장된다.

// ---------- 블록과 아이템 ----------

const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, LOG = 4, LEAVES = 5, SAND = 6, PLANK = 7, GLASS = 8, BRICK = 9, COBBLE = 10,
  BEDROCK = 11, WATER = 12, COAL_ORE = 13, IRON_ORE = 14, DIAMOND_ORE = 15, TABLE = 16, CHEST = 17, BED = 18, TORCH = 19,
  FLOWER_RED = 20, FLOWER_YELLOW = 21, TALL_GRASS = 22, CACTUS = 23, SNOW_GRASS = 24, TNT = 25;
const STICK = 100, WOOD_PICK = 101, STONE_PICK = 102, WOOD_SWORD = 103, STONE_SWORD = 104, MEAT = 105, APPLE = 106, COAL = 107,
  IRON_INGOT = 108, DIAMOND = 109, IRON_PICK = 110, DIAMOND_PICK = 111, IRON_SWORD = 112, DIAMOND_SWORD = 113, BOTTLE = 114,
  POTION_NV = 115, POTION_SPEED = 116, POTION_REGEN = 117, STEAK = 118, GUNPOWDER = 119, LEATHER = 120;

// tex: [윗면, 옆면, 아랫면] 그림 번호. hard: 맨손으로 부수는 데 걸리는 초.
// pick: 캐려면 필요한 곡괭이 단계 (1 나무 이상, 2 돌 이상, 3 철 이상). 낮으면 오래 걸리고 아무것도 안 나온다
// plant: 풀·꽃·횃불처럼 X 모양으로 그리고 지나갈 수 있음. light: 주변을 밝힘. use: 오른쪽 클릭으로 쓰는 블록
const BLOCKS = {
  [GRASS]: { tex: [0, 1, 2], name: '잔디', hard: 0.75, drop: DIRT },
  [DIRT]: { tex: [2, 2, 2], name: '흙', hard: 0.7 },
  [STONE]: { tex: [3, 3, 3], name: '돌', hard: 7.5, pick: 1, drop: COBBLE },
  [LOG]: { tex: [5, 4, 5], name: '나무', hard: 3 },
  [LEAVES]: { tex: [6, 6, 6], name: '나뭇잎', hard: 0.35, clear: true, drop: null },
  [SAND]: { tex: [7, 7, 7], name: '모래', hard: 0.7 },
  [PLANK]: { tex: [8, 8, 8], name: '판자', hard: 2.5 },
  [GLASS]: { tex: [9, 9, 9], name: '유리', hard: 0.5, clear: true, drop: null },
  [BRICK]: { tex: [10, 10, 10], name: '벽돌', hard: 8, pick: 1 },
  [COBBLE]: { tex: [11, 11, 11], name: '조약돌', hard: 8, pick: 1 },
  [BEDROCK]: { tex: [12, 12, 12], name: '기반암', hard: Infinity },
  [WATER]: { tex: [13, 13, 13], name: '물', liquid: true },
  [COAL_ORE]: { tex: [14, 14, 14], name: '석탄 광석', hard: 8, pick: 1, drop: COAL },
  [IRON_ORE]: { tex: [23, 23, 23], name: '철 광석', hard: 9, pick: 2 },
  [DIAMOND_ORE]: { tex: [24, 24, 24], name: '다이아몬드 광석', hard: 9, pick: 3, drop: DIAMOND },
  [TABLE]: { tex: [25, 26, 8], name: '제작대', hard: 2.5 },
  [CHEST]: { tex: [28, 27, 28], name: '상자', hard: 2.5, use: true },
  [BED]: { tex: [29, 30, 8], name: '침대', hard: 0.5, use: true },
  [TORCH]: { tex: [31, 31, 31], name: '횃불', hard: 0, plant: true, light: true },
  [FLOWER_RED]: { tex: [32, 32, 32], name: '빨간 꽃', hard: 0, plant: true },
  [FLOWER_YELLOW]: { tex: [33, 33, 33], name: '노란 꽃', hard: 0, plant: true },
  [TALL_GRASS]: { tex: [34, 34, 34], name: '풀', hard: 0, plant: true, drop: null },
  [CACTUS]: { tex: [36, 35, 36], name: '선인장', hard: 0.4, clear: true },
  [SNOW_GRASS]: { tex: [37, 38, 2], name: '눈 덮인 잔디', hard: 0.75, drop: DIRT },
  [TNT]: { tex: [40, 39, 40], name: 'TNT', hard: 0, use: true }
};
// icon: 그림 번호, food: 배고픔 회복, dmg: 공격력, pick: 곡괭이 단계(1 나무, 2 돌, 3 철, 4 다이아), effect: 물약 효과
const ITEMS = {
  [STICK]: { name: '막대기', icon: 15 },
  [WOOD_PICK]: { name: '나무 곡괭이', icon: 16, pick: 1, tool: true },
  [STONE_PICK]: { name: '돌 곡괭이', icon: 17, pick: 2, tool: true },
  [IRON_PICK]: { name: '철 곡괭이', icon: 43, pick: 3, tool: true },
  [DIAMOND_PICK]: { name: '다이아 곡괭이', icon: 44, pick: 4, tool: true },
  [WOOD_SWORD]: { name: '나무 검', icon: 18, dmg: 4, tool: true },
  [STONE_SWORD]: { name: '돌 검', icon: 19, dmg: 5, tool: true },
  [IRON_SWORD]: { name: '철 검', icon: 45, dmg: 6, tool: true },
  [DIAMOND_SWORD]: { name: '다이아 검', icon: 46, dmg: 8, tool: true },
  [MEAT]: { name: '고기', icon: 20, food: 6 },
  [STEAK]: { name: '스테이크', icon: 51, food: 10 },
  [APPLE]: { name: '사과', icon: 21, food: 4 },
  [COAL]: { name: '석탄', icon: 22 },
  [IRON_INGOT]: { name: '철 주괴', icon: 41 },
  [DIAMOND]: { name: '다이아몬드', icon: 42 },
  [BOTTLE]: { name: '유리병', icon: 47 },
  [POTION_NV]: { name: '야간투시 물약', icon: 48, effect: 'nv' },
  [POTION_SPEED]: { name: '신속 물약', icon: 49, effect: 'speed' },
  [POTION_REGEN]: { name: '재생 물약', icon: 50, effect: 'regen' },
  [GUNPOWDER]: { name: '화약', icon: 52 },
  [LEATHER]: { name: '가죽', icon: 53 }
};
const EFFECTS = { nv: { name: '야간투시', len: 180, icon: 115 }, speed: { name: '신속', len: 120, icon: 116 }, regen: { name: '재생', len: 45, icon: 117 } };
const isBlock = (id) => id > 0 && id < 100;
const itemName = (id) => (isBlock(id) ? BLOCKS[id].name : ITEMS[id]?.name || '?');
const itemIcon = (id) => (isBlock(id) ? (BLOCKS[id].plant ? BLOCKS[id].tex[0] : BLOCKS[id].tex[1]) : ITEMS[id].icon);
const maxStack = (id) => (ITEMS[id]?.tool ? 1 : 64);

// table: 제작대 가까이(4칸 안)에서만 만들 수 있음
const RECIPES = [
  { out: [PLANK, 4], need: [[LOG, 1]] },
  { out: [STICK, 4], need: [[PLANK, 2]] },
  { out: [TABLE, 1], need: [[PLANK, 4]] },
  { out: [TORCH, 4], need: [[STICK, 1], [COAL, 1]] },
  { out: [WOOD_PICK, 1], need: [[PLANK, 3], [STICK, 2]], table: true },
  { out: [WOOD_SWORD, 1], need: [[PLANK, 2], [STICK, 1]], table: true },
  { out: [STONE_PICK, 1], need: [[COBBLE, 3], [STICK, 2]], table: true },
  { out: [STONE_SWORD, 1], need: [[COBBLE, 2], [STICK, 1]], table: true },
  { out: [IRON_INGOT, 1], need: [[IRON_ORE, 1], [COAL, 1]] },
  { out: [IRON_PICK, 1], need: [[IRON_INGOT, 3], [STICK, 2]], table: true },
  { out: [IRON_SWORD, 1], need: [[IRON_INGOT, 2], [STICK, 1]], table: true },
  { out: [DIAMOND_PICK, 1], need: [[DIAMOND, 3], [STICK, 2]], table: true },
  { out: [DIAMOND_SWORD, 1], need: [[DIAMOND, 2], [STICK, 1]], table: true },
  { out: [CHEST, 1], need: [[PLANK, 8]], table: true },
  { out: [BED, 1], need: [[PLANK, 3], [LEATHER, 3]], table: true },
  { out: [TNT, 1], need: [[GUNPOWDER, 5], [SAND, 4]], table: true },
  { out: [STEAK, 1], need: [[MEAT, 1], [COAL, 1]] },
  { out: [GLASS, 2], need: [[SAND, 2], [COAL, 1]] },
  { out: [BOTTLE, 3], need: [[GLASS, 3]] },
  { out: [POTION_NV, 1], need: [[BOTTLE, 1], [APPLE, 1], [COAL, 1]] },
  { out: [POTION_SPEED, 1], need: [[BOTTLE, 1], [APPLE, 1], [IRON_INGOT, 1]] },
  { out: [POTION_REGEN, 1], need: [[BOTTLE, 1], [APPLE, 1], [MEAT, 1]] },
  { out: [BRICK, 2], need: [[DIRT, 2], [COAL, 1]] }
];
const CREATIVE_PALETTE = [GRASS, DIRT, STONE, COBBLE, LOG, PLANK, LEAVES, GLASS, BRICK, SAND, SNOW_GRASS, CACTUS,
  COAL_ORE, IRON_ORE, DIAMOND_ORE, BEDROCK, TABLE, CHEST, BED, TORCH, TNT, FLOWER_RED, FLOWER_YELLOW, TALL_GRASS,
  WOOD_PICK, STONE_PICK, IRON_PICK, DIAMOND_PICK, WOOD_SWORD, STONE_SWORD, IRON_SWORD, DIAMOND_SWORD,
  POTION_NV, POTION_SPEED, POTION_REGEN, BOTTLE, MEAT, STEAK, APPLE, STICK, COAL, IRON_INGOT, DIAMOND, GUNPOWDER, LEATHER];

// ---------- 그림 (16x16 픽셀 그림을 코드로 만들어 한 장에 모은다) ----------

const TILE = 16, ATLAS_COLS = 8, ATLAS_ROWS = 8;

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
  // 광석
  const ore = (t, rgb, chance) => each((x, y) => px(t, x, y, rand() < chance ? vary(rgb, 20) : vary([125, 125, 125], 30)));
  ore(23, [216, 175, 147], 0.16);
  ore(24, [90, 230, 225], 0.13);
  // 제작대 위/옆
  each((x, y) => px(25, x, y, x === 0 || y === 0 || x === 15 || y === 15 || x === 7 || y === 7 ? vary([90, 64, 36], 14) : vary([168, 132, 80], 16)));
  each((x, y) => px(26, x, y, y < 3 ? vary([90, 64, 36], 14) : (x > 2 && x < 7 && y > 5 && y < 11) ? vary([120, 120, 120], 20) : vary(y % 4 === 3 ? [120, 90, 52] : [168, 132, 80], 16)));
  // 상자 옆(자물쇠)/위
  each((x, y) => px(27, x, y, x === 0 || y === 0 || x === 15 || y === 15 || y === 6 ? vary([100, 70, 30], 10) : (x >= 7 && x <= 8 && y >= 5 && y <= 8) ? [200, 200, 200] : vary([170, 120, 50], 16)));
  each((x, y) => px(28, x, y, x === 0 || y === 0 || x === 15 || y === 15 ? vary([100, 70, 30], 10) : vary([170, 120, 50], 16)));
  // 침대 위/옆 (빨간 이불, 흰 베개)
  each((x, y) => px(29, x, y, y < 5 ? vary([235, 235, 235], 10) : vary([190, 40, 40], 20)));
  each((x, y) => px(30, x, y, y < 7 ? (x < 5 ? vary([235, 235, 235], 10) : vary([190, 40, 40], 20)) : vary(y > 12 ? [110, 80, 45] : [168, 132, 80], 14)));
  // 횃불
  each((x, y) => { if (x >= 7 && x <= 8 && y >= 6) px(31, x, y, vary([120, 86, 48], 14)); if (x >= 6 && x <= 9 && y >= 2 && y <= 5) px(31, x, y, y < 4 ? [255, 230, 120] : [255, 150, 40]); });
  // 꽃·풀
  const flower = (t, petal) => each((x, y) => {
    if (x >= 7 && x <= 8 && y >= 7) px(t, x, y, vary([60, 140, 40], 20));
    if (Math.hypot(x - 7.5, y - 5) < 3) px(t, x, y, Math.hypot(x - 7.5, y - 5) < 1.2 ? [250, 220, 60] : petal);
  });
  flower(32, [220, 40, 40]);
  flower(33, [245, 215, 50]);
  each((x, y) => { const blade = (x * 5 + 3) % 4; if (y > 4 + blade * 2 && (x % 3 !== 2)) px(34, x, y, vary([70, 150, 45], 40)); });
  // 선인장 옆/위
  each((x, y) => px(35, x, y, x === 1 || x === 14 ? vary([20, 80, 20], 10) : (x + y) % 5 === 0 ? [240, 240, 200] : vary([40, 130, 40], 20)));
  each((x, y) => px(36, x, y, x === 0 || y === 0 || x === 15 || y === 15 ? vary([20, 80, 20], 10) : vary([80, 170, 70], 20)));
  // 눈
  fill(37, [240, 245, 250], 10);
  each((x, y) => px(38, x, y, y < 4 + ((x * 7) % 2) ? vary([240, 245, 250], 10) : vary([134, 96, 67], 36)));
  // TNT 옆/위
  each((x, y) => px(39, x, y, y >= 6 && y <= 9 ? (x > 2 && x < 13 ? [240, 240, 240] : [200, 40, 40]) : vary([200, 40, 40], 20)));
  each((x, y) => px(40, x, y, Math.hypot(x - 7.5, y - 7.5) < 2 ? [60, 60, 60] : vary([200, 40, 40], 16)));
  // 아이템: 철 주괴, 다이아, 철/다이아 곡괭이·검, 병, 물약, 스테이크, 화약, 가죽
  each((x, y) => { if (y >= 6 && y <= 10 && x >= 2 + (10 - y) && x <= 13 - (10 - y) + 2) px(41, x, y, vary([215, 215, 215], 20)); });
  each((x, y) => { if (Math.abs(x - 7.5) + Math.abs(y - 8) * 1.3 < 6) px(42, x, y, vary([100, 235, 230], 30)); });
  pick(43, [215, 215, 215]);
  pick(44, [100, 235, 230]);
  sword(45, [215, 215, 215]);
  sword(46, [100, 235, 230]);
  const bottle = (t, liquid) => each((x, y) => {
    const neck = x >= 6 && x <= 9 && y >= 2 && y <= 5, body = Math.hypot(x - 7.5, y - 10) < 4.5;
    if (neck) px(t, x, y, [210, 225, 235], 200);
    if (body) px(t, x, y, liquid && y > 7 ? liquid : [210, 225, 235], liquid && y > 7 ? 255 : 150);
  });
  bottle(47, null);
  bottle(48, [40, 60, 200]);
  bottle(49, [90, 200, 230]);
  bottle(50, [230, 90, 170]);
  each((x, y) => { if (Math.hypot(x - 7.5, y - 8) < 6) px(51, x, y, Math.hypot(x - 9, y - 7) < 2 ? [230, 220, 200] : vary([140, 70, 40], 30)); });
  each((x, y) => { if (Math.hypot(x - 7.5, y - 9) < 5 && rand() < 0.85) px(52, x, y, vary([80, 80, 80], 40)); });
  each((x, y) => { if (x > 2 && x < 13 && y > 3 && y < 13) px(53, x, y, vary([160, 100, 50], 30)); });
  return canvas;
}

// ---------- 월드 (16x16 조각을 필요할 때 만들고, 멀어지면 버린다) ----------

const CS = 16, SY = 64, SEA = 18;
let RENDER = 4; // 내 주변 몇 조각까지 그리는지 (설정에서 바꿀 수 있음)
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
const solid = (id) => id !== AIR && !BLOCKS[id]?.liquid && !BLOCKS[id]?.plant; // 몸이 부딪히는 블록
const aimable = (id) => id !== AIR && !BLOCKS[id]?.liquid; // 조준해서 부술 수 있는 블록 (풀·횃불 포함)
const seeThrough = (id) => id === AIR || !!BLOCKS[id]?.clear || !!BLOCKS[id]?.liquid || !!BLOCKS[id]?.plant;
const opaque = (id) => id !== AIR && !seeThrough(id);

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
function hash3(x, y, z, k) { return hash2(x * 7919 + y * 104729, z - y * 31337, k); }
function noise3(x, y, z, k) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), sm = (t) => t * t * (3 - 2 * t);
  const fx = sm(x - xi), fy = sm(y - yi), fz = sm(z - zi), lerp = (a, b, t) => a + (b - a) * t;
  const layer = (yy) => lerp(lerp(hash3(xi, yy, zi, k), hash3(xi + 1, yy, zi, k), fx), lerp(hash3(xi, yy, zi + 1, k), hash3(xi + 1, yy, zi + 1, k), fx), fz);
  return lerp(layer(yi), layer(yi + 1), fy);
}
// 지형 종류: 사막·눈·풀밭
function biomeAt(x, z) {
  const t = noise2(x / 170, z / 170, 8) * 0.8 + noise2(x / 40, z / 40, 9) * 0.2;
  return t > 0.64 ? 'desert' : t < 0.34 ? 'snow' : 'plains';
}
// 동굴: 두 개의 휘어진 면이 만나는 곳을 굴로 판다 (+ 가끔 큰 굴)
function caveAt(x, y, z) {
  const a = Math.abs(noise3(x / 22, y / 13, z / 22, 10) - 0.5), b = Math.abs(noise3(x / 22, y / 13, z / 22, 11) - 0.5);
  return (a < 0.045 && b < 0.07) || noise3(x / 32, y / 18, z / 32, 12) > 0.84;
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
    const beach = h <= SEA + 1, biome = biomeAt(x, z), sandy = beach || biome === 'desert';
    for (let y = 0; y <= h; y++) {
      let id = STONE;
      const r = hash2(x * 7 + y, z * 13 - y, 6);
      if (y === 0) id = BEDROCK;
      else if (y === h) id = sandy ? SAND : biome === 'snow' ? SNOW_GRASS : GRASS;
      else if (y > h - 3) id = sandy ? SAND : DIRT;
      else if (y < 12 && r < 0.003) id = DIAMOND_ORE;
      else if (y < 30 && r < 0.011) id = IRON_ORE;
      else if (r < 0.024) id = COAL_ORE;
      // 바다 밑이 아닌 곳만 동굴을 판다 (가끔 땅 위로 입구가 열림)
      if (y > 1 && !beach && caveAt(x, y, z)) id = AIR;
      blocks[lidx(lx, y, lz)] = id;
    }
    for (let y = h + 1; y <= SEA; y++) blocks[lidx(lx, y, lz)] = WATER;
    // 풀·꽃·선인장
    const top = blocks[lidx(lx, h, lz)], r = hash2(x * 5 - 3, z * 9 + 1, 13);
    if (h + 3 < SY && blocks[lidx(lx, h + 1, lz)] === AIR) {
      if (top === GRASS && r < 0.07) blocks[lidx(lx, h + 1, lz)] = r < 0.006 ? FLOWER_RED : r < 0.012 ? FLOWER_YELLOW : TALL_GRASS;
      else if (top === SAND && biome === 'desert' && r < 0.006) for (let k = 1; k <= 1 + Math.floor(r * 500) % 3; k++) blocks[lidx(lx, h + k, lz)] = CACTUS;
    }
  }
  // 나무: 옆 조각에 걸치는 나무도 보이게 2칸 바깥까지 살핀다
  for (let lx = -2; lx < CS + 2; lx++) for (let lz = -2; lz < CS + 2; lz++) {
    const x = cx * CS + lx, z = cz * CS + lz;
    if (!treeAt(x, z) || biomeAt(x, z) === 'desert') continue;
    const h = heightAt(x, z);
    if (h <= SEA + 1 || h > SY - 12) continue;
    const trunk = 4 + Math.floor(hash2(x, z * 2, 7) * 2), top = h + trunk;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -1; dy <= 2; dy++) {
      if (Math.abs(dx) + Math.abs(dz) + Math.max(0, dy) > 3 || (dx === 0 && dz === 0 && dy < 1)) continue;
      const lxx = lx + dx, lzz = lz + dz;
      if (lxx >= 0 && lzz >= 0 && lxx < CS && lzz < CS && seeThrough(blocks[lidx(lxx, top + dy, lzz)])) set(lxx, top + dy, lzz, LEAVES);
    }
    set(lx, h, lz, DIRT);
    for (let y = 1; y <= trunk; y++) set(lx, h + y, lz, LOG);
  }
  const mine = edits.get(ckey(cx, cz));
  if (mine) for (const [i, id] of mine) blocks[i] = id;
  return blocks;
}

function ensureChunk(cx, cz) {
  const key = ckey(cx, cz);
  if (chunks.has(key)) return chunks.get(key);
  const c = { cx, cz, blocks: generateChunk(cx, cz), buf: null, count: 0, wbuf: null, wcount: 0, dirty: true, top: null, torches: [] };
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
  c.top = null;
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
      v: 2, seed, mode, edits: e, time: dayTime, inv: inventory, sel: selected, effects, chests: [...chests],
      player: { x: player.x, y: player.y, z: player.z, yaw, pitch, fly: player.fly, hp: player.hp, food: player.food, air: player.air, spawn: player.spawn }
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

// 밝기: 하늘빛(낮/밤 × 하늘이 보이는 정도)과 가까운 횃불 8개 중 밝은 쪽. 야간투시면 항상 밝게
const MAX_TORCHES = 8;
const FOG_FS = `
  uniform vec3 uSky; uniform float uFog; uniform float uLight; uniform float uNv; uniform vec3 uTorch[${MAX_TORCHES}];
  vec3 fogged(vec3 rgb, float dist, vec3 pos, float sky) {
    float day = uLight * sky, torch = 0.0;
    for (int i = 0; i < ${MAX_TORCHES}; i++) torch = max(torch, 1.0 - distance(pos, uTorch[i]) / 9.0);
    torch = clamp(torch, 0.0, 1.0);
    float l = max(max(day, 0.07), torch);
    vec3 lit = rgb * l * mix(vec3(1.0), vec3(1.15, 0.95, 0.7), torch > day ? torch - day : 0.0);
    lit = mix(lit, rgb, uNv);
    float f = clamp((dist - uFog * 0.5) / (uFog * 0.5), 0.0, 1.0);
    return mix(lit, uSky, f);
  }`;
const blockProgram = program(`
  attribute vec3 aPos; attribute vec2 aUv; attribute float aShade; attribute float aSky;
  uniform mat4 uMvp; uniform vec3 uEye;
  varying vec2 vUv; varying float vShade; varying float vDist; varying vec3 vPos; varying float vSky;
  void main() { vUv = aUv; vShade = aShade; vSky = aSky; vPos = aPos; vDist = distance(aPos, uEye); gl_Position = uMvp * vec4(aPos, 1.0); }`, `
  precision mediump float; uniform sampler2D uTex; uniform float uAlpha; ${FOG_FS}
  varying vec2 vUv; varying float vShade; varying float vDist; varying vec3 vPos; varying float vSky;
  void main() {
    vec4 c = texture2D(uTex, vUv);
    if (c.a < 0.3) discard;
    gl_FragColor = vec4(fogged(c.rgb * vShade, vDist, vPos, vSky), uAlpha);
  }`);
const colorProgram = program(`
  attribute vec3 aPos; attribute vec3 aColor;
  uniform mat4 uMvp; uniform vec3 uEye; varying vec3 vColor; varying float vDist; varying vec3 vPos;
  void main() { vColor = aColor; vPos = aPos; vDist = distance(aPos, uEye); gl_Position = uMvp * vec4(aPos, 1.0); }`, `
  precision mediump float; ${FOG_FS} varying vec3 vColor; varying float vDist; varying vec3 vPos;
  uniform float uMobSky;
  void main() { gl_FragColor = vec4(fogged(vColor, vDist, vPos, uMobSky), 1.0); }`);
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

// 기둥마다 하늘을 가리는 가장 높은 블록 (그 아래는 어둡다 = 동굴·지붕 밑)
function skyTop(c) {
  if (c.top) return c.top;
  c.top = new Int8Array(CS * CS);
  for (let lx = 0; lx < CS; lx++) for (let lz = 0; lz < CS; lz++) {
    let y = SY - 1;
    while (y > 0 && !opaque(c.blocks[lidx(lx, y, lz)])) y--;
    c.top[lz * CS + lx] = y;
  }
  return c.top;
}
// 이 칸에 하늘빛이 얼마나 드는지 (1 = 하늘이 보임, 아래로 갈수록 어두워짐)
function skyAt(x, y, z) {
  const c = chunks.get(ckey(Math.floor(x / CS), Math.floor(z / CS)));
  if (!c) return 1;
  const top = skyTop(c)[(z - c.cz * CS) * CS + (x - c.cx * CS)];
  return y > top ? 1 : Math.max(0.05, 0.55 - (top - y) * 0.1);
}

function buildChunk(c) {
  const solidData = [], waterData = [];
  const eps = 0.001, x0 = c.cx * CS, z0 = c.cz * CS;
  c.torches = [];
  for (let lx = 0; lx < CS; lx++) for (let lz = 0; lz < CS; lz++) for (let y = 0; y < SY; y++) {
    const id = c.blocks[lidx(lx, y, lz)];
    if (id === AIR) continue;
    const x = x0 + lx, z = z0 + lz, water = id === WATER;
    if (BLOCKS[id].plant) {
      // 풀·꽃·횃불: X 모양 두 장을 앞뒤로
      if (BLOCKS[id].light) c.torches.push([x + 0.5, y + 0.7, z + 0.5]);
      const t = BLOCKS[id].tex[0], u0 = (t % ATLAS_COLS) / ATLAS_COLS, v0 = Math.floor(t / ATLAS_COLS) / ATLAS_ROWS;
      const sky = skyAt(x, y, z), torch = BLOCKS[id].light, w = torch ? 0.2 : 0.45, h = torch ? 0.75 : 1;
      for (const [ax, az, bx, bz] of [[-w, -w, w, w], [-w, w, w, -w]]) {
        const q = [[ax, 0, az], [bx, 0, bz], [bx, h, bz], [ax, h, az]], uvq = [[0, 1], [1, 1], [1, 1 - h], [0, 1 - h]];
        for (const order of [[0, 1, 2, 0, 2, 3], [0, 2, 1, 0, 3, 2]]) for (const k of order) {
          solidData.push(x + 0.5 + q[k][0], y + q[k][1], z + 0.5 + q[k][2],
            u0 + (eps + uvq[k][0] * (1 - 2 * eps)) / ATLAS_COLS, v0 + (eps + uvq[k][1] * (1 - 2 * eps)) / ATLAS_ROWS, torch ? 1.6 : 0.9, sky);
        }
      }
      continue;
    }
    for (const f of FACES) {
      const nx = lx + f.n[0], ny = y + f.n[1], nz = lz + f.n[2];
      const nb = nx >= 0 && nz >= 0 && nx < CS && nz < CS ? (ny < 0 ? BEDROCK : ny >= SY ? AIR : c.blocks[lidx(nx, ny, nz)]) : get(x + f.n[0], y + f.n[1], z + f.n[2]);
      if (water) { if (nb !== AIR && !(BLOCKS[nb]?.clear)) continue; }
      else if (!seeThrough(nb) || (nb === id && BLOCKS[id].clear)) continue;
      const t = BLOCKS[id].tex[f.side];
      const u0 = (t % ATLAS_COLS) / ATLAS_COLS, v0 = Math.floor(t / ATLAS_COLS) / ATLAS_ROWS;
      const out = water ? waterData : solidData;
      const top = water && get(x, y + 1, z) !== WATER ? -0.12 : 0; // 물 윗면은 조금 낮게
      const sky = skyAt(x + f.n[0], y + f.n[1], z + f.n[2]);
      for (const k of [0, 1, 2, 0, 2, 3]) {
        out.push(x + f.v[k][0], y + f.v[k][1] + (f.v[k][1] === 1 ? top : 0), z + f.v[k][2],
          u0 + (eps + UV[k][0] * (1 - 2 * eps)) / ATLAS_COLS, v0 + (eps + UV[k][1] * (1 - 2 * eps)) / ATLAS_ROWS, f.shade, sky);
      }
    }
  }
  if (!c.buf) { c.buf = gl.createBuffer(); c.wbuf = gl.createBuffer(); }
  gl.bindBuffer(gl.ARRAY_BUFFER, c.buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(solidData), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, c.wbuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(waterData), gl.STATIC_DRAW);
  c.count = solidData.length / 7;
  c.wcount = waterData.length / 7;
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

const player = { x: 0.5, y: 40, z: 0.5, vx: 0, vy: 0, vz: 0, onGround: false, fly: false, hp: 20, food: 20, air: 10, fallStart: null, inWater: false, spawn: null };
let effects = { nv: 0, speed: 0, regen: 0 }; // 남은 초
let chests = new Map(); // "x,y,z" → 27칸
let fuses = []; // 불붙은 TNT { x, y, z, t }
const W = 0.3, H = 1.8, EYE = 1.62;
let yaw = 0, pitch = -0.2;
const keys = new Set();
let selected = 0;
let inventory = new Array(36).fill(null); // 0~8 이 아래 줄
let started = false;
let dead = false;
let hurtFlash = 0;
let foodTimer = 0, regenTimer = 0, starveTimer = 0, airTimer = 0, cactusTimer = 0, potionTimer = 0;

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
  const b = player.spawn;
  if (b) {
    loadAround(b.x, b.z);
    if (get(b.x, b.y, b.z) === BED) {
      Object.assign(player, { x: b.x + 0.5, y: b.y + 1, z: b.z + 0.5, vx: 0, vy: 0, vz: 0, hp: 20, food: 20, air: 10, fallStart: null });
      return;
    }
    player.spawn = null;
    toast('침대가 없어져서 처음 자리에서 다시 태어났어요');
  }
  const sp = findSpawn();
  loadAround(sp.x, sp.z);
  const top = columnTop(Math.floor(sp.x), Math.floor(sp.z));
  Object.assign(player, { x: sp.x, y: top.y + 1, z: sp.z, vx: 0, vy: 0, vz: 0, hp: 20, food: 20, air: 10, fallStart: null });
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
  effects = { nv: 0, speed: 0, regen: 0 };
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
  const speed = (player.fly ? 10 : player.inWater ? 2.6 : sprint ? 6.2 : 4.3) * (effects.speed > 0 ? 1.4 : 1);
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
    // 숨: 머리가 물에 잠기면 줄고, 다 떨어지면 다친다
    const headWet = get(Math.floor(player.x), Math.floor(player.y + EYE), Math.floor(player.z)) === WATER;
    airTimer += dt;
    if (headWet && airTimer > 1.5) { airTimer = 0; if (player.air > 0) player.air--; else damage(2, '물에 빠졌어요'); drawStats(); }
    else if (!headWet && player.air < 10 && airTimer > 0.25) { airTimer = 0; player.air++; drawStats(); }
    // 선인장에 닿으면 따끔
    cactusTimer = Math.max(0, cactusTimer - dt);
    if (cactusTimer === 0 && touching(CACTUS)) { cactusTimer = 0.6; damage(1, '선인장에 찔렸어요'); }
  }
}

function touching(id) {
  const m = 0.08;
  for (let x = Math.floor(player.x - W - m); x <= Math.floor(player.x + W + m); x++)
    for (let y = Math.floor(player.y - m); y <= Math.floor(player.y + H); y++)
      for (let z = Math.floor(player.z - W - m); z <= Math.floor(player.z + W + m); z++) if (get(x, y, z) === id) return true;
  return false;
}

// 물약 효과는 시간이 지나면 줄어든다
function updateEffects(dt) {
  let changed = false;
  for (const k of Object.keys(effects)) if (effects[k] > 0) { effects[k] = Math.max(0, effects[k] - dt); changed = true; }
  if (effects.regen > 0 && player.hp < 20) { potionTimer += dt; if (potionTimer > 1.2) { potionTimer = 0; player.hp++; drawStats(); } }
  if (changed) drawEffects();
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
    if (aimable(get(x, y, z))) return { x, y, z, normal, t };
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
  if (b.pick && tool) return b.hard * [0.15, 0.08, 0.055, 0.04][tool - 1];
  return b.hard;
}

function finishBreak(x, y, z) {
  const id = get(x, y, z);
  const b = BLOCKS[id];
  if (id === CHEST && net.role === 'guest') { toast('상자는 방장만 부술 수 있어요'); return; }
  if (id === CHEST) spillChest(x, y, z);
  setBlock(x, y, z, AIR);
  // 위에 있던 풀·꽃·횃불은 받칠 데가 없어져서 같이 떨어진다
  const above = get(x, y + 1, z);
  if (BLOCKS[above]?.plant) { setBlock(x, y + 1, z, AIR); if (survival() && BLOCKS[above].drop !== null) addItem(above); }
  if (!survival()) return;
  if (b.pick && (ITEMS[held()?.id]?.pick || 0) < b.pick) { toast(`${b.name}은(는) 더 좋은 곡괭이가 있어야 나와요`); return; }
  const drop = b.drop === undefined ? id : b.drop;
  if (drop) addItem(drop);
  if (id === LEAVES && Math.random() < 0.08) addItem(APPLE);
  if (id === TALL_GRASS && Math.random() < 0.1) addItem(APPLE);
}

// 상자를 부수면 안에 든 것은 부순 사람이 갖는다 (창작에서는 그냥 사라짐)
function spillChest(x, y, z) {
  const key = `${x},${y},${z}`, slots = chests.get(key);
  chests.delete(key);
  if (slots && survival()) for (const it of slots) if (it) addItem(it.id, it.count);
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
  const look = raycast();
  // 쓰는 블록 (상자 열기, 침대에서 자기, TNT 불붙이기)
  if (look && BLOCKS[get(look.x, look.y, look.z)]?.use) { useBlock(look.x, look.y, look.z); return; }
  // 물약 마시기
  if (item && ITEMS[item.id]?.effect) {
    const e = ITEMS[item.id].effect;
    effects[e] = EFFECTS[e].len;
    if (survival()) { takeItem(item.id, 1); addItem(BOTTLE); }
    toast(`${EFFECTS[e].name} 효과! (${Math.round(EFFECTS[e].len / 60 * 10) / 10}분)`);
    drawEffects();
    return;
  }
  // 먹기
  if (item && ITEMS[item.id]?.food) {
    if (survival() && player.food >= 20) return;
    player.food = Math.min(20, player.food + ITEMS[item.id].food);
    player.hp = Math.min(20, player.hp + 2);
    if (survival()) takeItem(item.id, 1);
    drawStats();
    return;
  }
  // 놓기 (풀에 대고 놓으면 풀 자리에)
  const hit = look;
  if (!hit || !item || !isBlock(item.id)) return;
  const onGrass = get(hit.x, hit.y, hit.z) === TALL_GRASS;
  const x = onGrass ? hit.x : hit.x + hit.normal[0], y = onGrass ? hit.y : hit.y + hit.normal[1], z = onGrass ? hit.z : hit.z + hit.normal[2];
  const here = get(x, y, z);
  if (here !== AIR && here !== WATER && here !== TALL_GRASS) return;
  // 풀·꽃·횃불은 단단한 블록 위에만
  if (BLOCKS[item.id].plant && !solid(get(x, y - 1, z))) return;
  if (item.id === CACTUS && ![SAND, CACTUS].includes(get(x, y - 1, z))) return toast('선인장은 모래 위에만 심을 수 있어요');
  const overlaps = (bx, by, bz, w, h) => x + 1 > bx - w && x < bx + w && y + 1 > by && y < by + h && z + 1 > bz - w && z < bz + w;
  if (!BLOCKS[item.id].plant && (overlaps(player.x, player.y, player.z, W, H) || mobs.some((m) => overlaps(m.x, m.y, m.z, m.w, m.h)))) return;
  setBlock(x, y, z, item.id);
  if (survival()) takeItem(item.id, 1);
}

function useBlock(x, y, z) {
  const id = get(x, y, z);
  if (id === CHEST) {
    if (net.role === 'guest') return toast('상자는 방장 컴퓨터에 저장돼서 방장만 열 수 있어요');
    openChest = `${x},${y},${z}`;
    if (!chests.has(openChest)) chests.set(openChest, new Array(27).fill(null));
    toggleInventory(true);
  } else if (id === BED) {
    player.spawn = { x, y, z };
    if (dayLight() < 0.45) {
      if (net.role === 'guest') return toast('다시 태어날 곳을 정했어요. 밤 넘기기는 방장만 할 수 있어요');
      if (mobs.some((m) => MOB_TYPES[m.type].hostile && Math.hypot(m.x - player.x, m.z - player.z) < 8)) return toast('주변에 몬스터가 있어서 잘 수 없어요');
      dayTime = 0.02;
      if (net.role === 'host') net.broadcast({ t: 't', time: dayTime });
      toast('푹 잤어요. 아침이에요! (여기서 다시 태어나요)');
    } else toast('다시 태어날 곳을 여기로 정했어요. 밤에만 잘 수 있어요');
    saveNow();
  } else if (id === TNT) {
    if (net.role === 'guest') net.send({ t: 'tnt', x, y, z });
    else lightTnt(x, y, z, 3);
  }
}

function lightTnt(x, y, z, t) {
  if (get(x, y, z) !== TNT || fuses.some((f) => f.x === x && f.y === y && f.z === z)) return;
  fuses.push({ x, y, z, t });
}

// 펑! 둘레의 블록을 부수고 가까운 사람·몹을 다치게 한다 (방장/혼자일 때만 계산)
function explode(cx, cy, cz, r) {
  const R = Math.ceil(r);
  for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) {
    if (Math.hypot(dx, dy, dz) > r + (Math.random() - 0.5) * 0.8) continue;
    const x = Math.floor(cx) + dx, y = Math.floor(cy) + dy, z = Math.floor(cz) + dz, id = get(x, y, z);
    if (id === AIR || id === BEDROCK || id === WATER || id === CHEST) continue;
    if (id === TNT) { lightTnt(x, y, z, 0.4 + Math.random() * 0.6); continue; }
    setBlock(x, y, z, AIR);
  }
  const hurt = (px, py, pz) => { const d = Math.hypot(px - cx, py + 0.9 - cy, pz - cz); return d < r * 2 ? Math.round((1 - d / (r * 2)) * 22) : 0; };
  const mine = hurt(player.x, player.y, player.z);
  if (mine) { damage(mine, '폭발에 휘말렸어요'); player.vy = 7; }
  hurtFlash = Math.max(hurtFlash, 0.6);
  for (const [id, o] of others) { const n = hurt(o.x, o.y, o.z); if (n) net.sendTo(id, { t: 'h', n, cause: '폭발에 휘말렸어요' }); }
  for (const m of [...mobs]) { const n = hurt(m.x, m.y, m.z); if (n && mobs.includes(m)) hitMob(m, n, Math.sign(m.x - cx) * 0.5, Math.sign(m.z - cz) * 0.5, null); }
  if (net.role === 'host') net.broadcast({ t: 'x', x: cx, y: cy, z: cz });
}

function updateFuses(dt) {
  for (const f of [...fuses]) {
    f.t -= dt;
    if (get(f.x, f.y, f.z) !== TNT) { fuses.splice(fuses.indexOf(f), 1); continue; }
    if (f.t <= 0) {
      fuses.splice(fuses.indexOf(f), 1);
      setBlock(f.x, f.y, f.z, AIR);
      explode(f.x + 0.5, f.y + 0.5, f.z + 0.5, 3.2);
    }
  }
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
// drops: [아이템, 최소, 최대]
const MOB_TYPES = {
  pig: { hp: 10, speed: 1.3, w: 0.45, h: 0.9, color: [0.95, 0.65, 0.68], drops: [[MEAT, 1, 2]] },
  cow: { hp: 10, speed: 1.2, w: 0.45, h: 1.3, color: [0.35, 0.25, 0.18], drops: [[MEAT, 1, 3], [LEATHER, 0, 2]] },
  zombie: { hp: 20, speed: 2.3, w: 0.3, h: 1.8, color: [0.25, 0.55, 0.3], hostile: true, drops: [[MEAT, 0, 1]] },
  creeper: { hp: 20, speed: 2.0, w: 0.3, h: 1.7, color: [0.35, 0.75, 0.35], hostile: true, drops: [[GUNPOWDER, 1, 2]] }
};
let spawnTimer = 0;
let mobSeq = 0;

function spawnMob(type, x, z) {
  const top = columnTop(Math.floor(x), Math.floor(z));
  if (top.id === WATER || top.y < 1) return null;
  const t = MOB_TYPES[type];
  const m = { id: ++mobSeq, type, x: Math.floor(x) + 0.5, y: top.y + 1, z: Math.floor(z) + 0.5, vx: 0, vy: 0, vz: 0, hp: t.hp, w: t.w, h: t.h,
    dir: Math.random() * Math.PI * 2, think: 0, walking: false, hurt: 0, hitCooldown: 0, onGround: false, fuse: 0 };
  mobs.push(m);
  return m;
}

function killMob(m, byPeer) {
  if (!mobs.includes(m)) return;
  mobs.splice(mobs.indexOf(m), 1);
  for (const [item, min, max] of MOB_TYPES[m.type].drops) {
    const n = min + Math.floor(Math.random() * (max - min + 1));
    if (!n) continue;
    if (byPeer) net.sendTo(byPeer, { t: 'g', item, n }); // 잡은 사람에게
    else addItem(item, n);
  }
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
      const hostile = mobs.filter((m) => MOB_TYPES[m.type].hostile).length, animals = mobs.length - hostile;
      if (night && survival() && hostile < 6) spawnMob(Math.random() < 0.35 ? 'creeper' : 'zombie', x, z);
      else if (!night && animals < 6 && columnTop(Math.floor(x), Math.floor(z)).id === GRASS) spawnMob(Math.random() < 0.5 ? 'cow' : 'pig', x, z);
    }
  }
  for (const m of [...mobs]) {
    const t = MOB_TYPES[m.type];
    const target = nearestPlayer(m);
    const dx = target.x - m.x, dz = target.z - m.z, dist = Math.hypot(dx, dz);
    // 너무 멀어지거나, 낮이 되면 좀비는 사라진다
    if (dist > 70 || (t.hostile && !night && Math.random() < dt * 0.2)) { mobs.splice(mobs.indexOf(m), 1); continue; }
    if (!chunks.has(ckey(Math.floor(m.x / CS), Math.floor(m.z / CS)))) continue;
    m.hurt = Math.max(0, m.hurt - dt);
    m.hitCooldown = Math.max(0, m.hitCooldown - dt);
    let speed = 0;
    // 크리퍼: 가까이 오면 쉬익 하고 1.5초 뒤 터진다 (멀어지면 멈춤)
    if (m.type === 'creeper' && survival() && target.alive && dist < 18) {
      m.dir = Math.atan2(dz, dx);
      const close = dist < 2.6 && Math.abs(target.y - m.y) < 2;
      if (close || m.fuse > 0) m.fuse = close || dist < 4.5 ? m.fuse + dt : 0;
      speed = m.fuse > 0 ? 0 : t.speed;
      if (m.fuse >= 1.5) { mobs.splice(mobs.indexOf(m), 1); explode(m.x, m.y + 0.8, m.z, 3); continue; }
    } else if (m.type === 'zombie' && survival() && target.alive && dist < 18) {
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
  if (m.type === 'cow') {
    const white = m.hurt > 0 ? red : [0.92, 0.92, 0.9], dark = c.map((v) => v * 0.7);
    return [
      [[-0.55, 0.55, -0.35], [0.55, 1.15, 0.35], c],
      [[-0.2, 0.56, -0.36], [0.25, 1.1, 0.36], white],
      [[0.55, 0.75, -0.25], [0.95, 1.2, 0.25], c],
      [[0.95, 0.8, -0.15], [1.0, 0.98, 0.15], [0.9, 0.7, 0.65]],
      [[0.65, 1.2, -0.3], [0.72, 1.32, -0.2], white],
      [[0.65, 1.2, 0.2], [0.72, 1.32, 0.3], white],
      ...[[-0.45, -0.3], [-0.45, 0.15], [0.3, -0.3], [0.3, 0.15]].map(([a, b]) => [[a, 0, b], [a + 0.15, 0.55, b + 0.15], dark])
    ];
  }
  if (m.type === 'creeper') {
    const flashing = m.fuse > 0 && Math.floor(m.fuse * 8) % 2 === 0;
    const body = flashing ? [1, 1, 1] : c, face = [0.08, 0.12, 0.08];
    return [
      ...[[-0.3, -0.25], [-0.3, 0.05], [0.1, -0.25], [0.1, 0.05]].map(([a, b]) => [[a, 0, b], [a + 0.2, 0.35, b + 0.2], body.map((v) => v * 0.8)]),
      [[-0.15, 0.35, -0.22], [0.15, 1.25, 0.22], body],
      [[-0.25, 1.25, -0.25], [0.25, 1.75, 0.25], body],
      [[0.25, 1.52, -0.17], [0.27, 1.64, -0.05], face],
      [[0.25, 1.52, 0.05], [0.27, 1.64, 0.17], face],
      [[0.25, 1.32, -0.08], [0.27, 1.52, 0.08], face]
    ];
  }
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
  gl.uniform1f(U(colorProgram, 'uMobSky'), skyAt(Math.floor(eye[0]), Math.floor(eye[1]), Math.floor(eye[2])));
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
let pickedSlot = null; // 0~35 가방, 100~126 열린 상자
let openChest = null; // 열린 상자 위치 키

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
  const air = stats.querySelector('.air');
  air.hidden = player.air >= 10;
  air.textContent = '○'.repeat(player.air) + '·'.repeat(10 - player.air);
}

const effectsBox = document.getElementById('effects');
// 마크처럼 오른쪽 위에 작은 아이콘 + 남은 시간. 10초 남으면 깜빡인다
let effectsKey = '';
function drawEffects() {
  const list = Object.entries(effects).filter(([, v]) => v > 0);
  const key = list.map(([k, v]) => `${k}${Math.ceil(v)}`).join();
  if (key === effectsKey) return;
  effectsKey = key;
  effectsBox.replaceChildren(...list.map(([k, v]) => {
    const el = document.createElement('div');
    el.className = `effect ${k}${v <= 10 ? ' ending' : ''}`;
    el.title = EFFECTS[k].name;
    const sec = Math.ceil(v), time = document.createElement('span');
    time.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    el.append(iconCanvas(EFFECTS[k].icon, 32), time);
    return el;
  }));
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
  const box = openChest ? chests.get(openChest) : null;
  const ref = (i) => (i >= 100 ? [box, i - 100] : [inventory, i]);
  const click = (i) => () => {
    const [la, ia] = pickedSlot === null ? [] : ref(pickedSlot), [lb, ib] = ref(i);
    if (pickedSlot === null) { if (lb[ib]) pickedSlot = i; }
    else {
      const a = la[ia], b = lb[ib];
      if (a && b && a.id === b.id && pickedSlot !== i && b.count < maxStack(b.id)) {
        const k = Math.min(a.count, maxStack(b.id) - b.count);
        b.count += k;
        a.count -= k;
        if (!a.count) la[ia] = null;
      } else { la[ia] = b; lb[ib] = a; }
      pickedSlot = null;
      if (box) save();
    }
    drawHotbar();
  };
  grid.replaceChildren(
    ...inventory.slice(9).map((item, k) => slotEl(item, pickedSlot === k + 9 ? 'picked' : '', click(k + 9))),
    ...inventory.slice(0, 9).map((item, k) => slotEl(item, `bottom${pickedSlot === k ? ' picked' : ''}`, click(k))));
  if (box) {
    side.replaceChildren(...box.map((item, k) => slotEl(item, pickedSlot === k + 100 ? 'picked' : '', click(k + 100))));
  } else if (survival()) {
    const table = nearBlock(TABLE, 4);
    side.replaceChildren(...RECIPES.map((r) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'recipe';
      const can = () => r.need.every(([id, n]) => countItem(id) >= n) && (!r.table || table);
      row.disabled = !can();
      const txt = document.createElement('span');
      txt.textContent = `${itemName(r.out[0])}${r.out[1] > 1 ? ` ×${r.out[1]}` : ''} ← ${r.need.map(([id, n]) => `${itemName(id)} ${n}`).join(', ')}${r.table && !table ? ' (제작대 옆에서)' : ''}`;
      row.append(iconCanvas(r.out[0], 28), txt);
      row.addEventListener('click', () => {
        if (!can()) return;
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

function nearBlock(id, r) {
  const px = Math.floor(player.x), py = Math.floor(player.y), pz = Math.floor(player.z);
  for (let x = px - r; x <= px + r; x++) for (let y = py - r; y <= py + r; y++) for (let z = pz - r; z <= pz + r; z++) if (get(x, y, z) === id) return true;
  return false;
}

function toggleInventory(open = !invOpen) {
  invOpen = open;
  pickedSlot = null;
  if (!open && openChest) { openChest = null; save(); }
  invPanel.hidden = !open;
  invPanel.querySelector('.side-title').textContent = openChest ? '상자' : survival() ? '만들기' : '블록 고르기 (고른 칸에 들어가요)';
  if (open) { document.exitPointerLock?.(); drawInventory(); overlay.hidden = true; }
  else canvas.requestPointerLock?.();
}

// ---------- 설정 (시야 거리·마우스 감도·시야각) ----------

const settings = { render: 4, sens: 1, fov: 70 };
try { Object.assign(settings, JSON.parse(localStorage.getItem('blocksSettings') || '{}')); } catch {}
function applySettings() {
  settings.render = Math.max(2, Math.min(8, Math.round(+settings.render) || 4));
  settings.sens = Math.max(0.2, Math.min(3, +settings.sens || 1));
  settings.fov = Math.max(50, Math.min(110, Math.round(+settings.fov) || 70));
  RENDER = settings.render;
  for (const [k, id, fmt] of [['render', 'setRender', (v) => `${v}조각`], ['sens', 'setSens', (v) => `${v.toFixed(1)}배`], ['fov', 'setFov', (v) => `${v}°`]]) {
    const input = document.getElementById(id);
    input.value = settings[k];
    input.nextElementSibling.textContent = fmt(settings[k]);
  }
  try { localStorage.setItem('blocksSettings', JSON.stringify(settings)); } catch {}
}
for (const [k, id] of [['render', 'setRender'], ['sens', 'setSens'], ['fov', 'setFov']]) {
  document.getElementById(id).addEventListener('input', (e) => { settings[k] = +e.target.value; applySettings(); });
}
applySettings();

// F3: 좌표·FPS 등
const debugBox = document.getElementById('debug');
let fps = 0, fpsFrames = 0, fpsTime = 0;
function drawDebug() {
  if (debugBox.hidden) return;
  const x = Math.floor(player.x), y = Math.floor(player.y), z = Math.floor(player.z);
  const dirs = ['북(-Z)', '동(+X)', '남(+Z)', '서(-X)'];
  const facing = dirs[((Math.round(yaw / (Math.PI / 2)) % 4) + 4) % 4];
  const biome = { plains: '풀밭', desert: '사막', snow: '눈' }[biomeAt(x, z)];
  const clock = Math.floor(((dayTime * 24 + 6) % 24));
  debugBox.textContent = [
    `블록월드  ${fps} FPS`,
    `XYZ: ${player.x.toFixed(2)} / ${player.y.toFixed(2)} / ${player.z.toFixed(2)}`,
    `블록: ${x} ${y} ${z}  조각: ${Math.floor(x / CS)} ${Math.floor(z / CS)}`,
    `보는 방향: ${facing}`,
    `지형: ${biome}  시간: ${clock}시  하늘빛: ${skyAt(x, y + 1, z).toFixed(2)}`,
    `불러온 조각: ${chunks.size}  몹: ${mobs.length}  시야: ${RENDER}조각`,
    `씨앗: ${seed}  모드: ${survival() ? '야생' : '창작'}${net.role ? `  멀티: ${net.role === 'host' ? '방장' : '손님'}` : ''}`
  ].join('\n');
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
  const k = 0.0025 * settings.sens;
  yaw += e.movementX * k;
  pitch = Math.max(-1.55, Math.min(1.55, pitch - e.movementY * k));
});
canvas.addEventListener('mousedown', (e) => {
  if (!locked) return;
  if (e.button === 0) mouseDown = true;
  if (e.button === 2) use();
});
document.addEventListener('mouseup', (e) => { if (e.button === 0) mouseDown = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('wheel', (e) => { if (locked) select(selected + Math.sign(e.deltaY)); }, { passive: true });

document.addEventListener('keydown', (e) => {
  if (e.target.closest?.('input')) return;
  if (e.code === 'F3') { e.preventDefault(); debugBox.hidden = !debugBox.hidden; return; }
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
  fuses = [];
  edits = new Map();
  const validSlot = (s) => (s && (isBlock(s.id) || ITEMS[s.id]) && s.count > 0 ? s : null);
  chests = new Map(Array.isArray(opts.chests) ? opts.chests.filter((c) => Array.isArray(c?.[1])).map(([k, slots]) => [k, slots.map(validSlot)]) : []);
  effects = { nv: 0, speed: 0, regen: 0 };
  for (const k of Object.keys(effects)) if (Number.isFinite(opts.effects?.[k])) effects[k] = opts.effects[k];
  for (const [k, list] of Object.entries(opts.edits || {})) edits.set(k, new Map(list));
  dayTime = Number.isFinite(opts.time) ? opts.time : 0.1;
  inventory = Array.isArray(opts.inv) && opts.inv.length === 36
    ? opts.inv.map(validSlot)
    : new Array(36).fill(null);
  if (!opts.inv && mode === 'creative') CREATIVE_PALETTE.slice(0, 9).forEach((id, i) => { inventory[i] = { id, count: maxStack(id) }; });
  selected = Number.isInteger(opts.sel) ? opts.sel : 0;
  dead = false;
  document.getElementById('death').hidden = true;
  const p = opts.player;
  if (p && Number.isFinite(p.x)) {
    loadAround(p.x, p.z);
    Object.assign(player, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, fly: mode === 'creative' && !!p.fly, hp: p.hp ?? 20, food: p.food ?? 20,
      air: p.air ?? 10, spawn: p.spawn && [p.spawn.x, p.spawn.y, p.spawn.z].every(Number.isInteger) ? p.spawn : null, fallStart: null });
    yaw = p.yaw || 0;
    pitch = p.pitch || 0;
  } else {
    player.spawn = null;
    respawn();
    player.fly = false;
  }
  started = true;
  drawEffects();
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

// 내 근처 횃불 (손에 든 횃불도 빛난다)
let torchList = new Float32Array(MAX_TORCHES * 3).fill(1e5);
function gatherTorches(eye) {
  const all = [];
  const pcx = Math.floor(eye[0] / CS), pcz = Math.floor(eye[2] / CS);
  for (const c of chunks.values()) if (Math.abs(c.cx - pcx) <= 1 && Math.abs(c.cz - pcz) <= 1) for (const t of c.torches) all.push(t);
  if (held()?.id === TORCH) all.push([eye[0], eye[1] - 0.4, eye[2]]);
  all.sort((a, b) => Math.hypot(a[0] - eye[0], a[1] - eye[1], a[2] - eye[2]) - Math.hypot(b[0] - eye[0], b[1] - eye[1], b[2] - eye[2]));
  torchList = new Float32Array(MAX_TORCHES * 3).fill(1e5);
  all.slice(0, MAX_TORCHES).forEach((t, i) => torchList.set(t, i * 3));
}

function setFogUniforms(p, mvp, eye) {
  gl.uniformMatrix4fv(U(p, 'uMvp'), false, mvp);
  gl.uniform3fv(U(p, 'uEye'), eye);
  gl.uniform3fv(U(p, 'uSky'), skyColor());
  gl.uniform1f(U(p, 'uFog'), (RENDER - 0.5) * CS);
  gl.uniform1f(U(p, 'uLight'), dayLight());
  gl.uniform1f(U(p, 'uNv'), effects.nv > 0 ? 1 : 0);
  gl.uniform3fv(U(p, 'uTorch'), torchList);
}

function drawChunkBuffers(which, count) {
  const pos = A(blockProgram, 'aPos'), uv = A(blockProgram, 'aUv'), sh = A(blockProgram, 'aShade'), sk = A(blockProgram, 'aSky');
  for (const c of chunks.values()) {
    if (!c[count]) continue;
    gl.bindBuffer(gl.ARRAY_BUFFER, c[which]);
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(uv);
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 28, 12);
    gl.enableVertexAttribArray(sh);
    gl.vertexAttribPointer(sh, 1, gl.FLOAT, false, 28, 20);
    gl.enableVertexAttribArray(sk);
    gl.vertexAttribPointer(sk, 1, gl.FLOAT, false, 28, 24);
    gl.drawArrays(gl.TRIANGLES, 0, c[count]);
  }
  gl.disableVertexAttribArray(uv);
  gl.disableVertexAttribArray(sh);
  gl.disableVertexAttribArray(sk);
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
    if (!dead) { updateBreaking(dt); updateMobs(dt); updateEffects(dt); }
    if (net.role !== 'guest') updateFuses(dt);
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
  gatherTorches(eye);
  fpsFrames++;
  if (now - fpsTime > 1000) { fps = Math.round(fpsFrames * 1000 / (now - fpsTime)); fpsFrames = 0; fpsTime = now; drawDebug(); }
  const mvp = multiply(perspective(settings.fov * Math.PI / 180, canvas.width / canvas.height, 0.05, RENDER * CS * 1.6), viewMatrix(eye, yaw, pitch));

  gl.useProgram(blockProgram);
  setFogUniforms(blockProgram, mvp, eye);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(U(blockProgram, 'uTex'), 0);
  gl.uniform1f(U(blockProgram, 'uAlpha'), 1);
  drawChunkBuffers('buf', 'count');
  // 불붙은 TNT 는 하얗게 깜빡인다
  const fuseBoxes = fuses.filter((f) => Math.floor(f.t * 6) % 2 === 0).map((f) => ({ x: f.x + 0.5, y: f.y, z: f.z + 0.5, dir: 0, boxes: [[[-0.52, -0.02, -0.52], [0.52, 1.02, 0.52], [1, 1, 1]]] }));
  drawMobs(mvp, eye, [...mobs, ...otherBodies(), ...fuseBoxes]);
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
  document.body.classList.toggle('nv', effects.nv > 0);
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
      this.broadcast({ t: 'm', list: mobs.map((m) => [m.id, m.type, +m.x.toFixed(2), +m.y.toFixed(2), +m.z.toFixed(2), +m.dir.toFixed(2), m.hurt > 0 ? 1 : 0, +(m.fuse || 0).toFixed(2)]) });
      this.broadcast({ t: 'f', list: fuses.map((f) => [f.x, f.y, f.z, +f.t.toFixed(2)]) });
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
  else if (m.t === 'e' && validEdit(m)) {
    // 방장 상자는 손님이 지울 수 없다 (안에 든 게 사라지니까)
    if (get(m.x, m.y, m.z) === CHEST) { net.sendTo(id, { t: 'e', x: m.x, y: m.y, z: m.z, id: CHEST }); return; }
    setBlock(m.x, m.y, m.z, m.id, true);
    net.broadcast(m, id);
  } else if (m.t === 'tnt' && [m.x, m.y, m.z].every(Number.isInteger)) lightTnt(m.x, m.y, m.z, 3);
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
    for (const [id, type, x, y, z, dir, hurt, fuse] of m.list) if (MOB_TYPES[type]) mobs.push({ id, type, x, y, z, dir, hurt: hurt ? 0.3 : 0, fuse: +fuse || 0, w: MOB_TYPES[type].w, h: MOB_TYPES[type].h });
  } else if (m.t === 'f' && Array.isArray(m.list)) {
    fuses = m.list.filter((f) => f.every(Number.isFinite)).map(([x, y, z, t]) => ({ x, y, z, t }));
  } else if (m.t === 'x' && [m.x, m.y, m.z].every(Number.isFinite)) {
    if (Math.hypot(m.x - player.x, m.y - player.y, m.z - player.z) < 16) hurtFlash = Math.max(hurtFlash, 0.5);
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
  get effects() { return effects; }, get chests() { return chests; }, get fuses() { return fuses; }, get settings() { return settings; },
  use, useBlock, explode, biomeAt, skyAt, get torches() { return torchList; }, get time() { return dayTime; }, finishBreak, select,
  setMode: (m) => { mode = m; drawStats(); }, get debugText() { return debugBox.textContent; },
  teleport: (x, z) => { player.x = x; player.z = z; loadAround(x, z); player.y = columnTop(Math.floor(x), Math.floor(z)).y + 1; player.fallStart = null; }
};
