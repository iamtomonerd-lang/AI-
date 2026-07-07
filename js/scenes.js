'use strict';
// ================= タイトル・エンディング =================

const Scenes = {
  newGame() {
    G.state = newGameState();
    NpcAI.init();
    replaceScenes(new FieldScene());
    // オープニング
    Dialogue.show(STORY.opening, {
      onDone: () => { G.state.flags.opening = true; },
    });
  },

  continueGame() {
    const s = SaveSys.load();
    if (!s) return;
    G.state = s;
    NpcAI.init();
    replaceScenes(new FieldScene());
    Dialogue.show(['冒険のつづきを はじめよう。']);
  },

  startEnding() {
    G.state.flags.ending = true;
    pushScene(new EndingScene());
  },
};

// ---------- タイトル ----------
class TitleScene {
  constructor() {
    this.opaque = true;
    this.sel = 0;
  }
  update() {
    const hasSave = SaveSys.exists();
    const n = hasSave ? 2 : 1;
    if (Input.wasPressed('up')) this.sel = (this.sel + n - 1) % n;
    if (Input.wasPressed('down')) this.sel = (this.sel + 1) % n;
    if (Input.wasPressed('ok')) {
      if (this.sel === 0) Scenes.newGame();
      else Scenes.continueGame();
    }
  }
  draw(ctx) {
    // 夜空と町のシルエット
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, '#0c0c2a');
    grad.addColorStop(0.7, '#242452');
    grad.addColorStop(1, '#3a3a6a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // 星
    for (let i = 0; i < 40; i++) {
      const sx = (i * 53 + 17) % VIEW_W;
      const sy = (i * 37 + 11) % 120;
      const tw = (G.frame + i * 13) % 120 < 60;
      ctx.fillStyle = tw ? '#f5f0e6' : '#8a8aa0';
      ctx.fillRect(sx, sy, 1, 1);
    }
    // 家並みシルエットと灯り
    ctx.fillStyle = '#14142a';
    ctx.fillRect(0, 170, VIEW_W, 70);
    const houses = [[20, 150, 44, 30], [80, 158, 36, 22], [130, 144, 52, 36], [200, 154, 40, 26], [255, 148, 46, 32]];
    for (const [hx, hy, hw, hh] of houses) {
      ctx.fillStyle = '#14142a';
      ctx.fillRect(hx, hy, hw, hh);
      ctx.beginPath();
      ctx.moveTo(hx - 4, hy); ctx.lineTo(hx + hw / 2, hy - 14); ctx.lineTo(hx + hw + 4, hy);
      ctx.fill();
      // 窓の灯り
      const on = (G.frame + hx) % 300 < 260;
      ctx.fillStyle = on ? '#f5c842' : '#3a3a52';
      ctx.fillRect(hx + 8, hy + 8, 6, 7);
      if (hw > 40) ctx.fillRect(hx + hw - 14, hy + 8, 6, 7);
    }

    // タイトル
    ctx.textBaseline = 'top';
    ctx.font = 'bold 30px "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", "Yu Gothic", sans-serif';
    ctx.fillStyle = '#0a0a18';
    ctx.fillText('エルデの灯', VIEW_W / 2 - ctx.measureText('エルデの灯').width / 2 + 2, 52);
    ctx.fillStyle = '#f5d442';
    ctx.fillText('エルデの灯', VIEW_W / 2 - ctx.measureText('エルデの灯').width / 2, 50);
    drawText(ctx, '〜 いきづく町のRPG 〜', VIEW_W / 2 - textWidth(ctx, '〜 いきづく町のRPG 〜', 11) / 2, 88, '#c9c4d4', 11);

    // メニュー
    const hasSave = SaveSys.exists();
    const opts = hasSave ? ['はじめから', 'つづきから'] : ['はじめから'];
    opts.forEach((o, i) => {
      const y = 130 + i * 18;
      const selected = i === this.sel;
      if (selected && (G.frame % 50) < 35) drawCursor(ctx, VIEW_W / 2 - 42, y + 2);
      drawText(ctx, o, VIEW_W / 2 - 30, y, selected ? '#f5d442' : '#f5f0e6', 11);
    });

    drawText(ctx, 'Z / Enter で けってい', VIEW_W / 2 - textWidth(ctx, 'Z / Enter で けってい', 9) / 2, 222, '#8a8496', 9);
  }
}

// ---------- エンディング(スタッフロール風) ----------
class EndingScene {
  constructor() {
    this.opaque = true;
    this.scroll = -VIEW_H + 40;
    this.done = false;
  }
  update() {
    const total = STORY.ending.length * 18 + 40;
    if (!this.done) {
      this.scroll += Input.isDown('ok') ? 1.6 : 0.55;
      if (this.scroll > total) this.done = true; // 最後の行まで見せてから止める
    } else if (Input.wasPressed('ok')) {
      popScene();
      NpcAI.replan(); // お祭りが終わり、いつもの暮らしへ
      Dialogue.show(['こうして エルデの町に、いつもの毎日が帰ってきた。',
                     '(この先も 町での暮らしを自由に楽しめます。\n冒険のきろくを忘れずに!)']);
    }
  }
  draw(ctx) {
    ctx.fillStyle = '#0a0a14';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // ちいさな灯り
    for (let i = 0; i < 24; i++) {
      const sx = (i * 71 + 23) % VIEW_W;
      const sy = (i * 53 + 90) % VIEW_H;
      const glow = (G.frame / 2 + i * 20) % 100 < 60;
      ctx.fillStyle = glow ? 'rgba(245, 200, 66, 0.7)' : 'rgba(245, 200, 66, 0.25)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    STORY.ending.forEach((line, i) => {
      const y = i * 18 - this.scroll + VIEW_H - 20;
      if (y < -20 || y > VIEW_H + 10) return;
      const big = line.indexOf('エルデの灯') >= 0 || line === 'おわり';
      const size = big ? 14 : 10;
      drawText(ctx, line, VIEW_W / 2 - textWidth(ctx, line, size) / 2, y, big ? '#f5d442' : '#f5f0e6', size);
    });
    if (this.done && (G.frame % 50) < 35) {
      drawText(ctx, '- Z キー -', VIEW_W / 2 - 22, VIEW_H - 20, '#8a8496', 9);
    }
  }
}
