// 블록월드: 마크처럼 블록을 부수고 놓는 1인칭 게임. three.js 같은 라이브러리 없이 WebGL 로 직접 그린다
// (학교 크롬북에서도 가볍게 돌도록). 끝없이 이어지는 맵, 야생(체력·배고픔·제작·몹)과 창작 모드, 낮과 밤.
// 월드는 이 브라우저에 저장된다.

// ---------- 블록과 아이템 ----------

const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, LOG = 4, LEAVES = 5, SAND = 6, PLANK = 7, GLASS = 8, BRICK = 9, COBBLE = 10,
  BEDROCK = 11, WATER = 12, COAL_ORE = 13, IRON_ORE = 14, DIAMOND_ORE = 15, TABLE = 16, CHEST = 17, BED = 18, TORCH = 19,
  FLOWER_RED = 20, FLOWER_YELLOW = 21, TALL_GRASS = 22, CACTUS = 23, SNOW_GRASS = 24, TNT = 25,
  OBSIDIAN = 26, NETHERRACK = 27, SOUL_SAND = 28, GLOWSTONE = 29, LAVA = 30, NETHER_PORTAL = 31, END_STONE = 32, END_PORTAL = 33, DRAGON_EGG = 34,
  STONE_BRICK = 35, END_FRAME = 36, END_FRAME_EYE = 37;
const STICK = 100, WOOD_PICK = 101, STONE_PICK = 102, WOOD_SWORD = 103, STONE_SWORD = 104, MEAT = 105, APPLE = 106, COAL = 107,
  IRON_INGOT = 108, DIAMOND = 109, IRON_PICK = 110, DIAMOND_PICK = 111, IRON_SWORD = 112, DIAMOND_SWORD = 113, BOTTLE = 114,
  POTION_NV = 115, POTION_SPEED = 116, POTION_REGEN = 117, STEAK = 118, GUNPOWDER = 119, LEATHER = 120,
  BUCKET = 121, WATER_BUCKET = 122, LAVA_BUCKET = 123, FLINT_STEEL = 124, BOW = 125, ARROW = 126, BLAZE_ROD = 127, BLAZE_POWDER = 128,
  ENDER_PEARL = 129, ENDER_EYE = 130;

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
  [TORCH]: { tex: [31, 31, 31], name: '횃불', hard: 0, plant: true, light: true, glow: true },
  [FLOWER_RED]: { tex: [32, 32, 32], name: '빨간 꽃', hard: 0, plant: true },
  [FLOWER_YELLOW]: { tex: [33, 33, 33], name: '노란 꽃', hard: 0, plant: true },
  [TALL_GRASS]: { tex: [34, 34, 34], name: '풀', hard: 0, plant: true, drop: null },
  [CACTUS]: { tex: [36, 35, 36], name: '선인장', hard: 0.4, clear: true },
  [SNOW_GRASS]: { tex: [37, 38, 2], name: '눈 덮인 잔디', hard: 0.75, drop: DIRT },
  [TNT]: { tex: [40, 39, 40], name: 'TNT', hard: 0, use: true },
  [OBSIDIAN]: { tex: [54, 54, 54], name: '흑요석', hard: 50, pick: 4 },
  [NETHERRACK]: { tex: [55, 55, 55], name: '네더랙', hard: 2, pick: 1 },
  [SOUL_SAND]: { tex: [56, 56, 56], name: '영혼 모래', hard: 0.8 },
  [GLOWSTONE]: { tex: [57, 57, 57], name: '발광석', hard: 0.4, light: true, glow: true },
  [LAVA]: { tex: [58, 58, 58], name: '용암', liquid: true, light: true, glow: true },
  [NETHER_PORTAL]: { tex: [59, 59, 59], name: '네더 차원문', portal: true, glow: true },
  [END_STONE]: { tex: [60, 60, 60], name: '엔드 돌', hard: 6, pick: 1 },
  [END_PORTAL]: { tex: [61, 61, 61], name: '엔드 차원문', hard: 3, portal: true, glow: true },
  [DRAGON_EGG]: { tex: [62, 62, 62], name: '드래곤 알', hard: 3 },
  [STONE_BRICK]: { tex: [73, 73, 73], name: '석재 벽돌', hard: 7.5, pick: 1 },
  [END_FRAME]: { tex: [74, 75, 60], name: '엔드 차원문 틀', hard: Infinity },
  [END_FRAME_EYE]: { tex: [76, 75, 60], name: '엔드 차원문 틀 (눈)', hard: Infinity }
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
  [LEATHER]: { name: '가죽', icon: 53 },
  [BUCKET]: { name: '양동이', icon: 63 },
  [WATER_BUCKET]: { name: '물 양동이', icon: 64, tool: true },
  [LAVA_BUCKET]: { name: '용암 양동이', icon: 65, tool: true },
  [FLINT_STEEL]: { name: '부싯돌과 부시', icon: 66, tool: true },
  [BOW]: { name: '활', icon: 67, tool: true },
  [ARROW]: { name: '화살', icon: 68 },
  [BLAZE_ROD]: { name: '블레이즈 막대', icon: 69 },
  [BLAZE_POWDER]: { name: '블레이즈 가루', icon: 70 },
  [ENDER_PEARL]: { name: '엔더 진주', icon: 71 },
  [ENDER_EYE]: { name: '엔더의 눈', icon: 72 }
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
  { out: [BRICK, 2], need: [[DIRT, 2], [COAL, 1]] },
  { out: [BUCKET, 1], need: [[IRON_INGOT, 3]], table: true },
  { out: [FLINT_STEEL, 1], need: [[IRON_INGOT, 1], [COBBLE, 1]] },
  { out: [BOW, 1], need: [[STICK, 3], [LEATHER, 2]], table: true },
  { out: [ARROW, 4], need: [[STICK, 1], [COBBLE, 1]] },
  { out: [BLAZE_POWDER, 2], need: [[BLAZE_ROD, 1]] },
  { out: [ENDER_EYE, 1], need: [[ENDER_PEARL, 1], [BLAZE_POWDER, 1]] },
];
const CREATIVE_PALETTE = [GRASS, DIRT, STONE, COBBLE, LOG, PLANK, LEAVES, GLASS, BRICK, SAND, SNOW_GRASS, CACTUS,
  COAL_ORE, IRON_ORE, DIAMOND_ORE, BEDROCK, TABLE, CHEST, BED, TORCH, TNT, FLOWER_RED, FLOWER_YELLOW, TALL_GRASS,
  WOOD_PICK, STONE_PICK, IRON_PICK, DIAMOND_PICK, WOOD_SWORD, STONE_SWORD, IRON_SWORD, DIAMOND_SWORD,
  POTION_NV, POTION_SPEED, POTION_REGEN, BOTTLE, MEAT, STEAK, APPLE, STICK, COAL, IRON_INGOT, DIAMOND, GUNPOWDER, LEATHER,
  OBSIDIAN, NETHERRACK, SOUL_SAND, GLOWSTONE, END_STONE, STONE_BRICK, END_FRAME, END_PORTAL, DRAGON_EGG, FLINT_STEEL, BUCKET, WATER_BUCKET, LAVA_BUCKET,
  BOW, ARROW, BLAZE_ROD, BLAZE_POWDER, ENDER_PEARL, ENDER_EYE];

// ---------- 그림 (16x16 픽셀 그림을 코드로 만들어 한 장에 모은다) ----------

const TILE = 16, ATLAS_COLS = 8, ATLAS_ROWS = 10;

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
  // 네더·엔드 블록
  each((x, y) => px(54, x, y, vary(rand() < 0.12 ? [70, 40, 110] : [22, 16, 36], 14)));
  each((x, y) => px(55, x, y, vary((x * 3 + y * 5) % 7 < 2 ? [90, 30, 30] : [125, 45, 45], 26)));
  each((x, y) => px(56, x, y, vary(Math.hypot((x % 8) - 4, (y % 8) - 4) < 1.6 ? [50, 36, 28] : [88, 68, 52], 20)));
  each((x, y) => px(57, x, y, vary((x + y) % 5 === 0 ? [255, 240, 170] : (x * y) % 3 === 0 ? [200, 140, 60] : [240, 200, 110], 30)));
  each((x, y) => px(58, x, y, vary(Math.sin(x * 0.9 + y * 0.5) + Math.sin(y * 1.3 - x * 0.4) > 0.6 ? [255, 210, 60] : [230, 100, 20], 30)));
  each((x, y) => px(59, x, y, vary(Math.sin(x * 0.8 + y * 1.1) > 0.3 ? [170, 80, 240] : [100, 30, 180], 30), 200));
  each((x, y) => px(60, x, y, vary(rand() < 0.1 ? [200, 200, 150] : [225, 225, 170], 16)));
  each((x, y) => px(61, x, y, rand() < 0.07 ? [200, 255, 230] : vary([10, 20, 30], 10)));
  each((x, y) => px(62, x, y, vary(rand() < 0.15 ? [140, 40, 170] : [20, 10, 30], 10)));
  // 아이템: 양동이 3종, 부싯돌과 부시, 활, 화살, 블레이즈 막대·가루, 엔더 진주, 엔더의 눈
  const bucket = (t, liquid) => each((x, y) => {
    const inside = y >= 5 && y <= 13 && x >= 3 + (y - 5) / 4 && x <= 12 - (y - 5) / 4;
    if (inside) px(t, x, y, y === 5 && liquid ? liquid : y === 5 ? [60, 60, 60] : vary([190, 190, 190], 20));
    if (y === 4 && x >= 3 && x <= 12) px(t, x, y, [150, 150, 150]);
  });
  bucket(63, null);
  bucket(64, [48, 96, 200]);
  bucket(65, [240, 120, 20]);
  line(66, [[4, 11], [5, 10], [6, 9], [7, 8], [3, 12]], [150, 150, 150]);
  each((x, y) => { if (x >= 9 && x <= 12 && y >= 3 && y <= 7) px(66, x, y, vary([60, 60, 60], 20)); });
  each((x, y) => { const d = Math.hypot(x - 2, y - 13); if (d > 10 && d < 11.4 && x > 1 && y < 14) px(67, x, y, [120, 86, 48]); if (Math.abs(x - y + 0) < 0.7 && x > 1 && x < 13) px(67, x, 15 - x, [230, 230, 230]); });
  line(68, diag(3, 11), [120, 86, 48]);
  line(68, [[11, 3], [12, 2], [12, 3], [11, 4], [13, 2]], [200, 200, 200]);
  line(68, [[2, 12], [3, 13], [2, 13], [3, 14]], [240, 240, 240]);
  line(69, diag(3, 12), [255, 200, 40]);
  line(69, diag(4, 11).map(([x, y]) => [x, y - 1]), [255, 240, 120]);
  each((x, y) => { if (Math.hypot(x - 7.5, y - 9) < 5 && rand() < 0.8) px(70, x, y, vary([250, 170, 30], 50)); });
  each((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 6) px(71, x, y, d < 2.5 ? [40, 120, 110] : vary([20, 70, 70], 20)); });
  each((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 6) px(72, x, y, d < 1.5 ? [10, 10, 10] : d < 3.5 ? [120, 200, 80] : vary([40, 110, 90], 20)); });
  // 요새: 석재 벽돌, 엔드 차원문 틀 (위·옆·눈 낀 위)
  each((x, y) => { const row = Math.floor(y / 4), mortar = y % 4 === 3 || (x + (row % 2) * 8) % 16 === 15; px(73, x, y, mortar ? vary([80, 80, 80], 10) : vary([128, 128, 128], 22)); });
  const frameTop = (t, eye) => each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5);
    px(t, x, y, d < 3.6 ? (eye ? (d < 1.3 ? [10, 10, 10] : [60, 150, 100]) : vary([25, 55, 55], 10)) : vary(x < 2 || y < 2 || x > 13 || y > 13 ? [170, 180, 130] : [200, 210, 160], 14));
  });
  frameTop(74, false);
  each((x, y) => px(75, x, y, y < 4 ? vary([55, 105, 95], 16) : vary([205, 210, 160], 16)));
  frameTop(76, true);
  return canvas;
}

// ---------- 월드 (16x16 조각을 필요할 때 만들고, 멀어지면 버린다) ----------

const CS = 16, SY = 64, SEA = 18;
let RENDER = 4; // 내 주변 몇 조각까지 그리는지 (설정에서 바꿀 수 있음)
let seed = 1;
let mode = 'survival'; // 'survival' | 'creative'
const chunks = new Map(); // "cx,cz" → { cx, cz, blocks, buf, count, wbuf, wcount, dirty }
let edits = new Map(); // "cx,cz" → Map(조각 안 번호 → id). 처음 지형에서 바뀐 블록만

let dim = 'over'; // 'over' 오버월드 | 'nether' 네더 | 'end' 엔드
const DIMS = ['over', 'nether', 'end'];
const ckey = (cx, cz) => `${cx},${cz}`;
// 바뀐 블록 저장 키: 오버월드는 예전 그대로, 네더·엔드는 앞에 이름을 붙인다
const ekey = (cx, cz, d = dim) => (d === 'over' ? ckey(cx, cz) : `${d}|${ckey(cx, cz)}`);
const lidx = (x, y, z) => (y * CS + z) * CS + x;

function get(x, y, z) {
  if (y < 0) return BEDROCK;
  if (y >= SY) return AIR;
  const c = chunks.get(ckey(Math.floor(x / CS), Math.floor(z / CS)));
  if (!c) return AIR;
  return c.blocks[lidx(x - c.cx * CS, y, z - c.cz * CS)];
}
const solid = (id) => id !== AIR && !BLOCKS[id]?.liquid && !BLOCKS[id]?.plant && !BLOCKS[id]?.portal; // 몸이 부딪히는 블록
const aimable = (id) => id !== AIR && !BLOCKS[id]?.liquid && id !== NETHER_PORTAL; // 조준해서 부술 수 있는 블록 (풀·횃불 포함)
const seeThrough = (id) => id === AIR || !!BLOCKS[id]?.clear || !!BLOCKS[id]?.liquid || !!BLOCKS[id]?.plant || id === NETHER_PORTAL;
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
const NETHER_LAVA = 14, END_TOP = 40, END_SPAWN = { x: 50, z: 0 };
const PILLARS = Array.from({ length: 8 }, (_, i) => ({
  x: Math.round(Math.cos(i * Math.PI / 4) * 30), z: Math.round(Math.sin(i * Math.PI / 4) * 30), top: 47 + (i * 3) % 10, r: 2 + (i % 2)
}));
function heightAt(x, z) {
  const base = noise2(x / 64, z / 64, 1) * 0.55 + noise2(x / 24, z / 24, 2) * 0.3 + noise2(x / 8, z / 8, 3) * 0.15;
  const hills = Math.max(0, noise2(x / 90, z / 90, 4) - 0.55) * 60; // 군데군데 높은 산
  return Math.floor(10 + base * 20 + hills);
}
const treeAt = (x, z) => hash2(x * 3 + 11, z * 5 + 7, 5) < 0.012;

function generateChunk(cx, cz) {
  const blocks = new Uint8Array(CS * SY * CS);
  if (dim === 'nether') genNether(cx, cz, blocks);
  else if (dim === 'end') genEnd(cx, cz, blocks);
  else genOver(cx, cz, blocks);
  const mine = edits.get(ekey(cx, cz));
  if (mine) for (const [i, id] of mine) blocks[i] = id;
  return blocks;
}

function genOver(cx, cz, blocks) {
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
      if (y > 1 && !beach && caveAt(x, y, z)) id = y <= 6 ? LAVA : AIR; // 깊은 동굴 바닥은 용암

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
  for (const sh of strongholds()) {
    if (sh.x + SH_R < cx * CS || sh.x - SH_R > cx * CS + CS - 1 || sh.z + SH_R < cz * CS || sh.z - SH_R > cz * CS + CS - 1) continue;
    buildStronghold(sh, (x, y, z, id) => set(x - cx * CS, y, z - cz * CS, id));
  }
}

// ---- 요새: 시작 지점에서 300~520칸 떨어진 땅속에 3개. 엔드 차원문 방 + 복도 4개(끝에 상자) ----
let shCache = null;
function strongholds() {
  if (shCache?.seed === seed) return shCache.list;
  const a0 = hash2(3, 5, 50) * Math.PI * 2;
  const list = [0, 1, 2].map((i) => {
    const a = a0 + i * Math.PI * 2 / 3, r = 300 + hash2(i, 9, 51) * 220;
    const x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r);
    return { x, z, y: Math.max(5, Math.min(14, heightAt(x, z) - 12)) };
  });
  shCache = { seed, list };
  return list;
}
const SH_R = 38;
const SH_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const corridorLen = (sh, i) => 16 + Math.floor(hash2(sh.x + i, sh.z, 53) * 12);
function strongholdChests(sh) {
  return [0, 2].map((i) => { const [dx, dz] = SH_DIRS[i], end = (dx ? 7 : 8) + corridorLen(sh, i) - 1; return [sh.x + dx * end, sh.y + 1, sh.z + dz * end]; });
}
function buildStronghold(sh, put) {
  const { x: sx, y: sy, z: sz } = sh;
  const wall = (x, y, z) => put(x, y, z, hash2(x * 3 + y, z * 5 - y, 52) < 0.15 ? COBBLE : STONE_BRICK);
  for (let x = sx - 7; x <= sx + 7; x++) for (let z = sz - 8; z <= sz + 8; z++) for (let y = sy - 1; y <= sy + 7; y++) {
    const edge = x === sx - 7 || x === sx + 7 || z === sz - 8 || z === sz + 8 || y <= sy || y === sy + 7;
    if (edge) wall(x, y, z); else put(x, y, z, AIR);
  }
  SH_DIRS.forEach(([dx, dz], i) => {
    const half = dx ? 7 : 8, len = corridorLen(sh, i);
    for (let t = 0; t <= len; t++) {
      const cx = sx + dx * (half + t), cz = sz + dz * (half + t);
      for (let o = -2; o <= 2; o++) for (let h = 0; h <= 4; h++) {
        const x = cx + (dz ? o : 0), z = cz + (dx ? o : 0), y = sy + h;
        const shell = Math.abs(o) === 2 || h === 0 || h === 4 || t === len;
        if (!shell) put(x, y, z, AIR);
        else if (t > 0) wall(x, y, z);
      }
    }
    const mid = half + Math.floor(len / 2);
    put(sx + dx * mid + (dz ? 1 : 0), sy + 1, sz + dz * mid + (dx ? 1 : 0), TORCH);
  });
  for (const [x, y, z] of strongholdChests(sh)) put(x, y, z, CHEST);
  for (const [a, b] of [[-5, -6], [5, -6], [-5, 6], [5, 6]]) put(sx + a, sy + 1, sz + b, TORCH);
  // 엔드 차원문: 틀 12칸 (10% 는 눈이 이미 끼워져 있음), 가운데 아래는 용암 웅덩이
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { put(sx + i, sy, sz + j, LAVA); put(sx + i, sy + 1, sz + j, AIR); }
  for (let i = -1; i <= 1; i++) for (const [fx, fz] of [[sx + i, sz - 2], [sx + i, sz + 2], [sx - 2, sz + i], [sx + 2, sz + i]]) {
    put(fx, sy + 1, fz, hash2(fx * 7, fz * 3, 54) < 0.1 ? END_FRAME_EYE : END_FRAME);
  }
}

// 네더: 네더랙 속 커다란 굴, 아래는 용암 바다, 천장엔 발광석, 바닥 군데군데 영혼 모래
function genNether(cx, cz, blocks) {
  for (let lx = 0; lx < CS; lx++) for (let lz = 0; lz < CS; lz++) {
    const x = cx * CS + lx, z = cz * CS + lz;
    for (let y = 0; y < SY; y++) {
      let id;
      if (y === 0 || y === SY - 1 || (y >= SY - 3 && hash2(x * 3 + y, z, 30) < 0.5) || (y <= 2 && hash2(x, z * 3 + y, 31) < 0.5)) id = BEDROCK;
      else {
        const n = noise3(x / 26, y / 16, z / 26, 20) * 0.7 + noise3(x / 9, y / 8, z / 9, 21) * 0.3 + ((y - 27) / 30) ** 2 * 0.45;
        id = n < 0.58 ? (y <= NETHER_LAVA ? LAVA : AIR) : NETHERRACK;
      }
      blocks[lidx(lx, y, lz)] = id;
    }
    const soul = noise2(x / 14, z / 14, 22) > 0.68;
    for (let y = SY - 3; y > 1; y--) {
      const i = lidx(lx, y, lz), above = blocks[lidx(lx, y + 1, lz)], below = blocks[lidx(lx, y - 1, lz)];
      if (soul && blocks[i] === NETHERRACK && above === AIR) { blocks[i] = SOUL_SAND; if (below === NETHERRACK) blocks[lidx(lx, y - 1, lz)] = SOUL_SAND; }
      if (blocks[i] === AIR && above === NETHERRACK && hash2(x * 11 + y, z * 7, 32) < 0.035) {
        blocks[i] = GLOWSTONE;
        if (below === AIR && hash2(x, z + y, 33) < 0.5) blocks[lidx(lx, y - 1, lz)] = GLOWSTONE;
      }
    }
  }
}

// 엔드: 허공에 떠 있는 엔드 돌 섬, 흑요석 기둥 8개(위에 엔드 수정), 가운데 기반암 분수
function genEnd(cx, cz, blocks) {
  for (let lx = 0; lx < CS; lx++) for (let lz = 0; lz < CS; lz++) {
    const x = cx * CS + lx, z = cz * CS + lz, r = Math.hypot(x, z), edge = 64 + noise2(x / 20, z / 20, 40) * 18;
    const put = (y, id) => { if (y > 0 && y < SY) blocks[lidx(lx, y, lz)] = id; };
    if (r < edge) {
      const top = r < 9 ? END_TOP : END_TOP + Math.floor(noise2(x / 12, z / 12, 41) * 2.5);
      const depth = Math.max(3, Math.floor((1 - r / edge) * 22 + noise2(x / 8, z / 8, 42) * 4));
      for (let y = top - depth; y <= top; y++) put(y, END_STONE);
    }
    if (r <= 3.5) { put(END_TOP, BEDROCK); if (r > 2.5) put(END_TOP + 1, BEDROCK); }
    if (x === 0 && z === 0) for (let y = END_TOP + 1; y <= END_TOP + 4; y++) put(y, BEDROCK);
    for (const p of PILLARS) if (Math.hypot(x - p.x, z - p.z) <= p.r + 0.3) for (let y = END_TOP - 8; y <= p.top; y++) put(y, OBSIDIAN);
    // 도착하는 곳: 흑요석 발판
    if (Math.abs(x - END_SPAWN.x) <= 2 && Math.abs(z - END_SPAWN.z) <= 2) { put(END_TOP, OBSIDIAN); for (let y = END_TOP + 1; y <= END_TOP + 3; y++) put(y, AIR); }
  }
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
const onLocalEdit = (x, y, z, id) => { if (net.role) net.broadcast({ t: 'e', x, y, z, id, d: dim }); };

function setBlock(x, y, z, id, remote = false, d = dim) {
  if (y < 1 || y >= SY) return;
  if (d !== dim) { // 다른 차원(친구가 있는 곳)의 블록: 저장만 해 둔다
    const cx = Math.floor(x / CS), cz = Math.floor(z / CS), key = ekey(cx, cz, d);
    if (!edits.has(key)) edits.set(key, new Map());
    edits.get(key).set(lidx(x - cx * CS, y, z - cz * CS), id);
    save();
    return;
  }
  const cx = Math.floor(x / CS), cz = Math.floor(z / CS), c = ensureChunk(cx, cz), key = ekey(cx, cz);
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
      v: 2, seed, mode, dim, end: endState, edits: e, time: dayTime, inv: inventory, sel: selected, effects, chests: [...chests],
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
  uniform vec3 uSky; uniform float uFog; uniform float uLight; uniform float uNv; uniform float uAmbient; uniform vec3 uTorch[${MAX_TORCHES}];
  vec3 fogged(vec3 rgb, float dist, vec3 pos, float sky) {
    float day = uLight * min(sky, 1.0), torch = 0.0;
    for (int i = 0; i < ${MAX_TORCHES}; i++) torch = max(torch, 1.0 - distance(pos, uTorch[i]) / 9.0);
    torch = clamp(torch, 0.0, 1.0);
    float base = max(day, uAmbient), l = max(base, torch);
    vec3 lit = rgb * l * mix(vec3(1.0), vec3(1.15, 0.95, 0.7), torch > base ? torch - base : 0.0);
    if (sky > 1.5) lit = rgb; // 스스로 빛나는 블록 (용암·발광석·횃불·차원문)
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
      const sky = BLOCKS[id].glow ? 2 : skyAt(x, y, z), torch = BLOCKS[id].light, w = torch ? 0.2 : 0.45, h = torch ? 0.75 : 1;
      for (const [ax, az, bx, bz] of [[-w, -w, w, w], [-w, w, w, -w]]) {
        const q = [[ax, 0, az], [bx, 0, bz], [bx, h, bz], [ax, h, az]], uvq = [[0, 1], [1, 1], [1, 1 - h], [0, 1 - h]];
        for (const order of [[0, 1, 2, 0, 2, 3], [0, 2, 1, 0, 3, 2]]) for (const k of order) {
          solidData.push(x + 0.5 + q[k][0], y + q[k][1], z + 0.5 + q[k][2],
            u0 + (eps + uvq[k][0] * (1 - 2 * eps)) / ATLAS_COLS, v0 + (eps + uvq[k][1] * (1 - 2 * eps)) / ATLAS_ROWS, torch ? 1.6 : 0.9, sky);
        }
      }
      continue;
    }
    const liquid = !!BLOCKS[id].liquid, trans = water || id === NETHER_PORTAL, glow = !!BLOCKS[id].glow;
    // 빛나는 블록은 주변을 밝힌다 (용암은 겉면만)
    if (BLOCKS[id].light && (id !== LAVA || (y + 1 < SY && c.blocks[lidx(lx, y + 1, lz)] !== LAVA))) c.torches.push([x + 0.5, y + 0.8, z + 0.5]);
    for (const f of FACES) {
      const nx = lx + f.n[0], ny = y + f.n[1], nz = lz + f.n[2];
      const nb = nx >= 0 && nz >= 0 && nx < CS && nz < CS ? (ny < 0 ? BEDROCK : ny >= SY ? AIR : c.blocks[lidx(nx, ny, nz)]) : get(x + f.n[0], y + f.n[1], z + f.n[2]);
      if (liquid) { if (nb === id || (nb !== AIR && !BLOCKS[nb]?.clear && !BLOCKS[nb]?.plant && !(water && nb === LAVA))) continue; }
      else if (!seeThrough(nb) || (nb === id && (BLOCKS[id].clear || trans))) continue;
      const t = BLOCKS[id].tex[f.side];
      const u0 = (t % ATLAS_COLS) / ATLAS_COLS, v0 = Math.floor(t / ATLAS_COLS) / ATLAS_ROWS;
      const out = trans ? waterData : solidData;
      const top = liquid && get(x, y + 1, z) !== id ? -0.12 : 0; // 물·용암 윗면은 조금 낮게
      const sky = glow ? 2 : skyAt(x + f.n[0], y + f.n[1], z + f.n[2]);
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
let shots = []; // 날아가는 것: 화살·불덩이·엔더 진주 { type, x, y, z, vx, vy, vz, owner, life }
let endState = { dragonDead: false, crystals: new Array(8).fill(true) };
let portalTime = 0, portalBlocked = false, lavaTimer = 0, bowCooldown = 0;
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

// 다시 태어날 곳 (오버월드): 침대가 있으면 침대, 없으면 처음 자리
function homePoint() {
  const b = player.spawn;
  if (b) {
    loadAround(b.x, b.z);
    if (get(b.x, b.y, b.z) === BED) return { x: b.x + 0.5, y: b.y + 1, z: b.z + 0.5 };
    player.spawn = null;
    toast('침대가 없어져서 처음 자리에서 다시 태어났어요');
  }
  const sp = findSpawn();
  loadAround(sp.x, sp.z);
  return { x: sp.x, y: columnTop(Math.floor(sp.x), Math.floor(sp.z)).y + 1, z: sp.z };
}

function respawn() {
  if (dim !== 'over') switchDim('over'); // 네더·엔드에서 죽어도 오버월드에서 다시 태어난다
  Object.assign(player, homePoint(), { vx: 0, vy: 0, vz: 0, hp: 20, food: 20, air: 10, fallStart: null });
}

// 다른 차원으로: 지금 조각·몹을 버리고 새로 만든다
function switchDim(to) {
  dim = to;
  net.adoptUntil = performance.now() + 1500;
  net.wasAuth = false;
  for (const key of [...chunks.keys()]) dropChunk(key);
  mobs.length = 0;
  fuses = [];
  shots = [];
  breaking = null;
  portalTime = 0;
}

function placePlayer(x, y, z) {
  loadAround(x, z);
  Object.assign(player, { x, y, z, vx: 0, vy: 0, vz: 0, fallStart: null });
}

// 차원문 지나가기
function travel(kind) {
  if (kind === END_PORTAL) {
    if (dim === 'end') {
      switchDim('over');
      const p = homePoint();
      placePlayer(p.x, p.y, p.z);
      toast('오버월드로 돌아왔어요');
    } else {
      switchDim('end');
      placePlayer(END_SPAWN.x + 0.5, END_TOP + 1, END_SPAWN.z + 0.5);
      if (net.role) setTimeout(setupEnd, 1600); // 친구가 이미 싸우던 드래곤이 있으면 그걸 이어받는다
      else setupEnd();
      toast(endState.dragonDead ? '엔드에 왔어요' : '엔드에 왔어요! 엔더 드래곤을 물리치면 돌아가는 문이 열려요');
    }
    saveNow();
    return;
  }
  const to = dim === 'nether' ? 'over' : 'nether', scale = to === 'nether' ? 1 / 8 : 8;
  const tx = Math.floor(player.x * scale), tz = Math.floor(player.z * scale);
  switchDim(to);
  loadAround(tx, tz);
  const p = findPortal(tx, tz, 16) || buildPortal(tx, tz);
  placePlayer(p.x + 0.5, p.y, p.z + 0.5);
  portalBlocked = true;
  toast(to === 'nether' ? '네더에 왔어요! 용암 조심하세요' : '오버월드로 돌아왔어요');
  saveNow();
}

function findPortal(tx, tz, r) {
  let best = null, bd = Infinity;
  for (let x = tx - r; x <= tx + r; x++) for (let z = tz - r; z <= tz + r; z++) for (let y = 1; y < SY - 1; y++) {
    if (get(x, y, z) !== NETHER_PORTAL || get(x, y - 1, z) === NETHER_PORTAL) continue;
    const d = Math.hypot(x - tx, z - tz);
    if (d < bd) { bd = d; best = { x, y, z }; }
  }
  return best;
}

// 도착한 곳에 차원문이 없으면 흑요석 발판과 문을 만든다
function buildPortal(tx, tz) {
  let y;
  if (dim === 'nether') {
    // 근처에서 바닥이 있고 탁 트인 곳을 찾는다 (없으면 파서 만든다)
    y = 30;
    const open = (x, yy, z) => {
      for (let a = x - 1; a <= x + 2; a++) for (let c = z - 2; c <= z + 2; c++) {
        if (!solid(get(a, yy - 1, c)) && Math.abs(c - z) <= 1) return false;
        for (let k = 0; k <= 3; k++) if (get(a, yy + k, c) !== AIR) return false;
      }
      return true;
    };
    search: for (let r = 0; r <= 10; r += 2) for (let dx = -r; dx <= r; dx += 2) for (let dz = -r; dz <= r; dz += 2) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      for (let yy = 20; yy < 50; yy++) if (open(tx + dx, yy, tz + dz)) { tx += dx; tz += dz; y = yy; break search; }
    }
  } else y = Math.min(SY - 6, columnTop(tx, tz).y + 1);
  for (let x = tx - 1; x <= tx + 2; x++) for (let z = tz - 1; z <= tz + 1; z++) {
    setBlock(x, y - 1, z, OBSIDIAN);
    for (let k = 0; k <= 3; k++) setBlock(x, y + k, z, AIR);
  }
  for (let k = -1; k <= 3; k++) { setBlock(tx - 1, y + k, tz, OBSIDIAN); setBlock(tx + 2, y + k, tz, OBSIDIAN); }
  setBlock(tx, y + 3, tz, OBSIDIAN);
  setBlock(tx + 1, y + 3, tz, OBSIDIAN);
  for (let k = 0; k < 3; k++) { setBlock(tx, y + k, tz, NETHER_PORTAL); setBlock(tx + 1, y + k, tz, NETHER_PORTAL); }
  return { x: tx + 0.5, y, z: tz };
}

// 흑요석 틀 (안쪽 2×3 이상) 찾기
function portalFrame(x, y, z) {
  for (const [ax, az] of [[1, 0], [0, 1]]) {
    let by = y;
    while (by > y - 22 && by > 1 && get(x, by - 1, z) === AIR) by--;
    if (get(x, by - 1, z) !== OBSIDIAN) continue;
    let lx = x, lz = z, n = 0;
    while (n++ < 22 && get(lx - ax, by, lz - az) === AIR && get(lx - ax, by - 1, lz - az) === OBSIDIAN) { lx -= ax; lz -= az; }
    if (get(lx - ax, by, lz - az) !== OBSIDIAN) continue;
    let w = 0, h = 0;
    while (w < 22 && get(lx + ax * w, by, lz + az * w) === AIR) w++;
    while (h < 22 && get(lx, by + h, lz) === AIR) h++;
    if (w < 2 || w > 21 || h < 3 || h > 21) continue;
    let ok = true;
    for (let i = 0; i < w && ok; i++) {
      if (get(lx + ax * i, by - 1, lz + az * i) !== OBSIDIAN || get(lx + ax * i, by + h, lz + az * i) !== OBSIDIAN) ok = false;
      for (let j = 0; j < h && ok; j++) if (get(lx + ax * i, by + j, lz + az * i) !== AIR) ok = false;
    }
    for (let j = 0; j < h && ok; j++) if (get(lx - ax, by + j, lz - az) !== OBSIDIAN || get(lx + ax * w, by + j, lz + az * w) !== OBSIDIAN) ok = false;
    if (ok) return { lx, by, lz, ax, az, w, h };
  }
  return null;
}

function lightPortal(x, y, z) {
  const f = portalFrame(x, y, z);
  if (!f) { toast('흑요석으로 문 틀을 만들고 안쪽에 불을 붙여요 (안쪽 2×3 이상)'); return false; }
  for (let i = 0; i < f.w; i++) for (let j = 0; j < f.h; j++) setBlock(f.lx + f.ax * i, f.by + j, f.lz + f.az * i, NETHER_PORTAL);
  return true;
}

// 틀이 부서지면 차원문도 꺼진다
function breakPortalNear(x, y, z) {
  const todo = [[x + 1, y, z], [x - 1, y, z], [x, y + 1, z], [x, y - 1, z], [x, y, z + 1], [x, y, z - 1]], seen = new Set();
  while (todo.length && seen.size < 600) {
    const [a, b, c] = todo.pop(), k = `${a},${b},${c}`;
    if (seen.has(k) || get(a, b, c) !== NETHER_PORTAL) continue;
    seen.add(k);
    setBlock(a, b, c, AIR);
    todo.push([a + 1, b, c], [a - 1, b, c], [a, b + 1, c], [a, b - 1, c], [a, b, c + 1], [a, b, c - 1]);
  }
}

// 바닥 찾기 (네더처럼 천장이 있는 곳에서 몹을 낳을 때)
function findFloor(x, z, from, to) {
  for (let y = from; y >= to; y--) {
    const id = get(x, y, z);
    if (id === AIR && get(x, y + 1, z) === AIR && solid(get(x, y - 1, z))) return y;
  }
  return null;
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
  unlockGame();
  inventory = new Array(36).fill(null); // 죽으면 가진 걸 잃는다
  effects = { nv: 0, speed: 0, regen: 0 };
  document.getElementById('deathCause').textContent = cause;
  document.getElementById('death').hidden = false;
  overlay.hidden = true;
  drawHotbar();
}

function physics(dt) {
  const fx0 = Math.floor(player.x), fz0 = Math.floor(player.z);
  const feet = get(fx0, Math.floor(player.y + 0.2), fz0), body = get(fx0, Math.floor(player.y + 1), fz0);
  player.inWater = feet === WATER;
  player.inLava = feet === LAVA || body === LAVA;
  const onSoul = player.onGround && get(fx0, Math.floor(player.y - 0.05), fz0) === SOUL_SAND;
  // 차원문: 네더 문은 잠깐 서 있어야, 엔드 문은 바로
  const inPortal = [feet, body].includes(END_PORTAL) ? END_PORTAL : [feet, body].includes(NETHER_PORTAL) ? NETHER_PORTAL : 0;
  if (!inPortal) { portalTime = 0; portalBlocked = false; }
  else if (!portalBlocked) {
    portalTime += dt;
    if (portalTime >= (inPortal === END_PORTAL ? 0 : survival() ? 2.5 : 0.8)) { portalTime = 0; portalBlocked = true; travel(inPortal); return; }
  }
  const shift = keys.has('ShiftLeft') || keys.has('ShiftRight');
  let fx = 0, fz = 0;
  if (keys.has('KeyW')) { fx += Math.sin(yaw); fz -= Math.cos(yaw); }
  if (keys.has('KeyS')) { fx -= Math.sin(yaw); fz += Math.cos(yaw); }
  if (keys.has('KeyD')) { fx += Math.cos(yaw); fz += Math.sin(yaw); }
  if (keys.has('KeyA')) { fx -= Math.cos(yaw); fz -= Math.sin(yaw); }
  // 터치 조이스틱 (앞뒤·옆, 끝까지 밀면 달리기)
  const stickLen = Math.min(1, Math.hypot(touchMove.x, touchMove.y));
  if (stickLen > 0.1) {
    const f = -touchMove.y, st = touchMove.x;
    fx += Math.sin(yaw) * f + Math.cos(yaw) * st;
    fz += -Math.cos(yaw) * f + Math.sin(yaw) * st;
  }
  const analog = stickLen > 0.1 && !['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((k) => keys.has(k)) ? stickLen : 1;
  const moving = fx !== 0 || fz !== 0;
  const sprint = (shift || (stickLen > 0.95 && -touchMove.y > 0.8)) && !player.fly && moving;
  const speed = (player.fly ? 10 : player.inLava ? 1.6 : player.inWater ? 2.6 : sprint ? 6.2 : 4.3) * (effects.speed > 0 ? 1.4 : 1) * (onSoul ? 0.45 : 1);
  const len = Math.hypot(fx, fz) || 1;
  player.vx = (fx / len) * speed * analog;
  player.vz = (fz / len) * speed * analog;
  if (player.fly) player.vy = keys.has('Space') ? 8 : shift ? -8 : 0;
  else if (player.inWater || player.inLava) player.vy = keys.has('Space') ? (player.inLava ? 2.5 : 3.5) : Math.max(player.vy - 10 * dt, player.inLava ? -1.5 : -2.5);
  else {
    player.vy = Math.max(player.vy - 28 * dt, -40);
    if (keys.has('Space') && player.onGround) player.vy = 8.6;
  }
  const wasOnGround = player.onGround;
  const { landed } = moveBox(player, dt, W, H);
  // 떨어진 높이만큼 다침 (3칸까지는 괜찮음)
  if (player.fly || player.inWater || player.inLava) player.fallStart = null;
  else if (!wasOnGround && player.vy < 0 && player.fallStart === null) player.fallStart = player.y;
  if (landed && player.fallStart !== null) {
    const dist = player.fallStart - player.y;
    if (dist > 3.5) damage(Math.floor(dist - 3), '높은 곳에서 떨어졌어요');
    player.fallStart = null;
  }
  player.onGround = landed;
  if (player.y < -20) { damage(100, dim === 'end' ? '엔드의 허공으로 떨어졌어요' : '세상 밖으로 떨어졌어요'); if (!survival()) respawn(); }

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
    // 용암
    lavaTimer = Math.max(0, lavaTimer - dt);
    if (player.inLava && lavaTimer === 0) { lavaTimer = 0.5; damage(4, '용암에 빠졌어요'); }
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

function raycast(maxDist = 5, liquids = false) {
  const ox = player.x, oy = player.y + EYE, oz = player.z, [dx, dy, dz] = lookDir();
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz);
  const tdx = Math.abs(1 / dx), tdy = Math.abs(1 / dy), tdz = Math.abs(1 / dz);
  let tx = (sx > 0 ? x + 1 - ox : ox - x) * tdx, ty = (sy > 0 ? y + 1 - oy : oy - y) * tdy, tz = (sz > 0 ? z + 1 - oz : oz - z) * tdz;
  let normal = [0, 0, 0], t = 0;
  while (t <= maxDist) {
    const id = get(x, y, z);
    if (aimable(id) || (liquids && BLOCKS[id]?.liquid)) return { x, y, z, normal, t };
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
  if (id === OBSIDIAN) breakPortalNear(x, y, z);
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
  if (!isAuth()) net.send({ t: 'a', id: hit.mob.id, dmg, dx, dz, d: dim }); // 몹은 이 차원 담당 컴퓨터에서 움직인다
  else hitMob(hit.mob, dmg, dx, dz, null);
  return true;
}

function hitMob(m, dmg, dx, dz, byPeer) {
  const t = MOB_TYPES[m.type];
  m.hp -= dmg;
  m.hurt = 0.3;
  // 피글린·엔더맨은 때리면 화가 난다 (피글린은 주변 친구들도)
  if (t.neutral) {
    m.angry = true;
    if (m.type === 'piglin') for (const o of mobs) if (o.type === 'piglin' && Math.hypot(o.x - m.x, o.z - m.z) < 16) o.angry = true;
  }
  if (!t.fixed && !t.boss) {
    m.vx += dx * 6;
    m.vz += dz * 6;
    m.vy = t.fly ? 2 : 5;
  }
  if (m.hp <= 0) killMob(m, byPeer);
}

function use() {
  const item = held();
  const look = raycast();
  // 쓰는 블록 (상자 열기, 침대에서 자기, TNT 불붙이기)
  if (look && BLOCKS[get(look.x, look.y, look.z)]?.use) { useBlock(look.x, look.y, look.z); return; }
  if (item?.id === ENDER_EYE) {
    if (look && get(look.x, look.y, look.z) === END_FRAME) {
      setBlock(look.x, look.y, look.z, END_FRAME_EYE);
      if (survival()) takeItem(ENDER_EYE, 1);
      checkEndPortal(look.x, look.y, look.z);
    } else throwEye();
    return;
  }
  if ([BUCKET, WATER_BUCKET, LAVA_BUCKET].includes(item?.id)) { useBucket(item); return; }
  if (item?.id === FLINT_STEEL) {
    if (look && get(look.x, look.y, look.z) === OBSIDIAN) {
      const x = look.x + look.normal[0], y = look.y + look.normal[1], z = look.z + look.normal[2];
      if (get(x, y, z) === AIR) lightPortal(x, y, z);
    }
    return;
  }
  if (item?.id === BOW) { shootBow(); return; }
  if (item?.id === ENDER_PEARL) { throwPearl(); return; }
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
    if (!chests.has(openChest)) chests.set(openChest, chestLoot(x, y, z));
    toggleInventory(true);
  } else if (id === BED) {
    if (dim !== 'over') { // 마크처럼 네더·엔드에서는 침대가 터진다
      if (net.role === 'guest') return toast('여기서는 잘 수 없어요');
      setBlock(x, y, z, AIR);
      explode(x + 0.5, y + 0.5, z + 0.5, 4);
      return;
    }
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
    if (!isAuth()) net.send({ t: 'tnt', x, y, z, d: dim });
    else lightTnt(x, y, z, 3);
  }
}

// 양동이: 물·용암 뜨기/붓기. 물을 용암에 부으면 흑요석
function useBucket(item) {
  const hit = raycast(5, true);
  if (!hit) return;
  const id = get(hit.x, hit.y, hit.z);
  const swap = (to) => {
    if (!survival()) return;
    if (item.count > 1) { item.count--; addItem(to); } else inventory[selected] = { id: to, count: 1 };
    drawHotbar();
  };
  if (item.id === BUCKET) {
    if (id === WATER || id === LAVA) { setBlock(hit.x, hit.y, hit.z, AIR); swap(id === WATER ? WATER_BUCKET : LAVA_BUCKET); }
    return;
  }
  const fill = item.id === WATER_BUCKET ? WATER : LAVA;
  if (id === LAVA && fill === WATER) { setBlock(hit.x, hit.y, hit.z, OBSIDIAN); swap(BUCKET); toast('치익! 흑요석이 생겼어요'); return; }
  if (BLOCKS[id]?.liquid) return;
  const x = hit.x + hit.normal[0], y = hit.y + hit.normal[1], z = hit.z + hit.normal[2], here = get(x, y, z);
  if (here !== AIR && !BLOCKS[here]?.plant) return;
  if (fill === WATER && dim === 'nether') { toast('네더에서는 물이 바로 증발해요'); swap(BUCKET); return; }
  const near = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([a, b, c]) => [x + a, y + b, z + c]);
  if (fill === LAVA && near.some(([a, b, c]) => get(a, b, c) === WATER)) setBlock(x, y, z, OBSIDIAN);
  else {
    setBlock(x, y, z, fill);
    if (fill === WATER) for (const [a, b, c] of near) if (get(a, b, c) === LAVA) setBlock(a, b, c, OBSIDIAN);
  }
  swap(BUCKET);
}

function shootBow() {
  if (bowCooldown > 0) return;
  if (survival() && !countItem(ARROW)) { toast('화살이 없어요'); return; }
  bowCooldown = 0.5;
  if (survival()) takeItem(ARROW, 1);
  const d = lookDir(), sp = 32, o = [player.x + d[0] * 0.6, player.y + EYE + d[1] * 0.6, player.z + d[2] * 0.6];
  const v = [d[0] * sp, d[1] * sp + 1, d[2] * sp];
  if (!isAuth()) net.send({ t: 'shoot', x: o[0], y: o[1], z: o[2], vx: v[0], vy: v[1], vz: v[2], d: dim });
  else addShot('arrow', o, v, 'me');
}

function throwPearl() {
  if (bowCooldown > 0) return;
  bowCooldown = 0.5;
  if (survival()) takeItem(ENDER_PEARL, 1);
  const d = lookDir(), sp = 22;
  addShot('pearl', [player.x + d[0] * 0.6, player.y + EYE + d[1] * 0.6, player.z + d[2] * 0.6], [d[0] * sp, d[1] * sp + 2, d[2] * sp], 'me');
}

const SHOT = {
  arrow: { g: 16, dmg: 6 },
  fire: { g: 0, dmg: 5, cause: '블레이즈 불덩이에 맞았어요' },
  dfire: { g: 0, dmg: 8, r: 2.5, cause: '엔더 드래곤의 불덩이에 맞았어요' },
  pearl: { g: 16 }
};
function addShot(type, o, v, owner) { shots.push({ type, x: o[0], y: o[1], z: o[2], vx: v[0], vy: v[1], vz: v[2], owner, life: 8 }); }

// 화살·불덩이는 방장(혼자면 나) 컴퓨터가 맞았는지 정한다. 엔더 진주는 던진 사람 컴퓨터가
function updateShots(dt) {
  bowCooldown = Math.max(0, bowCooldown - dt);
  for (const s of [...shots]) {
    if (s.type === 'eye') { updateEye(s, dt); continue; }
    s.life -= dt;
    const done = () => shots.splice(shots.indexOf(s), 1);
    if (s.life <= 0) { done(); continue; }
    const mine = s.type === 'pearl' || isAuth(), st = SHOT[s.type];
    for (let i = 0; i < 4; i++) {
      const h = dt / 4;
      s.vy -= st.g * h;
      s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
      const hitBlock = solid(get(Math.floor(s.x), Math.floor(s.y), Math.floor(s.z)));
      if (!mine) { if (hitBlock) { done(); break; } continue; }
      if (s.type === 'pearl') {
        if (hitBlock || s.y < -10) { done(); pearlLand(s); break; }
        continue;
      }
      if (s.type === 'arrow') {
        const m = mobs.find((m) => s.x > m.x - m.w - 0.2 && s.x < m.x + m.w + 0.2 && s.z > m.z - m.w - 0.2 && s.z < m.z + m.w + 0.2 && s.y > m.y - 0.1 && s.y < m.y + m.h + 0.1);
        if (m) { const l = Math.hypot(s.vx, s.vz) || 1; hitMob(m, st.dmg, s.vx / l * 0.5, s.vz / l * 0.5, s.owner === 'me' ? null : s.owner); done(); break; }
        if (hitBlock) { done(); break; }
        continue;
      }
      // 불덩이: 사람에게 맞거나 블록에 닿으면 터진다
      const touch = (p) => Math.hypot(p.x - s.x, p.y + 0.9 - s.y, p.z - s.z) < (st.r ? 1.2 : 0.9);
      const people = [...[...others].filter(([id, o]) => o.d === dim && (net.role !== 'host' || net.peers.has(id))).map(([id, o]) => ({ ...o, peer: id }))];
      if (!dead) people.push({ x: player.x, y: player.y, z: player.z, peer: null });
      if (hitBlock || people.some(touch)) {
        for (const p of people) {
          const d = Math.hypot(p.x - s.x, p.y + 0.9 - s.y, p.z - s.z);
          if (d > (st.r || 1.1)) continue;
          if (p.peer) sendPeer(p.peer, { t: 'h', n: st.dmg, cause: st.cause });
          else damage(st.dmg, st.cause);
        }
        done();
        break;
      }
    }
  }
}

function pearlLand(s) {
  if (dead) return;
  let x = Math.floor(s.x), y = Math.max(1, Math.floor(s.y)), z = Math.floor(s.z);
  // 블록 안에 박혔으면 뒤로 조금 물러난 곳
  const l = Math.hypot(s.vx, s.vy, s.vz) || 1;
  for (let k = 0; k < 6 && solid(get(x, y, z)); k++) { s.x -= s.vx / l * 0.3; s.y -= s.vy / l * 0.3; s.z -= s.vz / l * 0.3; x = Math.floor(s.x); y = Math.floor(s.y); z = Math.floor(s.z); }
  if (s.y < 0) return;
  while (y < SY - 2 && (solid(get(x, y, z)) || solid(get(x, y + 1, z)))) y++;
  Object.assign(player, { x: s.x, y, z: s.z, vx: 0, vy: 0, vz: 0, fallStart: null });
  damage(2, '엔더 진주로 순간이동하다 다쳤어요');
}

// 요새 상자에는 처음 열 때 보물이 들어 있다
function chestLoot(x, y, z) {
  const slots = new Array(27).fill(null);
  if (dim !== 'over' || !strongholds().some((sh) => strongholdChests(sh).some((c) => c[0] === x && c[1] === y && c[2] === z))) return slots;
  const table = [[IRON_INGOT, 1, 5], [APPLE, 1, 3], [ENDER_PEARL, 1, 2], [DIAMOND, 0, 2], [OBSIDIAN, 0, 3], [STEAK, 1, 3], [ARROW, 4, 12]];
  table.forEach(([id, min, max], k) => {
    const n = min + Math.floor(hash2(x * 13 + k, z * 7 - k, 55) * (max - min + 1));
    if (n > 0) slots[Math.floor(hash2(x + k * 3, z - k, 56) * 27)] ??= { id, count: n };
  });
  return slots;
}

// 엔더의 눈: 던지면 가장 가까운 요새 쪽으로 날아간다. 요새 바로 근처면 땅속으로 들어간다
function throwEye() {
  if (dim !== 'over') { toast('여기서는 엔더의 눈이 날아가지 않아요'); return; }
  if (bowCooldown > 0) return;
  bowCooldown = 0.6;
  const sh = strongholds().reduce((a, b) => (Math.hypot(a.x - player.x, a.z - player.z) < Math.hypot(b.x - player.x, b.z - player.z) ? a : b));
  if (survival()) takeItem(ENDER_EYE, 1);
  const hd = Math.hypot(sh.x + 0.5 - player.x, sh.z + 0.5 - player.z);
  shots.push({ type: 'eye', x: player.x, y: player.y + EYE, z: player.z, vx: 0, vy: 0, vz: -1, owner: 'me', life: 4, tx: sh.x + 0.5, tz: sh.z + 0.5, dist: Math.min(12, hd), dive: hd < 14, flown: 0 });
}
function updateEye(s, dt) {
  const dx = s.tx - s.x, dz = s.tz - s.z, hd = Math.hypot(dx, dz);
  if (s.flown < s.dist && hd > 0.3) {
    const sp = 7 * dt;
    s.x += dx / hd * sp; s.z += dz / hd * sp; s.flown += sp; s.y += 1.6 * dt;
    s.vx = dx / hd; s.vz = dz / hd;
  } else if (s.dive) s.y -= 3 * dt;
  s.life -= dt;
  if (s.life > 0) return;
  shots.splice(shots.indexOf(s), 1);
  if (Math.random() < 0.8) { addItem(ENDER_EYE); toast('엔더의 눈이 떨어져서 다시 주웠어요'); } else toast('엔더의 눈이 깨졌어요');
}

// 틀 12칸에 눈이 다 들어가면 가운데 3×3 이 엔드 차원문이 된다
function checkEndPortal(x, y, z) {
  for (let cx = x - 3; cx <= x + 3; cx++) for (let cz = z - 3; cz <= z + 3; cz++) {
    let ok = true;
    for (let i = -1; i <= 1 && ok; i++) for (const [a, b] of [[cx + i, cz - 2], [cx + i, cz + 2], [cx - 2, cz + i], [cx + 2, cz + i]]) if (get(a, y, b) !== END_FRAME_EYE) { ok = false; break; }
    if (!ok) continue;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) setBlock(cx + i, y, cz + j, END_PORTAL);
    toast('엔드 차원문이 열렸어요!');
    return true;
  }
  return false;
}

function lightTnt(x, y, z, t) {
  if (get(x, y, z) !== TNT || fuses.some((f) => f.x === x && f.y === y && f.z === z)) return;
  fuses.push({ x, y, z, t });
}

// 펑! 둘레의 블록을 부수고 가까운 사람·몹을 다치게 한다 (방장/혼자일 때만 계산)
function explode(cx, cy, cz, r, noBlocks = false) {
  const R = noBlocks ? -1 : Math.ceil(r);
  for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) {
    if (Math.hypot(dx, dy, dz) > r + (Math.random() - 0.5) * 0.8) continue;
    const x = Math.floor(cx) + dx, y = Math.floor(cy) + dy, z = Math.floor(cz) + dz, id = get(x, y, z);
    if (id === AIR || id === BEDROCK || BLOCKS[id]?.liquid || id === CHEST || id === OBSIDIAN || BLOCKS[id]?.portal) continue;
    if (id === TNT) { lightTnt(x, y, z, 0.4 + Math.random() * 0.6); continue; }
    setBlock(x, y, z, AIR);
  }
  const hurt = (px, py, pz) => { const d = Math.hypot(px - cx, py + 0.9 - cy, pz - cz); return d < r * 2 ? Math.round((1 - d / (r * 2)) * 22) : 0; };
  const mine = hurt(player.x, player.y, player.z);
  if (mine) { damage(mine, '폭발에 휘말렸어요'); player.vy = 7; }
  hurtFlash = Math.max(hurtFlash, 0.6);
  for (const [id, o] of others) { const n = o.d === dim && hurt(o.x, o.y, o.z); if (n) sendPeer(id, { t: 'h', n, cause: '폭발에 휘말렸어요' }); }
  for (const m of [...mobs]) { const n = hurt(m.x, m.y, m.z); if (n && mobs.includes(m)) hitMob(m, n, Math.sign(m.x - cx) * 0.5, Math.sign(m.z - cz) * 0.5, null); }
  sendAll({ t: 'x', x: cx, y: cy, z: cz, d: dim });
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
  zombie: { hp: 20, speed: 2.3, w: 0.3, h: 1.8, color: [0.25, 0.55, 0.3], hostile: true, night: true, dmg: 3, kill: '좀비에게 당했어요', drops: [[MEAT, 0, 1]] },
  creeper: { hp: 20, speed: 2.0, w: 0.3, h: 1.7, color: [0.35, 0.75, 0.35], hostile: true, night: true, drops: [[GUNPOWDER, 1, 2]] },
  enderman: { hp: 40, speed: 3.2, w: 0.3, h: 2.9, color: [0.08, 0.08, 0.1], neutral: true, night: true, dmg: 7, kill: '엔더맨에게 당했어요', drops: [[ENDER_PEARL, 0, 1]] },
  piglin: { hp: 20, speed: 2.4, w: 0.3, h: 1.8, color: [0.88, 0.58, 0.56], neutral: true, dmg: 5, kill: '좀비 피글린에게 당했어요', drops: [[MEAT, 0, 1]] },
  blaze: { hp: 20, speed: 2.5, w: 0.35, h: 1.7, color: [0.95, 0.75, 0.2], hostile: true, fly: true, drops: [[BLAZE_ROD, 0, 1]] },
  crystal: { hp: 1, speed: 0, w: 0.6, h: 1.6, color: [0.95, 0.5, 0.85], fixed: true, drops: [] },
  dragon: { hp: 200, speed: 14, w: 2, h: 2.2, color: [0.2, 0.18, 0.24], boss: true, dmg: 6, kill: '엔더 드래곤에게 당했어요', drops: [] }
};
let spawnTimer = 0;
let mobSeq = 0;

function spawnMob(type, x, z, y) {
  let fy = y;
  if (fy === undefined) {
    const top = columnTop(Math.floor(x), Math.floor(z));
    if (BLOCKS[top.id]?.liquid || top.y < 1) return null;
    fy = top.y + 1;
    x = Math.floor(x) + 0.5;
    z = Math.floor(z) + 0.5;
  }
  const t = MOB_TYPES[type];
  const m = { id: ++mobSeq, type, x, y: fy, z, vx: 0, vy: 0, vz: 0, hp: t.hp, w: t.w, h: t.h,
    dir: Math.random() * Math.PI * 2, think: 0, walking: false, hurt: 0, hitCooldown: 0, onGround: false, fuse: 0, angry: false, shoot: 2 };
  mobs.push(m);
  return m;
}

function killMob(m, byPeer) {
  if (!mobs.includes(m)) return;
  mobs.splice(mobs.indexOf(m), 1);
  for (const [item, min, max] of MOB_TYPES[m.type].drops) {
    const n = min + Math.floor(Math.random() * (max - min + 1));
    if (!n) continue;
    if (byPeer) sendPeer(byPeer, { t: 'g', item, n }); // 잡은 사람에게
    else addItem(item, n);
  }
  if (m.type === 'crystal') {
    if (m.idx >= 0) { endState.crystals[m.idx] = false; syncEnd(); }
    explode(m.x, m.y + 0.8, m.z, 3, true);
  }
  if (m.type === 'dragon') dragonDefeated();
}

// ---- 엔드: 엔더 드래곤과 엔드 수정 ----

function setupEnd() {
  if (dim !== 'end' || !isAuth() || endState.dragonDead || mobs.some((m) => m.type === 'dragon')) return;
  PILLARS.forEach((p, i) => { if (endState.crystals[i] && !mobs.some((m) => m.type === 'crystal' && m.idx === i)) spawnMob('crystal', p.x + 0.5, p.z + 0.5, p.top + 1).idx = i; });
  const d = spawnMob('dragon', 0, -40, 52);
  Object.assign(d, { phase: 'circle', ang: -Math.PI / 2, timer: 8 });
}

function dragonDefeated() {
  endState.dragonDead = true;
  // 가운데 분수에 돌아가는 차원문과 드래곤 알
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) {
    const r = Math.hypot(x, z);
    if (r <= 2.5 && (x || z)) setBlock(x, END_TOP + 1, z, END_PORTAL);
  }
  setBlock(0, END_TOP + 5, 0, DRAGON_EGG);
  const text = '엔더 드래곤을 물리쳤어요! 가운데 차원문으로 돌아갈 수 있어요';
  toast(text);
  sendAll({ t: 'msg', text });
  hurtFlash = 0;
  syncEnd();
}

function updateDragon(m, dt) {
  const target = nearestPlayer(m);
  m.hurt = Math.max(0, m.hurt - dt);
  m.hitCooldown = Math.max(0, m.hitCooldown - dt);
  m.timer -= dt;
  const fight = survival() && target.alive;
  let goal = null, speed = 14;
  if (m.phase === 'circle') {
    m.ang += dt * 0.3;
    goal = [Math.cos(m.ang) * 38, 52 + Math.sin(m.ang * 2) * 3, Math.sin(m.ang) * 38];
    if (m.timer <= 0) {
      const r = Math.random();
      if (fight && r < 0.45) { m.phase = 'swoop'; m.timer = 6; }
      else if (r < 0.75) { m.phase = 'perch'; m.timer = 15; }
      else {
        m.timer = 4 + Math.random() * 4;
        if (fight) { // 불덩이
          const o = [m.x + Math.cos(m.dir) * 4, m.y + 1.2, m.z + Math.sin(m.dir) * 4], d = [target.x - o[0], target.y + 1 - o[1], target.z - o[2]], l = Math.hypot(...d) || 1;
          addShot('dfire', o, d.map((v) => v / l * 16), 'mob');
        }
      }
    }
  } else if (m.phase === 'swoop') {
    goal = [target.x, target.y + 0.5, target.z];
    speed = 19;
    if (m.timer <= 0 || Math.hypot(m.x - target.x, m.z - target.z) < 2) { m.phase = 'circle'; m.timer = 8 + Math.random() * 5; m.ang = Math.atan2(m.z, m.x); }
  } else if (m.phase === 'perch') {
    goal = [0, END_TOP + 1.5, 0];
    speed = 10;
    if (Math.hypot(m.x, m.y - goal[1], m.z) < 1.5) { m.phase = 'sit'; m.timer = 8; }
    else if (m.timer <= 0) { m.phase = 'circle'; m.timer = 6; }
  } else if (m.phase === 'sit') {
    m.vx = m.vy = m.vz = 0;
    m.dir += Math.atan2(Math.sin(Math.atan2(target.z - m.z, target.x - m.x) - m.dir), Math.cos(Math.atan2(target.z - m.z, target.x - m.x) - m.dir)) * Math.min(1, dt * 2);
    if (m.timer <= 0) { m.phase = 'circle'; m.timer = 8 + Math.random() * 5; m.ang = Math.atan2(m.z, m.x); m.vy = 6; }
  }
  if (goal) {
    const d = [goal[0] - m.x, goal[1] - m.y, goal[2] - m.z], l = Math.hypot(...d) || 1, k = Math.min(1, dt * 1.8);
    m.vx += (d[0] / l * speed - m.vx) * k;
    m.vy += (d[1] / l * speed - m.vy) * k;
    m.vz += (d[2] / l * speed - m.vz) * k;
    if (Math.hypot(m.vx, m.vz) > 0.5) m.dir = Math.atan2(m.vz, m.vx);
  }
  m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt;
  // 몸에 닿으면 다치고 튕겨 나간다
  if (fight && m.hitCooldown === 0 && Math.hypot(target.x - m.x, target.y + 0.9 - (m.y + 1.1), target.z - m.z) < 3.2) {
    m.hitCooldown = 1.2;
    if (target.peer) sendPeer(target.peer, { t: 'h', n: 6, cause: MOB_TYPES.dragon.kill });
    else { damage(6, MOB_TYPES.dragon.kill); player.vy = 10; }
  }
  // 엔드 수정이 남아 있으면 조금씩 낫는다
  if (m.hp < MOB_TYPES.dragon.hp && mobs.some((c) => c.type === 'crystal' && Math.hypot(c.x - m.x, c.z - m.z) < 70)) m.hp = Math.min(MOB_TYPES.dragon.hp, m.hp + dt * 1.5);
}

// 몹 입장에서 가장 가까운 사람 (나 또는 같이 하는 친구)
function nearestPlayer(m) {
  let best = { x: player.x, y: player.y, z: player.z, peer: null, alive: !dead };
  let bd = Math.hypot(player.x - m.x, player.z - m.z);
  for (const [id, o] of others) {
    const d = Math.hypot(o.x - m.x, o.z - m.z);
    if (o.d === dim && d < bd && (net.role !== 'host' || net.peers.has(id))) { bd = d; best = { x: o.x, y: o.y, z: o.z, peer: id, alive: true }; }
  }
  return best;
}

function updateMobs(dt) {
  if (!isAuth()) { for (const m of mobs) m.hurt = Math.max(0, m.hurt - dt); return; }
  const night = dayLight() < 0.45;
  // 낳기: 오버월드는 낮엔 돼지·소, 밤엔 좀비·크리퍼·엔더맨 / 네더는 좀비 피글린·블레이즈 / 엔드는 엔더맨
  spawnTimer += dt;
  if (spawnTimer > 2) {
    spawnTimer = 0;
    const a = Math.random() * Math.PI * 2, r = 18 + Math.random() * 14;
    const x = player.x + Math.cos(a) * r, z = player.z + Math.sin(a) * r;
    if (chunks.has(ckey(Math.floor(x / CS), Math.floor(z / CS)))) {
      const kind = (m) => MOB_TYPES[m.type];
      const monsters = mobs.filter((m) => kind(m).hostile || kind(m).neutral).length;
      const animals = mobs.filter((m) => !kind(m).hostile && !kind(m).neutral && !kind(m).boss && !kind(m).fixed).length;
      if (dim === 'over') {
        const roll = Math.random();
        if (night && survival() && monsters < 6) spawnMob(roll < 0.3 ? 'creeper' : roll < 0.45 ? 'enderman' : 'zombie', x, z);
        else if (!night && animals < 6 && columnTop(Math.floor(x), Math.floor(z)).id === GRASS) spawnMob(roll < 0.5 ? 'cow' : 'pig', x, z);
      } else if (dim === 'nether' && monsters < 7) {
        const fx = Math.floor(x), fz = Math.floor(z), fy = findFloor(fx, fz, Math.min(SY - 3, Math.floor(player.y) + 10), Math.max(2, Math.floor(player.y) - 12));
        if (fy !== null) spawnMob(Math.random() < 0.35 && survival() ? 'blaze' : 'piglin', fx + 0.5, fz + 0.5, fy);
      } else if (dim === 'end' && monsters < 4 && columnTop(Math.floor(x), Math.floor(z)).id === END_STONE) spawnMob('enderman', x, z);
    }
  }
  for (const m of [...mobs]) {
    if (!mobs.includes(m)) continue;
    const t = MOB_TYPES[m.type];
    if (t.boss) { updateDragon(m, dt); continue; }
    if (t.fixed) { m.hurt = Math.max(0, m.hurt - dt); continue; }
    const target = nearestPlayer(m);
    const dx = target.x - m.x, dz = target.z - m.z, dist = Math.hypot(dx, dz);
    // 너무 멀어지거나, 낮이 되면 밤 몬스터는 사라진다
    if (dist > 70 || (t.night && dim === 'over' && !night && !m.angry && Math.random() < dt * 0.2)) { mobs.splice(mobs.indexOf(m), 1); continue; }
    if (!chunks.has(ckey(Math.floor(m.x / CS), Math.floor(m.z / CS)))) continue;
    m.hurt = Math.max(0, m.hurt - dt);
    m.hitCooldown = Math.max(0, m.hitCooldown - dt);
    const chase = (t.hostile || m.angry) && survival() && target.alive && dist < 18;
    let speed = 0;
    if (m.type === 'creeper' && chase) {
      // 크리퍼: 가까이 오면 쉬익 하고 1.5초 뒤 터진다 (멀어지면 멈춤)
      m.dir = Math.atan2(dz, dx);
      const close = dist < 2.6 && Math.abs(target.y - m.y) < 2;
      if (close || m.fuse > 0) m.fuse = close || dist < 4.5 ? m.fuse + dt : 0;
      speed = m.fuse > 0 ? 0 : t.speed;
      if (m.fuse >= 1.5) { mobs.splice(mobs.indexOf(m), 1); explode(m.x, m.y + 0.8, m.z, 3); continue; }
    } else if (m.type === 'blaze' && chase) {
      // 블레이즈: 떠다니며 불덩이를 쏜다
      m.dir = Math.atan2(dz, dx);
      speed = dist > 8 ? t.speed : dist < 5 ? -t.speed * 0.6 : 0;
      m.shoot -= dt;
      if (m.shoot <= 0 && dist < 16) {
        m.shoot = 3;
        const o = [m.x, m.y + 1.4, m.z], d = [target.x - o[0], target.y + 1.2 - o[1], target.z - o[2]], l = Math.hypot(...d) || 1;
        addShot('fire', o, d.map((v) => v / l * 13), 'mob');
      }
    } else if (chase && t.dmg) {
      m.dir = Math.atan2(dz, dx);
      speed = t.speed;
      if (dist < 1.1 && Math.abs(target.y - m.y) < 1.5 && m.hitCooldown === 0) {
        m.hitCooldown = 1;
        if (target.peer) sendPeer(target.peer, { t: 'h', n: t.dmg, cause: t.kill });
        else damage(t.dmg, t.kill);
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
    if (t.fly) {
      const want = chase ? target.y + 2.5 : findFloorBelow(m) + 2.5;
      m.vy += (Math.max(-3, Math.min(3, want - m.y)) - m.vy) * k;
    } else {
      const liquid = BLOCKS[get(Math.floor(m.x), Math.floor(m.y + 0.3), Math.floor(m.z))]?.liquid;
      m.vy = liquid ? 2 : Math.max(m.vy - 28 * dt, -30);
    }
    const { landed, hitWall } = moveBox(m, dt, m.w, m.h);
    m.onGround = landed;
    if (hitWall && landed && speed > 0) m.vy = 8; // 한 칸 높이는 뛰어넘는다
    if (m.y < -20) mobs.splice(mobs.indexOf(m), 1);
  }
}

function findFloorBelow(m) {
  for (let y = Math.floor(m.y); y > 0; y--) if (solid(get(Math.floor(m.x), y, Math.floor(m.z)))) return y + 1;
  return m.y;
}

// 몹은 색깔 상자 몇 개로 그린다 ([최소, 최대, 색], 앞쪽이 +x)
function mobBoxes(m) {
  const red = [1, 0.35, 0.35];
  const c = m.hurt > 0 ? red : MOB_TYPES[m.type].color;
  const now = performance.now();
  if (m.type === 'dragon') {
    const wing = m.hurt > 0 ? red : [0.36, 0.28, 0.45], eye = [0.85, 0.3, 1], f = Math.sin(now / 260) * 0.7;
    return [
      [[-2, 0.4, -0.9], [2, 1.9, 0.9], c], // 몸통
      [[2, 0.9, -0.35], [3.6, 1.6, 0.35], c], // 목
      [[3.6, 0.7, -0.6], [5.1, 1.8, 0.6], c], // 머리
      [[5.1, 0.75, -0.4], [5.9, 1.25, 0.4], c], // 주둥이
      [[4.6, 1.4, -0.63], [4.95, 1.6, -0.4], eye], [[4.6, 1.4, 0.4], [4.95, 1.6, 0.63], eye],
      [[-4.2, 0.9, -0.4], [-2, 1.5, 0.4], c], [[-6.8, 1.0, -0.25], [-4.2, 1.4, 0.25], c], // 꼬리
      [[-1.8, 1.65, 0.3], [-1.3, 2.2, 0.5], c], [[-0.4, 1.65, -0.1], [0.1, 2.2, 0.1], c], // 등 가시
      [[-0.9, 1.6, 0.9], [1.1, 1.8, 3.6], wing], [[-0.7, 1.6 + f, 3.6], [0.9, 1.8 + f, 6.6], wing],
      [[-0.9, 1.6, -3.6], [1.1, 1.8, -0.9], wing], [[-0.7, 1.6 + f, -6.6], [0.9, 1.8 + f, -3.6], wing],
      ...[[0.8, -0.7], [0.8, 0.4], [-1.5, -0.7], [-1.5, 0.4]].map(([a, b]) => [[a, 0, b], [a + 0.5, 0.5, b + 0.3], c])
    ];
  }
  if (m.type === 'crystal') {
    const bob = Math.sin(now / 400) * 0.15;
    return [
      [[-0.5, 0, -0.5], [0.5, 0.3, 0.5], [0.25, 0.22, 0.3]],
      [[-0.3, 0.6 + bob, -0.3], [0.3, 1.2 + bob, 0.3], c],
      [[-0.42, 0.78 + bob, -0.08], [0.42, 1.02 + bob, 0.08], [0.75, 0.9, 1]],
      [[-0.08, 0.78 + bob, -0.42], [0.08, 1.02 + bob, 0.42], [0.75, 0.9, 1]]
    ];
  }
  if (m.type === 'enderman') {
    const eye = m.angry ? [1, 0.2, 0.3] : [0.8, 0.35, 1];
    return [
      [[-0.07, 0, -0.2], [0.07, 1.6, -0.06], c], [[-0.07, 0, 0.06], [0.07, 1.6, 0.2], c],
      [[-0.12, 1.6, -0.25], [0.12, 2.4, 0.25], c],
      [[-0.06, 0.9, -0.38], [0.06, 2.35, -0.26], c], [[-0.06, 0.9, 0.26], [0.06, 2.35, 0.38], c],
      [[-0.25, 2.4, -0.25], [0.25, 2.9, 0.25], c],
      [[0.25, 2.6, -0.2], [0.27, 2.66, -0.05], eye], [[0.25, 2.6, 0.05], [0.27, 2.66, 0.2], eye]
    ];
  }
  if (m.type === 'piglin') {
    const skin = c, green = m.hurt > 0 ? red : [0.45, 0.6, 0.35], cloth = m.hurt > 0 ? red : [0.45, 0.32, 0.18];
    return [
      [[-0.12, 0, -0.22], [0.12, 0.75, -0.01], cloth], [[-0.12, 0, 0.01], [0.12, 0.75, 0.22], cloth],
      [[-0.13, 0.75, -0.25], [0.13, 1.4, 0.25], skin], [[-0.13, 0.75, -0.25], [0.14, 1.1, 0.0], green],
      [[-0.24, 1.4, -0.24], [0.24, 1.86, 0.24], skin], [[0.24, 1.48, -0.12], [0.32, 1.64, 0.12], [0.95, 0.7, 0.68]],
      [[0.0, 1.2, -0.38], [0.6, 1.36, -0.25], green], [[0.0, 1.2, 0.25], [0.6, 1.36, 0.38], skin],
      [[0.5, 1.0, 0.27], [0.58, 1.7, 0.33], [0.95, 0.85, 0.3]] // 금 칼
    ];
  }
  if (m.type === 'blaze') {
    const a = now / 500, rod = m.hurt > 0 ? red : [0.95, 0.6, 0.12];
    return [
      [[-0.25, 1.2, -0.25], [0.25, 1.7, 0.25], c],
      [[0.25, 1.4, -0.15], [0.27, 1.48, -0.04], [0.1, 0.1, 0.1]], [[0.25, 1.4, 0.04], [0.27, 1.48, 0.15], [0.1, 0.1, 0.1]],
      ...[0, 1, 2, 3].map((i) => { const x = Math.cos(a + i * Math.PI / 2) * 0.45, z = Math.sin(a + i * Math.PI / 2) * 0.45, y = 0.3 + (i % 2) * 0.25; return [[x - 0.06, y, z - 0.06], [x + 0.06, y + 0.7, z + 0.06], rod]; })
    ];
  }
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
function skyColor() {
  if (dim === 'nether') return [0.24, 0.05, 0.04];
  if (dim === 'end') return [0.07, 0.04, 0.1];
  const l = dayLight();
  return [0.04 + 0.51 * l, 0.06 + 0.69 * l, 0.14 + 0.84 * l];
}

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
  if (open) { unlockGame(); drawInventory(); overlay.hidden = true; }
  else lockGame();
}

// ---------- 설정 (시야 거리·마우스 감도·시야각) ----------

const coarse = window.matchMedia?.('(pointer: coarse)').matches;
const settings = { render: coarse ? 3 : 4, sens: 1, fov: 70 }; // 폰은 조금 가깝게 (느려지지 않게)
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
    `차원: ${{ over: '오버월드', nether: '네더', end: '엔드' }[dim]}  지형: ${dim === 'over' ? biome : '-'}  시간: ${clock}시  하늘빛: ${skyAt(x, y + 1, z).toFixed(2)}`,
    `불러온 조각: ${chunks.size}  몹: ${mobs.length}  시야: ${RENDER}조각`,
    `씨앗: ${seed}  모드: ${survival() ? '야생' : '창작'}${net.role ? `  멀티: ${net.role === 'host' ? '방장' : '손님'}` : ''}`
  ].join('\n');
}

// ---------- 입력 ----------

canvas.addEventListener('click', () => { if (!locked && started && !invOpen && !dead) lockGame(); });
overlay.addEventListener('click', (e) => { if (!e.target.closest('button, input, label, form, .settings') && started) lockGame(); });
// 마우스는 포인터 잠금, 터치는 잠금 없이 '하는 중' 상태만 바꾼다
let touchMode = false;
const touchMove = { x: 0, y: 0 };
function setLocked(v) {
  locked = v;
  overlay.hidden = started && (locked || invOpen || dead);
  if (!locked) { keys.clear(); mouseDown = false; touchMove.x = touchMove.y = 0; saveNow(); }
  touchUI.hidden = !(touchMode && locked);
}
function lockGame() { if (touchMode) setLocked(true); else canvas.requestPointerLock?.(); }
function unlockGame() { if (touchMode) setLocked(false); else document.exitPointerLock?.(); }
document.addEventListener('pointerlockchange', () => { if (!touchMode) setLocked(document.pointerLockElement === canvas); });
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

// ---------- 터치 (폰·태블릿) ----------
// 왼쪽 아래를 끌면 조이스틱, 나머지를 끌면 둘러보기. 톡 = 때리기·놓기·쓰기, 꾹 = 부수기
const touchUI = document.getElementById('touch');
const stickEl = document.getElementById('stick'), knob = document.getElementById('stickKnob');
let stickTouch = null, lookTouch = null;

function enableTouch() {
  if (touchMode) return;
  touchMode = true;
  document.body.classList.add('touch');
  document.querySelector('.start').textContent = '화면을 터치하면 시작해요';
  if (document.pointerLockElement) document.exitPointerLock();
}
window.addEventListener('touchstart', enableTouch, { capture: true, passive: true });
if (coarse) enableTouch();

function startStick(t) {
  stickTouch = { id: t.identifier, cx: t.clientX, cy: t.clientY };
  stickEl.style.left = `${t.clientX}px`;
  stickEl.style.top = `${t.clientY}px`;
  stickEl.classList.add('on');
  moveStick(t);
}
function moveStick(t) {
  const R = 50;
  let dx = t.clientX - stickTouch.cx, dy = t.clientY - stickTouch.cy;
  const l = Math.hypot(dx, dy);
  if (l > R) { dx *= R / l; dy *= R / l; }
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
  touchMove.x = dx / R;
  touchMove.y = dy / R;
}
function endStick() {
  stickTouch = null;
  touchMove.x = touchMove.y = 0;
  knob.style.transform = '';
  stickEl.classList.remove('on');
  stickEl.style.left = stickEl.style.top = '';
}

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (!locked) { if (started && !invOpen && !dead) lockGame(); return; }
  for (const t of e.changedTouches) {
    if (!stickTouch && t.clientX < innerWidth * 0.4 && t.clientY > innerHeight * 0.3) { startStick(t); continue; }
    if (lookTouch) continue;
    const lt = { id: t.identifier, x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, t: e.timeStamp, moved: false, hold: false };
    lt.timer = setTimeout(() => { if (lookTouch === lt && !lt.moved) { lt.hold = true; mouseDown = true; } }, 300);
    lookTouch = lt;
  }
}, { passive: false });
document.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) {
    if (lookTouch && t.identifier === lookTouch.id) {
      const dx = t.clientX - lookTouch.x, dy = t.clientY - lookTouch.y, k = 0.006 * settings.sens;
      lookTouch.x = t.clientX;
      lookTouch.y = t.clientY;
      if (Math.hypot(t.clientX - lookTouch.sx, t.clientY - lookTouch.sy) > 10) lookTouch.moved = true;
      yaw += dx * k;
      pitch = Math.max(-1.55, Math.min(1.55, pitch - dy * k));
    } else if (stickTouch && t.identifier === stickTouch.id) moveStick(t);
  }
  if (lookTouch || stickTouch) e.preventDefault();
}, { passive: false });
function touchEnd(e) {
  for (const t of e.changedTouches) {
    if (lookTouch && t.identifier === lookTouch.id) {
      clearTimeout(lookTouch.timer);
      const tap = !lookTouch.moved && e.timeStamp - lookTouch.t < 300; // 손가락을 댄 시간으로 판단 (화면이 느려도 톡이 꾹이 되지 않게)
      lookTouch = null;
      mouseDown = false;
      if (tap && locked && !dead && !attack()) use();
    } else if (stickTouch && t.identifier === stickTouch.id) endStick();
  }
}
document.addEventListener('touchend', touchEnd);
document.addEventListener('touchcancel', touchEnd);

// 화면 버튼
const holdKey = (id, code) => {
  const el = document.getElementById(id);
  el.addEventListener('touchstart', (e) => { e.preventDefault(); keys.add(code); }, { passive: false });
  for (const ev of ['touchend', 'touchcancel']) el.addEventListener(ev, (e) => { e.preventDefault(); keys.delete(code); });
};
const tapBtn = (id, fn) => document.getElementById(id).addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }, { passive: false });
holdKey('tJump', 'Space');
holdKey('tDown', 'ShiftLeft');
tapBtn('tInv', () => { if (started && !dead) toggleInventory(true); });
tapBtn('tPause', () => unlockGame());
tapBtn('tFly', () => { if (!survival()) { player.fly = !player.fly; player.vy = 0; } });
document.getElementById('invClose').addEventListener('click', () => toggleInventory(false));
function updateTouchButtons() {
  if (!touchMode) return;
  document.getElementById('tFly').hidden = survival();
  document.getElementById('tDown').hidden = !player.fly;
}

// ---------- 시작 ----------

function startWorld(opts) {
  seed = opts.seed;
  mode = opts.mode === 'creative' ? 'creative' : 'survival';
  dim = DIMS.includes(opts.dim) ? opts.dim : 'over';
  for (const key of [...chunks.keys()]) dropChunk(key);
  mobs.length = 0;
  fuses = [];
  shots = [];
  endState = { dragonDead: !!opts.end?.dragonDead, crystals: Array.from({ length: 8 }, (_, i) => opts.end?.crystals?.[i] !== false) };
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
  setupEnd();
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
  lockGame();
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
  lockGame();
});

// ---------- 그리기 ----------

// 내 근처 횃불 (손에 든 횃불도 빛난다)
let torchList = new Float32Array(MAX_TORCHES * 3).fill(1e5);
function gatherTorches(eye) {
  const all = [];
  const pcx = Math.floor(eye[0] / CS), pcz = Math.floor(eye[2] / CS);
  for (const c of chunks.values()) if (Math.abs(c.cx - pcx) <= 1 && Math.abs(c.cz - pcz) <= 1) for (const t of c.torches) if (Math.abs(t[0] - eye[0]) + Math.abs(t[1] - eye[1]) + Math.abs(t[2] - eye[2]) < 24) all.push(t);
  if (held()?.id === TORCH) all.push([eye[0], eye[1] - 0.4, eye[2]]);
  all.sort((a, b) => Math.hypot(a[0] - eye[0], a[1] - eye[1], a[2] - eye[2]) - Math.hypot(b[0] - eye[0], b[1] - eye[1], b[2] - eye[2]));
  torchList = new Float32Array(MAX_TORCHES * 3).fill(1e5);
  all.slice(0, MAX_TORCHES).forEach((t, i) => torchList.set(t, i * 3));
}

function setFogUniforms(p, mvp, eye) {
  gl.uniformMatrix4fv(U(p, 'uMvp'), false, mvp);
  gl.uniform3fv(U(p, 'uEye'), eye);
  gl.uniform3fv(U(p, 'uSky'), skyColor());
  gl.uniform1f(U(p, 'uFog'), (RENDER - 0.5) * CS * (dim === 'nether' ? 0.75 : 1));
  gl.uniform1f(U(p, 'uLight'), dim === 'over' ? dayLight() : 0);
  gl.uniform1f(U(p, 'uAmbient'), { over: 0.07, nether: 0.55, end: 0.6 }[dim]);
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
    if ((o.d || 'over') !== dim) continue;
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
    if ((o.d || 'over') !== dim) continue;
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

// 엔드 수정 → 드래곤으로 이어지는 빛줄기
function drawBeams(mvp) {
  const lines = [];
  for (const d of mobs) if (d.type === 'dragon') {
    let best = null, bd = 70;
    for (const c of mobs) if (c.type === 'crystal') { const k = Math.hypot(c.x - d.x, c.z - d.z); if (k < bd) { bd = k; best = c; } }
    if (best) lines.push(best.x, best.y + 0.9, best.z, d.x, d.y + 1.2, d.z);
  }
  if (!lines.length) return;
  gl.useProgram(lineProgram);
  gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.DYNAMIC_DRAW);
  const pos = A(lineProgram, 'aPos');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 0, 0);
  gl.uniformMatrix4fv(U(lineProgram, 'uMvp'), false, mvp);
  gl.uniform4fv(U(lineProgram, 'uColor'), [1, 0.55, 0.95, 1]);
  gl.drawArrays(gl.LINES, 0, lines.length / 3);
}

const bossBar = document.getElementById('bossBar');
const portalFx = document.getElementById('portalFx');
function drawBossBar() {
  const d = mobs.find((m) => m.type === 'dragon');
  bossBar.hidden = !d;
  if (d) bossBar.querySelector('i').style.width = `${Math.max(0, d.hp / MOB_TYPES.dragon.hp * 100)}%`;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (started) {
    streamChunks();
    if (locked && !dead) physics(dt);
    if (!dead) { updateBreaking(dt); updateMobs(dt); updateEffects(dt); }
    if (isAuth()) updateFuses(dt);
    updateShots(dt);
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
  const shotBoxes = shots.map((s) => {
    const look = { arrow: [[-0.4, -0.03, -0.03], [0.4, 0.03, 0.03], [0.6, 0.45, 0.25]], fire: [[-0.15, -0.15, -0.15], [0.15, 0.15, 0.15], [1, 0.55, 0.1]],
      dfire: [[-0.3, -0.3, -0.3], [0.3, 0.3, 0.3], [0.75, 0.2, 0.9]], pearl: [[-0.12, -0.12, -0.12], [0.12, 0.12, 0.12], [0.1, 0.45, 0.4]],
      eye: [[-0.18, -0.18, -0.18], [0.18, 0.18, 0.18], [0.35, 0.85, 0.6]] }[s.type];
    return { x: s.x, y: s.y, z: s.z, dir: Math.atan2(s.vz, s.vx), boxes: [look] };
  });
  for (const m of mobs) if (m.type === 'crystal') m.dir = now / 600;
  drawMobs(mvp, eye, [...mobs, ...otherBodies(), ...fuseBoxes, ...shotBoxes]);
  drawBeams(mvp);
  drawNames(mvp);
  drawBossBar();
  updateTouchButtons();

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
  const eyeBlock = get(Math.floor(eye[0]), Math.floor(eye[1]), Math.floor(eye[2]));
  document.body.classList.toggle('underwater', eyeBlock === WATER);
  document.body.classList.toggle('inlava', eyeBlock === LAVA);
  portalFx.style.opacity = Math.min(1, portalTime / 2.5) * 0.7;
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

// ---- 차원마다 몹을 움직이는 사람 ----
// 방장이 그 차원에 있으면 방장, 없으면 거기 있는 친구 중 한 명이 몹·드래곤·화살·TNT 를 계산해서 알려 준다
function authFor(d) {
  if (net.role === 'host') {
    if (dim === d) return 'host';
    return [...others].filter(([id, o]) => o.d === d && net.peers.has(id)).map(([id]) => id).sort()[0] || null;
  }
  const ids = [];
  for (const [id, o] of others) if (o.d === d) { if (id === 'host') return 'host'; ids.push(id); }
  if (dim === d) ids.push(net.peer);
  return ids.sort()[0] || null;
}
function isAuth() { return net.role !== 'guest' || (net.psSeen && authFor(dim) === net.peer); }
// 다른 사람에게 (손님이면 방장을 거쳐서)
function sendPeer(id, msg) {
  if (net.role === 'host') net.sendTo(id, msg);
  else if (net.role === 'guest') net.send({ t: 'to', id, m: msg });
}
function sendAll(msg) { if (net.role) net.broadcast(msg); }

// 받은 몹 목록을 내가 움직일 수 있게 채워 넣는다
function adoptMobs() {
  for (const m of mobs) {
    Object.assign(m, { vx: m.vx ?? 0, vy: m.vy ?? 0, vz: m.vz ?? 0, think: 0, walking: false, hitCooldown: 0, onGround: false, shoot: m.shoot ?? 2, idx: m.idx ?? -1 });
    if (m.type === 'dragon' && !m.phase) Object.assign(m, { phase: 'circle', ang: Math.atan2(m.z, m.x), timer: 4 });
    mobSeq = Math.max(mobSeq, m.id);
  }
  for (const s of shots) s.owner = s.owner === 'host' ? 'me' : s.owner;
}
function parseMobs(m) {
  mobs.length = 0;
  for (const [id, type, x, y, z, dir, hurt, fuse, hp, angry, idx] of m.list) {
    if (MOB_TYPES[type] && [x, y, z].every(Number.isFinite)) mobs.push({ id, type, x, y, z, dir: +dir || 0, hurt: hurt ? 0.3 : 0, fuse: +fuse || 0, hp: +hp || 1, angry: !!angry, idx: Number.isInteger(idx) ? idx : -1, w: MOB_TYPES[type].w, h: MOB_TYPES[type].h });
  }
  adoptMobs(); // 언제 내가 담당이 돼도 바로 움직일 수 있게
}
function mergeEnd(st) {
  if (!st) return;
  endState.dragonDead = endState.dragonDead || !!st.dragonDead;
  endState.crystals = endState.crystals.map((v, i) => v && st.crystals?.[i] !== false);
}
function syncEnd() {
  if (net.role === 'host') net.broadcast({ t: 'end', state: endState });
  else if (net.role === 'guest') net.send({ t: 'end', state: endState });
  saveNow();
}

const net = {
  role: null, // 'host' | 'guest'
  code: null, peer: null, hostName: '', myName: '',
  peers: new Map(), // 방장: 손님 id → { pc, ch, name }
  host: null, // 손님: { pc, ch }
  pollTimer: null, lastPos: 0, lastMobs: 0, lastTime: 0, welcome: null, psSeen: false, wasAuth: false, adoptUntil: 0,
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
      const me = { x: +player.x.toFixed(2), y: +player.y.toFixed(2), z: +player.z.toFixed(2), yaw: +yaw.toFixed(2), d: dim };
      if (this.role === 'guest') this.send({ t: 'p', ...me });
      else {
        const list = [{ id: 'host', name: this.myName, ...me }, ...[...others].map(([id, o]) => ({ id, ...o }))];
        for (const [id] of this.peers) this.sendTo(id, { t: 'ps', list: list.filter((p) => p.id !== id) });
      }
    }
    if (this.role === 'guest') {
      const a = isAuth(), handoff = !a && this.wasAuth; // handoff: 방장이 들어와서 담당을 넘긴다 → 마지막 몹 목록을 한 번 더 보낸다
      if (a && !this.wasAuth) { adoptMobs(); setTimeout(setupEnd, 1500); } // 내가 이 차원 담당이 됐다
      this.wasAuth = a;
      if (!a && !handoff) return;
      if (handoff) this.lastMobs = 0;
    }
    if (now - this.lastMobs > 200) {
      this.lastMobs = now;
      const r = (v) => +v.toFixed(2);
      this.broadcast({ t: 'm', d: dim, list: mobs.map((m) => [m.id, m.type, r(m.x), r(m.y), r(m.z), r(m.dir), m.hurt > 0 ? 1 : 0, r(m.fuse || 0), Math.ceil(m.hp), m.angry ? 1 : 0, m.idx ?? -1]),
        shots: shots.filter((s) => !['pearl', 'eye'].includes(s.type)).map((s) => [s.type, r(s.x), r(s.y), r(s.z), r(s.vx), r(s.vy), r(s.vz)]) });
      this.broadcast({ t: 'f', d: dim, list: fuses.map((f) => [f.x, f.y, f.z, +f.t.toFixed(2)]) });
    }
    if (this.role === 'host' && now - this.lastTime > 5000) { this.lastTime = now; this.broadcast({ t: 't', time: dayTime }); }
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
  const text = JSON.stringify({ seed, mode, dim, end: endState, time: dayTime, edits: e, spawn: { x: player.x, y: player.y, z: player.z } });
  const size = 15000, n = Math.max(1, Math.ceil(text.length / size));
  for (let i = 0; i < n; i++) net.sendTo(id, { t: 'w', i, n, d: text.slice(i * size, (i + 1) * size) });
}

const validEdit = (m) => [m.x, m.y, m.z].every(Number.isInteger) && m.y >= 1 && m.y < SY && (m.id === AIR || (isBlock(m.id) && BLOCKS[m.id] && m.id !== BEDROCK));

function fromGuest(id, raw) {
  let m;
  try { m = JSON.parse(raw); } catch { return; }
  const p = net.peers.get(id);
  if (!p) return;
  const d = DIMS.includes(m.d) ? m.d : 'over';
  const sd = others.get(id)?.d || 'over'; // 보낸 친구가 있는 차원
  // 방장이 없는 차원의 때리기·TNT·화살은 그 차원 담당 친구에게 넘긴다
  if (['a', 'tnt', 'shoot'].includes(m.t) && sd !== dim) {
    const a = authFor(sd);
    if (a && a !== 'host' && a !== id) net.sendTo(a, { ...m, from: id });
    return;
  }
  if (m.t === 'm' || m.t === 'f') {
    if (!Array.isArray(m.list) || !DIMS.includes(m.d)) return;
    // 방장이 막 그 차원에 들어왔으면 친구가 움직이던 몹을 이어받는다
    if (m.d === dim && performance.now() < net.adoptUntil) {
      if (m.t === 'm') { parseMobs(m); adoptMobs(); }
      else fuses = m.list.filter((f) => f.every(Number.isFinite)).map(([x, y, z, t]) => ({ x, y, z, t }));
    }
    net.broadcast(m, id);
    return;
  }
  if (m.t === 'x' || m.t === 'msg') { if (m.t === 'msg' && typeof m.text === 'string') toast(m.text.slice(0, 80)); net.broadcast(m, id); return; }
  if (m.t === 'end') { mergeEnd(m.state); syncEnd(); return; }
  if (m.t === 'to' && m.m && ['g', 'h', 'msg'].includes(m.m.t)) {
    if (m.id === 'host') fromHost(JSON.stringify(m.m));
    else if (net.peers.has(m.id)) net.sendTo(m.id, m.m);
    return;
  }
  if (m.t === 'p' && [m.x, m.y, m.z, m.yaw].every(Number.isFinite)) others.set(id, { name: p.name, x: m.x, y: m.y, z: m.z, yaw: m.yaw, d });
  else if (m.t === 'e' && validEdit(m)) {
    // 방장 상자는 손님이 지울 수 없다 (안에 든 게 사라지니까)
    if (d === dim && get(m.x, m.y, m.z) === CHEST) { net.sendTo(id, { t: 'e', x: m.x, y: m.y, z: m.z, id: CHEST, d }); return; }
    setBlock(m.x, m.y, m.z, m.id, true, d);
    net.broadcast({ ...m, d }, id);
  } else if (m.t === 'tnt' && d === dim && [m.x, m.y, m.z].every(Number.isInteger)) lightTnt(m.x, m.y, m.z, 3);
  else if (m.t === 'shoot' && others.get(id)?.d === dim && [m.x, m.y, m.z, m.vx, m.vy, m.vz].every(Number.isFinite) && Math.hypot(m.vx, m.vy, m.vz) < 40) {
    addShot('arrow', [m.x, m.y, m.z], [m.vx, m.vy, m.vz], id);
  }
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
    Object.assign(net, { role: 'guest', code, peer, hostName, psSeen: false, wasAuth: false });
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
      startWorld({ seed: w.seed, mode: w.mode, dim: w.dim, end: w.end, edits: w.edits, time: w.time, player: { x: w.spawn.x + 2, y: w.spawn.y + 1, z: w.spawn.z + 2 } });
      drawBadge();
      setNetStatus('');
      toast(`${net.hostName}님 방에 들어왔어요. 화면을 클릭하면 시작해요`);
    }
  } else if (m.t === 'ps' && Array.isArray(m.list)) {
    net.psSeen = true;
    others.clear();
    for (const p of m.list) if ([p.x, p.y, p.z, p.yaw].every(Number.isFinite)) others.set(String(p.id), { name: String(p.name || '').slice(0, 20), x: p.x, y: p.y, z: p.z, yaw: p.yaw, d: DIMS.includes(p.d) ? p.d : 'over' });
  } else if (m.t === 'e' && validEdit(m)) setBlock(m.x, m.y, m.z, m.id, true, DIMS.includes(m.d) ? m.d : 'over');
  else if (m.t === 'm' && Array.isArray(m.list)) {
    if ((m.d || 'over') !== dim || isAuth()) return; // 다른 차원 몹이거나, 내가 이 차원 담당이면 무시
    parseMobs(m);
    const mine = shots.filter((s) => s.type === 'pearl' || s.type === 'eye');
    shots = [...mine, ...(Array.isArray(m.shots) ? m.shots : []).filter((s) => SHOT[s[0]] && s.slice(1).every(Number.isFinite)).map(([type, x, y, z, vx, vy, vz]) => ({ type, x, y, z, vx, vy, vz, owner: 'host', life: 2 }))];
  } else if (m.t === 'f' && Array.isArray(m.list)) {
    if ((m.d || 'over') !== dim || isAuth()) return;
    fuses = m.list.filter((f) => f.every(Number.isFinite)).map(([x, y, z, t]) => ({ x, y, z, t }));
  } else if (m.t === 'msg' && typeof m.text === 'string') toast(m.text.slice(0, 80));
  else if (m.t === 'x' && (m.d || 'over') === dim && [m.x, m.y, m.z].every(Number.isFinite)) {
    if (Math.hypot(m.x - player.x, m.y - player.y, m.z - player.z) < 16) hurtFlash = Math.max(hurtFlash, 0.5);
  } else if (m.t === 't' && Number.isFinite(m.time)) dayTime = m.time;
  else if (m.t === 'g' && (isBlock(m.item) || ITEMS[m.item])) addItem(m.item, Math.min(64, m.n | 0));
  else if (m.t === 'h') damage(Math.min(20, m.n | 0), String(m.cause || '').slice(0, 40));
  else if (m.t === 'end') mergeEnd(m.state);
  // 내가 이 차원 담당일 때 방장이 넘겨 준 다른 친구의 행동
  else if (m.t === 'a' && isAuth()) {
    const mob = mobs.find((x) => x.id === m.id);
    if (mob) hitMob(mob, Math.min(100, Math.max(0, +m.dmg || 1)), Math.max(-1, Math.min(1, +m.dx || 0)), Math.max(-1, Math.min(1, +m.dz || 0)), String(m.from));
  } else if (m.t === 'tnt' && isAuth() && [m.x, m.y, m.z].every(Number.isInteger)) lightTnt(m.x, m.y, m.z, 3);
  else if (m.t === 'shoot' && isAuth() && [m.x, m.y, m.z, m.vx, m.vy, m.vz].every(Number.isFinite) && Math.hypot(m.vx, m.vy, m.vz) < 40) {
    addShot('arrow', [m.x, m.y, m.z], [m.vx, m.vy, m.vz], String(m.from));
  }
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
  get dim() { return dim; }, strongholds, throwEye, checkEndPortal, isAuth, authFor, get touchMode() { return touchMode; }, get locked() { return locked; }, get yaw() { return yaw; }, travel, lightPortal, get shots() { return shots; }, get endState() { return endState; }, PILLARS, END_TOP,
  shootBow, throwPearl, useBucket: () => useBucket(held()), findPortal, setDim: (d) => { switchDim(d); },
  teleport: (x, z) => { player.x = x; player.z = z; loadAround(x, z); player.y = columnTop(Math.floor(x), Math.floor(z)).y + 1; player.fallStart = null; }
};
