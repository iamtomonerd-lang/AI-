'use strict';
// ================= 初期化とメインループ =================
(function () {
  const canvas = document.getElementById('game');
  G.canvas = canvas;
  G.ctx = canvas.getContext('2d');
  G.ctx.imageSmoothingEnabled = false;
  G.debug = /[?&]debug=1/.test(location.search);

  // ウィンドウに合わせて整数倍で拡大
  function fitCanvas() {
    const scale = Math.max(1, Math.min(
      Math.floor(window.innerWidth / VIEW_W),
      Math.floor((window.innerHeight - 30) / VIEW_H)
    ));
    canvas.style.width = (VIEW_W * scale) + 'px';
    canvas.style.height = (VIEW_H * scale) + 'px';
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  Input.init();
  pushScene(new TitleScene());

  // ---------- デバッグ操作(?debug=1) ----------
  function handleDebug() {
    if (!G.debug || !G.state) return;
    const top = topScene();
    if (!(top instanceof FieldScene)) return;
    const p = G.state.player;
    if (Input.wasPressed('dbg_time')) {
      TimeSys.addTicks(PHASE_TICKS - G.state.time.ticks);
    }
    if (Input.wasPressed('dbg_gold')) p.gold += 300;
    if (Input.wasPressed('dbg_level')) {
      p.lv++;
      p.maxHp += LEVEL_GAINS.hp; p.hp = p.maxHp;
      p.maxMp += LEVEL_GAINS.mp; p.mp = p.maxMp;
      p.atk += LEVEL_GAINS.atk; p.def += LEVEL_GAINS.def; p.spd += LEVEL_GAINS.spd;
      p.exp = expForLevel(p.lv);
    }
    if (Input.wasPressed('dbg_unlock')) {
      G.state.flags.opening = true;
      G.state.flags.metPriest = true;
    }
    if (Input.wasPressed('dbg_battle')) {
      const enc = MAPS[p.map].encounter;
      if (enc) {
        const groups = ENCOUNTER_GROUPS[enc.groups];
        const group = groups[rand(groups.length)];
        Battle.start(group.map(id => Object.assign({}, ENEMIES[id])), false);
      }
    }
    if (Input.wasPressed('dbg_warp')) {
      const order = ['town', 'field', 'ruins', 'bossroom'];
      const next = order[(order.indexOf(p.map) + 1) % order.length];
      const pos = { town: [13, 12], field: [13, 2], ruins: [13, 20], bossroom: [6, 9] }[next];
      top.warp(next, pos[0], pos[1]);
    }
  }

  // ---------- メインループ ----------
  function frame() {
    G.frame++;

    handleDebug();
    const top = topScene();
    if (top) top.update();

    // いちばん上の「不透明」シーンから描画する
    const ctx = G.ctx;
    let start = 0;
    for (let i = G.scenes.length - 1; i >= 0; i--) {
      if (G.scenes[i].opaque) { start = i; break; }
    }
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (let i = start; i < G.scenes.length; i++) {
      G.scenes[i].draw(ctx);
    }

    if (G.debug && G.state) {
      drawText(ctx, `DEBUG T:時間 G:金 L:Lv U:解放 B:戦闘 K:ワープ`, 4, VIEW_H - 10, '#7ae87a', 8);
    }

    Input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
