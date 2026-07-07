'use strict';
// ================= ドット絵定義と描画 =================
// パターン文字: '.'=透明 / それ以外はパレットのキー

// ---------- 人型スプライト(16x16) ----------
// H=髪 S=肌 E=目 C=服 D=服アクセント B=靴
const HUMAN = {
  down: [
    [ // frame 0
      '................',
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HSSSSSSH....',
      '....HSESSESH....',
      '....SSSSSSSS....',
      '.....SSSSSS.....',
      '....CCCCCCCC....',
      '...CCCCCCCCCC...',
      '...SCCCCCCCCS...',
      '...SCCCDDCCCS...',
      '....DDDDDDDD....',
      '....CCC..CCC....',
      '....CCC..CCC....',
      '....BBB..BBB....',
      '................',
    ],
    [ // frame 1 (歩き)
      '................',
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HSSSSSSH....',
      '....HSESSESH....',
      '....SSSSSSSS....',
      '.....SSSSSS.....',
      '....CCCCCCCC....',
      '...CCCCCCCCCC...',
      '...SCCCCCCCCS...',
      '...SCCCDDCCCS...',
      '....DDDDDDDD....',
      '....CCC..CCC....',
      '....BBB..CCC....',
      '.........BBB....',
      '................',
    ],
  ],
  up: [
    [
      '................',
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HHHHHHHH....',
      '....HHHHHHHH....',
      '....HHHHHHHH....',
      '.....SSSSSS.....',
      '....CCCCCCCC....',
      '...CCCCCCCCCC...',
      '...SCCCCCCCCS...',
      '...SCCCDDCCCS...',
      '....DDDDDDDD....',
      '....CCC..CCC....',
      '....CCC..CCC....',
      '....BBB..BBB....',
      '................',
    ],
    [
      '................',
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HHHHHHHH....',
      '....HHHHHHHH....',
      '....HHHHHHHH....',
      '.....SSSSSS.....',
      '....CCCCCCCC....',
      '...CCCCCCCCCC...',
      '...SCCCCCCCCS...',
      '...SCCCDDCCCS...',
      '....DDDDDDDD....',
      '....CCC..CCC....',
      '....BBB..CCC....',
      '.........BBB....',
      '................',
    ],
  ],
  side: [ // 左向き。右向きは左右反転
    [
      '................',
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HSSSSHHH....',
      '....HSESSHHH....',
      '....HSSSSSHH....',
      '.....SSSSS......',
      '....CCCCCCC.....',
      '...CCCCCCCCC....',
      '...CSSCCCCCC....',
      '...CCCCDDCCC....',
      '....DDDDDDD.....',
      '....CCC.CCC.....',
      '....CCC.CCC.....',
      '....BBB.BBB.....',
      '................',
    ],
    [
      '................',
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HSSSSHHH....',
      '....HSESSHHH....',
      '....HSSSSSHH....',
      '.....SSSSS......',
      '....CCCCCCC.....',
      '...CCCCCCCCC....',
      '...CSSCCCCCC....',
      '...CCCCDDCCC....',
      '....DDDDDDD.....',
      '...CCC..CCC.....',
      '...BBB...CCC....',
      '..........BBB...',
      '................',
    ],
  ],
};

// 人型のデフォルトパレット(NPCごとに上書き)
function humanPalette(p) {
  return Object.assign({
    H: '#4a3626', S: '#eec39a', E: '#20242c', C: '#3f6fb5', D: '#2a4a80', B: '#5a4632',
  }, p || {});
}

// ---------- パターン描画(キャッシュ付き) ----------
const _patCache = new Map();
function patternCanvas(pattern, palette, flipH) {
  const key = pattern._key + '|' + JSON.stringify(palette) + '|' + (flipH ? 1 : 0);
  let cv = _patCache.get(key);
  if (cv) return cv;
  const h = pattern.length, w = pattern[0].length;
  cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = pattern[y][x];
      if (ch === '.') continue;
      const col = palette[ch];
      if (!col) continue;
      c.fillStyle = col;
      c.fillRect(flipH ? w - 1 - x : x, y, 1, 1);
    }
  }
  _patCache.set(key, cv);
  return cv;
}
// パターンにキャッシュキーを振る
let _patSeq = 0;
function _registerPatterns(obj) {
  for (const k in obj) {
    const v = obj[k];
    if (Array.isArray(v) && typeof v[0] === 'string') { v._key = 'p' + (_patSeq++); }
    else if (Array.isArray(v)) v.forEach(p => { if (!p._key) p._key = 'p' + (_patSeq++); });
    else if (typeof v === 'object') _registerPatterns(v);
  }
}
_registerPatterns(HUMAN);

// キャラクター描画(タイル座標+ピクセルオフセット)
function drawHuman(ctx, px, py, dir, frame, palette) {
  let pat, flip = false;
  if (dir === DIR.DOWN) pat = HUMAN.down[frame];
  else if (dir === DIR.UP) pat = HUMAN.up[frame];
  else { pat = HUMAN.side[frame]; flip = (dir === DIR.RIGHT); }
  ctx.drawImage(patternCanvas(pat, palette, flip), Math.round(px), Math.round(py));
}

// ---------- モンスター(バトル用) ----------
const MONSTER_ART = {
  slime: {
    pal: { A: '#4db8e8', B: '#2a7fb5', E: '#20242c', W: '#f5f0e6' },
    pat: [
      '................',
      '................',
      '................',
      '................',
      '......AAAA......',
      '....AAAAAAAA....',
      '...AAAAAAAAAA...',
      '..AAWEAAAAWEAA..',
      '..AAAAAAAAAAAA..',
      '.AAAAAAAAAAAAAA.',
      '.AAAABBAABBAAAA.',
      '.AABAAAAAAAABAA.',
      '.BAAAAAAAAAAAAB.',
      '.BBAAAAAAAAAABB.',
      '..BBBBBBBBBBBB..',
      '................',
    ],
  },
  goblin: {
    pal: { A: '#5da03f', B: '#3d702a', E: '#e83030', C: '#8a6f4d', W: '#d8d0c0' },
    pat: [
      '................',
      '..A..........A.',
      '.AA...AAAA...AA.',
      '.AAA.AAAAAA.AAA.',
      '..AAAAAAAAAAAA..',
      '...AAEAAAAEAA...',
      '...AAAAAAAAAA...',
      '....AAAWWAAA....',
      '....CCCCCCCC....',
      '...CCCCCCCCCC...',
      '..ACCCCCCCCCCA..',
      '..ACCCCCCCCCCA..',
      '....BBB..BBB....',
      '....BBB..BBB....',
      '...BBB....BBB...',
      '................',
    ],
  },
  wolf: {
    pal: { A: '#8a8a96', B: '#5a5a66', E: '#e8c030', W: '#f5f0e6' },
    pat: [
      '................',
      '................',
      '.A..........A...',
      '.AA........AA...',
      '.AAAAAAAAAAAA...',
      '.AAEAAAAAAAAAA..',
      '.AAAAAAAAAAAAAA.',
      '..WWAAAAAAAAAAB.',
      '...AAAAAAAAAAB..',
      '...AAAAAAAAAA...',
      '...ABAAAABAAA...',
      '...AB.AA.ABAA...',
      '...AB.AB..BAB...',
      '...BB.BB..BBB...',
      '................',
      '................',
    ],
  },
  skeleton: {
    pal: { A: '#e8e4d8', B: '#b0aa98', E: '#30303c' },
    pat: [
      '................',
      '.....AAAAAA.....',
      '....AAAAAAAA....',
      '....AEAAAAEA....',
      '....AAAAAAAA....',
      '.....AABBAA.....',
      '......AAAA......',
      '....AAAAAAAA....',
      '...A.AABBAA.A...',
      '...A.ABAABA.A...',
      '...A.AABBAA.A...',
      '...A..AAAA..A...',
      '......A..A......',
      '......A..A......',
      '.....AA..AA.....',
      '................',
    ],
  },
  gargoyle: {
    pal: { A: '#7a7a8c', B: '#54546a', E: '#e83030', W: '#a0a0b4' },
    pat: [
      '................',
      '.W....A..A....W.',
      '.WW..AAAAAA..WW.',
      '.WWW.AEAAEA.WWW.',
      '.WWWWAAAAAAWWWW.',
      '.WWW.AABBAA.WWW.',
      '.WW..AAAAAA..WW.',
      '.W..AAAAAAAA..W.',
      '....AAAAAAAA....',
      '...BAAAAAAAAB...',
      '...BAAAAAAAAB...',
      '....AAA..AAA....',
      '....AAA..AAA....',
      '....BB....BB....',
      '...BB......BB...',
      '................',
    ],
  },
  boss: {
    pal: { A: '#3c2a54', B: '#241a38', E: '#f04848', H: '#8a3ce8', W: '#c9a2ff', F: '#e8b030' },
    pat: [
      '........................',
      '..H..................H..',
      '..HH................HH..',
      '..HHH..............HHH..',
      '...HHH....AAAA....HHH...',
      '....HH..AAAAAAAA..HH....',
      '....HHAAAAAAAAAAAAHH....',
      '.....AAAEEAAAAEEAAA.....',
      '.....AAAEEAAAAEEAAA.....',
      '.....AAAAAAAAAAAAAA.....',
      '......AAAAWWWWAAAA......',
      '......AAAWAAAAWAAA......',
      '....AAAAAAAAAAAAAAAA....',
      '...AAAAAAAAAAAAAAAAAA...',
      '..AAAABAAAAAAAAAABAAAA..',
      '..WAAABAAAFFFFAAABAAAW..',
      '..WAAABAAFFFFFFAABAAAW..',
      '..WAAABAAFFFFFFAABAAAW..',
      '...WAABAAAFFFFAAABAAW...',
      '....WABAAAAAAAAAABAW....',
      '......BBAAAAAAAABB......',
      '......BBBAAAAAABBB......',
      '.....BBB..BBBB..BBB.....',
      '........................',
    ],
  },
};
for (const k in MONSTER_ART) { MONSTER_ART[k].pat._key = 'm_' + k; }

function drawMonster(ctx, id, x, y, scale) {
  const art = MONSTER_ART[id];
  if (!art) return;
  const cv = patternCanvas(art.pat, art.pal, false);
  const s = scale || 3;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cv, Math.round(x), Math.round(y), cv.width * s, cv.height * s);
}

// ---------- タイル描画(事前レンダリング) ----------
// 各タイルは2フレーム(水などのアニメ用)
const _tileCache = new Map();

function _mkTile(draw, frame) {
  const cv = document.createElement('canvas');
  cv.width = TILE; cv.height = TILE;
  const c = cv.getContext('2d');
  draw(c, frame);
  return cv;
}

function _fillBase(c, col) { c.fillStyle = col; c.fillRect(0, 0, TILE, TILE); }
function _speckle(c, col, seed, n) {
  c.fillStyle = col;
  let s = seed;
  for (let i = 0; i < n; i++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const x = s % TILE; const y = (s >> 8) % TILE;
    c.fillRect(x, y, 1, 1);
  }
}

const TILE_DRAWERS = {
  '.': (c) => { _fillBase(c, '#57a04a'); _speckle(c, '#4a8a3e', 7, 14); },       // 草
  ',': (c) => { // 深い草(エンカウント)
    _fillBase(c, '#4a8a3e');
    c.fillStyle = '#3a7030';
    for (let i = 0; i < 5; i++) { const x = 1 + i * 3; c.fillRect(x, 6, 1, 8); c.fillRect(x + 1, 9, 1, 5); }
  },
  '=': (c) => { _fillBase(c, '#c9a86b'); _speckle(c, '#b5945a', 13, 10); },      // 道
  'T': (c) => { // 木
    _fillBase(c, '#57a04a');
    c.fillStyle = '#5a4632'; c.fillRect(6, 10, 4, 5);
    c.fillStyle = '#2e6b2e'; c.fillRect(2, 2, 12, 9); c.fillRect(4, 0, 8, 3); c.fillRect(3, 9, 10, 3);
    c.fillStyle = '#3d8a3d'; c.fillRect(3, 2, 5, 4); c.fillRect(9, 4, 4, 3);
  },
  '~': (c, f) => { // 水
    _fillBase(c, '#2b6cb8');
    c.fillStyle = '#4a90d8';
    if (f === 0) { c.fillRect(2, 4, 5, 1); c.fillRect(9, 10, 5, 1); }
    else { c.fillRect(4, 6, 5, 1); c.fillRect(8, 12, 5, 1); c.fillRect(10, 2, 4, 1); }
  },
  '^': (c) => { // 山
    _fillBase(c, '#57a04a');
    c.fillStyle = '#8a8578';
    c.beginPath(); c.moveTo(1, 15); c.lineTo(8, 2); c.lineTo(15, 15); c.fill();
    c.fillStyle = '#a8a294';
    c.beginPath(); c.moveTo(5, 9); c.lineTo(8, 2); c.lineTo(11, 9); c.fill();
  },
  '#': (c) => { // 石壁
    _fillBase(c, '#6e6e7c');
    c.fillStyle = '#54545f';
    c.fillRect(0, 4, 16, 1); c.fillRect(0, 10, 16, 1); c.fillRect(0, 15, 16, 1);
    c.fillRect(5, 0, 1, 4); c.fillRect(11, 5, 1, 5); c.fillRect(3, 11, 1, 4); c.fillRect(12, 11, 1, 4);
    c.fillStyle = '#82828f'; c.fillRect(1, 1, 3, 2); c.fillRect(7, 6, 3, 2);
  },
  'B': (c) => { // 建物の壁(木造)
    _fillBase(c, '#8a6f4d');
    c.fillStyle = '#75593a';
    c.fillRect(0, 3, 16, 1); c.fillRect(0, 8, 16, 1); c.fillRect(0, 13, 16, 1);
    c.fillStyle = '#9c7f5c'; c.fillRect(2, 0, 1, 16); c.fillRect(12, 0, 1, 16);
  },
  'f': (c) => { // 木の床
    _fillBase(c, '#caa26e');
    c.fillStyle = '#b8905c';
    c.fillRect(0, 5, 16, 1); c.fillRect(0, 11, 16, 1);
    c.fillRect(4, 0, 1, 5); c.fillRect(10, 6, 1, 5); c.fillRect(6, 12, 1, 4);
  },
  's': (c) => { // 石畳
    _fillBase(c, '#a8a8b0');
    c.fillStyle = '#90909a';
    c.fillRect(0, 7, 16, 1); c.fillRect(0, 15, 16, 1);
    c.fillRect(7, 0, 1, 7); c.fillRect(3, 8, 1, 7); c.fillRect(11, 8, 1, 7);
  },
  'x': (c) => { // 遺跡の床
    _fillBase(c, '#5e5e70');
    c.fillStyle = '#4c4c5c';
    c.fillRect(0, 7, 16, 1); c.fillRect(0, 15, 16, 1);
    c.fillRect(7, 0, 1, 7); c.fillRect(3, 8, 1, 7);
    _speckle(c, '#6e6e82', 31, 6);
  },
  'W': (c) => { // 遺跡の壁(暗い)
    _fillBase(c, '#3c3c4c');
    c.fillStyle = '#2c2c3a';
    c.fillRect(0, 4, 16, 1); c.fillRect(0, 10, 16, 1);
    c.fillRect(5, 0, 1, 4); c.fillRect(11, 5, 1, 5); c.fillRect(3, 11, 1, 5);
    c.fillStyle = '#4c4c60'; c.fillRect(1, 1, 3, 2); c.fillRect(7, 6, 3, 2);
  },
  '%': (c) => { // 畑
    _fillBase(c, '#8a6a42');
    c.fillStyle = '#75593a'; c.fillRect(0, 3, 16, 2); c.fillRect(0, 11, 16, 2);
    c.fillStyle = '#4a9a3e'; c.fillRect(2, 5, 2, 3); c.fillRect(7, 5, 2, 3); c.fillRect(12, 5, 2, 3);
    c.fillRect(4, 13, 2, 3); c.fillRect(9, 13, 2, 3);
  },
  'w': (c) => { // 花畑
    _fillBase(c, '#57a04a'); _speckle(c, '#4a8a3e', 7, 8);
    c.fillStyle = '#f0e050'; c.fillRect(3, 3, 2, 2); c.fillRect(11, 9, 2, 2);
    c.fillStyle = '#f08ab0'; c.fillRect(9, 4, 2, 2); c.fillRect(4, 11, 2, 2);
    c.fillStyle = '#f5f0e6'; c.fillRect(12, 13, 2, 2);
  },
  'F': (c, f) => { // 噴水
    _fillBase(c, '#a8a8b0');
    // 丸い石の縁
    c.fillStyle = '#7a7a86';
    c.fillRect(3, 1, 10, 14); c.fillRect(1, 3, 14, 10);
    c.fillStyle = '#c8c8d0';
    c.fillRect(4, 1, 8, 1); c.fillRect(1, 4, 1, 8);
    // 水面
    c.fillStyle = '#2b6cb8';
    c.fillRect(4, 3, 8, 10); c.fillRect(3, 4, 10, 8);
    // 中央の水柱ときらめき
    c.fillStyle = '#7ab8f0';
    if (f === 0) { c.fillRect(7, 4, 2, 5); c.fillRect(5, 9, 2, 2); c.fillRect(10, 8, 1, 2); }
    else { c.fillRect(7, 5, 2, 5); c.fillRect(9, 9, 2, 2); c.fillRect(5, 7, 1, 2); }
    c.fillStyle = '#f5f0e6'; c.fillRect(7, 3, 2, 2);
  },
  'c': (c) => { // カウンター・机
    _fillBase(c, '#caa26e');
    c.fillStyle = '#6b4a2a'; c.fillRect(1, 2, 14, 10);
    c.fillStyle = '#8a6338'; c.fillRect(1, 2, 14, 2);
    c.fillStyle = '#4a3420'; c.fillRect(1, 10, 14, 2);
  },
  'b': (c) => { // ベッド
    _fillBase(c, '#caa26e');
    c.fillStyle = '#8a2a2a'; c.fillRect(2, 1, 12, 14);
    c.fillStyle = '#f5f0e6'; c.fillRect(3, 2, 10, 5);
    c.fillStyle = '#c05050'; c.fillRect(3, 7, 10, 7);
  },
  'a': (c) => { // 金床(かじ場)
    _fillBase(c, '#caa26e');
    c.fillStyle = '#3c3c48'; c.fillRect(3, 5, 10, 4); c.fillRect(5, 9, 6, 2); c.fillRect(4, 11, 8, 3);
    c.fillStyle = '#5c5c6c'; c.fillRect(3, 5, 10, 1);
    c.fillStyle = '#e87830'; c.fillRect(12, 2, 3, 3);
  },
  'A': (c) => { // 祭壇
    _fillBase(c, '#a8a8b0');
    c.fillStyle = '#8888c0'; c.fillRect(2, 4, 12, 10);
    c.fillStyle = '#f5d442'; c.fillRect(7, 5, 2, 7); c.fillRect(5, 7, 6, 2);
    c.fillStyle = '#c0c0e8'; c.fillRect(2, 4, 12, 1);
  },
  'C': (c) => { // 宝箱(未開封)
    _fillBase(c, '#5e5e70');
    c.fillStyle = '#8a5a2a'; c.fillRect(2, 4, 12, 10);
    c.fillStyle = '#a8742e'; c.fillRect(2, 4, 12, 4);
    c.fillStyle = '#f5d442'; c.fillRect(7, 7, 2, 4); c.fillRect(2, 8, 12, 1);
  },
  'O': (c) => { // 宝箱(開封済み)
    _fillBase(c, '#5e5e70');
    c.fillStyle = '#6b4a22'; c.fillRect(2, 6, 12, 8);
    c.fillStyle = '#3a2a14'; c.fillRect(3, 7, 10, 4);
    c.fillStyle = '#f5d442'; c.fillRect(2, 10, 12, 1);
  },
  '>': (c) => { // 下り階段
    _fillBase(c, '#5e5e70');
    c.fillStyle = '#1a1a24'; c.fillRect(2, 2, 12, 12);
    c.fillStyle = '#3c3c4c'; c.fillRect(2, 2, 12, 3);
    c.fillStyle = '#2c2c3a'; c.fillRect(4, 5, 8, 3);
  },
  'R': (c) => { // 遺跡の入口(扉)
    _fillBase(c, '#6e6e7c');
    c.fillStyle = '#1a1a28'; c.fillRect(3, 3, 10, 13);
    c.fillStyle = '#54545f'; c.fillRect(2, 0, 12, 3);
    c.fillStyle = '#8a3ce8'; c.fillRect(5, 6, 6, 1); c.fillRect(7, 4, 2, 6);
  },
  ' ': (c) => { _fillBase(c, '#101018'); }, // 範囲外
};

function tileImage(ch, frame) {
  const key = ch + '|' + frame;
  let cv = _tileCache.get(key);
  if (!cv) {
    const drawer = TILE_DRAWERS[ch] || TILE_DRAWERS[' '];
    cv = _mkTile(drawer, frame);
    _tileCache.set(key, cv);
  }
  return cv;
}

// ---------- 頭上アイコン ----------
function drawBubble(ctx, px, py, kind) {
  const x = Math.round(px), y = Math.round(py);
  if (kind === 'chat') {
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(x + 3, y - 7, 10, 7);
    ctx.fillRect(x + 5, y, 3, 2);
    ctx.fillStyle = '#30303c';
    ctx.fillRect(x + 5, y - 5, 2, 2); ctx.fillRect(x + 9, y - 5, 2, 2);
  } else if (kind === 'sleep') {
    drawText(ctx, 'zzz', x + 4, y - 9, '#b0c8f0', 8);
  } else if (kind === 'quest') {
    ctx.fillStyle = '#f5d442';
    ctx.fillRect(x + 7, y - 8, 2, 5);
    ctx.fillRect(x + 7, y - 2, 2, 2);
  } else if (kind === 'work') {
    ctx.fillStyle = '#e8e4d8';
    ctx.fillRect(x + 5, y - 6, 6, 1); ctx.fillRect(x + 5, y - 4, 6, 1); ctx.fillRect(x + 5, y - 2, 6, 1);
  }
}
