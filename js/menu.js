'use strict';
// ================= メニューとショップ =================

const Menu = {
  openShop(discount) {
    pushScene(new ShopScene(discount));
  },

  // 装備をもらう/買う: いまより強ければ装備する
  giveEquip(id) {
    const p = G.state.player;
    const item = ITEMS[id];
    const slot = item.type; // 'weapon' | 'armor'
    const cur = p[slot] ? ITEMS[p[slot]].power : 0;
    if (item.power > cur) {
      p[slot] = id;
      Dialogue.show([`${item.name}を そうびした!(${item.type === 'weapon' ? '攻撃' : '防御'}+${item.power})`]);
      return true;
    }
    Dialogue.show([`いまの そうびのほうが強いようだ。\n${item.name}は しまっておいた。`]);
    return false;
  },
};

// ---------- メニュー ----------
class MenuScene {
  constructor() {
    this.opaque = false;
    this.mode = 'main';
    this.sel = 0;
    this.subSel = 0;
    this.items = ['つよさ', 'どうぐ', 'じゅうみん', 'きろく', 'とじる'];
  }

  update() {
    if (this.mode === 'main') {
      if (Input.wasPressed('up')) this.sel = (this.sel + this.items.length - 1) % this.items.length;
      if (Input.wasPressed('down')) this.sel = (this.sel + 1) % this.items.length;
      if (Input.wasPressed('cancel')) { popScene(); return; }
      if (Input.wasPressed('ok')) {
        switch (this.sel) {
          case 0: this.mode = 'status'; break;
          case 1: this.mode = 'items'; this.subSel = 0; break;
          case 2: this.mode = 'residents'; break;
          case 3:
            Dialogue.show(SaveSys.save() ? ['冒険のきろくを つけた!'] : ['きろくに失敗した…']);
            break;
          case 4: popScene(); break;
        }
      }
      return;
    }
    if (this.mode === 'items') {
      const list = this.itemList();
      if (!list.length) { if (Input.wasPressed('cancel') || Input.wasPressed('ok')) this.mode = 'main'; return; }
      if (Input.wasPressed('up')) this.subSel = (this.subSel + list.length - 1) % list.length;
      if (Input.wasPressed('down')) this.subSel = (this.subSel + 1) % list.length;
      if (Input.wasPressed('cancel')) { this.mode = 'main'; return; }
      if (Input.wasPressed('ok')) {
        const it = list[Math.min(this.subSel, list.length - 1)];
        this.useItem(it.id);
      }
      return;
    }
    // つよさ・じゅうみん は閲覧のみ
    if (Input.wasPressed('cancel') || Input.wasPressed('ok')) this.mode = 'main';
  }

  itemList() {
    const p = G.state.player;
    return Object.keys(p.items).map(id => ({ id, count: p.items[id] }));
  }

  useItem(id) {
    const p = G.state.player;
    const item = ITEMS[id];
    if (item.type === 'heal') {
      if (p.hp >= p.maxHp) { Dialogue.show(['HPは まんたんだ。']); return; }
      p.hp = Math.min(p.maxHp, p.hp + item.power);
      p.items[id]--; if (p.items[id] <= 0) delete p.items[id];
      Dialogue.show([`${item.name}をつかった。\nHPが ${item.power}かいふくした!`]);
    } else if (item.type === 'mp') {
      if (p.mp >= p.maxMp) { Dialogue.show(['MPは まんたんだ。']); return; }
      p.mp = Math.min(p.maxMp, p.mp + item.power);
      p.items[id]--; if (p.items[id] <= 0) delete p.items[id];
      Dialogue.show([`${item.name}をつかった。\nMPが ${item.power}かいふくした!`]);
    } else {
      Dialogue.show([`${item.name}: ${item.desc}`]);
    }
  }

  draw(ctx) {
    const p = G.state.player;
    // メインメニュー(右上)
    const mw = 76, mh = this.items.length * 15 + 12;
    const mx = VIEW_W - mw - 4, my = 22;
    drawWindow(ctx, mx, my, mw, mh);
    this.items.forEach((label, i) => {
      const active = this.mode === 'main' && i === this.sel;
      if (i === this.sel) drawCursor(ctx, mx + 6, my + 9 + i * 15, active ? '#f5d442' : '#8a8496');
      drawText(ctx, label, mx + 15, my + 7 + i * 15, active ? '#f5d442' : '#f5f0e6', 10);
    });

    if (this.mode === 'status') this.drawStatus(ctx, p);
    if (this.mode === 'items') this.drawItems(ctx, p);
    if (this.mode === 'residents') this.drawResidents(ctx);
  }

  drawStatus(ctx, p) {
    const w = 170, h = 172, x = 8, y = 22;
    drawWindow(ctx, x, y, w, h);
    const need = expForLevel(p.lv + 1) - p.exp;
    const rows = [
      [`${p.name}`, `Lv ${p.lv}`],
      [`HP`, `${p.hp} / ${p.maxHp}`],
      [`MP`, `${p.mp} / ${p.maxMp}`],
      [`こうげき`, `${playerAtk(p)} (${p.atk}+${p.weapon ? ITEMS[p.weapon].power : 0})`],
      [`ぼうぎょ`, `${playerDef(p)} (${p.def}+${p.armor ? ITEMS[p.armor].power : 0})`],
      [`すばやさ`, `${p.spd}`],
      [`ぶき`, p.weapon ? ITEMS[p.weapon].name : 'なし'],
      [`よろい`, p.armor ? ITEMS[p.armor].name : 'なし'],
      [`つぎのLvまで`, `${need}`],
      [`ゴールド`, `${p.gold}G`],
    ];
    rows.forEach((r, i) => {
      drawText(ctx, r[0], x + 8, y + 7 + i * 13, '#8ac0f0', 9);
      drawText(ctx, r[1], x + 78, y + 7 + i * 13, '#f5f0e6', 9);
    });
    const skills = p.skills.length ? p.skills.map(id => SKILLS[id].name).join(' ') : '(住人が教えてくれる)';
    drawText(ctx, 'スキル', x + 8, y + 7 + 10 * 13, '#8ac0f0', 9);
    drawText(ctx, skills, x + 8, y + 7 + 11 * 13, '#f5f0e6', 9);
  }

  drawItems(ctx, p) {
    const w = 190, h = 160, x = 8, y = 22;
    drawWindow(ctx, x, y, w, h);
    const list = this.itemList();
    if (!list.length) {
      drawText(ctx, 'なにも もっていない。', x + 10, y + 10, '#f5f0e6', 10);
      return;
    }
    list.forEach((it, i) => {
      const item = ITEMS[it.id];
      const selected = i === Math.min(this.subSel, list.length - 1);
      if (selected) drawCursor(ctx, x + 6, y + 10 + i * 14);
      const name = item.type === 'key' ? `${item.name} ▲` : `${item.name} x${it.count}`;
      drawText(ctx, name, x + 15, y + 8 + i * 14, selected ? '#f5d442' : '#f5f0e6', 10);
    });
    const cur = list[Math.min(this.subSel, list.length - 1)];
    drawText(ctx, ITEMS[cur.id].desc, x + 8, y + h - 16, '#8a8496', 9);
  }

  drawResidents(ctx) {
    const w = VIEW_W - 96, h = 190, x = 8, y = 22;
    drawWindow(ctx, x, y, w, h);
    drawText(ctx, '〜 エルデのじゅうみん 〜', x + 8, y + 6, '#f5d442', 9);
    G.npcs.forEach((n, i) => {
      const yy = y + 20 + i * 20;
      const met = G.state.met[n.def.id];
      const name = met ? `${n.def.name}` : '???';
      const affv = G.state.affinity[n.def.id] || 0;
      let hearts = '';
      for (let j = 0; j < 5; j++) hearts += (j < Math.ceil(affv / 2)) ? '♥' : '・';
      drawText(ctx, name, x + 8, yy, '#f5f0e6', 9);
      drawText(ctx, hearts, x + 62, yy, '#e86a8a', 9);
      const act = met ? `${n.def.job}。いまは${spotActivity(n.spotKey)}` : 'まだ話したことがない';
      drawText(ctx, act, x + 8, yy + 9, '#8a8496', 8);
    });
  }
}

// ---------- ショップ ----------
class ShopScene {
  constructor(discount) {
    this.opaque = false;
    this.discount = discount;
    this.sel = 0;
  }
  price(id) {
    const base = ITEMS[id].price;
    return this.discount ? Math.floor(base * 0.9) : base;
  }
  update() {
    const n = SHOP_ITEMS.length + 1; // +やめる
    if (Input.wasPressed('up')) this.sel = (this.sel + n - 1) % n;
    if (Input.wasPressed('down')) this.sel = (this.sel + 1) % n;
    if (Input.wasPressed('cancel')) { popScene(); return; }
    if (Input.wasPressed('ok')) {
      if (this.sel === SHOP_ITEMS.length) { popScene(); return; }
      const id = SHOP_ITEMS[this.sel];
      const item = ITEMS[id];
      const p = G.state.player;
      const price = this.price(id);
      if (p.gold < price) { Dialogue.show(['「ゴールドが たりないみたい…」']); return; }
      if (item.type === 'weapon' || item.type === 'armor') {
        const cur = p[item.type] ? ITEMS[p[item.type]].power : 0;
        if (item.power <= cur) { Dialogue.show(['「いま持っているものより 弱いみたいよ?」']); return; }
        p.gold -= price;
        p[item.type] = id;
        Dialogue.show([`${item.name}を かって そうびした!`]);
      } else {
        if ((p.items[id] || 0) >= 9) { Dialogue.show(['「それ以上は 持てないみたいね」']); return; }
        p.gold -= price;
        p.items[id] = (p.items[id] || 0) + 1;
        Dialogue.show([`${item.name}を かった!`]);
      }
    }
  }
  draw(ctx) {
    const w = 200, h = (SHOP_ITEMS.length + 1) * 15 + 30, x = 20, y = 20;
    drawWindow(ctx, x, y, w, h);
    drawText(ctx, `〜 ことりや 〜 ${this.discount ? '(おとくいさま割引中!)' : ''}`, x + 8, y + 6, '#f5d442', 9);
    const p = G.state.player;
    SHOP_ITEMS.forEach((id, i) => {
      const item = ITEMS[id];
      const selected = i === this.sel;
      if (selected) drawCursor(ctx, x + 6, y + 24 + i * 15);
      let owned = '';
      if (item.type === 'weapon' && p.weapon === id) owned = ' E';
      if (item.type === 'armor' && p.armor === id) owned = ' E';
      if (item.type === 'heal' || item.type === 'mp') owned = ` x${p.items[id] || 0}`;
      drawText(ctx, `${item.name}${owned}`, x + 15, y + 22 + i * 15, selected ? '#f5d442' : '#f5f0e6', 9);
      drawText(ctx, `${this.price(id)}G`, x + w - 40, y + 22 + i * 15, selected ? '#f5d442' : '#8a8496', 9);
    });
    const last = this.sel === SHOP_ITEMS.length;
    if (last) drawCursor(ctx, x + 6, y + 24 + SHOP_ITEMS.length * 15);
    drawText(ctx, 'やめる', x + 15, y + 22 + SHOP_ITEMS.length * 15, last ? '#f5d442' : '#f5f0e6', 9);
    // 所持金と説明
    drawWindow(ctx, x, y + h + 2, w, 30);
    drawText(ctx, `もちがね: ${p.gold}G`, x + 8, y + h + 6, '#f5d442', 9);
    if (!last) drawText(ctx, ITEMS[SHOP_ITEMS[this.sel]].desc, x + 8, y + h + 17, '#8a8496', 8);
  }
}
