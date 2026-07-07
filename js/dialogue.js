'use strict';
// ================= 会話システム =================

// テキストを折り返して行に分割
function wrapText(ctx, text, maxWidth, size) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const ch of para) {
      if (textWidth(ctx, line + ch, size) > maxWidth) {
        lines.push(line);
        line = ch;
      } else {
        line += ch;
      }
    }
    lines.push(line);
  }
  return lines;
}

// ---------- 会話ウィンドウ(ページ送り+タイプライター) ----------
class DialogueScene {
  constructor(pages, opts) {
    this.pages = pages.slice();
    this.opts = opts || {};
    this.page = 0;
    this.chars = 0;
    this.opaque = false;
  }
  update() {
    this.chars += 2; // 表示スピード
    const cur = this.pages[this.page] || '';
    if (Input.wasPressed('ok')) {
      if (this.chars < cur.length) {
        this.chars = cur.length; // 一気に表示
      } else if (this.page < this.pages.length - 1) {
        this.page++;
        this.chars = 0;
      } else {
        popScene();
        if (this.opts.onDone) this.opts.onDone();
      }
    }
  }
  draw(ctx) {
    const x = 4, h = 66, y = VIEW_H - h - 4, w = VIEW_W - 8;
    // 名前プレート
    if (this.opts.name) {
      const nw = textWidth(ctx, this.opts.name, 10) + 14;
      drawWindow(ctx, x, y - 18, nw, 18);
      drawText(ctx, this.opts.name, x + 7, y - 13, '#f5d442', 10);
    }
    drawWindow(ctx, x, y, w, h);
    const cur = this.pages[this.page] || '';
    const shown = cur.slice(0, Math.floor(this.chars));
    const lines = wrapText(ctx, shown, w - 20, 10);
    for (let i = 0; i < Math.min(lines.length, 4); i++) {
      drawText(ctx, lines[i], x + 10, y + 8 + i * 14, '#f5f0e6', 10);
    }
    // ページ送りマーク
    if (this.chars >= cur.length && (G.frame % 40) < 25) {
      const more = this.page < this.pages.length - 1;
      drawText(ctx, more ? '▼' : '●', x + w - 16, y + h - 14, '#f5d442', 9);
    }
  }
}

// ---------- 選択肢ウィンドウ ----------
class ChoiceScene {
  constructor(options, onPick, opts) {
    this.options = options; // [{label, value}]
    this.onPick = onPick;
    this.opts = opts || {};
    this.sel = 0;
    this.opaque = false;
  }
  update() {
    if (Input.wasPressed('up')) this.sel = (this.sel + this.options.length - 1) % this.options.length;
    if (Input.wasPressed('down')) this.sel = (this.sel + 1) % this.options.length;
    if (Input.wasPressed('ok')) {
      const v = this.options[this.sel].value;
      popScene();
      this.onPick(v);
    } else if (Input.wasPressed('cancel')) {
      popScene();
      this.onPick(null);
    }
  }
  draw(ctx) {
    let w = 70;
    for (const o of this.options) w = Math.max(w, textWidth(ctx, o.label, 10) + 30);
    const h = this.options.length * 15 + 14;
    const x = this.opts.x != null ? this.opts.x : VIEW_W - w - 8;
    const y = this.opts.y != null ? this.opts.y : VIEW_H - 74 - h;
    drawWindow(ctx, x, y, w, h);
    this.options.forEach((o, i) => {
      if (i === this.sel) drawCursor(ctx, x + 7, y + 10 + i * 15);
      drawText(ctx, o.label, x + 17, y + 8 + i * 15, i === this.sel ? '#f5d442' : '#f5f0e6', 10);
    });
  }
}

// ---------- 会話の組み立て ----------
const Dialogue = {
  // ナレーションや任意のメッセージ
  show(pages, opts) {
    pushScene(new DialogueScene(Array.isArray(pages) ? pages : [pages], opts));
  },

  addAffinity(npcId, n) {
    const a = G.state.affinity;
    a[npcId] = Math.min(10, (a[npcId] || 0) + n);
  },

  // NPCに話しかける
  talkTo(npc) {
    const s = G.state;
    const def = npc.def;
    s.met[def.id] = true;

    // 眠っている
    if (NpcAI.isSleeping(npc)) {
      Dialogue.show([`(${def.name}は すやすや眠っている…)`]);
      return;
    }

    // プレイヤーの方を向く
    const p = s.player;
    npc.dir = p.x > npc.x ? DIR.RIGHT : p.x < npc.x ? DIR.LEFT : p.y > npc.y ? DIR.DOWN : DIR.UP;

    const ctx = {
      s,
      phase: s.time.phase,
      spot: npc.spotKey,
      aff: s.affinity[def.id] || 0,
      npc,
    };
    const rules = DIALOGUES[def.id] || [];
    const rule = rules.find(r => r.when(ctx));
    if (!rule) { Dialogue.show(['……']); return; }

    // 好感度: 時間帯ごとに1回だけ、話すと+1
    const talkKey = `${s.time.day}-${s.time.phase}`;
    if (s.lastTalk[def.id] !== talkKey) {
      s.lastTalk[def.id] = talkKey;
      Dialogue.addAffinity(def.id, 1);
    }

    const pages = typeof rule.text === 'function' ? rule.text(ctx) : rule.text;
    Dialogue.show(pages, {
      name: `${def.name}(${def.job})`,
      onDone: () => {
        if (rule.action) rule.action(ctx);
        NpcAI.replan(); // フラグが変わったかもしれないので予定を立て直す
        if (rule.after === 'inn') Dialogue.innPrompt(false);
        if (rule.after === 'inn_free') Dialogue.innPrompt(true);
        if (rule.after === 'shop') Menu.openShop(ctx.aff >= 5);
      },
    });
  },

  // 宿屋
  innPrompt(free) {
    const price = free ? 0 : 10;
    const label = free ? 'タダで泊まる' : `とまる(${price}G)`;
    pushScene(new ChoiceScene(
      [{ label, value: 'yes' }, { label: 'やめる', value: null }],
      v => {
        if (v !== 'yes') return;
        const p = G.state.player;
        if (p.gold < price) {
          Dialogue.show(['「おや、お金が足りないみたいだよ。」']);
          return;
        }
        p.gold -= price;
        Dialogue.sleepEffect();
      }
    ));
  },

  // 就寝演出(宿・自宅ベッド共通)
  sleepEffect() {
    const p = G.state.player;
    p.hp = p.maxHp;
    p.mp = p.maxMp;
    TimeSys.sleepToMorning();
    NpcAI.enterTown();
    Dialogue.show(['ぐっすり眠って 朝になった。\nHPとMPが 全回復した!']);
  },
};
