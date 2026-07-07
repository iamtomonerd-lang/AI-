'use strict';
// ================= 自律NPCシステム =================
// 住人は時間帯ごとの予定(スケジュール)を持ち、BFS経路探索で
// 実際に町の中を歩いて移動する。到着後はその場で小さく動き回り、
// 近くに他の住人がいると談笑する。

const NpcAI = {
  init() {
    G.npcs = NPCS.map(def => {
      const spotKey = NpcAI.targetSpotKey(def);
      const spot = SPOTS[spotKey];
      return {
        def, spotKey,
        x: spot.x, y: spot.y,     // タイル座標
        fx: spot.x, fy: spot.y,   // 描画用(小数)
        dir: DIR.DOWN,
        path: [],                 // 移動経路(タイル座標の配列)
        moveT: 0, moveFrom: null, moveTo: null,
        wanderCd: randi(60, 240), // ぶらつきクールダウン
        chatT: 0, workT: 0, stuckT: 0,
      };
    });
  },

  // いまの状況(時間帯・魔物騒ぎ・祭り)から行き先スポットを決める
  targetSpotKey(def) {
    const s = G.state;
    const phase = s.time.phase;
    if (s.flags.bossDefeated && !s.flags.ending) return def.festival; // お祭り
    if (!s.flags.bossDefeated && phase === 2) return def.troubleEvening; // 騒ぎの間は夕方に屋内へ
    return def.schedule[phase];
  },

  // 時間帯が変わった: 新しい予定を立てる
  onPhaseChange() {
    if (!G.npcs.length) return;
    for (const n of G.npcs) {
      n.spotKey = NpcAI.targetSpotKey(n.def);
      n.path = [];
      if (G.state.player.map !== 'town') NpcAI.snap(n); // 見えていない間は到着済みに
    }
  },

  // ストーリーフラグが変わった直後などに全員の予定を組み直す
  replan() { NpcAI.onPhaseChange(); },

  snap(n) {
    const spot = SPOTS[n.spotKey];
    n.x = spot.x; n.y = spot.y; n.fx = spot.x; n.fy = spot.y;
    n.path = []; n.moveTo = null;
  },

  // 町に入った: 住人は各自の予定の場所で暮らしている
  enterTown() {
    for (const n of G.npcs) {
      n.spotKey = NpcAI.targetSpotKey(n.def);
      NpcAI.snap(n);
    }
  },

  npcAt(x, y) {
    if (G.state.player.map !== 'town') return null;
    return G.npcs.find(n => (n.x === x && n.y === y) ||
      (n.moveTo && n.moveTo.x === x && n.moveTo.y === y)) || null;
  },

  isSleeping(n) {
    return n.spotKey.indexOf('bed') >= 0 && NpcAI.atTarget(n);
  },
  isWorkSpot(key) {
    return ['smithy_anvil', 'farm_a', 'farm_b', 'shop_counter', 'inn_counter'].indexOf(key) >= 0;
  },
  atTarget(n) {
    const spot = SPOTS[n.spotKey];
    return Math.abs(n.x - spot.x) + Math.abs(n.y - spot.y) <= 1 && !n.moveTo;
  },

  // ---------- BFS経路探索(町マップ) ----------
  findPath(sx, sy, tx, ty) {
    const m = MAPS.town;
    if (sx === tx && sy === ty) return [];
    const key = (x, y) => y * m.w + x;
    const prev = new Map();
    prev.set(key(sx, sy), -1);
    const queue = [{ x: sx, y: sy }];
    let found = false;
    while (queue.length && !found) {
      const c = queue.shift();
      for (const d of DIRV) {
        const nx = c.x + d.x, ny = c.y + d.y;
        if (!isWalkable('town', nx, ny)) continue;
        const k = key(nx, ny);
        if (prev.has(k)) continue;
        prev.set(k, key(c.x, c.y));
        if (nx === tx && ny === ty) { found = true; break; }
        queue.push({ x: nx, y: ny });
      }
    }
    if (!found) return [];
    // 経路を復元
    const path = [];
    let k = key(tx, ty);
    while (k !== key(sx, sy)) {
      path.unshift({ x: k % m.w, y: Math.floor(k / m.w) });
      k = prev.get(k);
    }
    return path;
  },

  // ---------- 毎フレーム更新(プレイヤーが町にいる間) ----------
  update() {
    if (G.state.player.map !== 'town') return;
    for (const n of G.npcs) NpcAI.updateOne(n);
    NpcAI.updateChats();
  },

  updateOne(n) {
    const moveFrames = n.def.id === 'pino' ? 14 : 24; // 子どもはすばしっこい

    // 移動の途中
    if (n.moveTo) {
      n.moveT += 1 / moveFrames;
      if (n.moveT >= 1) {
        n.x = n.moveTo.x; n.y = n.moveTo.y;
        n.fx = n.x; n.fy = n.y;
        n.moveTo = null;
      } else {
        n.fx = n.moveFrom.x + (n.moveTo.x - n.moveFrom.x) * n.moveT;
        n.fy = n.moveFrom.y + (n.moveTo.y - n.moveFrom.y) * n.moveT;
      }
      return;
    }

    // 経路があれば次の一歩へ
    if (n.path.length) {
      const next = n.path[0];
      if (NpcAI.tileFree(next.x, next.y, n)) {
        n.path.shift();
        n.moveFrom = { x: n.x, y: n.y };
        n.moveTo = next;
        n.moveT = 0;
        n.dir = next.x > n.x ? DIR.RIGHT : next.x < n.x ? DIR.LEFT : next.y > n.y ? DIR.DOWN : DIR.UP;
        n.stuckT = 0;
      } else {
        // 先がふさがっている: しばらく待って、それでもダメなら経路を引き直す
        n.stuckT++;
        if (n.stuckT > 45) { n.path = []; n.stuckT = 0; }
      }
      return;
    }

    // 目的地に着いていない: 経路を立てる
    const spot = SPOTS[n.spotKey];
    if (n.x !== spot.x || n.y !== spot.y) {
      n.path = NpcAI.findPath(n.x, n.y, spot.x, spot.y);
      if (!n.path.length) { n.x = spot.x; n.y = spot.y; n.fx = spot.x; n.fy = spot.y; } // 保険
      return;
    }

    // ---- 目的地に滞在中: 生活感の演出 ----
    if (NpcAI.isSleeping(n)) { n.dir = DIR.DOWN; return; }

    n.wanderCd--;
    if (n.wanderCd <= 0) {
      n.wanderCd = n.def.id === 'pino' ? randi(40, 90) : randi(120, 300);
      const r = rand(10);
      if (r < 4) {
        n.dir = rand(4); // きょろきょろ
      } else if (r < 7) {
        // 目的地のまわりを1歩ぶらつく(あとで自動で戻る)
        const d = DIRV[rand(4)];
        const nx = n.x + d.x, ny = n.y + d.y;
        const radius = n.def.id === 'pino' ? 2 : 1;
        if (Math.abs(nx - spot.x) + Math.abs(ny - spot.y) <= radius &&
            NpcAI.tileFree(nx, ny, n)) {
          n.path = [{ x: nx, y: ny }];
        }
      } else if (NpcAI.isWorkSpot(n.spotKey)) {
        n.workT = 50; // 作業中サイン
      }
    }
    if (n.workT > 0) n.workT--;
    if (n.chatT > 0) n.chatT--;
  },

  tileFree(x, y, self) {
    if (!isWalkable('town', x, y)) return false;
    const p = G.state.player;
    if (p.map === 'town' && p.x === x && p.y === y) return false;
    for (const o of G.npcs) {
      if (o === self) continue;
      if (o.x === x && o.y === y) return false;
      if (o.moveTo && o.moveTo.x === x && o.moveTo.y === y) return false;
    }
    return true;
  },

  // 近くの住人どうしの談笑
  updateChats() {
    if (G.frame % 150 !== 0) return;
    for (let i = 0; i < G.npcs.length; i++) {
      for (let j = i + 1; j < G.npcs.length; j++) {
        const a = G.npcs[i], b = G.npcs[j];
        if (a.moveTo || b.moveTo) continue;
        if (NpcAI.isSleeping(a) || NpcAI.isSleeping(b)) continue;
        const dist = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
        if (dist <= 2 && rand(10) < 6) {
          a.chatT = 100; b.chatT = 100;
          // 向かい合う
          a.dir = b.x > a.x ? DIR.RIGHT : b.x < a.x ? DIR.LEFT : b.y > a.y ? DIR.DOWN : DIR.UP;
          b.dir = a.x > b.x ? DIR.RIGHT : a.x < b.x ? DIR.LEFT : a.y > b.y ? DIR.DOWN : DIR.UP;
        }
      }
    }
  },

  // 「!」マーク(用事のある住人)
  hasQuest(n) {
    const s = G.state;
    if (!s.flags.opening) return false;
    if (NpcAI.isSleeping(n)) return false;
    const er = s.errands;
    switch (n.def.id) {
      case 'olba':
        return !s.flags.metPriest || (s.flags.bossDefeated && !s.flags.ending);
      case 'martha': return !er.pot || er.pot === 2;
      case 'garon': return er.pot === 1;
      case 'pino': return !er.flower || (er.flower === 1 && !!s.player.items.flower);
      case 'kai': return !er.herb || (er.herb === 1 && (s.player.items.herb || 0) >= 3);
    }
    return false;
  },

  // ---------- 描画 ----------
  draw(ctx, camX, camY) {
    if (G.state.player.map !== 'town') return;
    const walkFrame = (Math.floor(G.frame / 8) % 2);
    for (const n of G.npcs) {
      const px = n.fx * TILE - camX;
      const py = n.fy * TILE - camY - 2;
      if (px < -TILE || py < -TILE || px > VIEW_W || py > VIEW_H) continue;
      const frame = n.moveTo ? walkFrame : 0;
      drawHuman(ctx, px, py, n.dir, frame, humanPalette(n.def.pal));
      if (NpcAI.isSleeping(n)) drawBubble(ctx, px, py, 'sleep');
      else if (NpcAI.hasQuest(n)) drawBubble(ctx, px, py - (G.frame % 60 < 30 ? 1 : 0), 'quest');
      else if (n.chatT > 0) drawBubble(ctx, px, py, 'chat');
      else if (n.workT > 0) drawBubble(ctx, px, py, 'work');
    }
  },
};
