import { WATER_TO_COMPLETE } from './config';

// 水やりの回数 (minWater) に応じて木の見た目が変わる
export const TREE_STAGES = [
  { minWater: 0, emoji: '🌰', name: 'たね', size: 56 },
  { minWater: 1, emoji: '🌱', name: 'め', size: 72 },
  { minWater: 3, emoji: '🌿', name: 'わかば', size: 88 },
  { minWater: 6, emoji: '🌳', name: 'わかぎ', size: 96 },
  { minWater: 11, emoji: '🌳', name: 'おおきな木', size: 124 },
  { minWater: WATER_TO_COMPLETE, emoji: '🌳', name: 'たいじゅ', size: 150 },
];

export function getStage(water) {
  return TREE_STAGES.filter((s) => water >= s.minWater).at(-1);
}

// 次の段階まであと何回水やりが必要か（育ちきっていたら null）
export function waterUntilNextStage(water) {
  const next = TREE_STAGES.find((s) => s.minWater > water);
  return next ? next.minWater - water : null;
}

export function isTreeComplete(water) {
  return water >= WATER_TO_COMPLETE;
}
