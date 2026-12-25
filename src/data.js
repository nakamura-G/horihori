// ゲームの中身のデータ。地層・道具・化石・契約などを足すときは、まずこのファイル。
export const VERSION = '0.1';

// ---- 素材 ----
export const T = { AIR: 0, SOIL: 1, ROCK: 2, SAND: 3, STRAW: 4, RUBBLE: 5, MUD: 6, ICE: 7, METAL: 8, MAGMA: 9, ANCIENT: 10, BEDROCK: 11, LAVA: 12, GAS: 13, ABYSS: 14, ORE: 15, DOOR: 16 };
// hard=掘る硬さ val=売値 stab=掘った時の安定度の減り vac=掃除機で吸える重さ(0は不可) fall=落ちる col=粒の色
export const MATS = [
  { name: '空洞' },
  { name: '土', hard: 1, val: 1, stab: 1, vac: 0, col: '#8a6242', snd: 'soft', tex: 'soil' },
  { name: '岩', hard: 3.2, val: 2, stab: 1.3, vac: 0, col: '#8b8a88', snd: 'hard', tex: 'rock' },
  { name: '砂', hard: .55, val: 1.4, stab: .35, vac: 1, fall: 1, col: '#e0bd77', snd: 'sand', tex: 'sand' },
  { name: 'わら', hard: .45, val: .6, stab: .15, vac: 1, col: '#dcb14e', snd: 'straw', tex: 'straw' },
  { name: '瓦礫', hard: 1.1, val: 1.2, stab: .3, vac: 0, fall: 1, col: '#a08d7c', snd: 'hard', tex: 'rubble' },
  { name: '泥', hard: 1.9, val: 1, stab: .8, vac: 0, col: '#5d4636', snd: 'soft', tex: 'mud' },
  { name: '氷', hard: 1.5, val: 2.2, stab: .5, vac: 0, col: '#bfe6f4', snd: 'ice', tex: 'ice' },
  { name: '金属', hard: 6.5, val: 7, stab: 1.2, vac: 0, col: '#aeb6ba', snd: 'metal', tex: 'metal' },
  { name: 'マグマ岩', hard: 3.4, val: 8, stab: 3.4, vac: 0, col: '#ff8a3c', snd: 'hard', tex: 'magma' },
  { name: '古代壁', hard: 60, val: 4, stab: 2, vac: 0, col: '#6fa39a', snd: 'metal', tex: 'ancient' },
  { name: '岩盤', hard: Infinity, val: 0, stab: 0, vac: 0, col: '#444', snd: 'metal', tex: 'bedrock' },
  { name: '溶岩', hard: Infinity, val: 0, stab: 0, vac: 0, col: '#ff6a1f', snd: 'soft', tex: 'lava' },
  { name: 'ガス溜まり', hard: .8, val: 0, stab: .5, vac: .5, col: '#a9c96a', snd: 'soft', tex: 'gas' },
  { name: '深淵岩', hard: 4, val: 9, stab: 1.6, vac: 0, col: '#6a5a9c', snd: 'hard', tex: 'abyss' },
  { name: '鉱脈', hard: 2.4, val: 12, stab: 1, vac: 0, col: '#ffd76a', snd: 'metal', tex: 'ore' },
  { name: '古代扉', hard: 60, val: 0, stab: 1, vac: 0, col: '#7cc7b6', snd: 'metal', tex: 'door' },
];

// ---- 地層 ----
export const STRATA = {
  topsoil: { name: '表土層', color: '#a4754a', back: '#3a2a1f', far: '#5a4331', amb: .30, tip: '崩れにくい。まずはドリルで好きに掘ろう', danger: 'モグラ盗賊・ガス', tools: ['drill', 'brush'], ore: '#e2925a', note: 0 },
  sand: { name: '砂層', color: '#d9b36a', back: '#4a3822', far: '#7a5f38', amb: .32, tip: '上の砂が流れ込む。掃除機で吸って道を守る', danger: '砂の流入・掘削虫', tools: ['vacuum', 'anchor'], ore: '#ffcf5e', note: 2 },
  straw: { name: 'わら遺跡層', color: '#c79a3c', back: '#3b2e1a', far: '#6d5528', amb: .34, tip: 'わらを吸って圧縮すると高く売れる。火気に注意', danger: '守護者・引火', tools: ['vacuum', 'brush'], ore: '#e8c04a', note: 4 },
  ice: { name: '氷層', color: '#8fc9de', back: '#1c3242', far: '#3a647c', amb: .26, tip: 'ひびが連鎖して一気に割れる。化石も割れやすい', danger: '滑る床・氷の連鎖', tools: ['drill', 'cutter'], ore: '#9ff0ff', note: 5 },
  water: { name: '水脈層', color: '#3d8f9c', back: '#142b33', far: '#1f4f5c', amb: .36, tip: '水は低い方へ流れ、宝も運ぶ。ポンプで道を変えよう', danger: '洪水・泥', tools: ['pump', 'vacuum'], ore: '#6fe0c8', note: 7 },
  magma: { name: 'マグマ層', color: '#c4502a', back: '#331612', far: '#6e2817', amb: .34, tip: '鉱石は高いが、熱い岩を掘ると足元がゆるむ', danger: '溶岩・ガス爆発', tools: ['cutter', 'pillar'], ore: '#ffb03a', note: 9 },
  machine: { name: '古代機械層', color: '#4f8f86', back: '#15262a', far: '#27474a', amb: .40, tip: '制御盤を止めれば、罠も守護者も静かになる', danger: '罠・守護者', tools: ['cutter', 'magnet'], ore: '#8ff0d6', note: 11 },
  abyss: { name: '深淵層', color: '#6a52a8', back: '#100c1e', far: '#241a44', amb: .62, tip: '光が届かない。照らし、耳をすまし、慎重に', danger: '暗闇・深淵のもの', tools: ['sonar', 'phase'], ore: '#c79bff', note: 12 },
};

// ---- 発掘現場 ----
export const SITES = [
  { id: 'valley', name: 'はじまりの谷', from: 0, to: 1200, layers: ['topsoil', 'sand', 'straw'], tier: 1, rp: 0, giant: 'whale', desc: '古い海の底だった谷。砂の下に、わらで埋められた遺跡が眠る。' },
  { id: 'frost', name: '白霜の水脈坑', from: 1200, to: 3600, layers: ['ice', 'water', 'sand'], tier: 2, rp: 22, giant: 'dragon', desc: '凍った天井の下を地下水が走る。流れを読めば、水が宝を運んでくる。' },
  { id: 'forge', name: '灼熱の機械都市', from: 3600, to: 6600, layers: ['straw', 'magma', 'machine'], tier: 3, rp: 55, giant: 'city', desc: '溶岩のそばで動き続ける古代都市。仕掛けを止めるか、すり抜けるか。' },
  { id: 'abyss', name: '深淵の縦穴', from: 6600, to: 9999, layers: ['magma', 'machine', 'abyss'], tier: 4, rp: 110, giant: 'king', desc: '9999mの底に、核がある。帰ってきた者の記録はまだない。' },
];
// 転生で1つずつ開く、新しいルールの鉱山
export const RULES = {
  none: { name: '通常', desc: '決まりなし' },
  dune: { name: '流砂の鉱山', desc: '砂が3倍。砂の売値も2倍', layers: ['sand', 'straw', 'sand'], giant: 'eel' },
  crack: { name: '大氷裂の鉱山', desc: '氷の連鎖が遠くまで走る', layers: ['ice', 'water', 'ice'], giant: 'dragon' },
  gears: { name: '歯車の鉱山', desc: '遺跡が2倍。守護者も2倍', layers: ['machine', 'straw', 'machine'], giant: 'city' },
  flood: { name: '沈んだ鉱山', desc: '水が多く、宝がよく流れる', layers: ['water', 'topsoil', 'water'], giant: 'whale' },
  night: { name: '常闇の鉱山', desc: 'ずっと暗い。深淵の宝が出る', layers: ['abyss', 'magma', 'abyss'], giant: 'king' },
};
export const RULE_ORDER = ['dune', 'crack', 'gears', 'flood', 'night'];
export const GIANTS = {
  whale: { name: 'ツチクジラ', gift: '大地の咆哮', giftDesc: '空中で下＋ダッシュ：着地で足元を砕く' },
  dragon: { name: '氷竜グラキエス', gift: '竜の足', giftDesc: '氷で滑らず、水の中でも速く動ける' },
  city: { name: '機械都市アルカ', gift: '都市の合言葉', giftDesc: '守護者が、こちらから手を出すまで襲ってこない' },
  king: { name: '名もなき王', gift: '王の灯', giftDesc: '暗闇でも遠くまで見える' },
  eel: { name: '砂喰いオオウナギ', gift: '砂読み', giftDesc: '砂を吸うたびに安定度が少し戻る' },
};
export const GIANT_PARTS = 20;

// ---- 道具 ---- slot: main=主 aux=補助  how: 解放のしかた
// lv[n].b があれば分岐（どちらかを選ぶ。後から無料で付け替え可）
export const TOOLS = {
  drill: { name: 'ドリル', slot: 'main', how: 'start', cost: 1, icon: 'drill', desc: '岩に強い主力。押し続けて掘る', con: '化石を傷つける', lv: [
    { n: '二枚刃', d: '掘る幅が広がる', c: '安定度の減り +15%' },
    { n: '共振掘り', d: '同じ素材を掘り続けると、どんどん速くなる', c: '素材が変わると元に戻る' },
    { b: { a: { n: '螺旋突進', d: '掘りながらダッシュで前方を貫通', c: '突進1回で安定度 -2' }, b: { n: '精密ビット', d: '化石への傷が1/4になる', c: '掘る幅が元に戻る' } } }] },
  vacuum: { name: '掃除機', slot: 'main', how: 'start', cost: 1, icon: 'vacuum', desc: '砂とわらを一気に吸う。わらは自動で圧縮', con: '岩や鉱石は吸えない', lv: [
    { n: '広口ノズル', d: '吸う範囲が広がり、瓦礫も吸える', c: '吸っている間の足が遅くなる' },
    { n: '高圧圧縮', d: '圧縮わらの値段が2.5倍', c: '火や爆発に近づくと燃えてなくなる' },
    { b: { a: { n: '竜巻吸引', d: '宝石や鉱石も壁ごと引きはがす', c: '使っている間、安定度が減る' }, b: { n: '静音吸引', d: '片付けるほど安定度が戻る', c: '吸う速さ -25%' } } }] },
  brush: { name: 'ブラシ', slot: 'main', how: 'start', cost: 1, icon: 'brush', desc: '化石や遺物を無傷で掘り出す', con: '遅い。岩はとくに苦手', lv: [
    { n: '広刷毛', d: '一度に払う範囲が広がる', c: '岩を払う速さ -30%' },
    { n: '清め', d: '傷ついた化石を磨いて直せる', c: '磨く間は足が止まる' },
    { b: { a: { n: '見極めの刷毛', d: '払った周りの埋蔵物が透けて見える', c: '払う速さ -15%' }, b: { n: '疾風刷毛', d: '払う速さが2倍', c: '完全度は最高92%まで' } } }] },
  bomb: { name: '爆弾', slot: 'main', how: 'rp', rp: 7, cost: 1.3, icon: 'bomb', desc: '投げて広く崩す。3発まで、時間で補充', con: '安定度と化石を大きく損なう', lv: [
    { n: '大玉', d: '爆発が大きくなる', c: '安定度の減り +40%' },
    { n: '連鎖火薬', d: '瓦礫・氷・鉱脈に当たると誘爆する', c: 'ガスにも必ず引火' },
    { b: { a: { n: '指向性爆薬', d: '投げた方向へ細長く貫く。化石は傷つかない', c: '横幅が狭い' }, b: { n: '凍結爆弾', d: '溶岩を岩に、水を氷に変える。安定度の減り半分', c: '岩を砕く力は弱い' } } }] },
  cutter: { name: '熱線カッター', slot: 'main', how: 'relic', cost: 1.6, icon: 'cutter', desc: '氷・金属・古代壁を遠くから焼き切る', con: '化石を焦がし、わらとガスに引火', lv: [
    { n: '長焦点', d: '熱線がずっと遠くまで届く', c: '狙いの動きが重くなる' },
    { n: '溶断', d: '金属と鉱脈の売値が1.6倍', c: '切るたび安定度の減り +20%' },
    { b: { a: { n: '拡散熱線', d: '3本に広がる', c: '届く距離が半分' }, b: { n: '冷光', d: '化石を焦がさず、引火もしない', c: '切る速さ -30%' } } }] },
  phase: { name: '位相ドリル', slot: 'main', how: 'relic', cost: 2, icon: 'phase', desc: '狙った先へ壁をすり抜けて跳ぶ', con: '跳ぶたび安定度 -3.5', lv: [
    { n: '深い位相', d: '跳べる距離が伸びる', c: '遠いほど安定度の減りが増える' },
    { n: '抜き取り', d: 'すり抜けた所の埋蔵物を無傷で抜き取る', c: '跳んだ後の待ち時間が長くなる' },
    { b: { a: { n: '残響穿孔', d: '通った所が道になる', c: '安定度の減り +50%' }, b: { n: '静かな位相', d: '安定度の減りが1/3', c: '待ち時間 +60%' } } }] },
  detector: { name: '探知機', slot: 'aux', how: 'rp', rp: 5, cost: .9, icon: 'detector', desc: '大物の方向を矢印で知らせる', con: '何があるかは分からない', lv: [
    { n: '距離計', d: '近さが色と音で分かる', c: 'モグラ盗賊を呼びやすい' },
    { n: '二重針', d: '2か所を同時に指す', c: '矢印が増えて紛らわしい' },
    { b: { a: { n: '大物専用', d: '巨大骨格と遺跡だけを、とても遠くから指す', c: '小さな宝には反応しない' }, b: { n: '小物も拾う', d: '近くの宝石や金貨が光って見える', c: '届く距離が短い' } } }] },
  pillar: { name: '支柱キット', slot: 'aux', how: 'start', cost: .9, icon: 'pillar', desc: '支柱を6本多く持ち込む。使用ボタンでも立てられる', con: '立てる間は動けない', lv: [
    { n: '早組み', d: '支柱を立てる時間が半分', c: '回復する安定度 -1' },
    { n: '鉄支柱', d: '支える範囲が広がる', c: '持ち込める本数 -2' },
    { b: { a: { n: '足場支柱', d: '支柱に登れて、上に乗れる', c: '回復する安定度 -1' }, b: { n: '身代わり支柱', d: '安定度0を1回だけ15%で踏みとどまる', c: '立てた支柱がすべて折れる' } } }] },
  magnet: { name: '磁石', slot: 'aux', how: 'rp', rp: 6, cost: 1.1, icon: 'magnet', desc: '金属と宝石を壁の中から引き寄せる', con: '守護者を起こす', lv: [
    { n: '強磁力', d: '届く距離が伸びる', c: '近くの守護者がすぐ起きる' },
    { n: '鉱脈連鎖', d: 'つながった金属と鉱脈を続けて引き抜く', c: '1つごとに安定度が減る' },
    { b: { a: { n: '反発', d: '生き物と瓦礫をはじき飛ばす', c: '引き寄せがやや弱い' }, b: { n: '遺物磁石', d: '機械の部品と遺物も無傷で引き抜く', c: '使うたび全ての守護者が起きる' } } }] },
  pump: { name: 'ポンプ', slot: 'aux', how: 'relic', cost: 1, icon: 'pump', desc: '水を吸い、ためた水を放つ。泥も乾かす', con: '砂を巻き上げて視界が悪くなる', lv: [
    { n: '大型タンク', d: 'ためられる水が3倍', c: 'たまっているほど足が遅い' },
    { n: '冷却放水', d: '溶岩に当てると岩になり、熱を止める', c: '湯気で視界が悪くなる' },
    { b: { a: { n: '高圧放水', d: '水で土・砂・わらを押し流す', c: '水の減りが早い' }, b: { n: '呼び水', d: '水流が宝を手元まで運んでくる', c: '流れが強く、体も押される' } } }] },
  anchor: { name: '重力アンカー', slot: 'aux', how: 'relic', cost: 1.4, icon: 'anchor', desc: '周りの砂・瓦礫・生き物を8秒止める', con: '使うと20秒休む', lv: [
    { n: '広域錨', d: '止める範囲が広がる', c: '休む時間 +6秒' },
    { n: '固定場', d: '範囲の中では安定度が減らない', c: '止まる時間 -2秒' },
    { b: { a: { n: '無重力', d: '範囲の中でふわりと跳べる', c: '落とし物も浮いてしまう' }, b: { n: '重圧', d: '終わる瞬間、中の砂と瓦礫をまとめて潰して回収', c: '安定度 -2' } } }] },
  sonar: { name: '反響探知機', slot: 'aux', how: 'relic', cost: 1.3, icon: 'sonar', desc: '音の波で、壁の向こうの空洞と大物の輪郭を映す', con: '掘削虫を呼ぶ', lv: [
    { n: '長波', d: '波がずっと遠くまで届く', c: '休む時間 +3秒' },
    { n: '種類判別', d: '輪郭の色で中身の種類が分かる', c: '映っている時間が短い' },
    { b: { a: { n: '共鳴破砕', d: '近くの瓦礫と氷が波で砕ける', c: '安定度 -1.5' }, b: { n: '子守歌', d: '波を浴びた生き物が眠る', c: '届く距離 -25%' } } }] },
};
export const UP_COST = [130, 850, 3600];
export const TOOL_ORDER = Object.keys(TOOLS);

// ---- 消耗品 ---- 出発時に代金を払う
export const CONS = {
  flare: { name: '照明弾', n: 3, price: 20, desc: '広く照らす。深淵のものが逃げる' },
  props: { name: '支柱束', n: 1, price: 40, desc: '支柱を5本足す' },
  grout: { name: '補強材', n: 2, price: 60, desc: '安定度を15%戻す' },
  gel: { name: '保護ジェル', n: 2, price: 50, desc: '40秒間、化石と遺物が傷つかない' },
  dry: { name: '乾燥剤', n: 3, price: 30, desc: '周りの泥を土に変え、水を消す' },
  blast: { name: '大発破', n: 1, price: 70, desc: '特大の爆発。広場をひとつ作る' },
};

// ---- 研究 ----
export const RESEARCH = {
  t_detector: { name: '探知機の設計', rp: 5, tool: 'detector', desc: '補助道具「探知機」を解放' },
  t_magnet: { name: '磁石の設計', rp: 6, tool: 'magnet', desc: '補助道具「磁石」を解放' },
  t_bomb: { name: '爆弾の調合', rp: 7, tool: 'bomb', desc: '主道具「爆弾」を解放' },
  relay: { name: '中継昇降機', rp: 8, desc: '着いたことのある中継所から探検を始められる' },
  s_frost: { name: '白霜の水脈坑', rp: 22, site: 'frost', desc: '新しい発掘現場（氷・水脈・砂）' },
  slot: { name: '契約の二重書き', rp: 10, desc: '契約を2つまで同時に受けられる' },
  airjump: { name: '空中ばね', rp: 12, desc: '空中でもう一度跳べる' },
  sense: { name: '三つの勘→四つの勘', rp: 16, desc: '中継所で選べる「勘」が1つ増える' },
  s_forge: { name: '灼熱の機械都市', rp: 55, site: 'forge', req: 's_frost', desc: '新しい発掘現場（わら・マグマ・機械）' },
  brace: { name: '支保術', rp: 22, desc: '支柱1本ごとの回復 +2、最初の支柱 +2本' },
  s_abyss: { name: '深淵の縦穴', rp: 110, site: 'abyss', req: 's_forge', desc: '最後の発掘現場（マグマ・機械・深淵）' },
};
// ---- 自動化 ---- 周辺作業だけ。掘る・見つけるはしない
export const AUTOS = {
  drone: { name: '回収ドローン', cost: 700, desc: '75秒ごとに、手持ちの素材と宝石を地上へ運ぶ。運んだ分は崩落しても失わない' },
  sorter: { name: '自動仕分け機', cost: 1100, desc: '素材を種類ごとに分けて売る。素材の売値 +20%' },
  appraiser: { name: '鑑定AI', cost: 500, desc: '化石や遺物の値段が、見つけた瞬間に分かる' },
  curator: { name: '博物館助手', cost: 400, desc: 'あと少しで揃うセットと、出やすい地層を教えてくれる' },
};

// ---- 化石と遺物 ---- r:レア度1-4 v:価値 l:出る地層
const F = (id, name, set, r, v, l, k, desc) => ({ id, name, set, r, v, l, k, desc });
export const FINDS = [
  F('ammon', '渦巻きの殻', 'sea', 1, 40, ['topsoil', 'sand'], 'fossil', '谷がまだ海だったころの貝。渦は外側へ行くほど広がる。'),
  F('trilo', '三つ葉虫', 'sea', 1, 45, ['topsoil'], 'fossil', '丸まって身を守る姿のまま石になっていた。'),
  F('fishb', '砂泳ぎの魚', 'sea', 2, 75, ['sand'], 'fossil', '水のない砂を泳いだらしい。ひれが太い。'),
  F('tooth', '大顎の牙', 'sea', 3, 150, ['sand', 'straw'], 'fossil', '根元まで残った牙。持ち主の体は見つかっていない。'),
  F('doll', 'わら編みの人形', 'folk', 1, 42, ['straw'], 'relic', '顔だけが、何度もなでられてすり減っている。'),
  F('pot', '縄目の壺', 'folk', 1, 48, ['topsoil', 'straw'], 'relic', '底に、焦げた穀物がひと粒。'),
  F('bell', '鳴らない鈴', 'folk', 2, 90, ['straw'], 'relic', '振っても音はしない。ただ、手に震えが残る。'),
  F('mask', '眠りの面', 'folk', 3, 170, ['straw', 'machine'], 'relic', '目を閉じた面。裏側にだけ目が彫られている。'),
  F('feather', '氷漬けの羽', 'frost', 1, 60, ['ice'], 'fossil', '今も青い。溶かしてはいけない気がする。'),
  F('egg', '霜の卵', 'frost', 2, 110, ['ice'], 'fossil', '割れていない。耳を当てると、遠くで風の音がする。'),
  F('pawm', '小さな氷竜の手', 'frost', 3, 200, ['ice', 'water'], 'fossil', '指は四本。子どものものらしい。'),
  F('seedv', '冬の種', 'frost', 2, 95, ['ice'], 'relic', '袋に「春に」とだけ書かれている。'),
  F('pearl', '地底の真珠', 'river', 2, 105, ['water'], 'relic', '一度も光を見ずに育った真珠。'),
  F('shrimp', '透ける海老', 'river', 1, 65, ['water'], 'fossil', '目がない。代わりに、ひげが体の三倍ある。'),
  F('oar', '石の櫂', 'river', 2, 115, ['water', 'sand'], 'relic', 'こんな深さで、誰が舟をこいだのだろう。'),
  F('newt', '王冠いもり', 'river', 3, 190, ['water'], 'fossil', '頭に王冠のような骨。群れの長だったのかもしれない。'),
  F('ember', '消えない炭', 'fire', 2, 120, ['magma'], 'relic', '持つと温かい。何千年も冷めていない。'),
  F('beetle', '溶岩甲虫', 'fire', 2, 130, ['magma'], 'fossil', '背中の殻だけが、ガラスになっている。'),
  F('phoen', '火渡り鳥の骨', 'fire', 4, 360, ['magma'], 'fossil', '骨の中まで焼けた跡。それでも飛んでいたらしい。'),
  F('anvil', '小人の金床', 'fire', 3, 220, ['magma', 'machine'], 'relic', '手のひらに乗る。使い込まれて真ん中がへこんでいる。'),
  F('gear', '回り続ける歯車', 'gear', 2, 140, ['machine'], 'relic', '何にもつながっていないのに止まらない。'),
  F('eye', '守護者の片目', 'gear', 3, 240, ['machine'], 'relic', 'のぞくと、向こうからも見られている気がする。'),
  F('tape', '折りたたまれた地図', 'gear', 2, 150, ['machine', 'straw'], 'relic', '地下の地図。いちばん下だけ破り取られている。'),
  F('heartm', '機械の心音', 'gear', 4, 380, ['machine'], 'relic', '箱を開けると、鼓動がひとつだけ鳴る。'),
  F('ghost', '影の魚', 'void', 3, 280, ['abyss'], 'fossil', '石ではなく、影が固まったもの。'),
  F('lamp', '先客のランプ', 'void', 2, 180, ['abyss'], 'relic', 'まだ油が残っている。名前は削られている。'),
  F('hand', '六本指の手形', 'void', 3, 300, ['abyss'], 'fossil', '岩の内側から押された跡。'),
  F('star', '落ちてきた星', 'void', 4, 450, ['abyss'], 'relic', '空から一番遠い場所にあった。'),
];
export const SETS = {
  sea: { name: '古い海', bonus: '砂の中でも速く歩ける。砂の売値 +50%' },
  folk: { name: 'わらの民', bonus: '宝箱の中身が2倍になる' },
  frost: { name: '霜の記憶', bonus: '氷の連鎖が安定度を減らさない' },
  river: { name: '地底の川', bonus: '水から上がるたび安定度が少し戻る' },
  fire: { name: '火の系譜', bonus: '熱と溶岩で受ける影響が半分' },
  gear: { name: '止まらぬ仕掛け', bonus: '守護者がゆっくり動く' },
  void: { name: '底の客', bonus: '帰還に失敗しても収穫を失わない' },
};
// 道具を解放する古代機械。各現場に必ず1つずつ埋まる（見つけるまで毎回）
export const KEYS = [
  { id: 'k_pump', name: '古代ポンプ', tool: 'pump', site: 'valley', layer: 'sand', desc: 'まだ水の音がする。水脈の流れを変えられそうだ。' },
  { id: 'k_anchor', name: '重力アンカー', tool: 'anchor', site: 'valley', layer: 'straw', desc: '置くと、砂粒が空中で止まった。' },
  { id: 'k_sonar', name: '反響探知機', tool: 'sonar', site: 'frost', layer: 'ice', desc: '叩くと、壁の向こうの形が耳に浮かぶ。' },
  { id: 'k_cutter', name: '熱線カッター', tool: 'cutter', site: 'frost', layer: 'water', desc: '古代壁に残っていた切り口と、刃の幅が同じだ。' },
  { id: 'k_phase', name: '位相ドリル', tool: 'phase', site: 'forge', layer: 'machine', desc: '刃がない。壁のほうが避けていく。' },
];

// ---- 探検中の「勘」---- 中継所で1つ選ぶ。その探検だけの力
export const PERKS = {
  chain: { name: '連鎖の勘', d: '宝石の連鎖が途切れにくく、上限が2倍' },
  gold: { name: '金の匂い', d: '壁を掘ると、ときどき金貨がこぼれる' },
  iceq: { name: '氷割り', d: '氷を割ると隣の岩にもひびが入る' },
  sandq: { name: '砂の道連れ', d: '砂を30マス吸うごとに宝石が1つ出る' },
  boom: { name: '置き土産', d: 'ダッシュした場所が小さく爆発する' },
  soft: { name: '柔らかい手', d: '化石が受ける傷が半分' },
  wide: { name: '大振り', d: '主道具の届く幅が広がる' },
  brave: { name: '崖っぷち', d: '安定度が30%以下のとき、掘る速さと売値が1.6倍' },
  prop: { name: '余りもの', d: '支柱を4本もらう。支柱の回復 +1' },
  lamp: { name: '猫の目', d: '見える範囲が大きく広がる' },
  heavy: { name: '重い鞄', d: '素材の売値が1.5倍。足は少し遅くなる' },
  tidy: { name: '片付け上手', d: '区画の片付けに必要な量が3割減る' },
  luck: { name: '二度見', d: '宝箱と化石を見つけると、宝石もこぼれる' },
  calm: { name: '深呼吸', d: 'その場で動かず3秒たつと安定度が戻りはじめる（合計15%まで）' },
  echo: { name: '山びこ', d: '20秒ごとに、近くの埋蔵物が一瞬透ける' },
};

// ---- 契約 ---- m:数える項目 t:目標の幅 layer:必要な地層 tool:必要な道具
export const CONTRACTS = [
  { id: 'perfect', text: '化石か遺物を{n}個、完全な状態で持ち帰る', m: 'perfect', t: [1, 3], w: 1.5 },
  { id: 'finds', text: '化石か遺物を{n}個、持ち帰る', m: 'finds', t: [2, 5], w: 1.1 },
  { id: 'depth', text: '深度{n}mへ到達する', m: 'depth', t: 'depth', w: 1 },
  { id: 'bale', text: 'わらを圧縮して{n}個作る', m: 'bales', t: [4, 10], layer: 'straw', w: 1 },
  { id: 'bone', text: '巨大骨格の部位を{n}つ見つける', m: 'bones', t: [1, 3], w: 1.4 },
  { id: 'part', text: '古代機械の部品を{n}個見つける', m: 'parts', t: [1, 3], w: 1.3 },
  { id: 'schest', text: '砂層で宝箱を{n}個見つける', m: 'chest_sand', t: [1, 2], layer: 'sand', w: 1.3 },
  { id: 'chest', text: '宝箱を{n}個開ける', m: 'chests', t: [2, 4], w: 1.1 },
  { id: 'peace', text: '守護者を倒さずに遺跡へ{n}回入る', m: 'ruinPeace', t: [1, 1], layer: 'straw|machine|abyss', w: 1.4 },
  { id: 'gem', text: '宝石を{n}個集める', m: 'gems', t: [18, 45], w: 1 },
  { id: 'combo', text: '宝石の連鎖を{n}までつなげる', m: 'comboMax', t: [6, 14], w: 1.1 },
  { id: 'sandv', text: '砂を{n}マス吸い取る', m: 'sandV', t: [80, 220], layer: 'sand', w: 1 },
  { id: 'strawv', text: 'わらを{n}マス吸い取る', m: 'strawV', t: [80, 200], layer: 'straw', w: 1 },
  { id: 'sector', text: '{n}区画を片付ける', m: 'sectors', t: [3, 8], w: 1.1 },
  { id: 'icec', text: '一度に氷を{n}マス連鎖させる', m: 'iceMax', t: [15, 40], layer: 'ice', w: 1.2 },
  { id: 'drain', text: '水を{n}マスぶん抜く', m: 'drain', t: [20, 60], layer: 'water', tool: 'pump', w: 1.2 },
  { id: 'magmao', text: 'マグマ岩を{n}マス掘る', m: 'magma', t: [15, 40], layer: 'magma', w: 1.3 },
  { id: 'metal', text: '金属を{n}マス掘り出す', m: 'metal', t: [10, 30], layer: 'machine', w: 1.2 },
  { id: 'ore', text: '鉱脈を{n}マス掘り出す', m: 'ore', t: [12, 35], w: 1 },
  { id: 'mole', text: 'モグラ盗賊を{n}回つかまえる', m: 'moles', t: [1, 2], layer: 'topsoil|sand|straw', w: 1.3 },
  { id: 'nest', text: '生き物の巣を{n}つ見つける', m: 'nests', t: [1, 2], w: 1.2 },
  { id: 'halt', text: '制御盤を{n}つ止める', m: 'halts', t: [1, 2], layer: 'straw|machine|abyss', w: 1.4 },
  { id: 'gasv', text: 'ガス溜まりを爆発させずに{n}つ抜く', m: 'gasSafe', t: [1, 3], w: 1.2 },
  { id: 'pill', text: '危ない天井を支柱で{n}回支える', m: 'propped', t: [2, 4], w: 1.1 },
  { id: 'camp', text: '中継所を{n}つ見つける', m: 'camps', t: [1, 3], w: 1 },
  { id: 'haul', text: '{n}コインぶん以上を持ち帰る', m: 'haul', t: 'haul', w: 1 },
  { id: 'coin', text: '金貨を{n}枚集める', m: 'coins', t: [10, 25], w: 1 },
];
// 契約に付く縛り（組み合わせで報酬が増える）
export const CLAUSES = [
  { id: 'none', text: '', w: 1 },
  { id: 'nobomb', text: '爆発物を使わずに', w: 1.25, ok: s => !s.bombs },
  { id: 'nocol', text: '崩落させずに', w: 1.2, ok: s => !s.collapsed },
  { id: 'nopill', text: '支柱を5本以内で', w: 1.25, ok: s => s.pillars <= 5 },
  { id: 'stab', text: '安定度を30%以上残して', w: 1.3, ok: (s, r) => r.stab >= 30 },
  { id: 'nohit', text: '生き物と罠に3回以上やられずに', w: 1.25, ok: s => s.hits < 3 },
];

export const DEFAULT_SETTINGS = { sfx: .8, bgm: .5, vib: true, shake: 1, cb: 'off', sens: 1, assist: 1, gfx: 'auto', fps: 60, flick: true, left: false };
