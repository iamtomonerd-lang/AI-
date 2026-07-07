'use strict';
// ================= マップデータ =================
// 文字 = タイル: . 草 / , 深い草 / = 道 / T 木 / ~ 水 / ^ 山 / # 石壁
// B 建物壁 / f 木床 / s 石畳 / x 遺跡床 / W 遺跡壁 / % 畑 / w 花
// F 噴水 / c 机 / b ベッド / a 金床 / A 祭壇 / C 宝箱 / > 階段 / R 遺跡入口

const WALKABLE = new Set(['.', ',', '=', 'f', 's', 'x', 'w', '>']);

const MAPS = {
  // ---------- 町エルデ ----------
  town: {
    name: 'エルデの町',
    tiles: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'T..........................T',
      'T.BBBBBBBB......BBBBBBBB...T',
      'T.BbfffbbB......BssAAsbB...T',
      'T.BffffffB......BssssssB...T',
      'T.BccffffB......BssssssB...T',
      'T.BfffcffB......BssssssB...T',
      'T.BBBfBBBB......BBBsBBBB...T',
      'T....===============.......T',
      'T.........ssssssss.........T',
      'T.BBBBBBB.sssFssss.BBBBBBB.T',
      'T.BffffbB.ssssssss.BffffbB.T',
      'T.BccfffB.ssssssss.BaffcfB.T',
      'T.BfffffB.ssssssss.BfffffB.T',
      'T.BfffffB....==....BfffffB.T',
      'T.BBBfBBB....==....BBBfBBB.T',
      'T....====================..T',
      'T............==.BBfBB.BBfBBT',
      'T..%%%%%.....==.BbfbB.BffbBT',
      'T............==.BfffB.BfffBT',
      'T..%%%%%.....==.BBBBB.BBBBBT',
      'TTTTTTTTTTTTT==TTTTTTTTTTTTT',
    ],
    exits: [
      { x: 13, y: 21, to: 'field', tx: 13, ty: 1 },
      { x: 14, y: 21, to: 'field', tx: 14, ty: 1 },
    ],
    encounter: null,
    chests: [],
    outdoor: true,
  },

  // ---------- フィールド ----------
  field: {
    name: 'エルデ平原',
    tiles: [
      'TTTTTTTTTTTTT==TTTTTTTTTTTTT',
      'T............==............T',
      'T..T.....,,..==..,,.....T..T',
      'T.......,,,,.==.,,,,.......T',
      'T..~~~..,,,,.==.,,,,...T...T',
      'T.~~~~~..,,..==..,,........T',
      'T.~~~~~......==............T',
      'T.~~~~~......==......,,,...T',
      'T..~~~.......==......,,,T..T',
      'T............==............T',
      'T....T.......========......T',
      'T..........,,......==......T',
      'T.........,,,,.....==......T',
      'T....w,....,,,.....==......T',
      'T...www,....,,.....==......T',
      'T...www............==......T',
      'T....w.........,,..==..,,..T',
      'T.....T.....,,.,,..==..,,..T',
      'T..T.........,,....==......T',
      'T.............#####R###....T',
      'T....,,.......#########....T',
      'T....,,,......#########....T',
      'T..........................T',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    ],
    exits: [
      { x: 13, y: 0, to: 'town', tx: 13, ty: 20 },
      { x: 14, y: 0, to: 'town', tx: 14, ty: 20 },
      { x: 19, y: 19, to: 'ruins', tx: 13, ty: 20, locked: 'ruins' },
    ],
    encounter: { tiles: new Set([',']), rate: 0.10, groups: 'field' },
    chests: [],
    outdoor: true,
  },

  // ---------- 古代遺跡 ----------
  ruins: {
    name: 'いにしえの遺跡',
    tiles: [
      'WWWWWWWWWWWWWWWWWWWWWWWWWW',
      'WxxxxxxxxxWWW>WWWxxxxxxxxW',
      'WxCxxxxxxxWWWxWWWxxxxxxCxW',
      'WxxxxxxxxxWWWxWWWxxxxxxxxW',
      'WWWWWxWWWWWWWxWWWWWWxWWWWW',
      'WxxxxxxxxxxxxxxxxxxxxxxxxW',
      'WxxWWxxxWWxxxxxxWWxxxWWxxW',
      'WxxWWxxxWWxxxxxxWWxxxWWxxW',
      'WxxxxxxxxxxxxxxxxxxxxxxxxW',
      'WWWWWxWWWWWWWxWWWWWWxWWWWW',
      'WxxxxxxxxxxxxxxxxxxxxxxxxW',
      'WxWWWWWWWxxxxxxxxWWWWWWWxW',
      'WxWxxxxxWxxxxxxxxWxxxxxWxW',
      'WxWxCxxxWxxxxxxxxWxxxCxWxW',
      'WxWWWxWWWxxxxxxxxWWWxWWWxW',
      'WxxxxxxxxxxxxxxxxxxxxxxxxW',
      'WWWWWWWWWWWWWxWWWWWWWWWWWW',
      'WxxxxxxxxxxxxxxxxxxxxxxxxW',
      'WWWWWWWWWWWWWxWWWWWWWWWWWW',
      'WWWWWWWWWWWxxxWWWWWWWWWWWW',
      'WWWWWWWWWWWxxxWWWWWWWWWWWW',
      'WWWWWWWWWWWWWxWWWWWWWWWWWW',
    ],
    exits: [
      { x: 13, y: 21, to: 'field', tx: 19, ty: 18 },
      { x: 13, y: 1, to: 'bossroom', tx: 6, ty: 9 },
    ],
    encounter: { tiles: new Set(['x']), rate: 0.11, groups: 'ruins' },
    chests: [
      { id: 'r1', x: 2, y: 2, gold: 180 },
      { id: 'r2', x: 23, y: 2, item: 'chainmail' },
      { id: 'r3', x: 4, y: 13, item: 'herb', count: 3 },
      { id: 'r4', x: 21, y: 13, item: 'ether', count: 2 },
    ],
    outdoor: false,
  },

  // ---------- 最深部(ボス部屋) ----------
  bossroom: {
    name: '遺跡の最深部',
    tiles: [
      'WWWWWWWWWWWWW',
      'WsssssssssssW',
      'WsssssssssssW',
      'WsssssssssssW',
      'WsssssssssssW',
      'WsssssssssssW',
      'WsssssssssssW',
      'WsssssssssssW',
      'WsssssssssssW',
      'WsssssssssssW',
      'WWWWWWsWWWWWW',
    ],
    exits: [
      { x: 6, y: 10, to: 'ruins', tx: 13, ty: 2 },
    ],
    encounter: null,
    chests: [],
    outdoor: false,
  },
};

// マップ定義の整合性チェック(行の長さ違いを起動時に検出)
for (const key in MAPS) {
  const m = MAPS[key];
  m.w = m.tiles[0].length;
  m.h = m.tiles.length;
  m.tiles.forEach((row, i) => {
    if (row.length !== m.w) {
      throw new Error(`マップ ${key} の行 ${i} の長さが不正: ${row.length} != ${m.w}`);
    }
  });
}

function mapTile(map, x, y) {
  const m = MAPS[map];
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return ' ';
  return m.tiles[y][x];
}
function isWalkable(map, x, y) {
  return WALKABLE.has(mapTile(map, x, y));
}
function exitAt(map, x, y) {
  return MAPS[map].exits.find(e => e.x === x && e.y === y) || null;
}
function chestAt(map, x, y) {
  return MAPS[map].chests.find(c => c.x === x && c.y === y) || null;
}

// ---------- 町の名所(NPCスケジュール用) ----------
const SPOTS = {
  inn_counter:   { x: 3,  y: 4 },   // 宿カウンター内側
  inn_table1:    { x: 6,  y: 5 },   // 酒場テーブル
  inn_table2:    { x: 7,  y: 5 },
  inn_table3:    { x: 5,  y: 6 },
  inn_bed_martha:{ x: 4,  y: 3 },
  inn_bed_kai:   { x: 7,  y: 4 },
  inn_bed_lute:  { x: 8,  y: 4 },
  church_altar:  { x: 19, y: 4 },
  church_pray:   { x: 18, y: 5 },
  church_bed:    { x: 21, y: 3 },
  plaza_n1:      { x: 12, y: 9 },
  plaza_n2:      { x: 15, y: 9 },
  plaza_w:       { x: 11, y: 10 },
  plaza_e:       { x: 16, y: 11 },
  plaza_s1:      { x: 12, y: 12 },
  plaza_s2:      { x: 15, y: 12 },
  plaza_s3:      { x: 13, y: 12 },
  plaza_s4:      { x: 14, y: 12 },
  shop_counter:  { x: 3,  y: 11 },  // 道具屋カウンター内側
  shop_inside:   { x: 4,  y: 11 },
  shop_bed:      { x: 6,  y: 11 },
  smithy_anvil:  { x: 21, y: 12 },
  smithy_bed:    { x: 23, y: 11 },
  farm_a:        { x: 4,  y: 19 },
  farm_b:        { x: 6,  y: 17 },
  gate_a:        { x: 13, y: 18 },
  gate_b:        { x: 14, y: 18 },
  house1_in:     { x: 18, y: 19 },
  house1_bed_t:  { x: 17, y: 19 },
  house1_bed_p:  { x: 19, y: 19 },
};
