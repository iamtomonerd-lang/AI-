'use strict';
// ================= キー入力 =================
const Input = {
  down: {},
  pressed: {},

  keymap(key) {
    switch (key) {
      case 'ArrowUp': case 'w': case 'W': return 'up';
      case 'ArrowDown': case 's': case 'S': return 'down';
      case 'ArrowLeft': case 'a': case 'A': return 'left';
      case 'ArrowRight': case 'd': case 'D': return 'right';
      case 'z': case 'Z': case 'Enter': case ' ': return 'ok';
      case 'x': case 'X': case 'Escape': return 'cancel';
      // デバッグ用(?debug=1 のときだけ game.js 側で反応する)
      case 't': case 'T': return 'dbg_time';
      case 'g': case 'G': return 'dbg_gold';
      case 'l': case 'L': return 'dbg_level';
      case 'u': case 'U': return 'dbg_unlock';
      case 'b': case 'B': return 'dbg_battle';
      case 'k': case 'K': return 'dbg_warp';
    }
    return null;
  },

  init() {
    window.addEventListener('keydown', e => {
      const k = Input.keymap(e.key);
      if (k) {
        if (!Input.down[k]) Input.pressed[k] = true;
        Input.down[k] = true;
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', e => {
      const k = Input.keymap(e.key);
      if (k) Input.down[k] = false;
    });
    window.addEventListener('blur', () => { Input.down = {}; });
  },

  isDown(k) { return !!Input.down[k]; },
  wasPressed(k) { return !!Input.pressed[k]; },
  // フレーム終わりに押下エッジをクリア
  endFrame() { Input.pressed = {}; },
};
