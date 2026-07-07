'use strict';
// ================= ゲーム内時間 =================
// 1日 = 4時間帯(あさ/ひる/ゆうがた/よる)。歩数と実時間で進む。
const TimeSys = {
  // 1歩ごとに呼ぶ
  onStep() {
    TimeSys.addTicks(2);
  },
  // 毎フレーム呼ぶ(実時間でもゆっくり進む: 約1tick/秒)
  onFrame() {
    if (G.frame % 60 === 0) TimeSys.addTicks(1);
  },
  addTicks(n) {
    const t = G.state.time;
    t.ticks += n;
    if (t.ticks >= PHASE_TICKS) {
      t.ticks = 0;
      t.phase++;
      if (t.phase >= 4) {
        t.phase = 0;
        t.day++;
      }
      // 時間帯が変わったらNPCに新しい予定を立てさせる
      if (typeof NpcAI !== 'undefined') NpcAI.onPhaseChange();
    }
  },
  phase() { return G.state.time.phase; },
  phaseName() { return PHASES[G.state.time.phase]; },
  day() { return G.state.time.day; },
  isNight() { return G.state.time.phase === 3; },

  // 朝まで休む(宿・自宅ベッド)
  sleepToMorning() {
    const t = G.state.time;
    if (t.phase !== 0 || t.ticks > 0) t.day++;
    t.phase = 0;
    t.ticks = 0;
    if (typeof NpcAI !== 'undefined') NpcAI.onPhaseChange();
  },

  // 画面の明るさ(夕・夜のオーバーレイ)
  drawOverlay(ctx) {
    const p = G.state.time.phase;
    if (p === 2) {
      ctx.fillStyle = 'rgba(200, 90, 30, 0.18)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    } else if (p === 3) {
      ctx.fillStyle = 'rgba(8, 12, 55, 0.52)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  },

  // 時計UI
  drawClock(ctx) {
    const t = G.state.time;
    drawWindow(ctx, VIEW_W - 76, 2, 74, 16);
    drawText(ctx, `${t.day}日目 ${PHASES[t.phase]}`, VIEW_W - 70, 6, '#f5f0e6', 9);
  },
};
