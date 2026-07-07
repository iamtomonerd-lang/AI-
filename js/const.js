'use strict';
// ================= 基本定数とグローバル =================
const TILE = 16;                 // 1タイルのピクセル数
const VIEW_W = 320, VIEW_H = 240; // 論理解像度
const VIEW_TX = VIEW_W / TILE;   // 横に見えるタイル数
const VIEW_TY = VIEW_H / TILE;

const DIR = { DOWN: 0, UP: 1, LEFT: 2, RIGHT: 3 };
const DIRV = [ {x:0,y:1}, {x:0,y:-1}, {x:-1,y:0}, {x:1,y:0} ];

const PHASES = ['あさ', 'ひる', 'ゆうがた', 'よる'];
const PHASE_TICKS = 150;   // 1時間帯の長さ(tick)。1歩=2tick

// グローバルコンテナ
const G = {
  canvas: null,
  ctx: null,
  frame: 0,
  scenes: [],
  state: null,   // gameState(セーブ対象)
  npcs: [],      // 実行時NPC(位置・経路など)
  debug: false,
};

// ---------- シーン管理(スタック型) ----------
function pushScene(s) { G.scenes.push(s); if (s.enter) s.enter(); }
function popScene() { const s = G.scenes.pop(); if (s && s.exit) s.exit(); }
function topScene() { return G.scenes[G.scenes.length - 1]; }
function replaceScenes(s) {
  while (G.scenes.length) popScene();
  pushScene(s);
}

// ---------- 小道具 ----------
const rand = n => Math.floor(Math.random() * n);
const randi = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- テキスト・ウィンドウ描画 ----------
function drawText(ctx, str, x, y, color, size) {
  ctx.font = (size || 10) + 'px "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", "Yu Gothic", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillStyle = color || '#f5f0e6';
  ctx.fillText(str, x, y);
}
function textWidth(ctx, str, size) {
  ctx.font = (size || 10) + 'px "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", "Yu Gothic", sans-serif';
  return ctx.measureText(str).width;
}
// クラシックRPG風ウィンドウ
function drawWindow(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16, 24, 64, 0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#f5f0e6';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
}
// 選択カーソル(▶)
function drawCursor(ctx, x, y, color) {
  ctx.fillStyle = color || '#f5d442';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 6, y + 4);
  ctx.lineTo(x, y + 8);
  ctx.fill();
}
