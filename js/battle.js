'use strict';
// ================= コマンドバトル =================
const Battle = {
  start(enemyDefs, isBoss) {
    pushScene(new BattleScene(enemyDefs, isBoss));
  },
};

class BattleScene {
  constructor(enemyDefs, isBoss) {
    this.opaque = true;
    this.isBoss = isBoss;
    // 同名の敵にA/Bを付ける
    const counts = {};
    enemyDefs.forEach(e => { counts[e.name] = (counts[e.name] || 0) + 1; });
    const seen = {};
    this.enemies = enemyDefs.map(e => {
      let label = e.name;
      if (counts[e.name] > 1) {
        seen[e.name] = (seen[e.name] || 0);
        label += 'ABCD'[seen[e.name]++];
      }
      return Object.assign({ label, maxHp: e.hp, flash: 0, dead: false }, e);
    });
    this.state = 'msg';   // msg / command / skill / item / target
    this.msg = null;
    this.queue = [];
    this.pending = [];
    this.endState = null;
    this.sel = 0;
    this.subSel = 0;
    this.targetSel = 0;
    this.targetSkill = null; // 対象選択中のスキル(nullなら通常攻撃)
    this.shake = 0;
    this.phase2 = false;

    this.enq(this.isBoss ? `${this.enemies[0].label}が たちはだかった!!`
                         : `${this.enemies.map(e => e.label).join(' と ')}が あらわれた!`);
    this.step();
  }

  enq(text, fn) { this.queue.push({ text, fn }); }

  alive() { return this.enemies.filter(e => !e.dead); }

  // メッセージ→残りの行動→結果判定 の順に進める
  step() {
    while (this.queue.length) {
      const it = this.queue.shift();
      // dynamic: 表示する瞬間に内容を決める(倒した判定など)
      if (it.dynamic) {
        const text = it.dynamic();
        if (text === null) continue; // 表示なし: 次へ
        this.msg = text;
        this.state = 'msg';
        return;
      }
      if (it.fn) it.fn();
      this.msg = it.text;
      this.state = 'msg';
      return;
    }
    if (this.pending.length) {
      const a = this.pending.shift();
      this.execAction(a);
      return this.step();
    }
    this.msg = null;
    this.checkOutcome();
  }

  checkOutcome() {
    const p = G.state.player;
    if (this.endState === 'win') { this.finishWin(); return; }
    if (this.endState === 'lose') { this.finishLose(); return; }
    if (this.endState === 'fled') { popScene(); return; }

    if (this.alive().length === 0) {
      this.endState = 'win';
      this.buildWinQueue();
      this.step();
      return;
    }
    if (p.hp <= 0) {
      this.endState = 'lose';
      this.enq('アルトは たおれてしまった…!');
      this.enq('めのまえが まっくらになった…。');
      this.step();
      return;
    }
    this.state = 'command';
    this.sel = 0;
  }

  // ---------- ターンの組み立て ----------
  startTurn(playerAction) {
    const p = G.state.player;
    const actions = [{ actor: 'player', spd: p.spd + rand(3), act: playerAction }];
    for (const e of this.alive()) {
      actions.push({ actor: e, spd: e.spd + rand(3) });
    }
    actions.sort((a, b) => b.spd - a.spd);
    this.pending = actions;
    this.step();
  }

  execAction(a) {
    const p = G.state.player;
    if (p.hp <= 0) { this.pending = []; return; }

    if (a.actor === 'player') {
      this.execPlayer(a.act);
    } else {
      const e = a.actor;
      if (e.dead) return;
      this.execEnemy(e);
    }
  }

  physDamage(atk, def) { return Math.max(1, Math.floor(atk - def / 2) + rand(4)); }

  hitEnemy(e, dmg) {
    this.enq(`${e.label}に ${dmg}のダメージ!`, () => {
      e.hp = Math.max(0, e.hp - dmg);
      e.flash = 20;
    });
    // ダメージ表示のあとに倒れたか判定
    this.queue.push({
      dynamic: () => {
        if (e.hp <= 0 && !e.dead) { e.dead = true; return `${e.label}を たおした!`; }
        return null;
      },
    });
  }

  execPlayer(act) {
    const p = G.state.player;
    if (act.type === 'attack') {
      const target = this.pickTarget(act.target);
      if (!target) return;
      const dmg = this.physDamage(playerAtk(p), target.def);
      this.enq('アルトの こうげき!');
      this.hitEnemy(target, dmg);
    } else if (act.type === 'skill') {
      const sk = SKILLS[act.skill];
      if (p.mp < sk.mp) { this.enq('MPが たりない!'); return; }
      p.mp -= sk.mp;
      if (sk.type === 'heal') {
        const heal = sk.power + p.lv;
        this.enq(`アルトは ${sk.name}をとなえた!`, () => {
          p.hp = Math.min(p.maxHp, p.hp + heal);
        });
        this.enq(`HPが ${heal}かいふくした!`);
      } else if (sk.type === 'atk') {
        const target = this.pickTarget(act.target);
        if (!target) return;
        const dmg = randi(sk.min, sk.max) + Math.floor(p.lv / 2);
        this.enq(`アルトは ${sk.name}をとなえた!`);
        this.hitEnemy(target, dmg);
      } else if (sk.type === 'atkAll') {
        this.enq(`アルトは ${sk.name}をとなえた!`);
        for (const e of this.alive()) {
          const dmg = randi(sk.min, sk.max) + Math.floor(p.lv / 2);
          this.hitEnemy(e, dmg);
        }
      }
    } else if (act.type === 'item') {
      const item = ITEMS[act.item];
      p.items[act.item]--;
      if (p.items[act.item] <= 0) delete p.items[act.item];
      if (item.type === 'heal') {
        this.enq(`アルトは ${item.name}をつかった!`, () => {
          p.hp = Math.min(p.maxHp, p.hp + item.power);
        });
        this.enq(`HPが ${item.power}かいふくした!`);
      } else if (item.type === 'mp') {
        this.enq(`アルトは ${item.name}をつかった!`, () => {
          p.mp = Math.min(p.maxMp, p.mp + item.power);
        });
        this.enq(`MPが ${item.power}かいふくした!`);
      }
    } else if (act.type === 'flee') {
      if (this.isBoss) {
        this.enq('にげられない!!');
      } else if (Math.random() < 0.6) {
        this.enq('アルトは にげだした!', () => { this.pending = []; });
        this.endState = 'fled';
      } else {
        this.enq('にげられなかった!');
      }
    }
  }

  execEnemy(e) {
    const p = G.state.player;

    // ボス第2形態
    if (e.boss && !this.phase2 && e.hp < e.maxHp / 2) {
      this.phase2 = true;
      this.enq(`${e.label}の からだから どす黒いオーラがふきだした!`, () => {
        e.atk += 6; e.spd += 2;
      });
    }

    const attacks = (e.boss && this.phase2 && Math.random() < 0.35) ? 2 : 1;
    for (let i = 0; i < attacks; i++) {
      let atk = e.atk;
      let name = 'こうげき';
      if (e.id === 'gargoyle' && Math.random() < 0.25) { atk = Math.floor(atk * 1.5); name = 'つばさの一撃'; }
      if (e.boss && this.phase2 && Math.random() < 0.3) { atk = Math.floor(atk * 1.4); name = '闇のいかずち'; }
      const dmg = this.physDamage(atk, playerDef(p));
      this.enq(`${e.label}の ${name}! アルトに ${dmg}のダメージ!`, () => {
        p.hp = Math.max(0, p.hp - dmg);
        this.shake = 14;
      });
    }
  }

  pickTarget(preferred) {
    if (preferred && !preferred.dead && preferred.hp > 0) return preferred;
    const a = this.alive().filter(e => e.hp > 0);
    return a[0] || null;
  }

  // ---------- 勝利・敗北 ----------
  buildWinQueue() {
    const p = G.state.player;
    const exp = this.enemies.reduce((t, e) => t + e.exp, 0);
    const gold = this.enemies.reduce((t, e) => t + e.gold, 0);
    this.enq('たたかいに かった!');
    this.enq(`${exp}の けいけんちと ${gold}ゴールドを 手にいれた!`, () => {
      p.exp += exp;
      p.gold += gold;
    });
    // レベルアップ判定
    const gains = [];
    let lv = p.lv;
    while (p.exp + exp >= expForLevel(lv + 1)) { gains.push(lv + 1); lv++; }
    for (const newLv of gains) {
      this.enq(`アルトは レベル${newLv}に あがった!`, () => {
        p.lv = newLv;
        p.maxHp += LEVEL_GAINS.hp; p.hp = Math.min(p.maxHp, p.hp + LEVEL_GAINS.hp);
        p.maxMp += LEVEL_GAINS.mp; p.mp = Math.min(p.maxMp, p.mp + LEVEL_GAINS.mp);
        p.atk += LEVEL_GAINS.atk; p.def += LEVEL_GAINS.def; p.spd += LEVEL_GAINS.spd;
      });
    }
    // スキルはレベルアップでは覚えない(住人が教えてくれる)
  }

  finishWin() {
    popScene();
    if (this.isBoss) {
      Dialogue.show(STORY.bossAfter, {
        onDone: () => {
          G.state.flags.bossDefeated = true;
          const field = G.scenes.find(sc => sc instanceof FieldScene);
          if (field) field.warp('town', 13, 12);
          NpcAI.replan();
        },
      });
    }
  }

  finishLose() {
    popScene();
    const s = G.state;
    s.player.hp = s.player.maxHp;
    s.player.mp = s.player.maxMp;
    s.player.gold = Math.floor(s.player.gold / 2);
    const field = G.scenes.find(sc => sc instanceof FieldScene);
    if (field) field.warp('town', 19, 5);
    Dialogue.show(['気がつくと 教会のなかにいた。', 'オルバ神父『おお、気がついたか。旅人が倒れているのを\nガロンが運んでくれたのじゃ。』',
                   '(もちものは無事だが、ゴールドが半分になってしまった…)']);
  }

  // ---------- 更新 ----------
  update() {
    if (this.shake > 0) this.shake--;
    for (const e of this.enemies) if (e.flash > 0) e.flash--;

    if (this.state === 'msg') {
      if (!this.msg && this.queue.length === 0 && this.pending.length === 0) {
        this.checkOutcome();
        return;
      }
      if (Input.wasPressed('ok')) this.step();
      return;
    }

    if (this.state === 'command') {
      const cmds = 4;
      if (Input.wasPressed('up')) this.sel = (this.sel + 3) % cmds;
      if (Input.wasPressed('down')) this.sel = (this.sel + 1) % cmds;
      if (Input.wasPressed('ok')) {
        if (this.sel === 0) { // たたかう
          this.targetSkill = null;
          this.gotoTargetOrAct();
        } else if (this.sel === 1) { // スキル
          if (!G.state.player.skills.length) { this.enq('まだスキルを おぼえていない!'); this.step(); return; }
          this.state = 'skill'; this.subSel = 0;
        } else if (this.sel === 2) { // どうぐ
          if (!this.usableItems().length) { this.enq('つかえる どうぐを もっていない!'); this.step(); return; }
          this.state = 'item'; this.subSel = 0;
        } else { // にげる
          this.startTurn({ type: 'flee' });
        }
      }
      return;
    }

    if (this.state === 'skill') {
      const skills = G.state.player.skills;
      if (Input.wasPressed('up')) this.subSel = (this.subSel + skills.length - 1) % skills.length;
      if (Input.wasPressed('down')) this.subSel = (this.subSel + 1) % skills.length;
      if (Input.wasPressed('cancel')) { this.state = 'command'; return; }
      if (Input.wasPressed('ok')) {
        const id = skills[this.subSel];
        const sk = SKILLS[id];
        if (G.state.player.mp < sk.mp) return; // 選べない
        if (sk.type === 'atk') {
          this.targetSkill = id;
          this.gotoTargetOrAct();
        } else {
          this.startTurn({ type: 'skill', skill: id });
        }
      }
      return;
    }

    if (this.state === 'item') {
      const items = this.usableItems();
      if (Input.wasPressed('up')) this.subSel = (this.subSel + items.length - 1) % items.length;
      if (Input.wasPressed('down')) this.subSel = (this.subSel + 1) % items.length;
      if (Input.wasPressed('cancel')) { this.state = 'command'; return; }
      if (Input.wasPressed('ok')) {
        this.startTurn({ type: 'item', item: items[this.subSel].id });
      }
      return;
    }

    if (this.state === 'target') {
      const a = this.alive();
      if (Input.wasPressed('left')) this.targetSel = (this.targetSel + a.length - 1) % a.length;
      if (Input.wasPressed('right')) this.targetSel = (this.targetSel + 1) % a.length;
      if (Input.wasPressed('cancel')) { this.state = 'command'; return; }
      if (Input.wasPressed('ok')) {
        const target = a[this.targetSel];
        if (this.targetSkill) this.startTurn({ type: 'skill', skill: this.targetSkill, target });
        else this.startTurn({ type: 'attack', target });
      }
      return;
    }
  }

  gotoTargetOrAct() {
    const a = this.alive();
    if (a.length === 1) {
      if (this.targetSkill) this.startTurn({ type: 'skill', skill: this.targetSkill, target: a[0] });
      else this.startTurn({ type: 'attack', target: a[0] });
    } else {
      this.state = 'target';
      this.targetSel = 0;
    }
  }

  usableItems() {
    const p = G.state.player;
    return Object.keys(p.items)
      .filter(id => ITEMS[id].type === 'heal' || ITEMS[id].type === 'mp')
      .map(id => ({ id, count: p.items[id] }));
  }

  // ---------- 描画 ----------
  draw(ctx) {
    ctx.save();
    if (this.shake > 0) ctx.translate(randi(-2, 2), randi(-2, 2));

    // 背景
    const map = G.state.player.map;
    if (map === 'field') {
      ctx.fillStyle = '#26324a'; ctx.fillRect(0, 0, VIEW_W, 130);
      ctx.fillStyle = '#3c6b34'; ctx.fillRect(0, 130, VIEW_W, VIEW_H - 130);
    } else {
      ctx.fillStyle = '#181824'; ctx.fillRect(0, 0, VIEW_W, 130);
      ctx.fillStyle = '#32323e'; ctx.fillRect(0, 130, VIEW_W, VIEW_H - 130);
    }

    // 敵
    const alive = this.alive();
    alive.forEach((e, i) => {
      if (e.flash > 0 && (e.flash % 6) < 3) return; // 点滅
      const scale = e.boss ? 4 : 3;
      const size = 16 * scale;
      const bw = e.boss ? 24 * 4 : size;
      const cx = VIEW_W / 2 + (i - (alive.length - 1) / 2) * (e.boss ? 0 : 78);
      const y = e.boss ? 24 : 56;
      drawMonster(ctx, e.art, cx - bw / 2, y, scale);
      // 対象カーソル
      if (this.state === 'target' && this.targetSel === i) {
        drawCursor(ctx, cx - 4, y - 12);
      }
      // 名前とHPバー(ボスのみバー表示)
      if (e.boss) {
        drawWindow(ctx, VIEW_W / 2 - 60, 6, 120, 14);
        ctx.fillStyle = '#5a1a1a'; ctx.fillRect(VIEW_W / 2 - 54, 10, 108, 5);
        ctx.fillStyle = '#e04848'; ctx.fillRect(VIEW_W / 2 - 54, 10, Math.max(0, 108 * e.hp / e.maxHp), 5);
      }
    });
    // 敵の名前(下部にまとめて)
    if (this.state === 'target' || this.state === 'command') {
      alive.forEach((e, i) => {
        const cx = VIEW_W / 2 + (i - (alive.length - 1) / 2) * 78;
        if (!e.boss) drawText(ctx, e.label, cx - textWidth(ctx, e.label, 8) / 2, 128, '#f5f0e6', 8);
      });
    }

    // プレイヤーステータス
    const p = G.state.player;
    drawWindow(ctx, 4, VIEW_H - 66, 96, 62);
    drawText(ctx, p.name, 12, VIEW_H - 58, '#f5d442', 10);
    drawText(ctx, `Lv ${p.lv}`, 62, VIEW_H - 58, '#f5f0e6', 9);
    drawText(ctx, `HP ${p.hp}/${p.maxHp}`, 12, VIEW_H - 44, p.hp <= p.maxHp / 4 ? '#e86048' : '#f5f0e6', 9);
    drawText(ctx, `MP ${p.mp}/${p.maxMp}`, 12, VIEW_H - 31, '#8ac0f0', 9);
    drawText(ctx, `${p.gold}G`, 12, VIEW_H - 18, '#f5d442', 9);

    // メッセージ or コマンド
    if (this.state === 'msg' && this.msg) {
      drawWindow(ctx, 104, VIEW_H - 66, VIEW_W - 108, 62);
      const lines = wrapText(ctx, this.msg, VIEW_W - 128, 10);
      lines.slice(0, 4).forEach((l, i) => drawText(ctx, l, 112, VIEW_H - 58 + i * 13, '#f5f0e6', 10));
      if ((G.frame % 40) < 25) drawText(ctx, '▼', VIEW_W - 18, VIEW_H - 16, '#f5d442', 9);
    } else if (this.state === 'command') {
      drawWindow(ctx, 104, VIEW_H - 66, 84, 62);
      ['たたかう', 'スキル', 'どうぐ', 'にげる'].forEach((c, i) => {
        if (i === this.sel) drawCursor(ctx, 111, VIEW_H - 57 + i * 14);
        drawText(ctx, c, 121, VIEW_H - 60 + i * 14, i === this.sel ? '#f5d442' : '#f5f0e6', 10);
      });
    } else if (this.state === 'skill') {
      const skills = G.state.player.skills;
      drawWindow(ctx, 104, VIEW_H - 66, 160, 62);
      skills.forEach((id, i) => {
        const sk = SKILLS[id];
        const can = p.mp >= sk.mp;
        if (i === this.subSel) drawCursor(ctx, 111, VIEW_H - 57 + i * 14);
        drawText(ctx, `${sk.name}  MP${sk.mp}`, 121, VIEW_H - 60 + i * 14,
          can ? (i === this.subSel ? '#f5d442' : '#f5f0e6') : '#7a7a88', 10);
      });
    } else if (this.state === 'item') {
      const items = this.usableItems();
      drawWindow(ctx, 104, VIEW_H - 66, 160, 62);
      items.forEach((it, i) => {
        if (i === this.subSel) drawCursor(ctx, 111, VIEW_H - 57 + i * 14);
        drawText(ctx, `${ITEMS[it.id].name} x${it.count}`, 121, VIEW_H - 60 + i * 14,
          i === this.subSel ? '#f5d442' : '#f5f0e6', 10);
      });
    } else if (this.state === 'target') {
      drawWindow(ctx, 104, VIEW_H - 66, 120, 24);
      drawText(ctx, 'どの敵にする?(←→)', 112, VIEW_H - 59, '#f5f0e6', 9);
    }

    ctx.restore();
  }
}
