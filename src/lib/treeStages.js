import { WATER_TO_COMPLETE } from './config';

// 木の種類。premium: true はプレミアムで解放
export const TREE_TYPES = [
  { id: 'oak', name: 'ふつうの木', emoji: '🌳', premium: false },
  { id: 'pine', name: 'もみの木', emoji: '🌲', premium: true },
  { id: 'sakura', name: 'さくら', emoji: '🌸', premium: true },
  { id: 'maple', name: 'もみじ', emoji: '🍁', premium: true },
  { id: 'palm', name: 'ヤシの木', emoji: '🌴', premium: true },
];

export function getTreeType(id) {
  return TREE_TYPES.find((t) => t.id === id) ?? TREE_TYPES[0];
}

// 水やりの回数 (minWater) に応じて見た目が変わる。
// emoji が null の段階は、木の種類ごとの絵文字を使う。
// isSeed の段階は、アプリ内では SeedArt のイラストで表示する（emoji はウィジェット用）
const STAGES = [
  { minWater: 0, emoji: '🫘', name: '種', size: 64, isSeed: true },
  { minWater: 1, emoji: '🌱', name: '芽ばえ', size: 60 },
  { minWater: 3, emoji: '🌿', name: '若葉', size: 72 },
  { minWater: 6, emoji: null, name: '若木', size: 84 },
  { minWater: 11, emoji: null, name: '大きな木', size: 100 },
  { minWater: WATER_TO_COMPLETE, emoji: null, name: '大樹', size: 116 },
];

function withEmoji(stage, typeId) {
  return { ...stage, emoji: stage.emoji ?? getTreeType(typeId).emoji };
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

export function isTreeComplete(water) {
  return water >= WATER_TO_COMPLETE;
}
