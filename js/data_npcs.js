'use strict';
// ================= 住人(NPC)定義 =================
// schedule: 時間帯(0あさ/1ひる/2ゆうがた/3よる)ごとの行き先(SPOTSのキー)
// troubleEvening: 魔物騒ぎの間の「ゆうがた」の行き先(みんな早めに屋内へ)
// festival: ボス撃破後のお祭り中の行き先

const NPCS = [
  {
    id: 'martha', name: 'マーサ', job: '宿屋の女将',
    pal: { H: '#7a4a22', C: '#b04a6a', D: '#7a3450' },
    desc: '宿屋「ともしび亭」を一人で切り盛りする肝っ玉母さん。',
    schedule: { 0: 'inn_counter', 1: 'inn_counter', 2: 'plaza_w', 3: 'inn_counter' },
    troubleEvening: 'inn_counter',
    festival: 'plaza_n1',
  },
  {
    id: 'garon', name: 'ガロン', job: '鍛冶屋',
    pal: { H: '#2a2a30', C: '#7a5a3a', D: '#4a3a26' },
    desc: '無口だが腕は確かな鍛冶職人。夜は酒場の常連。',
    schedule: { 0: 'smithy_anvil', 1: 'smithy_anvil', 2: 'plaza_e', 3: 'inn_table1' },
    troubleEvening: 'smithy_anvil',
    festival: 'plaza_e',
  },
  {
    id: 'lina', name: 'リナ', job: '道具屋の店主',
    pal: { H: '#d8a030', C: '#4a9a6a', D: '#2f6a48' },
    desc: '道具屋「ことりや」の若き店主。朝のお祈りを欠かさない。',
    schedule: { 0: 'church_pray', 1: 'shop_counter', 2: 'shop_counter', 3: 'shop_bed' },
    troubleEvening: 'shop_counter',
    festival: 'plaza_w',
  },
  {
    id: 'tomas', name: 'トマス', job: '農夫',
    pal: { H: '#6a4a2a', C: '#8a7a4a', D: '#5a4a2a' },
    desc: 'ピノの父。畑を耕して家族を養う働き者。',
    schedule: { 0: 'farm_a', 1: 'farm_b', 2: 'plaza_s1', 3: 'house1_bed_t' },
    troubleEvening: 'house1_in',
    festival: 'plaza_s1',
  },
  {
    id: 'olba', name: 'オルバ神父', job: '神父',
    pal: { H: '#b0aa98', C: '#d8d4c8', D: '#8a86b0' },
    desc: '教会を守る温厚な老神父。町の歴史に詳しい。',
    schedule: { 0: 'church_altar', 1: 'church_altar', 2: 'plaza_n2', 3: 'church_bed' },
    troubleEvening: 'church_altar',
    festival: 'plaza_n2',
  },
  {
    id: 'pino', name: 'ピノ', job: 'こども',
    pal: { H: '#e86830', C: '#e8c030', D: '#b08a20' },
    desc: 'トマスの息子。噴水のまわりを走り回るのが日課。',
    schedule: { 0: 'plaza_n1', 1: 'plaza_s3', 2: 'house1_in', 3: 'house1_bed_p' },
    troubleEvening: 'house1_bed_p',
    festival: 'plaza_s3',
  },
  {
    id: 'lute', name: 'リュート', job: '吟遊詩人',
    pal: { H: '#b06830', C: '#6a4a9a', D: '#4a3270' },
    desc: '旅の吟遊詩人。エルデの居心地が良くて長逗留中。',
    schedule: { 0: 'gate_a', 1: 'plaza_s4', 2: 'inn_table2', 3: 'inn_table2' },
    troubleEvening: 'inn_table2',
    festival: 'plaza_s4',
  },
  {
    id: 'kai', name: 'カイ', job: '行商人',
    pal: { H: '#3a3a44', C: '#3a6a8a', D: '#28495f' },
    desc: '街道を行き来する行商人。魔物騒ぎで足止め中。',
    schedule: { 0: 'gate_b', 1: 'shop_inside', 2: 'inn_table3', 3: 'inn_bed_kai' },
    troubleEvening: 'inn_table3',
    festival: 'plaza_s2',
  },
];

// SPOTSキーから「いま何をしているか」のラベル
function spotActivity(spotKey) {
  if (!spotKey) return 'どこかにいる';
  if (spotKey.indexOf('bed') >= 0) return 'ぐっすり眠っている';
  if (spotKey.indexOf('inn_counter') === 0) return '宿屋で働いている';
  if (spotKey.indexOf('inn_table') === 0) return '酒場でくつろいでいる';
  if (spotKey.indexOf('church_altar') === 0) return '教会で祈りをささげている';
  if (spotKey.indexOf('church_pray') === 0) return '教会でお祈りしている';
  if (spotKey.indexOf('plaza') === 0) return '広場にいる';
  if (spotKey.indexOf('shop_counter') === 0) return '店番をしている';
  if (spotKey.indexOf('shop_inside') === 0) return '道具屋で話し込んでいる';
  if (spotKey.indexOf('smithy') === 0) return '鍛冶場で働いている';
  if (spotKey.indexOf('farm') === 0) return '畑仕事をしている';
  if (spotKey.indexOf('gate') === 0) return '町の門のあたりにいる';
  if (spotKey.indexOf('house1') === 0) return '家ですごしている';
  return 'どこかにいる';
}

// プレイヤーの見た目
const PLAYER_PAL = { H: '#3a2a1a', C: '#c03a3a', D: '#8a2828' };
