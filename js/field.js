'use strict';
// ================= フィールド(マップ移動)シーン =================
class FieldScene {
  constructor() {
    this.opaque = true;
    this.moveT = 0;
    this.moveFrom = null;
    this.moveTo = null;
    this.fade = 0;        // 0=なし / 正: フェードアウト中 / 負: フェードイン中
    this.fadeCb = null;
    this.bossTriggered = false;
  }

  enter() {
    if (G.state.player.map === 'town') NpcAI.enterTown();
  }

  // ---------- 更新 ----------
  update() {
    const p = G.state.player;

    // フェード処理中
    if (this.fade !== 0) {
      if (this.fade > 0) {
        this.fade++;
        if (this.fade > 18) {
          if (this.fadeCb) this.fadeCb();
          this.fade = -18;
        }
      } else {
        this.fade++;
      }
      return;
    }

    TimeSys.onFrame();
    NpcAI.update();

    // 移動中のなめらか補間
    if (this.moveTo) {
      this.moveT += 1 / 9;
      if (this.moveT >= 1) {
        p.x = this.moveTo.x; p.y = this.moveTo.y;
        this.moveTo = null;
        this.onStep();
      }
      return;
    }

    // メニュー
    if (Input.wasPressed('cancel')) {
      pushScene(new MenuScene());
      return;
    }
    // 調べる・話す
    if (Input.wasPressed('ok')) {
      this.interact();
      return;
    }

    // 方向入力
    let dir = null;
    if (Input.isDown('up')) dir = DIR.UP;
    else if (Input.isDown('down')) dir = DIR.DOWN;
    else if (Input.isDown('left')) dir = DIR.LEFT;
    else if (Input.isDown('right')) dir = DIR.RIGHT;
    if (dir === null) return;

    p.dir = dir;
    const nx = p.x + DIRV[dir].x, ny = p.y + DIRV[dir].y;

    // 出入口
    const exit = exitAt(p.map, nx, ny);
    if (exit) {
      if (exit.locked === 'ruins' && !G.state.flags.metPriest) {
        Dialogue.show(['扉は固く封印されている…。', '(オルバ神父なら何か知っているかもしれない)']);
        return;
      }
      this.warp(exit.to, exit.tx, exit.ty);
      return;
    }

    if (!isWalkable(p.map, nx, ny)) return;
    if (NpcAI.npcAt(nx, ny)) return;

    this.moveFrom = { x: p.x, y: p.y };
    this.moveTo = { x: nx, y: ny };
    this.moveT = 0;
  }

  // 1歩あるいた
  onStep() {
    const s = G.state;
    const p = s.player;
    s.steps++;
    TimeSys.onStep();

    // ボス部屋: 奥へ進むとボスが待ち構えている
    if (p.map === 'bossroom' && !s.flags.bossDefeated && !this.bossTriggered && p.y <= 5) {
      this.bossTriggered = true;
      Dialogue.show(STORY.bossBefore, {
        onDone: () => Battle.start([Object.assign({}, ENEMIES.boss)], true),
      });
      return;
    }

    // ランダムエンカウント
    const enc = MAPS[p.map].encounter;
    if (enc && enc.tiles.has(mapTile(p.map, p.x, p.y))) {
      if (s.battleGrace > 0) {
        s.battleGrace--;
      } else if (Math.random() < enc.rate) {
        s.battleGrace = randi(3, 6);
        const groups = ENCOUNTER_GROUPS[enc.groups];
        const group = groups[rand(groups.length)];
        Battle.start(group.map(id => Object.assign({}, ENEMIES[id])), false);
      }
    }
  }

  // マップ間の移動(フェード付き)
  warp(to, tx, ty) {
    this.fade = 1;
    this.fadeCb = () => {
      const p = G.state.player;
      p.map = to; p.x = tx; p.y = ty;
      this.moveTo = null;
      this.bossTriggered = false;
      if (to === 'town') NpcAI.enterTown();
    };
  }

  // ---------- 調べる・話しかける ----------
  interact() {
    const p = G.state.player;
    let tx = p.x + DIRV[p.dir].x, ty = p.y + DIRV[p.dir].y;

    // NPC
    let npc = NpcAI.npcAt(tx, ty);
    // カウンターごしに話す
    if (!npc && mapTile(p.map, tx, ty) === 'c') {
      const bx = tx + DIRV[p.dir].x, by = ty + DIRV[p.dir].y;
      npc = NpcAI.npcAt(bx, by);
      if (!npc) { tx = bx; ty = by; }
    }
    if (npc) { Dialogue.talkTo(npc); return; }

    const tile = mapTile(p.map, tx, ty);
    const s = G.state;

    switch (tile) {
      case 'C': {
        const chest = chestAt(p.map, tx, ty);
        if (!chest || s.chests[chest.id]) { Dialogue.show(['からっぽだ。']); return; }
        s.chests[chest.id] = true;
        if (chest.gold) {
          s.player.gold += chest.gold;
          Dialogue.show([`宝箱をあけた!\n${chest.gold}ゴールドを 手に入れた!`]);
        } else if (chest.item) {
          const item = ITEMS[chest.item];
          const count = chest.count || 1;
          if (item.type === 'weapon' || item.type === 'armor') {
            Dialogue.show([`宝箱をあけた!\n${item.name}を 手に入れた!`], { onDone: () => Menu.giveEquip(chest.item) });
          } else {
            s.player.items[chest.item] = (s.player.items[chest.item] || 0) + count;
            Dialogue.show([`宝箱をあけた!\n${item.name}を ${count}つ 手に入れた!`]);
          }
        }
        return;
      }
      case 'A':
        Dialogue.show(['静かな祭壇だ。祈りをささげると、\nからだに力がみなぎってきた…!\n(HPとMPが全回復した)'], {
          onDone: () => {
            s.player.hp = s.player.maxHp;
            s.player.mp = s.player.maxMp;
            pushScene(new ChoiceScene(
              [{ label: 'きろくする', value: 'save' }, { label: 'やめる', value: null }],
              v => {
                if (v === 'save') {
                  Dialogue.show(SaveSys.save() ? ['冒険のきろくを つけた!'] : ['きろくに失敗した…']);
                }
              }
            ));
          },
        });
        return;
      case 'b':
        // 自分の家のベッド(町の南東の家)
        if (p.map === 'town' && tx === 25 && ty === 18) {
          pushScene(new ChoiceScene(
            [{ label: 'ねむる', value: 'yes' }, { label: 'やめる', value: null }],
            v => { if (v === 'yes') Dialogue.sleepEffect(); }
          ));
        } else {
          Dialogue.show(['ふかふかのベッドだ。']);
        }
        return;
      case 'F':
        Dialogue.show(['噴水から澄んだ水が湧き出している。\n町のみんなの憩いの場だ。']);
        return;
      case 'a':
        Dialogue.show(['使いこまれた金床だ。\n炉には赤々と火が入っている。']);
        return;
      case '%':
        Dialogue.show(['麦がすくすくと育っている。']);
        return;
      case 'w':
        if (p.map === 'field' && s.errands.flower === 1 && !s.player.items.flower) {
          s.player.items.flower = 1;
          Dialogue.show(['かれんな花が咲いている。\nのはらの花を 1りん つんだ!']);
        } else {
          Dialogue.show(['野の花が風にゆれている。']);
        }
        return;
      case 'R':
        Dialogue.show(['いにしえの遺跡の入口だ。']);
        return;
    }
  }

  // ---------- 描画 ----------
  draw(ctx) {
    const p = G.state.player;
    const m = MAPS[p.map];

    // プレイヤーの描画位置(移動補間)
    let pfx = p.x, pfy = p.y;
    if (this.moveTo) {
      pfx = this.moveFrom.x + (this.moveTo.x - this.moveFrom.x) * this.moveT;
      pfy = this.moveFrom.y + (this.moveTo.y - this.moveFrom.y) * this.moveT;
    }

    // カメラ
    let camX, camY;
    const mw = m.w * TILE, mh = m.h * TILE;
    camX = mw <= VIEW_W ? -(VIEW_W - mw) / 2 : clamp(pfx * TILE + TILE / 2 - VIEW_W / 2, 0, mw - VIEW_W);
    camY = mh <= VIEW_H ? -(VIEW_H - mh) / 2 : clamp(pfy * TILE + TILE / 2 - VIEW_H / 2, 0, mh - VIEW_H);

    // タイル
    ctx.fillStyle = '#101018';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const animFrame = Math.floor(G.frame / 30) % 2;
    const x0 = Math.floor(camX / TILE), y0 = Math.floor(camY / TILE);
    for (let ty = y0; ty <= y0 + VIEW_TY; ty++) {
      for (let tx = x0; tx <= x0 + VIEW_TX; tx++) {
        let ch = mapTile(p.map, tx, ty);
        if (ch === ' ') continue;
        if (ch === 'C') {
          const chest = chestAt(p.map, tx, ty);
          if (chest && G.state.chests[chest.id]) ch = 'O';
        }
        ctx.drawImage(tileImage(ch, animFrame), Math.round(tx * TILE - camX), Math.round(ty * TILE - camY));
      }
    }

    // ボス(ボス部屋)
    if (p.map === 'bossroom' && !G.state.flags.bossDefeated) {
      drawMonster(ctx, 'boss', 6.5 * TILE - 36 - camX, 2 * TILE - camY, 3);
    }

    // NPC(町のみ)
    NpcAI.draw(ctx, camX, camY);

    // プレイヤー
    const walkFrame = this.moveTo ? Math.floor(G.frame / 8) % 2 : 0;
    drawHuman(ctx, pfx * TILE - camX, pfy * TILE - camY - 2, p.dir, walkFrame, humanPalette(PLAYER_PAL));

    // 時間帯の色(屋外)/ 遺跡の暗さ
    if (m.outdoor) TimeSys.drawOverlay(ctx);
    else {
      ctx.fillStyle = 'rgba(5, 5, 20, 0.25)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // UI
    TimeSys.drawClock(ctx);
    drawWindow(ctx, 2, 2, 78, 16);
    drawText(ctx, m.name, 8, 6, '#f5f0e6', 9);

    // フェード
    if (this.fade !== 0) {
      const a = this.fade > 0 ? this.fade / 18 : -this.fade / 18;
      ctx.fillStyle = `rgba(0,0,0,${a})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }
}
