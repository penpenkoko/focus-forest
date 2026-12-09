import { WATER_TO_COMPLETE } from './config';
import { t } from './i18n';

// 育てる木と花の種類。kind: 'flower'（花）| 'tree'（木）。いつ解放されるかは collection.js の UNLOCK_AT
// 森には最初から木がたくさん生えている。ここで育てた木と花だけを、森の花畑に植えられる
export const TREE_TYPES = [
  { id: 'tulip', kind: 'flower', get name() { return t('チューリップ', 'Tulip'); }, emoji: '🌷', premium: false, get meaning() { return t('思いやり', 'Kindness'); }, get cheer() { return t('コツコツ続けるあなたに、やさしい花を。', 'A gentle flower for you, who keeps going step by step.'); }, get desc() { return t('春に咲く、カップの形の花。色の種類がとても多い。', 'A cup-shaped spring flower that comes in many colors.'); } },
  { id: 'sunflower', kind: 'flower', get name() { return t('ひまわり', 'Sunflower'); }, emoji: '🌻', premium: true, get meaning() { return t('あこがれ', 'Adoration'); }, get cheer() { return t('目標に向かって、まっすぐ伸びていこう。', 'Grow straight toward your goal.'); }, get desc() { return t('夏の太陽に向かって咲く、背の高い花。', 'A tall flower that blooms facing the summer sun.'); } },
  { id: 'rose', kind: 'flower', get name() { return t('バラ', 'Rose'); }, emoji: '🌹', premium: true, get meaning() { return t('情熱', 'Passion'); }, get cheer() { return t('がんばった時間が、きれいな花になりました。', 'Your hard work turned into a beautiful flower.'); }, get desc() { return t('花の女王。青いバラは「夢かなう」のしるし。', 'The queen of flowers. A blue rose means "dreams come true".'); } },
  { id: 'lavender', kind: 'flower', get name() { return t('ラベンダー', 'Lavender'); }, emoji: '🪻', premium: true, get meaning() { return t('期待', 'Hope'); }, get cheer() { return t('この先の自分に、期待していいよ。', 'You can expect great things from your future self.'); }, get desc() { return t('いい香りの、むらさきの穂。心を落ちつかせてくれる。', 'Fragrant purple spikes that calm your mind.'); } },
  { id: 'daisy', kind: 'flower', get name() { return t('マーガレット', 'Marguerite'); }, emoji: '🌼', premium: true, get meaning() { return t('信頼', 'Trust'); }, get cheer() { return t('積み重ねた努力は、ちゃんと自分を信じる力になる。', 'Every bit of effort builds trust in yourself.'); }, get desc() { return t('白い花びらがかわいい、花うらないの花。', 'A cute white-petaled flower, perfect for "loves me, loves me not".'); } },
  { id: 'cosmos', kind: 'flower', get name() { return t('コスモス', 'Cosmos'); }, emoji: '💮', premium: true, get meaning() { return t('乙女の真心', 'Pure heart'); }, get cheer() { return t('風にゆれても折れない、しなやかな強さを。', 'Bend in the wind, but never break.'); }, get desc() { return t('秋の野原でゆれる花。花びらの先がギザギザ。', 'Sways in autumn fields. Its petals have jagged tips.'); } },
  { id: 'gerbera', kind: 'flower', get name() { return t('ガーベラ', 'Gerbera'); }, emoji: '🌺', premium: true, get meaning() { return t('希望', 'Hope'); }, get cheer() { return t('今日の勉強が、明日の希望になる。', 'Today\'s study becomes tomorrow\'s hope.'); }, get desc() { return t('明るい色がたくさんある、元気の出る花。', 'A cheerful flower in many bright colors.'); } },
  { id: 'hydrangea', kind: 'flower', get name() { return t('あじさい', 'Hydrangea'); }, emoji: '💠', premium: true, get meaning() { return t('辛抱強い愛情', 'Patient love'); }, get cheer() { return t('雨の日もコツコツ。続けた分だけ、色づいていく。', 'Keep going even on rainy days. You bloom a little more each time.'); }, get desc() { return t('梅雨に咲く、小さな花の集まり。土によって色が変わる。', 'A cluster of tiny flowers in the rainy season. Its color changes with the soil.'); } },
  { id: 'lily', kind: 'flower', get name() { return t('ユリ', 'Lily'); }, emoji: '⚜️', premium: true, get meaning() { return t('純粋', 'Purity'); }, get cheer() { return t('まっすぐな気持ちで、目標へ。', 'Head for your goal with an honest heart.'); }, get desc() { return t('大きな花びらが反りかえる、香りの高い花。', 'A fragrant flower with large, curling petals.'); } },
  { id: 'oak', kind: 'tree', get name() { return t('ふつうの木', 'Oak'); }, emoji: '🌳', premium: false, get meaning() { return t('勇気', 'Courage'); }, get cheer() { return t('根っこを張るように、力がついてきたね。', 'Like roots spreading, you\'re getting stronger.'); }, get desc() { return t('どっしりした、みんなの木。森の主役。', 'A sturdy tree loved by all. The star of the forest.'); } },
  { id: 'pine', kind: 'tree', get name() { return t('もみの木', 'Fir tree'); }, emoji: '🌲', premium: true, get meaning() { return t('誠実', 'Sincerity'); }, get cheer() { return t('ぶれずに続けた時間が、まっすぐな木になりました。', 'Your steady effort grew into a straight, tall tree.'); }, get desc() { return t('一年中みどりの、とんがった木。', 'A pointy tree that stays green all year.'); } },
  { id: 'sakura', kind: 'tree', get name() { return t('さくら', 'Cherry blossom'); }, emoji: '🌸', premium: true, get meaning() { return t('精神の美', 'Beauty of spirit'); }, get cheer() { return t('いつか咲く日のために、今日も一歩。', 'One more step today, for the day you bloom.'); }, get desc() { return t('春をよろこぶ、日本の木。', 'A Japanese tree that celebrates spring.'); } },
  { id: 'maple', kind: 'tree', get name() { return t('もみじ', 'Maple'); }, emoji: '🍁', premium: true, get meaning() { return t('大切な思い出', 'Precious memories'); }, get cheer() { return t('積み重ねた日々が、きれいな色になりました。', 'Your days of effort turned into beautiful colors.'); }, get desc() { return t('秋になると赤や黄色にそまる木。', 'A tree that turns red and yellow in autumn.'); } },
  { id: 'palm', kind: 'tree', get name() { return t('ヤシの木', 'Palm tree'); }, emoji: '🌴', premium: true, get meaning() { return t('勝利', 'Victory'); }, get cheer() { return t('のびのび育って、ゴールまであと少し！', 'Growing freely — you\'re almost at the goal!'); }, get desc() { return t('南の島の、ゆかいな木。', 'A fun tree from the southern islands.'); } },
];

export function normalizeType(id) {
  return TREE_TYPES.some((t) => t.id === id) ? id : TREE_TYPES[0].id;
}

export function getTreeType(id) {
  return TREE_TYPES.find((t) => t.id === normalizeType(id));
}

export function isFlower(id) {
  return getTreeType(id).kind === 'flower';
}

// 水やりの回数 (minWater) に応じて見た目が変わる。花と木で、後半の段階の名前がちがう。
// emoji が null の段階は、種類ごとの絵文字を使う。
// アプリ内では GrowingTreeArt のイラストで表示する（emoji はウィジェットや一覧用）
const STAGES = [
  { minWater: 0, emoji: '🫘', get name() { return t('種', 'Seed'); }, size: 84, isSeed: true },
  { minWater: 1, emoji: '🌱', get name() { return t('芽ばえ', 'Sprout'); }, size: 60 },
  { minWater: 2, emoji: '🌿', get name() { return t('若葉', 'Leaves'); }, size: 72 },
  { minWater: 3, emoji: '🌿', get name() { return t('つぼみ', 'Bud'); }, get treeName() { return t('若木', 'Sapling'); }, treeEmoji: null, size: 84 },
  { minWater: 4, emoji: null, get name() { return t('咲きはじめ', 'Blooming'); }, get treeName() { return t('大きな木', 'Big tree'); }, size: 100 },
  { minWater: WATER_TO_COMPLETE, emoji: null, get name() { return t('満開', 'Full bloom'); }, get treeName() { return t('大樹', 'Grand tree'); }, size: 116 },
];

// 成長段階が切りかわる水やりの回数（0,1,2,3,4,5）
export const STAGE_STEPS = STAGES.map((s) => s.minWater);

function withEmoji(stage, typeId) {
  const tree = !isFlower(typeId);
  const name = tree && stage.treeName ? stage.treeName : stage.name;
  const emoji = tree && stage.treeName ? stage.treeEmoji ?? stage.emoji : stage.emoji;
  return { ...stage, name, emoji: emoji ?? getTreeType(typeId).emoji };
}

export function getStage(water, typeId) {
  return withEmoji(STAGES.filter((s) => water >= s.minWater).at(-1), typeId);
}

// 次の成長段階（育ちきっていたら null）
export function getNextStage(water, typeId) {
  const next = STAGES.find((s) => s.minWater > water);
  return next ? withEmoji(next, typeId) : null;
}

// 次の段階まであと何回水やりが必要か（育ちきっていたら null）
export function waterUntilNextStage(water) {
  const next = STAGES.find((s) => s.minWater > water);
  return next ? next.minWater - water : null;
}

// イラストは「20回で育ちきる」目もりで描いてあるので、水やりの回数をその目もりに直す
// （段階の切りかわり 0,1,2,3,4,5 回 → 0,1,3,6,11,20）
const ART_STEPS = [
  [0, 0],
  [1, 1],
  [2, 3],
  [3, 6],
  [4, 11],
  [WATER_TO_COMPLETE, 20],
];
export function growth20(water) {
  const w = Math.max(0, Math.min(WATER_TO_COMPLETE, water));
  for (let i = 1; i < ART_STEPS.length; i++) {
    const [a, A] = ART_STEPS[i - 1];
    const [b, B] = ART_STEPS[i];
    if (w <= b) return Math.round(A + ((w - a) / (b - a)) * (B - A));
  }
  return 20;
}

export function isTreeComplete(water) {
  return water >= WATER_TO_COMPLETE;
}
