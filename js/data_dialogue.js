'use strict';
// ================= 会話データ =================
// 各NPCのルールを上から評価し、最初に when が真になったものを使う。
// ctx = { s(gameState), phase, spot(現在の予定spotキー), aff(好感度), npc }
// text: 文字列配列(1要素=1ページ) か ctx=>配列
// action: 会話後の副作用 / after: 'inn'|'shop' で会話後に施設メニュー

const aff = ctx => ctx.aff;
const fl = ctx => ctx.s.flags;
const er = ctx => ctx.s.errands;
const festival = ctx => fl(ctx).bossDefeated && !fl(ctx).ending;
const postEnding = ctx => fl(ctx).ending;
const trouble = ctx => !fl(ctx).bossDefeated; // 魔物騒ぎの間
// スキルは住人だけが教えてくれる
const hasSkill = (ctx, id) => ctx.s.player.skills.indexOf(id) >= 0;
const learnSkill = (ctx, id) => { if (!hasSkill(ctx, id)) ctx.s.player.skills.push(id); };

const DIALOGUES = {
  // ---------- マーサ(宿屋の女将) ----------
  martha: [
    { when: festival,
      text: ['見とくれ、この賑わい! 町のみんなが夜まで外で笑ってるなんて、いつぶりだろうねえ。',
             'ぜんぶあんたのおかげだよ。今夜はうちの宿、タダで泊まっていきな!'],
      after: 'inn_free' },
    { when: ctx => !er(ctx).pot,
      text: ['ちょうどよかった! この銅のなべ、底が抜けちまってさ。',
             'ガロンさんに修理をお願いしたいんだけど、あたしゃ店を離れられなくてね。届けてくれないかい?',
             '(銅のなべを あずかった!)'],
      action: ctx => { er(ctx).pot = 1; ctx.s.player.items.pot = 1; } },
    { when: ctx => er(ctx).pot === 2,
      text: ['おや、なべを届けてくれたのかい! 助かったよ、ありがとうねえ。',
             'これはお礼。とっときな!', '(50ゴールドを もらった!)'],
      action: ctx => { er(ctx).pot = 3; ctx.s.player.gold += 50; Dialogue.addAffinity('martha', 3); } },
    { when: ctx => aff(ctx) >= 6 && !er(ctx).gift_martha,
      text: ['あんたと話してると、なんだか娘が帰ってきたみたいでねえ。',
             'これ、持っていきな。旅の傷にはこれが一番さ。', '(やくそうを 3つ もらった!)'],
      action: ctx => { er(ctx).gift_martha = 1; ctx.s.player.items.herb = (ctx.s.player.items.herb || 0) + 3; } },
    { when: ctx => trouble(ctx) && ctx.phase >= 2,
      text: ['近ごろは物騒でねえ。日が落ちる前にみんな家に入っちまうのさ。',
             'あんたも夜の遠出はほどほどにおしよ。…泊まっていくかい?'],
      after: 'inn' },
    { when: ctx => ctx.phase === 0,
      text: ['おはよう、アルト! ちゃんと朝ごはん食べたかい?', '休んでいくなら声をかけとくれ。'],
      after: 'inn' },
    { when: ctx => ctx.spot === 'plaza_w',
      text: ['夕方の広場はいいねえ。一日の終わりにみんなの顔を見ると、ほっとするのさ。'] },
    { when: () => true,
      text: ['いらっしゃい、「ともしび亭」へようこそ! 泊まっていくかい?'],
      after: 'inn' },
  ],

  // ---------- ガロン(鍛冶屋) ----------
  garon: [
    { when: festival,
      text: ['…ふん、祭りか。悪くない。', 'お前の剣、あとでオレに見せてみろ。タダで研いでやる。'] },
    { when: ctx => er(ctx).pot === 1,
      text: ['ん? そのなべ…マーサのとこのか。', '…よし、あずかった。仕上がったらオレが届けとく。マーサによろしく言っとけ。',
             '(銅のなべを わたした!)'],
      action: ctx => { er(ctx).pot = 2; delete ctx.s.player.items.pot; Dialogue.addAffinity('garon', 2); } },
    { when: ctx => aff(ctx) >= 3 && !hasSkill(ctx, 'fire'),
      text: ['…お前、よく顔を出すな。気に入った。火の扱いってやつを教えてやる。',
             '炉の火はな、恐れれば暴れる。心を燃やせば応えてくれる。…そうだ、その呼吸だ。',
             '(スキル「ファイア」を おぼえた!)'],
      action: ctx => learnSkill(ctx, 'fire') },
    { when: ctx => aff(ctx) >= 6 && !er(ctx).gift_garon,
      text: ['…お前、よくここに来るな。', '…これをやる。売れ残りだが、モノは確かだ。持っていけ。',
             '(かわのよろいを もらった!)'],
      action: ctx => { er(ctx).gift_garon = 1; Menu.giveEquip('leather'); } },
    { when: ctx => ctx.spot === 'inn_table1',
      text: ['…仕事のあとの一杯だけが楽しみでな。', '…なんだ、その顔は。オレだって飲むさ。'] },
    { when: ctx => trouble(ctx) && ctx.phase === 2,
      text: ['魔物騒ぎのせいで鉄の仕入れが遅れてる。まったく、いい迷惑だ。'] },
    { when: ctx => ctx.spot === 'plaza_e',
      text: ['…夕方は火を落として広場に出る。それがオレの決まりだ。'] },
    { when: () => true,
      text: ['…見ての通り、仕事中だ。', '装備が欲しけりゃ「ことりや」を当たれ。リナがオレの打った剣を置いてる。'] },
  ],

  // ---------- リナ(道具屋) ----------
  lina: [
    { when: festival,
      text: ['お祭りですって! 今日はお店もお休みにしちゃった。',
             'ふふ、あなたが遺跡を鎮めてくれたおかげね。ほんとうにありがとう。'] },
    { when: ctx => aff(ctx) >= 6 && !hasSkill(ctx, 'shine'),
      text: ['あなた、いつもがんばってるから…わたしの大切なものをあげるね。',
             '毎朝となえている祈りの言葉。おばあちゃんから教わったの。\n「光よ、この人の道を照らして」…はい、いっしょに。',
             '(スキル「シャイン」を おぼえた!)'],
      action: ctx => learnSkill(ctx, 'shine') },
    { when: ctx => ctx.spot === 'church_pray',
      text: ['おはよう。朝はいつも教会でお祈りしてるの。',
             '「今日もみんなが無事でありますように」って。…お店はお昼から開けるわね。'] },
    { when: ctx => aff(ctx) >= 5 && ctx.spot === 'shop_counter',
      text: ['いらっしゃい! あなたはお得意さまだから、ちょっぴりおまけしちゃう。'],
      after: 'shop' },
    { when: ctx => ctx.spot === 'shop_counter',
      text: ['いらっしゃいませ、「ことりや」へようこそ!'],
      after: 'shop' },
    { when: ctx => ctx.phase === 3,
      text: ['(リナは 眠る前の片付けをしているようだ)'] },
    { when: () => true,
      text: ['お店のことなら任せて。お昼からカウンターにいるわ。'] },
  ],

  // ---------- トマス(農夫) ----------
  tomas: [
    { when: festival,
      text: ['はっはっは! 今日ばかりは畑も休みだ!', 'ピノがあんなにはしゃいで…見てるだけで酒がうまい!'] },
    { when: ctx => er(ctx).flower === 1,
      text: ['ピノがあんたに何か頼んだって? すまんな、わがままな子で。',
             '平原の西のほうに、花の咲く野原があるんだ。気が向いたらでいいからな。'] },
    { when: ctx => trouble(ctx) && ctx.phase >= 2,
      text: ['魔物騒ぎのせいで、ピノを外で遊ばせてやれん。',
             '日が暮れる前に家に入る。それがいまの決まりでな…。早くもとの暮らしに戻りたいもんだ。'] },
    { when: ctx => ctx.spot === 'farm_a' || ctx.spot === 'farm_b',
      text: ['よう、アルト! 見てくれ、この麦。今年は出来がいいぞ。',
             '土ってのは正直だ。手をかけたぶんだけ返してくれる。'] },
    { when: ctx => ctx.spot === 'plaza_s1',
      text: ['一日の仕事を終えて広場で一服。こいつが何よりのごほうびさ。'] },
    { when: () => true,
      text: ['畑仕事は朝が勝負でな。あんたも体が資本だ、無理するなよ。'] },
  ],

  // ---------- オルバ神父 ----------
  olba: [
    { when: ctx => fl(ctx).bossDefeated && !fl(ctx).ending,
      text: ['おお…アルト! その顔…成し遂げたのじゃな!',
             '遺跡の気配が消え、町に光が戻った。みなが広場に集まっておるよ。',
             '今宵はエルデ始まって以来の祭りじゃ。…さあ、鐘を鳴らそう!'],
      action: ctx => { Scenes.startEnding(); } },
    { when: ctx => !fl(ctx).metPriest,
      text: ['おお、アルトよ。よく来てくれた。…話というのはほかでもない、遺跡のことじゃ。',
             'いにしえの遺跡の封印がゆるみ、魔物があふれ出しておる。夜の見回りもままならん。',
             'あの奥に眠る「魔王のざんし」を鎮めねば、この町の暮らしは戻らんじゃろう。',
             'そなたに頼みたい。わしは祭壇に祈りを込め、遺跡の扉の封印を解いた。',
             'それと、これを覚えておくのじゃ。この町の者たちと言葉を交わし、心を通わせなさい。',
             '心を開いた者は、そなたに自分の「わざ」を教えてくれるじゃろう。剣だけが力ではないのじゃ。',
             '平原の南にある遺跡へ…どうか、頼んだぞ。'],
      action: ctx => { fl(ctx).metPriest = true; Dialogue.addAffinity('olba', 2); } },
    { when: ctx => fl(ctx).metPriest && aff(ctx) >= 2 && !hasSkill(ctx, 'heal'),
      text: ['そなたとは よい縁で結ばれたようじゃな。旅立つそなたに、癒しの祈りを授けよう。',
             '手のひらをかざし、心を鎮めて…そう、それでよい。',
             '(スキル「ヒール」を おぼえた!)'],
      action: ctx => learnSkill(ctx, 'heal') },
    { when: ctx => aff(ctx) >= 4,
      text: ['そなたに神のご加護があらんことを…。', '(オルバ神父の祝福で HPとMPが全回復した!)'],
      action: ctx => { const p = ctx.s.player; p.hp = p.maxHp; p.mp = p.maxMp; } },
    { when: ctx => ctx.spot === 'plaza_n2',
      text: ['夕暮れの鐘を鳴らすのもわしの役目でな。', 'みなの顔を見ながらの一日の締めくくり…よいものじゃよ。'] },
    { when: ctx => trouble(ctx),
      text: ['遺跡へは平原を南へ。くれぐれも無理はせぬようにな。', 'つかれたらいつでも祭壇へ。祈りは旅人を癒すものじゃ。'] },
    { when: () => true,
      text: ['神は自らの足で歩む者を見守っておられる。'] },
  ],

  // ---------- ピノ(こども) ----------
  pino: [
    { when: festival,
      text: ['おまつりだー! ねえねえ、きょうは夜まで起きてていいんだって!',
             'おにいちゃん、ありがとう! だーいすき!'] },
    { when: ctx => !er(ctx).flower,
      text: ['あのね、おかあさんのお墓にお花をそなえたいの。',
             'でもね、おとうさんが「町の外はダメ」って…。',
             'おにいちゃん、平原の西に咲いてる「のはらの花」をとってきてくれない?'],
      action: ctx => { er(ctx).flower = 1; } },
    { when: ctx => er(ctx).flower === 1 && ctx.s.player.items.flower,
      text: ['あっ! それ、のはらの花!? わあい、ありがとう!!',
             'おかあさん、よろこぶよ! えへへ…おにいちゃん、これあげる。ひみつのたからもの!',
             '(やくそうを 2つ もらった!)'],
      action: ctx => { er(ctx).flower = 2; delete ctx.s.player.items.flower;
                       ctx.s.player.items.herb = (ctx.s.player.items.herb || 0) + 2;
                       Dialogue.addAffinity('pino', 3); } },
    { when: ctx => er(ctx).flower === 1,
      text: ['のはらの花、みつかった? 平原の西のほうだよ!'] },
    { when: ctx => trouble(ctx) && ctx.phase >= 2,
      text: ['ほんとはもっとおそとで遊びたいのに、「魔物がでるから」って…。つまんないの。'] },
    { when: ctx => ctx.spot === 'plaza_s3' || ctx.spot === 'plaza_n1',
      text: ['みてみて! 噴水のまわり、なんしゅうも走れるんだよ! はやいでしょ!'] },
    { when: () => true,
      text: ['おにいちゃん、あそぼー!'] },
  ],

  // ---------- リュート(吟遊詩人) ----------
  lute: [
    { when: festival,
      text: ['♪ 灯ともす町に 英雄は帰る〜 ♪',
             'キミの物語、さっそく歌にしたんだ。この歌はきっと、遠い町まで届くよ。'] },
    { when: ctx => aff(ctx) >= 4 && !hasSkill(ctx, 'wind'),
      text: ['キミ、ぼくの歌をよく聴いてくれるね。いい耳をしてる。なら「風の歌」を教えてあげよう。',
             '♪ 風よ うたえ 刃のように〜 ♪ …そうそう、声に心を乗せて。はい、いっしょに!',
             '(スキル「ウィンド」を おぼえた!)'],
      action: ctx => learnSkill(ctx, 'wind') },
    { when: ctx => aff(ctx) >= 6,
      text: ['やあ、キミか。…実はね、この町に長居してる理由、教えてあげる。',
             'ここの人たちは、だれもが自分の暮らしを持ってる。朝に畑へ出て、夕べに集い、夜に歌う。',
             '歌の種がそこらじゅうに落ちてるのさ。…キミのことも、いつか歌にさせてくれよ?'] },
    { when: ctx => ctx.spot === 'inn_table2',
      text: ['♪ 酒場の隅で 弦をつまびく〜 ♪', '夜の酒場は物語の宝庫でね。ガロンの飲みっぷりも、いい歌になる。'] },
    { when: ctx => ctx.spot === 'gate_a',
      text: ['朝の風にあたると旅心が騒ぐんだけど…魔物騒ぎじゃ街道も歩けない。',
             'ま、おかげでこの町の歌がずいぶん増えたけどね。'] },
    { when: () => true,
      text: ['♪ エルデの灯は 小さくとも消えぬ〜 ♪', '…おっと、聴いてくれてたの? 照れるなあ。'] },
  ],

  // ---------- カイ(行商人) ----------
  kai: [
    { when: festival,
      text: ['聞いたよ、遺跡を鎮めたんだって!? これで街道がまた通れる!',
             'あんたは町の…いや、商いの大恩人だ! ありがとう!'] },
    { when: ctx => !er(ctx).herb,
      text: ['よう、冒険者さん。魔物騒ぎで足止め食らっててね、商品が底をついちまった。',
             'そこで相談だ。「やくそう」を3つ譲ってくれないか? 60ゴールドで買い取るよ。'],
      action: ctx => { er(ctx).herb = 1; } },
    { when: ctx => er(ctx).herb === 1 && (ctx.s.player.items.herb || 0) >= 3,
      text: ['お、やくそうを持ってるね! 3つで60ゴールド、商談成立だ!',
             '(やくそうを 3つ わたして 60ゴールドを もらった!)',
             'あんた、商売の才能あるよ。ははは!'],
      action: ctx => { er(ctx).herb = 2; ctx.s.player.items.herb -= 3;
                       if (ctx.s.player.items.herb <= 0) delete ctx.s.player.items.herb;
                       ctx.s.player.gold += 60; Dialogue.addAffinity('kai', 3); } },
    { when: ctx => er(ctx).herb === 1,
      text: ['やくそう3つ、待ってるよ。「ことりや」で仕入れてくるのもアリだぜ。それも商売ってもんだ。'] },
    { when: ctx => ctx.spot === 'shop_inside',
      text: ['リナさんと商売の情報交換中でね。彼女、若いのに目利きがすごいんだ。'] },
    { when: ctx => ctx.spot === 'inn_table3',
      text: ['宿飯ってのはどうしてこう、うまいのかね。マーサさんの煮込みは絶品だよ。'] },
    { when: () => true,
      text: ['早く街道が安全にならないかねえ。行商人は歩いてなんぼだから。'] },
  ],
};

// ---------- ストーリーテキスト ----------
const STORY = {
  opening: [
    'ここは辺境の町エルデ。\nだれもが自分の暮らしを生き、たがいに支え合う、小さな町。',
    'しかし近ごろ、いにしえの遺跡から魔物があふれ、\n町の日常に影が差しはじめていた…。',
    '駆け出しの冒険者アルトは、今日も広場で朝をむかえる。',
    '(まずは教会の オルバ神父 に話を聞いてみよう。\n頭に「!」が出ている人に用事があるようだ)',
  ],
  bossBefore: [
    '『…よくぞここまで来た、小さき人の子よ。』',
    '『われは滅びし魔王のざんし。\nこの地に満ちる暮らしの灯が…憎い…。』',
    '『すべてを闇に返そう…!』',
  ],
  bossAfter: [
    '『ば…かな…。ちいさき者の…灯が…。』',
    '魔王のざんしは光の粒となって消えていった。\n遺跡は静けさを取り戻した…。',
    '(町へ帰ろう。みんなが待っている。)',
  ],
  ending: [
    'その夜、エルデの町は祭りの灯に包まれた。',
    'マーサのふるまい料理。ガロンの祝杯。',
    'リナの店先に並ぶ色とりどりのランプ。',
    'トマスとピノの親子は、夜おそくまで広場で笑い、',
    'リュートの歌が、いつまでも鳴りやまなかった。',
    '',
    'だれかに命じられるでもなく、',
    'それぞれが自分の暮らしを生き、支え合う。',
    'そんなあたりまえの日々が、今日もまた始まる。',
    '',
    '— エルデの灯 —',
    '',
    'おわり',
    '',
    '(Zキーでつづける。町での暮らしは自由に続けられます)',
  ],
};
