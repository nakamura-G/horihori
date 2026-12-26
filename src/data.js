// ゲームの中身のデータ。地層・つるはしの成長・化石・契約などを足すときは、まずこのファイル。
export const VERSION = '0.4';

// ---- 素材 ----
export const T = { AIR: 0, SOIL: 1, ROCK: 2, SAND: 3, STRAW: 4, RUBBLE: 5, ICE: 6, METAL: 7, ANCIENT: 8, BEDROCK: 9, LAVA: 10, GAS: 11, DOOR: 12, VOID: 13 };
// hard=硬さ val=売値 xp=鍛えの伸び stab=掘った時のゆるみ need=この段階のつるはしから本来の力で掘れる sweep=払える col=粒の色
export const MATS = [
  { name: '空洞' },
  { name: '土', hard: 1, val: 1, xp: 1, stab: 1, col: '#8a6242', snd: 'soft', tex: 'soil' },
  { name: '岩', hard: 2.4, val: 2.2, xp: 1.8, stab: 1.3, need: 3, col: '#8b8a88', snd: 'hard', tex: 'rock' },
  { name: '砂', hard: .5, val: 1.2, xp: .7, stab: .5, sweep: 1, fall: 1, col: '#e0bd77', snd: 'sand', tex: 'sand' },
  { name: 'わら', hard: .45, val: .9, xp: .7, stab: .3, sweep: 1, col: '#dcb14e', snd: 'straw', tex: 'straw' },
  { name: '瓦礫', hard: .9, val: 1.2, xp: .8, stab: .2, fall: 1, col: '#a08d7c', snd: 'hard', tex: 'rubble' },
  { name: '氷', hard: 1.3, val: 2, xp: 1.1, stab: .6, col: '#bfe6f4', snd: 'ice', tex: 'ice' },
  { name: '金属', hard: 3.4, val: 10, xp: 3, stab: 1.1, need: 4, col: '#ffd76a', snd: 'metal', tex: 'metal' },
  { name: '古代壁', hard: 5, val: 5, xp: 3.5, stab: 2, need: 11, col: '#6fa39a', snd: 'metal', tex: 'ancient' },
  { name: '岩盤', hard: Infinity, val: 0, xp: 0, stab: 0, col: '#444', snd: 'metal', tex: 'bedrock' },
  { name: '溶岩', hard: Infinity, val: 0, xp: 0, stab: 0, col: '#ff6a1f', snd: 'soft', tex: 'lava' },
  { name: 'ガス溜まり', hard: .8, val: 0, xp: 1, stab: .5, col: '#a9c96a', snd: 'soft', tex: 'gas' },
  { name: '古代扉', hard: 2.2, val: 3, xp: 3, stab: 1, col: '#7cc7b6', snd: 'metal', tex: 'door' },
  { name: '深淵石', hard: 3, val: 8, xp: 2.6, stab: 1.2, need: 12, col: '#8d6fe0', snd: 'ice', tex: 'abyss' },
];
export const WEAK = { [T.ROCK]: .42, [T.METAL]: .4, [T.ANCIENT]: .07, [T.VOID]: .3 }; // 段階が足りないときの効き

// ---- 地層（7つ）---- rows=1地層の段数（マス） hp=硬さの倍率は SITES 側
export const STRATA = {
  topsoil: { name: '表土層', color: '#a4754a', back: '#3a2a1f', far: '#5a4331', amb: .30, tip: 'やわらかい土。なぞって好きに削ろう', danger: 'モグラ盗賊・ガス', ore: '#e2925a', note: 0 },
  sand: { name: '砂層', color: '#d9b36a', back: '#4a3822', far: '#7a5f38', amb: .32, tip: '素早く払うと、砂がまとめて飛ぶ', danger: '砂の流れ・掘削虫', ore: '#ffcf5e', note: 2 },
  straw: { name: 'わら遺跡層', color: '#c79a3c', back: '#3b2e1a', far: '#6d5528', amb: .34, tip: 'わらの中に遺跡が眠る。扉から入れる', danger: '守護者', ore: '#e8c04a', note: 4 },
  ice: { name: '氷層', color: '#8fc9de', back: '#1c3242', far: '#3a647c', amb: .26, tip: 'ひびが連鎖して一気に割れる。化石も割れやすい', danger: '氷の連鎖', ore: '#9ff0ff', note: 5 },
  water: { name: '水脈層', color: '#3d8f9c', back: '#142b33', far: '#1f4f5c', amb: .36, tip: '水が砂を流す。流れの先に宝がたまる', danger: '湧き水', ore: '#6fe0c8', note: 7 },
  machine: { name: '古代機械層', color: '#4f8f86', back: '#15262a', far: '#27474a', amb: .40, tip: '金属の鉱脈と遺跡が多い。古代壁はまだ硬い', danger: '守護者・溶岩', ore: '#8ff0d6', note: 11 },
  abyss: { name: '深淵層', color: '#6a52a8', back: '#100c1e', far: '#241a44', amb: .55, tip: '光が届かない。深淵石は、深淵つるはしで割れる', danger: '暗闇・溶岩・ガス', ore: '#c79bff', note: 12 },
};

// ---- 発掘現場（通常3つ＋決まり違い2つ）----
export const SITES = [
  { id: 'hill', name: 'はじまりの丘', from: 0, to: 1800, layers: ['topsoil', 'sand', 'straw'], hp: [[1.2, 4.7], [8.1, 18.8], [24.6, 39.1]], rows: 560, tier: 1, giant: 'whale', desc: '古い海の底だった丘。砂の下に、わらで埋められた遺跡と、大きな骨が眠る。' },
  { id: 'ice', name: '氷結遺跡', from: 1800, to: 5400, layers: ['ice', 'water', 'machine'], hp: [[51.1, 74.4], [93.0, 124.0], [148.8, 186.0]], rows: 620, tier: 2, giant: 'city', desc: '凍った天井の下を地下水が走り、その底で古代の都市がまだ動いている。' },
  { id: 'abyss', name: '深淵坑', from: 5400, to: 9999, layers: ['machine', 'abyss', 'abyss'], hp: [[253.8, 311.5], [393.8, 498.8], [612.5, 735.0]], rows: 640, tier: 3, giant: 'king', desc: '9999mの底に、深淵の核がある。帰ってきた者の記録はまだない。' },
];
// 決まり違いの再挑戦。base の現場の最深部に着くと開く。地形は挑戦のたびに新しい
export const RULES = {
  none: { name: '通常', desc: '決まりなし' },
  dune: { name: '流砂の鉱山', site: 'hill', desc: '砂が3倍で、よく流れる。砂の売値も2倍', layers: ['sand', 'straw', 'sand'], hp: [[690.0, 750.0], [780.0, 840.0], [870.0, 930.0]], rows: 450 },
  crack: { name: '大氷裂の鉱山', site: 'ice', desc: '氷の連鎖が遠くまで走る。化石は2倍割れやすい', layers: ['ice', 'water', 'ice'], hp: [[720.0, 780.0], [810.0, 870.0], [900.0, 960.0]], rows: 450 },
};
export const GIANTS = { whale: { name: 'ツチクジラ', kind: '巨大骨格' }, city: { name: '機械都市アルカ', kind: '遺跡' }, king: { name: '名もなき王', kind: '巨大骨格' } };
export const GIANT_PARTS = 20;


// ---- つるはしの12段階 ---- 地上で鍛え直すと次の段階になる。 up=段階が上がったときの力の伸び
export const PICKS = [
  { name: '木のつるはし', head: '#9a6a3c', up: 1, d: '少しずつ削る' },
  { name: '石のつるはし', head: '#8f8f8c', up: 1.7, d: '一度に削れる量が増える' },
  { name: '鉄のつるはし', head: '#c9d2d6', up: 1.3, d: '岩を本来の力で掘れる' },
  { name: 'ひび割れつるはし', head: '#e2a45a', up: 1.12, d: '割れたまわりに、ひびが広がる' },
  { name: '連鎖つるはし', head: '#e8c04a', up: 1.12, d: '鉱脈や氷が、つながって崩れる' },
  { name: '吸引つるはし', head: '#5fae9f', up: 1.15, d: '砂やわらと宝石を、まとめて吸い寄せる' },
  { name: '精密つるはし', head: '#f1e2bc', up: 1.18, d: 'ふつうに掘っても、化石が傷つかない' },
  { name: '爆裂つるはし', head: '#e0533a', up: 1.18, d: '「爆裂」の掘り方が増える。広く崩せるが、化石と安定度を犠牲にする' },
  { name: '水流つるはし', head: '#3f9fd0', up: 1.18, d: '「水流」の掘り方が増える。水が下へ掘り進む' },
  { name: '重力つるはし', head: '#7f8cf0', up: 1.18, d: '「重力」の掘り方が増える。砂と瓦礫と崩落を止める' },
  { name: '古代つるはし', head: '#6fd0b8', up: 1.2, d: '古代壁と古代機械を掘れる' },
  { name: '深淵つるはし', head: '#a27cff', up: 1.25, d: '深淵石を割れる。溜めた一撃が貫く' },
];
// ---- 成長ノード（72個＝12段階×6）---- 上から順に付く。k=何が変わるか num=数字だけの強化（全体の3割以下）
const N = (id, name, k, d, num) => ({ id, name, k, d, ...(num ? { num } : {}) });
export const NODES = [
  // 1 木
  N('gemHint', 'きらめき', '発見', '宝石の気配が、ずっと奥まで見える'), N('wide', '横にも欠ける', '範囲', '当たった所の左右も一緒に削れる'), N('crackS', 'ひびの始まり', 'ひび', 'ひびが、となりの土にも広がる'), N('chargeDown', '縦割り', '範囲', '溜めて離すと、真下へ一直線に割れる'), N('crumble', '土くずれ', '連鎖', '離れ小島になった土が、ひとりでに崩れる'), N('swSand', '大きく払う', '吸引', '払うと、砂が両どなりまで飛ぶ'),
  // 2 石
  N('p2', '重い頭', '範囲', '削る力が上がる', { pow: 1.25 }), N('grip2', '柄をのばす', '範囲', '削れる輪が大きくなる', { rad: .18 }), N('fossilHint', '化石の気配', '発見', '化石や骨が近いと、輪が白く光る'), N('ricochet', 'はね石', 'ひび', '砕けた瓦礫がはねて、近くの岩にひびを入れる'), N('s2', '手慣れ', '範囲', '振る速さが上がる', { spd: 1.18 }), N('chargeSide', '横割り', '範囲', '溜めて離すと、横一文字にも割れる'),
  // 3 鉄
  N('p3', '焼き入れ', '範囲', '削る力が上がる', { pow: 1.25 }), N('grain', '石目を読む', 'ひび', '岩を割ると、石目にそって3マス先までひびが走る'), N('pillarHeal', '締め固め', '安定', '支柱を立てると、まわりのひびがすっかり消える'), N('wedge', 'くさび', '範囲', '同じ所を続けて打つほど、よく割れる'), N('r3', '広い刃', '範囲', '削れる輪が大きくなる', { rad: .2 }), N('gemPop', '宝石はずし', '精密', 'となりの土を崩すだけで、宝石がぽろりと外れる'),
  // 4 ひび割れ
  N('crack2', 'ひびの枝分かれ', 'ひび', 'ひびが2マス先まで枝分かれする'), N('p4', '打ち込み', '範囲', '削る力が上がる', { pow: 1.22 }), N('crackIce', '氷にひび', 'ひび', '氷にも、ひびが広がる'), N('crackPop', 'ひび割れ崩し', 'ひび', '溜めて離すと、まわりのひびがまとめて崩れる'), N('s4', '軽い振り', '範囲', '振る速さが上がる', { spd: 1.15 }), N('crackMetal', '金属のつぎ目', 'ひび', '金属にも、ひびが広がる'),
  // 5 連鎖
  N('vein', '鉱脈づたい', '連鎖', '金属に当てると、つながった鉱脈がまとめて抜ける'), N('chainRubble', '瓦礫なだれ', '連鎖', '瓦礫を崩すと、下の瓦礫も次々に崩れる'), N('p5', '鋼の芯', '範囲', '削る力が上がる', { pow: 1.22 }), N('chainHint', '連鎖のひらめき', '発見', '8つ以上つながると、いちばん近い発見物が光る'), N('chainRock', '岩の連鎖', '連鎖', '岩も、ときどきつながって割れる'), N('quietChain', '静かな連鎖', '安定', '連鎖で崩れても、まわりがほとんどゆるまない'),
  // 6 吸引
  N('bale', 'わら束', '吸引', '払ったわらが束になり、売値が3倍になる'), N('r6', '大きな口', '吸引', '削れる輪と、払う範囲が大きくなる', { rad: .2 }), N('suckRubble', '瓦礫も払う', '吸引', '払うと、瓦礫もまとめて飛ぶ'), N('suckGem', '宝石を吸い出す', '吸引', '払った所の近くの宝石が、土の中から抜けてくる'), N('chargeSuck', '大吸引', '吸引', '溜めて離すと、広い範囲の砂とわらを一度に吸う'), N('s6', '風の柄', '範囲', '振る速さが上がる', { spd: 1.15 }),
  // 7 精密
  N('safeChain', '当て止め', '精密', '連鎖やひびも、化石の手前で止まる'), N('sweepFossil', 'ひと払い', '精密', '顔を出した化石を払うと、まわりの土が一度に落ちる'), N('p7', '研ぎ澄まし', '範囲', '削る力が上がる', { pow: 1.25 }), N('outline', '輪郭', '発見', '近くの発見物の輪郭が、土の上に浮かぶ'), N('polish', '磨き', '精密', '「やさしく」で取り出した化石の傷が直る'), N('r7', 'しなる刃', '範囲', '削れる輪が大きくなる', { rad: .2 }),
  // 8 爆裂
  N('double', '二段爆発', '範囲', '爆裂が、少し下でもう一度弾ける'), N('p8', '火薬の芯', '範囲', '削る力が上がる', { pow: 1.25 }), N('blastChain', '誘爆', '連鎖', '爆風が氷・金属・ガスにつながって広がる'), N('blastFocus', '芯で受ける', '安定', '爆裂のゆるみが、となりの区画へ広がらない'), N('blastGem', '宝石はじき', '吸引', '爆風のまわりの宝石が、無傷で飛び出す'), N('s8', '早い火縄', '範囲', '振る速さが上がる', { spd: 1.15 }),
  // 9 水流
  N('mud', '泥流し', 'ひび', '水のとおった両わきの土がゆるみ、ひびが入る'), N('coolLava', '水で冷ます', '安定', '水が溶岩に触れると、固まって瓦礫になる'), N('waterGem', '流れが運ぶ', '吸引', '水の通り道の宝石が、手元に流れてくる'), N('p9', '水圧', '範囲', '削る力が上がる', { pow: 1.25 }), N('waterCrack', '岩を穿つ', 'ひび', '水が岩に当たると、岩にもひびが入る'), N('waterFirm', '水締め', '安定', '水が通った区画は、安定度が戻る'),
  // 10 重力
  N('fieldSuck', '浮かせ掘り', '吸引', '重力の輪の中の砂と瓦礫が、浮いて手元に集まる'), N('r10', '重い軌道', '範囲', '削れる輪が大きくなる', { rad: .22 }), N('fieldFirm', '空間の支え', '安定', '重力の輪の中は、ひびが消えて崩れない'), N('rockGem', '落石返し', '発見', '崩落の瓦礫から、宝石が出る'), N('heavy', '重い一撃', '連鎖', '溜めて離すと、真上に残った岩も落ちてくる'), N('p10', '質量', '範囲', '削る力が上がる', { pow: 1.25 }),
  // 11 古代
  N('chainAncient', '古代の継ぎ目', '連鎖', '古代壁が、継ぎ目にそって次々に外れる'), N('machineBeam', '機械を起こす', '範囲', '古代扉を壊すと光線が走り、その段をひと息に掘る'), N('p11', '古代の合金', '範囲', '削る力が上がる', { pow: 1.28 }), N('calm', '子守歌', '安定', '守護者が目を覚まさなくなる'), N('partPing', '部品の共鳴', '発見', '部品を拾うと、画面の中の発見物がすべて光る'), N('s11', '軽い合金', '範囲', '振る速さが上がる', { spd: 1.15 }),
  // 12 深淵
  N('pierce', '影ぬい', '範囲', '溜めた一撃が、まっすぐ10マス先まで貫く'), N('chainVoid', '闇を割る', '連鎖', '深淵石が、つながって割れる'), N('p12', '深淵の刃', '範囲', '削る力が上がる', { pow: 1.4 }), N('allSee', '深淵の目', '発見', '画面の中の発見物の輪郭が、いつも見える'), N('echo', '反響', '連鎖', '溜めた一撃が、少し遅れてもう一度響く'), N('bandCrack', '片付けの衝撃', 'ひび', '区画を掘り切ると、次の区画いっぱいにひびが入る'),
];
export const PER = 6; // 1段階のノード数
// 次のノードまでに必要な鍛え。段階ごと（1ノードぶん）
// 最初の段階だけは1ノードずつ決める。GAP=最初の発掘で、次の強化までの目安の秒数
export const NEED1 = [250, 310, 380, 510, 640, 780], GAP = [30, 35, 42, 56, 70, 80];
export const NEED = [255,460,980,1950,3300,4800,6400,8000,9900,12000,14300,17000];

// ---- 掘り方 ---- つるはしひとつの使い分け。from=その段階から使える
export const MODES = {
  normal: { name: 'ふつう', from: 1, d: 'なぞって削り、溜めて崩す' },
  gentle: { name: 'やさしく', from: 1, d: '遅いが、化石を傷つけない' },
  suck: { name: '吸引', from: 6, d: '砂・わら・瓦礫・宝石を吸い寄せる' },
  blast: { name: '爆裂', from: 8, d: '溜めて離すと大きく爆発。まわりがゆるみ、化石も傷む' },
  water: { name: '水流', from: 9, d: '溜めて離すと水が下へ走り、土と砂を流す' },
  gravity: { name: '重力', from: 10, d: '溜めて離すと、8秒のあいだ砂・瓦礫・崩落が止まる' },
};
// ---- 付属品（道具の分岐）---- 地上の工房で選ぶ。買った物はいつでも無料で付け替え。from=その段階から
export const ATT = {
  prop: { name: '支柱', from: 2, icon: 'pillar', a: { n: '鉄支柱', d: '広く支え、崩落を1回だけ食い止める', c: '持ち込める数 -2' }, b: { n: '木支柱の束', d: '持ち込める支柱が4本増える', c: '支える力は少し弱い' } },
  head: { name: '先端', from: 3, icon: 'drill', a: { n: '硬岩の先端', d: '岩と金属を、2倍の速さで砕く', c: '削れる輪が少し狭い' }, b: { n: '平たい先端', d: '削れる輪がぐっと広がる', c: '岩と金属には少し弱い' } },
  haft: { name: '柄', from: 4, icon: 'props', a: { n: '長い柄', d: '溜めが早く終わり、崩れる範囲も広い', c: '振る速さは少し落ちる' }, b: { n: '軽い柄', d: '振る速さが2割上がる', c: '溜めに時間がかかる' } },
  bag: { name: '吸い口', from: 5, icon: 'vacuum', a: { n: '大きな吸い口', d: '払う範囲が大きく広がる', c: '払うと少しゆるむ' }, b: { n: '圧縮袋', d: '払った砂とわらの売値が2倍', c: '払う範囲は変わらない' } },
  brush: { name: '刷毛', from: 6, icon: 'brush', a: { n: '完全発掘', d: '化石と遺物が2割高く売れ、傷も少し直る', c: '「やさしく」が少し遅い' }, b: { n: '高速清掃', d: '「やさしく」が2倍速くなる', c: '完全度は最高92%まで' } },
  powder: { name: '火薬', from: 8, icon: 'bomb', a: { n: '広範囲破壊', d: '爆裂がさらに大きくなる', c: 'まわりがよりゆるむ' }, b: { n: '小爆破', d: '化石を傷つけず、まわりもほとんどゆるまない', c: '爆発は小さい' } },
};
// 古代機械：解析すると、つるはしに付く。いくつでも一緒に働き、工房で1つずつ止められる
export const RELICS = {
  pump: { name: '古代ポンプ', d: '溜めて離すと、小さな水流も走る' }, anchor: { name: '重力アンカー', d: '支柱を立てると、まわりが8秒止まる' }, sonar: { name: '反響探知機', d: '溜めて離すと、近くの発見物の輪郭が映る' },
  cutter: { name: '熱線の刃', d: '氷・金属・古代壁に3倍効く。ガスには引火する' }, phase: { name: '位相の刃', d: '溜めた一撃が、4マス奥でも弾ける' },
};
export const BRANCH_COST = [200, 500, 1100, 2200, 4000, 7000, 11000, 16000, 23000, 32000, 43000, 56000];

// ---- 出発の支度（その発掘だけ）----
export const SUPPLY = {
  props: { name: '支柱の追加', price: 80, desc: '支柱 +4本' },
  gel: { name: '保護ジェル', price: 120, desc: '化石と遺物の傷が半分' },
  lamp: { name: '大型ランプ', price: 60, desc: '見える範囲が広がる' },
};
// ---- 研究 ----
export const RESEARCH = {
  slot: { name: '契約の二重書き', rp: 8, desc: '契約を2つまで同時に受けられる' },
  brace: { name: '支保術', rp: 12, desc: '最初から持つ支柱 +2本。支える力も上がる' },
  intel: { name: '調査隊の増員', rp: 16, desc: '戻るたびに届く調査情報が3つになる' },
  mark: { name: '精密な測量', rp: 20, desc: '調査情報の場所を、発掘中ずっと印で示す' },
  s_ice: { name: '氷結遺跡の先行調査', rp: 45, site: 'ice', desc: 'はじまりの丘の底に着く前に、次の現場を開く' },
  s_abyss: { name: '深淵坑の先行調査', rp: 110, site: 'abyss', req: 's_ice', desc: '氷結遺跡の底に着く前に、最後の現場を開く' },
};
export const RESTORE_RP = 30; // 古代機械を文献から復元する費用
// ---- 自動化（3つ）---- 周辺作業だけ。掘る・吸う・見つけるはしない
export const AUTOS = {
  drone: { name: '回収ドローン', cost: 1500, desc: '75秒ごとに、手持ちの収穫を昇降機へ運ぶ。運んだぶんは崩落しても失わない' },
  sorter: { name: '自動仕分け機', cost: 8000, desc: '素材を種類ごとに分けて売る。素材の売値 +20%' },
  appraiser: { name: '鑑定AI', cost: 900, desc: '名前の分かっている化石や遺物の値段が、見つけた瞬間に分かる' },
};

// ---- 化石と遺物（18種・6セット）---- r:レア度1-4 v:価値 l:出る地層
const F = (id, name, set, r, v, l, k, desc) => ({ id, name, set, r, v, l, k, desc });
export const FINDS = [
  F('ammon', '渦巻きの殻', 'sea', 1, 40, ['topsoil', 'sand'], 'fossil', '谷がまだ海だったころの貝。渦は外側へ行くほど広がる。'),
  F('trilo', '三つ葉虫', 'sea', 2, 70, ['topsoil', 'sand'], 'fossil', '丸まって身を守る姿のまま石になっていた。'),
  F('tooth', '大顎の牙', 'sea', 3, 150, ['sand', 'straw'], 'fossil', '根元まで残った牙。持ち主の体は見つかっていない。'),
  F('doll', 'わら編みの人形', 'folk', 1, 42, ['straw'], 'relic', '顔だけが、何度もなでられてすり減っている。'),
  F('pot', '縄目の壺', 'folk', 2, 70, ['straw'], 'relic', '底に、焦げた穀物がひと粒。'),
  F('mask', '眠りの面', 'folk', 3, 170, ['straw', 'machine'], 'relic', '目を閉じた面。裏側にだけ目が彫られている。'),
  F('feather', '氷漬けの羽', 'frost', 1, 60, ['ice'], 'fossil', '今も青い。溶かしてはいけない気がする。'),
  F('egg', '霜の卵', 'frost', 2, 110, ['ice'], 'fossil', '割れていない。耳を当てると、遠くで風の音がする。'),
  F('pawm', '小さな氷竜の手', 'frost', 3, 200, ['ice', 'water'], 'fossil', '指は四本。子どものものらしい。'),
  F('pearl', '地底の真珠', 'river', 2, 105, ['water'], 'relic', '一度も光を見ずに育った真珠。'),
  F('shrimp', '透ける海老', 'river', 1, 65, ['water'], 'fossil', '目がない。代わりに、ひげが体の三倍ある。'),
  F('newt', '王冠いもり', 'river', 3, 190, ['water'], 'fossil', '頭に王冠のような骨。群れの長だったのかもしれない。'),
  F('gear', '回り続ける歯車', 'gear', 2, 140, ['machine'], 'relic', '何にもつながっていないのに止まらない。'),
  F('eye', '守護者の片目', 'gear', 3, 240, ['machine'], 'relic', 'のぞくと、向こうからも見られている気がする。'),
  F('heartm', '機械の心音', 'gear', 4, 380, ['machine'], 'relic', '箱を開けると、鼓動がひとつだけ鳴る。'),
  F('ghost', '影の魚', 'void', 3, 280, ['abyss'], 'fossil', '石ではなく、影が固まったもの。'),
  F('lamp', '先客のランプ', 'void', 2, 180, ['abyss'], 'relic', 'まだ油が残っている。名前は削られている。'),
  F('star', '落ちてきた星', 'void', 4, 450, ['abyss'], 'relic', '空から一番遠い場所にあった。'),
];
// そろうと研究ポイントと「とっておきの調査情報」が届く
export const SETS = {
  sea: { name: '古い海', intel: { type: 'bones', site: 'hill' } },
  folk: { name: 'わらの民', intel: { type: 'vault', site: 'hill' } },
  frost: { name: '霜の記憶', intel: { type: 'fossil', site: 'ice' } },
  river: { name: '地底の川', intel: { type: 'bones', site: 'ice' } },
  gear: { name: '止まらぬ仕掛け', intel: { type: 'vault', site: 'abyss' } },
  void: { name: '底の客', intel: { type: 'bones', site: 'abyss' } },
};
export const SET_RP = 8, GIANT_RP = 25;
// 地上で解析すると、つるはしに付けられる古代機械（5つ）
export const KEYS = [
  { id: 'k_pump', name: '古代ポンプ', tool: 'pump', site: 'hill', layer: 1, desc: 'まだ水の音がする。つるはしの柄に、ぴたりと合った。' },
  { id: 'k_anchor', name: '重力アンカー', tool: 'anchor', site: 'hill', layer: 2, desc: '台に置くと、砂粒が空中で止まった。' },
  { id: 'k_sonar', name: '反響探知機', tool: 'sonar', site: 'ice', layer: 0, desc: '叩くと、壁の向こうの形が耳に浮かぶ。' },
  { id: 'k_cutter', name: '熱線の刃', tool: 'cutter', site: 'ice', layer: 1, desc: '古代壁に残っていた切り口と、刃の幅が同じだ。' },
  { id: 'k_phase', name: '位相の刃', tool: 'phase', site: 'ice', layer: 2, desc: '刃がない。壁のほうが避けていく。' },
];
// ---- 調査情報 ---- 選ぶと、その現場のこれから掘る所に、目当ての場所ができる
export const INTEL = {
  vault: { name: '宝物庫', desc: '宝箱が固まった部屋がある' },
  fossil: { name: '化石の群れ', desc: '化石が集まっている。「やさしく」掘りたい' },
  bones: { name: '大きな影', desc: '{g}の一部が、いくつもまとまっている' },
  machine: { name: '機械の反応', desc: '部品と、未解析の何かがある' },
};

// ---- 契約 ---- 目標 × 条件 × 報酬 を組み合わせて作る
// m=数える項目 t=目標の幅 layer=必要な地層 g=現場の深さで目標を増やす割合
export const GOALS = [
  { id: 'perfect', text: '化石か遺物を{n}個、完全な状態で持ち帰る', m: 'perfect', t: [1, 4], w: 1.4 },
  { id: 'finds', text: '化石か遺物を{n}個持ち帰る', m: 'finds', t: [2, 5], w: 1.1 },
  { id: 'bone', text: '巨大骨格か遺跡の部位を{n}つ見つける', m: 'bones', t: [1, 4], w: 1.3 },
  { id: 'part', text: '古代機械の部品を{n}個見つける', m: 'parts', t: [1, 3], w: 1.2 },
  { id: 'chest', text: '宝箱を{n}個開ける', m: 'chests', t: [1, 4], w: 1.1 },
  { id: 'gem', text: '宝石を{n}個集める', m: 'gems', t: [30, 90], w: 1 },
  { id: 'combo', text: '宝石の連鎖を{n}までつなげる', m: 'comboMax', t: [5, 14], w: 1.1 },
  { id: 'band', text: '{n}区画を掘り切る', m: 'plots', t: [1, 4], w: 1.1 },
  { id: 'down', text: '足場を{n}段おろす', m: 'down', t: [40, 110], w: 1 },
  { id: 'rock', text: '岩を{n}マス砕く', m: 'rock', t: [150, 500], w: 1 },
  { id: 'metal', text: '金属を{n}マス掘り出す', m: 'metal', t: [20, 80], w: 1.1 },
  { id: 'sand', text: '砂を{n}マス払う', m: 'sandV', t: [200, 700], layer: 'sand|water', w: 1 },
  { id: 'straw', text: 'わらを{n}マス払う', m: 'strawV', t: [200, 700], layer: 'straw', w: 1 },
  { id: 'icec', text: '一度に氷を{n}マス連鎖させる', m: 'iceMax', t: [8, 26], layer: 'ice', w: 1.2 },
  { id: 'smash', text: '一撃で{n}マス崩す', m: 'smashMax', t: [8, 24], w: 1.1 },
  { id: 'ruin', text: '遺跡か埋もれた部屋に{n}つ入る', m: 'rooms', t: [1, 2], w: 1.4 },
  { id: 'gas', text: 'ガス溜まりを{n}か所、払って抜く', m: 'gasSafe', t: [1, 3], w: 1.3 },
  { id: 'mole', text: 'モグラ盗賊を{n}回つかまえる', m: 'moles', t: [1, 2], layer: 'topsoil|sand|straw', w: 1.3 },
];
export const CLAUSES = [
  { id: 'none', text: '', w: 1 },
  { id: 'nocol', text: '大きな崩落を起こさずに', w: 1.25, ok: s => !s.collapses },
  { id: 'fewpil', text: '支柱を2本までで', w: 1.2, ok: s => s.pillars <= 2 },
  { id: 'nohurt', text: '発見物をひとつも傷つけずに', w: 1.3, ok: s => !s.scratches },
  { id: 'mult', text: '倍率×1.6以上で', w: 1.25, end: s => s.mult >= 1.6 },
  { id: 'smash', text: '溜めた一撃を30回以上使って', w: 1.15, end: s => s.smashes >= 30 },
  { id: 'clean', text: '区画の途中で帰らずに', w: 1.2, end: s => !s.leftover },
  { id: 'noblast', text: '爆裂を使わずに', w: 1.2, from: 8, ok: s => !s.blasts },
];
export const REWARDS = [
  { id: 'coin', text: 'コイン', k: { coin: 1.35 } }, { id: 'rp', text: '研究', k: { coin: .6, rp: 1.8 } }, { id: 'xp', text: '鍛え', k: { coin: .6, xp: 1 } },
  { id: 'part', text: '部品', k: { coin: .6, part: 1 } }, { id: 'prop', text: '次の支柱', k: { coin: .8, prop: 3 } }, { id: 'intel', text: 'とっておきの調査情報', k: { coin: .6, intel: 1 } },
];

export const DEFAULT_SETTINGS = { sfx: .8, bgm: .5, vib: true, shake: 1, cb: 'off', lift: 1, gfx: 'auto', fps: 60, left: false };
