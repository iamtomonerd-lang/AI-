'use strict';
// ================= 敵・アイテム・スキル =================

const ENEMIES = {
  slime:    { id: 'slime',    name: 'スライム',     art: 'slime',    hp: 10,  atk: 6,  def: 2,  spd: 3,  exp: 4,  gold: 5 },
  goblin:   { id: 'goblin',   name: 'ゴブリン',     art: 'goblin',   hp: 16,  atk: 9,  def: 4,  spd: 5,  exp: 7,  gold: 9 },
  wolf:     { id: 'wolf',     name: 'あらくれ狼',   art: 'wolf',     hp: 20,  atk: 12, def: 4,  spd: 9,  exp: 10, gold: 11 },
  skeleton: { id: 'skeleton', name: 'スケルトン',   art: 'skeleton', hp: 28,  atk: 14, def: 8,  spd: 6,  exp: 14, gold: 16 },
  gargoyle: { id: 'gargoyle', name: 'ガーゴイル',   art: 'gargoyle', hp: 38,  atk: 18, def: 10, spd: 10, exp: 20, gold: 24 },
  boss:     { id: 'boss',     name: '魔王のざんし', art: 'boss',     hp: 240, atk: 20, def: 11, spd: 8,  exp: 200, gold: 500, boss: true },
};

// 出現テーブル(マップのgroups名 -> [敵構成の候補])
const ENCOUNTER_GROUPS = {
  field: [
    ['slime'],
    ['slime', 'slime'],
    ['goblin'],
    ['goblin', 'slime'],
    ['wolf'],
    ['wolf', 'goblin'],
  ],
  ruins: [
    ['skeleton'],
    ['skeleton', 'goblin'],
    ['gargoyle'],
    ['skeleton', 'skeleton'],
    ['gargoyle', 'skeleton'],
    ['wolf', 'wolf', 'goblin'],
  ],
};

// ---------- アイテム ----------
const ITEMS = {
  herb:      { id: 'herb',      name: 'やくそう',       type: 'heal',   power: 30, price: 8,   desc: 'HPを30回復する' },
  ether:     { id: 'ether',     name: 'まりょくの水',   type: 'mp',     power: 20, price: 25,  desc: 'MPを20回復する' },
  flower:    { id: 'flower',    name: 'のはらの花',     type: 'key',    price: 0,   desc: '平原に咲くかれんな花' },
  pot:       { id: 'pot',       name: '銅のなべ',       type: 'key',    price: 0,   desc: 'マーサに修理を頼まれたなべ' },
  club:      { id: 'club',      name: 'こんぼう',       type: 'weapon', power: 2,  price: 30,  desc: '攻撃+2' },
  bronze:    { id: 'bronze',    name: 'ブロンズソード', type: 'weapon', power: 5,  price: 90,  desc: '攻撃+5' },
  iron:      { id: 'iron',      name: 'アイアンソード', type: 'weapon', power: 9,  price: 220, desc: '攻撃+9' },
  cloth:     { id: 'cloth',     name: 'ぬのの服',       type: 'armor',  power: 2,  price: 25,  desc: '防御+2' },
  leather:   { id: 'leather',   name: 'かわのよろい',   type: 'armor',  power: 5,  price: 80,  desc: '防御+5' },
  chainmail: { id: 'chainmail', name: 'くさりかたびら', type: 'armor',  power: 9,  price: 200, desc: '防御+9' },
};

// 道具屋の品ぞろえ
const SHOP_ITEMS = ['herb', 'ether', 'club', 'bronze', 'iron', 'cloth', 'leather'];

// ---------- スキル ----------
// スキルはレベルアップでは覚えない。住人と仲良くなる(好感度)と
// その人の得意なわざを教えてもらえる。
const SKILLS = {
  heal:  { id: 'heal',  name: 'ヒール',   mp: 4,  type: 'heal',  power: 28, teach: { npc: 'olba', aff: 2 }, desc: 'HPを回復する(オルバ神父の祈り)' },
  fire:  { id: 'fire',  name: 'ファイア', mp: 5,  type: 'atk',   min: 16, max: 24, teach: { npc: 'garon', aff: 3 }, desc: '炎で敵1体を焼く(ガロンの炉の心得)' },
  wind:  { id: 'wind',  name: 'ウィンド', mp: 8,  type: 'atkAll', min: 12, max: 18, teach: { npc: 'lute', aff: 4 }, desc: '風の刃で敵全体を切り裂く(リュートの風の歌)' },
  shine: { id: 'shine', name: 'シャイン', mp: 12, type: 'atk',   min: 36, max: 48, teach: { npc: 'lina', aff: 6 }, desc: '聖なる光で敵1体を打つ(リナの祈りの言葉)' },
};

// ---------- レベルアップ ----------
// 次のレベルに必要な累計EXP
function expForLevel(lv) {
  let total = 0;
  for (let i = 1; i < lv; i++) total += i * 8;
  return total;
}
// レベルアップ時の成長量
const LEVEL_GAINS = { hp: 6, mp: 4, atk: 2, def: 2, spd: 1 };

function playerAtk(p) { return p.atk + (p.weapon ? ITEMS[p.weapon].power : 0); }
function playerDef(p) { return p.def + (p.armor ? ITEMS[p.armor].power : 0); }
