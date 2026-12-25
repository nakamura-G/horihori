// ゲームの中身のデータ。地層・道具・化石・契約などを足すときは、まずこのファイル。
export const VERSION = '0.21';

// ---- 素材（8種と、しくみ用の4種）----
export const T = { AIR: 0, SOIL: 1, ROCK: 2, SAND: 3, STRAW: 4, RUBBLE: 5, ICE: 6, METAL: 7, ANCIENT: 8, BEDROCK: 9, LAVA: 10, GAS: 11, DOOR: 12 };
// hard=掘る硬さ val=売値 stab=掘った時に周りがゆるむ量 vac=掃除機で吸える重さ(0は不可) fall=落ちる col=粒の色
export const MATS = [
  { name: '空洞' },
  { name: '土', hard: 1, val: 1, stab: 1, vac: 0, col: '#8a6242', snd: 'soft', tex: 'soil' },
  { name: '岩', hard: 3.2, val: 2.2, stab: 1.3, vac: 0, col: '#8b8a88', snd: 'hard', tex: 'rock' },
  { name: '砂', hard: .55, val: 1.4, stab: .5, vac: 1, fall: 1, col: '#e0bd77', snd: 'sand', tex: 'sand' },
  { name: 'わら', hard: .45, val: .6, stab: .3, vac: 1, col: '#dcb14e', snd: 'straw', tex: 'straw' },
  { name: '瓦礫', hard: 1.1, val: 1.2, stab: .2, vac: 0, fall: 1, col: '#a08d7c', snd: 'hard', tex: 'rubble' },
  { name: '氷', hard: 1.5, val: 2.2, stab: .6, vac: 0, col: '#bfe6f4', snd: 'ice', tex: 'ice' },
  { name: '金属', hard: 4.2, val: 12, stab: 1.1, vac: 0, col: '#ffd76a', snd: 'metal', tex: 'metal' },
  { name: '古代壁', hard: 60, val: 4, stab: 2, vac: 0, col: '#6fa39a', snd: 'metal', tex: 'ancient' },
  { name: '岩盤', hard: Infinity, val: 0, stab: 0, vac: 0, col: '#444', snd: 'metal', tex: 'bedrock' },
  { name: '溶岩', hard: Infinity, val: 0, stab: 0, vac: 0, col: '#ff6a1f', snd: 'soft', tex: 'lava' },
  { name: 'ガス溜まり', hard: .8, val: 0, stab: .5, vac: .5, col: '#a9c96a', snd: 'soft', tex: 'gas' },
  { name: '古代扉', hard: 60, val: 0, stab: 1, vac: 0, col: '#7cc7b6', snd: 'metal', tex: 'door' },
];

// ---- 地層（7つ）----
export const STRATA = {
  topsoil: { name: '表土層', color: '#a4754a', back: '#3a2a1f', far: '#5a4331', amb: .30, tip: '崩れにくい。まずはドリルで好きに掘ろう', danger: 'モグラ盗賊・ガス', tools: ['drill', 'brush'], ore: '#e2925a', note: 0 },
  sand: { name: '砂層', color: '#d9b36a', back: '#4a3822', far: '#7a5f38', amb: .32, tip: '上の砂が流れ込む。掃除機で吸って道を守る', danger: '砂の流入・掘削虫', tools: ['vacuum', 'anchor'], ore: '#ffcf5e', note: 2 },
  straw: { name: 'わら遺跡層', color: '#c79a3c', back: '#3b2e1a', far: '#6d5528', amb: .34, tip: 'わらを吸って圧縮すると高く売れる。火気に注意', danger: '守護者・引火', tools: ['vacuum', 'brush'], ore: '#e8c04a', note: 4 },
  ice: { name: '氷層', color: '#8fc9de', back: '#1c3242', far: '#3a647c', amb: .26, tip: 'ひびが連鎖して一気に割れる。化石も割れやすい', danger: '滑る床・氷の連鎖', tools: ['drill', 'cutter'], ore: '#9ff0ff', note: 5 },
  water: { name: '水脈層', color: '#3d8f9c', back: '#142b33', far: '#1f4f5c', amb: .36, tip: '水は低い方へ流れ、宝も運ぶ。ポンプで道を変えよう', danger: '洪水・湧き水', tools: ['pump', 'phase'], ore: '#6fe0c8', note: 7 },
  machine: { name: '古代機械層', color: '#4f8f86', back: '#15262a', far: '#27474a', amb: .40, tip: '制御盤を止めれば、罠も守護者も静かになる', danger: '罠・守護者・溶岩', tools: ['cutter', 'phase'], ore: '#8ff0d6', note: 11 },
  abyss: { name: '深淵層', color: '#6a52a8', back: '#100c1e', far: '#241a44', amb: .62, tip: '光が届かない。反響で形を読み、支柱で足場を守る', danger: '暗闇・溶岩・ガス', tools: ['sonar', 'pillar'], ore: '#c79bff', note: 12 },
};


// ---- 発掘現場（3つ）----
export const SITES = [
  { id: 'hill', name: 'はじまりの丘', from: 0, to: 1800, layers: ['topsoil', 'sand', 'straw'], tier: 1, giant: 'whale', desc: '古い海の底だった丘。砂の下に、わらで埋められた遺跡と、大きな骨が眠る。' },
  { id: 'ice', name: '氷結遺跡', from: 1800, to: 5400, layers: ['ice', 'water', 'machine'], tier: 2, giant: 'city', desc: '凍った天井の下を地下水が走り、その底で古代の都市がまだ動いている。' },
  { id: 'abyss', name: '深淵坑', from: 5400, to: 9999, layers: ['machine', 'abyss', 'abyss'], tier: 3, giant: 'king', desc: '9999mの底に、深淵の核がある。帰ってきた者の記録はまだない。' },
];
// 最深部に着いた現場で開く、決まりの違う再挑戦
export const RULES = {
  none: { name: '通常', desc: '決まりなし' },
  dune: { name: '流砂の丘', site: 'hill', desc: '砂が3倍。砂の売値も2倍', layers: ['sand', 'straw', 'sand'] },
  crack: { name: '大氷裂', site: 'ice', desc: '氷の連鎖が遠くまで走る', layers: ['ice', 'water', 'ice'] },
  gears: { name: '歯車の坑', site: 'abyss', desc: '遺跡も守護者も2倍', layers: ['machine', 'abyss', 'machine'] },
};
export const GIANTS = { whale: { name: 'ツチクジラ', kind: '巨大骨格' }, city: { name: '機械都市アルカ', kind: '遺跡' }, king: { name: '名もなき王', kind: '巨大骨格' } };
export const GIANT_PARTS = 20;

// ---- 道具 ---- slot: main=主 aux=補助  how: start=最初から rp=研究 relic=解析
// br=分岐。工房で買い、買ったものはいつでも無料で付け替えられる
export const TOOLS = {
  drill: { name: 'ドリル', slot: 'main', how: 'start', desc: '岩に強い主力。押し続けて掘る', con: '化石を傷つける', br: {
    a: { n: '硬岩特化', d: '岩と金属を2倍以上の速さで砕く', c: '土や砂は少し遅い' }, b: { n: '鉱脈連鎖', d: '金属や宝石に当てると、つながった鉱脈がまとめて抜ける', c: '抜けたぶん周りがゆるむ' } } },
  vacuum: { name: '掃除機', slot: 'main', how: 'start', desc: '砂とわらを一気に吸う。わらは自動で圧縮', con: '岩や金属は吸えない', br: {
    a: { n: '砂大量吸引', d: '吸う範囲が大きく広がり、瓦礫も吸える', c: '吸う間の足が遅い' }, b: { n: 'わら圧縮', d: '少ないわらで固まり、2倍で売れる', c: '火や爆発に近づくと燃える' } } },
  brush: { name: 'ブラシ', slot: 'main', how: 'start', desc: '化石や遺物を無傷で掘り出す', con: '遅い。岩はとくに苦手', br: {
    a: { n: '完全発掘', d: '傷ついた化石を磨いて直し、近くの埋蔵物が透けて見える', c: '払う速さ -15%' }, b: { n: '高速清掃', d: '払う速さが2倍以上。範囲も広い', c: '完全度は最高92%まで' } } },
  bomb: { name: '爆弾', slot: 'main', how: 'rp', desc: '投げて広く崩す。3発まで、時間で補充', con: '周りがゆるみ、化石も傷む', br: {
    a: { n: '広範囲破壊', d: '爆発が大きく、瓦礫・氷・金属に誘爆する', c: '周りがさらにゆるむ' }, b: { n: '小爆破', d: '5発まで。周りがほとんどゆるまず、化石も傷つかない', c: '爆発は小さい' } } },
  detector: { name: '探知機', slot: 'aux', how: 'rp', desc: '大物の方向を矢印で知らせる', con: '何があるかは分からない', br: {
    a: { n: '大物探知', d: '巨大骨格と遺跡を、とても遠くから指す', c: '小さな宝には反応しない' }, b: { n: '空洞探知', d: '使うと、壁の向こうの空洞が輪郭で見える', c: '矢印の届く距離が短い' } } },
  pillar: { name: '支柱キット', slot: 'aux', how: 'start', desc: '支柱を6本多く持ち込む', con: '立てる間は動けない', br: {
    a: { n: '足場支柱', d: '支柱を登れて、上に乗れる。立てるのも速い', c: '支える範囲が少し狭い' }, b: { n: '鉄支柱', d: '広い範囲を支え、崩落を1回だけ食い止める', c: '持ち込める数 -2' } } },
  pump: { name: '古代ポンプ', slot: 'aux', how: 'relic', desc: '水を吸い、ためた水を放つ。放水は砂と土を流し、溶岩を冷ます', con: '砂を巻き上げて見えにくくなる' },
  sonar: { name: '反響探知機', slot: 'aux', how: 'relic', desc: '音の波で、壁の向こうの空洞と大物の輪郭を映す', con: '掘削虫を呼ぶことがある' },
  anchor: { name: '重力アンカー', slot: 'aux', how: 'relic', desc: '周りの砂・瓦礫・生き物・崩落を8秒止める', con: '使うと18秒休む' },
  cutter: { name: '熱線カッター', slot: 'main', how: 'relic', desc: '氷・金属・古代壁を遠くから焼き切る', con: '化石を焦がし、わらとガスに引火' },
  phase: { name: '位相ドリル', slot: 'main', how: 'relic', desc: '狙った先へ壁をすり抜けて跳ぶ', con: '跳んだ先が大きくゆるむ' },
};
export const TOOL_ORDER = Object.keys(TOOLS), BASIC = TOOL_ORDER.slice(0, 6), SPECIAL = TOOL_ORDER.slice(6);
export const BRANCH_COST = [150, 400, 800, 1300, 2000, 2800, 3800, 5000, 6500, 8000, 10000, 12000];

// ---- 出発の支度（消耗品）---- その発掘だけ効く
export const SUPPLY = {
  props: { name: '支柱の追加', price: 40, desc: '支柱 +4本' },
  gel: { name: '保護ジェル', price: 50, desc: '化石と遺物の傷が半分' },
  lamp: { name: '大型ランプ', price: 40, desc: '見える範囲が広がる' },
};

// ---- 研究 ----
export const RESEARCH = {
  t_detector: { name: '探知機の設計', rp: 3, tool: 'detector', desc: '補助道具「探知機」を使えるようにする' },
  t_bomb: { name: '爆弾の調合', rp: 4, tool: 'bomb', desc: '主道具「爆弾」を使えるようにする' },
  relay: { name: '中継昇降機', rp: 8, desc: '着いたことのある中継所から発掘を始められる' },
  slot: { name: '契約の二重書き', rp: 8, desc: '契約を2つまで同時に受けられる' },
  intel: { name: '調査隊の増員', rp: 10, desc: '戻るたびに届く調査情報が3つになる' },
  s_ice: { name: '氷結遺跡', rp: 18, site: 'ice', desc: '新しい発掘現場（氷・水脈・古代機械）' },
  mark: { name: '精密な測量', rp: 12, desc: '調査情報の場所を、発掘中ずっと矢印で示す' },
  brace: { name: '支保術', rp: 14, desc: '最初から持つ支柱 +2本。支える力も上がる' },
  s_abyss: { name: '深淵坑', rp: 48, site: 'abyss', req: 's_ice', desc: '最後の発掘現場（古代機械・深淵）' },
};
export const RESTORE_RP = 25; // 見つからない特殊道具を、文献から復元する費用
// ---- 自動化（3つ）---- 周辺作業だけ。掘る・見つけるはしない
export const AUTOS = {
  drone: { name: '回収ドローン', cost: 900, desc: '75秒ごとに、手持ちの素材と宝石を昇降機へ運ぶ。運んだぶんは崩落しても失わない' },
  sorter: { name: '自動仕分け機', cost: 2000, desc: '素材を種類ごとに分けて売る。素材の売値 +20%' },
  appraiser: { name: '鑑定AI', cost: 600, desc: '名前の分かっている化石や遺物の値段が、見つけた瞬間に分かる' },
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
  sea: { name: '古い海', intel: { type: 'bones', site: 'hill', layer: 'sand' } },
  folk: { name: 'わらの民', intel: { type: 'vault', site: 'hill', layer: 'straw' } },
  frost: { name: '霜の記憶', intel: { type: 'fossil', site: 'ice', layer: 'ice' } },
  river: { name: '地底の川', intel: { type: 'bones', site: 'ice', layer: 'water' } },
  gear: { name: '止まらぬ仕掛け', intel: { type: 'vault', site: 'abyss', layer: 'machine' } },
  void: { name: '底の客', intel: { type: 'bones', site: 'abyss', layer: 'abyss' } },
};
export const SET_RP = 8, GIANT_RP = 25;
// 地上で解析すると特殊道具になる古代機械（5つ）
export const KEYS = [
  { id: 'k_pump', name: '古代ポンプ', tool: 'pump', site: 'hill', layer: 'sand', desc: 'まだ水の音がする。水脈の流れを変えられそうだ。' },
  { id: 'k_anchor', name: '重力アンカー', tool: 'anchor', site: 'hill', layer: 'straw', desc: '台に置くと、砂粒が空中で止まった。' },
  { id: 'k_sonar', name: '反響探知機', tool: 'sonar', site: 'ice', layer: 'ice', desc: '叩くと、壁の向こうの形が耳に浮かぶ。' },
  { id: 'k_cutter', name: '熱線カッター', tool: 'cutter', site: 'ice', layer: 'water', desc: '古代壁に残っていた切り口と、刃の幅が同じだ。' },
  { id: 'k_phase', name: '位相ドリル', tool: 'phase', site: 'ice', layer: 'machine', desc: '刃がない。壁のほうが避けていく。' },
];

// ---- 調査情報 ---- 次に潜ると、その地層に目当ての場所ができる
export const INTEL = {
  vault: { name: '{l}の宝物庫', desc: '宝箱が固まった部屋がある', icon: 'chest' },
  fossil: { name: '{l}の化石の群れ', desc: '化石が集まっている。ブラシがほしい', icon: 'fossil' },
  bones: { name: '{l}の大きな影', desc: '{g}の一部が、いくつもまとまっている', icon: 'bone' },
  machine: { name: '{l}の機械の反応', desc: '古代機械の部品と、未解析の何かがある', icon: 'part' },
};

// ---- 契約（18種）---- m:数える項目 t:目標の幅 layer:必要な地層 tool:必要な道具
export const CONTRACTS = [
  { id: 'perfect', text: '化石か遺物を{n}個、完全な状態で持ち帰る', m: 'perfect', t: [1, 3], w: 1.5 },
  { id: 'finds', text: '化石か遺物を{n}個、持ち帰る', m: 'finds', t: [2, 5], w: 1.1 },
  { id: 'unk', text: '未解析の発見物を{n}個、持ち帰る', m: 'unk', t: [1, 2], w: 1.3 },
  { id: 'depth', text: '深度{n}mへ到達する', m: 'depth', t: 'depth', w: 1 },
  { id: 'bale', text: 'わらを圧縮して{n}個作る', m: 'bales', t: [4, 10], layer: 'straw', w: 1 },
  { id: 'bone', text: '巨大骨格か遺跡の部位を{n}つ見つける', m: 'bones', t: [1, 3], w: 1.4 },
  { id: 'part', text: '古代機械の部品を{n}個見つける', m: 'parts', t: [1, 3], w: 1.2 },
  { id: 'schest', text: '砂層で宝箱を{n}個見つける', m: 'chest_sand', t: [1, 2], layer: 'sand', w: 1.3 },
  { id: 'chest', text: '宝箱を{n}個開ける', m: 'chests', t: [2, 4], w: 1.1 },
  { id: 'peace', text: '守護者を倒さずに遺跡へ入る', m: 'ruinPeace', t: [1, 1], layer: 'straw|machine|abyss', w: 1.4 },
  { id: 'gem', text: '宝石を{n}個集める', m: 'gems', t: [15, 40], w: 1 },
  { id: 'combo', text: '宝石の連鎖を{n}までつなげる', m: 'comboMax', t: [6, 14], w: 1.1 },
  { id: 'sandv', text: '砂を{n}マス吸い取る', m: 'sandV', t: [80, 220], layer: 'sand', w: 1 },
  { id: 'sector', text: '{n}区画を片付ける', m: 'sectors', t: [3, 8], w: 1.1 },
  { id: 'icec', text: '一度に氷を{n}マス連鎖させる', m: 'iceMax', t: [15, 40], layer: 'ice', w: 1.2 },
  { id: 'drain', text: '水を{n}マスぶん抜く', m: 'drain', t: [20, 60], layer: 'water', tool: 'pump', w: 1.2 },
  { id: 'metal', text: '金属を{n}マス掘り出す', m: 'metal', t: [10, 30], w: 1.1 },
  { id: 'mole', text: 'モグラ盗賊を{n}回つかまえる', m: 'moles', t: [1, 2], layer: 'topsoil|sand|straw', w: 1.3 },
];
// 契約に付く条件（組み合わせで報酬が増える）
export const CLAUSES = [
  { id: 'none', text: '', w: 1 },
  { id: 'nobomb', text: '爆弾を使わずに', w: 1.2, ok: s => !s.bombs },
  { id: 'nocol', text: '大きな崩落を起こさずに', w: 1.25, ok: s => !s.collapses },
  { id: 'nohit', text: '生き物と罠に3回以上やられずに', w: 1.25, ok: s => s.hits < 3 },
];

export const DEFAULT_SETTINGS = { sfx: .8, bgm: .5, vib: true, shake: 1, cb: 'off', sens: 1, assist: 1, gfx: 'auto', fps: 60, flick: true, left: false };
