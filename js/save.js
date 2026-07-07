'use strict';
// ================= セーブ/ロードと初期状態 =================
const SAVE_KEY = 'erde_no_hi_save_v1';

function newGameState() {
  return {
    player: {
      name: 'アルト',
      map: 'town', x: 13, y: 12, dir: DIR.DOWN,
      lv: 1, exp: 0,
      hp: 26, maxHp: 26, mp: 8, maxMp: 8,
      atk: 7, def: 5, spd: 6,
      gold: 30,
      items: { herb: 2 },        // アイテムid -> 個数
      weapon: null, armor: null, // 装備id
      skills: [],                // スキルid
    },
    time: { day: 1, phase: 0, ticks: 0 },
    flags: {
      opening: false,      // オープニングを見た
      metPriest: false,    // 神父から依頼を受けた(遺跡の封印が解ける)
      bossDefeated: false, // ボス撃破
      ending: false,       // エンディングを見た
    },
    affinity: {},   // npcId -> 好感度
    lastTalk: {},   // npcId -> 'day-phase' (好感度の連続稼ぎ防止)
    met: {},        // npcId -> true (出会った)
    errands: {},    // おつかいの進行状態
    chests: {},     // チェストid -> true(開封済み)
    steps: 0,
    battleGrace: 8, // エンカウント猶予歩数
  };
}

const SaveSys = {
  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(G.state));
      return true;
    } catch (e) {
      return false;
    }
  },
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      // 新バージョンでフィールドが増えても壊れないように既定値へマージ
      const base = newGameState();
      const merged = Object.assign(base, s);
      merged.player = Object.assign(base.player, s.player || {});
      merged.time = Object.assign(base.time, s.time || {});
      merged.flags = Object.assign(base.flags, s.flags || {});
      return merged;
    } catch (e) {
      return null;
    }
  },
  exists() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  },
};
