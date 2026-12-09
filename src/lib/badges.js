import { normalizeType } from './treeStages';
import { dexSummary } from './collection';
import { longestStreak, totalsByDay } from './stats';
import { t } from './i18n';

// バッジ（実績）。check が true になったら獲得。desc は1行に収まる短さにする
export const BADGES = [
  { id: 'first', emoji: '💧', get name() { return t('はじめの一滴', 'First drop'); }, get desc() { return t('はじめての水やり', 'Water for the first time'); }, check: (s) => s.totalSets >= 1 },
  { id: 'goal', emoji: '🎯', get name() { return t('目標達成', 'Goal reached'); }, get desc() { return t('1日の目標を達成', 'Reach your daily goal'); }, check: (s) => s.bestDaySets >= s.dailyGoal },
  { id: 'streak3', emoji: '🔥', get name() { return t('3日連続', '3-day streak'); }, get desc() { return t('3日続けて勉強', 'Study 3 days in a row'); }, check: (s) => s.longestStreak >= 3 },
  { id: 'sets10', emoji: '⭐', get name() { return t('10セット', '10 sets'); }, get desc() { return t('合計10セット', '10 sets in total'); }, check: (s) => s.totalSets >= 10 },
  { id: 'tree1', emoji: '🌷', get name() { return t('はじめての花', 'First flower'); }, get desc() { return t('花を1本咲かせる', 'Grow 1 flower'); }, check: (s) => s.forestCount >= 1 },
  { id: 'streak7', emoji: '📅', get name() { return t('1週間連続', '1-week streak'); }, get desc() { return t('7日続けて勉強', 'Study 7 days in a row'); }, check: (s) => s.longestStreak >= 7 },
  { id: 'day8', emoji: '💪', get name() { return t('がんばり屋', 'Hard worker'); }, get desc() { return t('1日に8セット', '8 sets in a day'); }, check: (s) => s.bestDaySets >= 8 },
  { id: 'hours10', emoji: '⏰', get name() { return t('10時間', '10 hours'); }, get desc() { return t('合計10時間', '10 hours in total'); }, check: (s) => s.totalMinutes >= 600 },
  { id: 'sets50', emoji: '🏆', get name() { return t('50セット', '50 sets'); }, get desc() { return t('合計50セット', '50 sets in total'); }, check: (s) => s.totalSets >= 50 },
  { id: 'tree5', emoji: '💐', get name() { return t('小さな花畑', 'Little flower field'); }, get desc() { return t('花を5本咲かせる', 'Grow 5 flowers'); }, check: (s) => s.forestCount >= 5 },
  { id: 'tree10', emoji: '🌳', get name() { return t('花の森', 'Flower forest'); }, get desc() { return t('花を10本咲かせる', 'Grow 10 flowers'); }, check: (s) => s.forestCount >= 10 },
  { id: 'kinds5', emoji: '📖', get name() { return t('図鑑の達人', 'Plant book expert'); }, get desc() { return t('5種類の花や木を育てる', 'Grow 5 kinds of plants'); }, check: (s) => s.flowerKinds >= 5 },
  { id: 'tree25', emoji: '🧚', get name() { return t('妖精の森', 'Fairy forest'); }, get desc() { return t('花を25本咲かせる', 'Grow 25 flowers'); }, check: (s) => s.forestCount >= 25 },
  { id: 'rare1', emoji: '✨', get name() { return t('レアはっけん', 'Rare find'); }, get desc() { return t('レアな色の花や木を育てる', 'Grow a rare-colored plant'); }, check: (s) => s.rareCount >= 1 },
  { id: 'dex50', emoji: '🔎', get name() { return t('図鑑はんぶん', 'Half the book'); }, get desc() { return t('図鑑を50%うめる', 'Fill 50% of the plant book'); }, check: (s) => s.dexRatio >= 0.5 },
  { id: 'dex100', emoji: '🏵️', get name() { return t('図鑑コンプリート', 'Book complete'); }, get desc() { return t('図鑑をすべてうめる', 'Fill the whole plant book'); }, check: (s) => s.dexRatio >= 1 },
  { id: 'streak30', emoji: '👑', get name() { return t('30日連続', '30-day streak'); }, get desc() { return t('30日続けて勉強', 'Study 30 days in a row'); }, check: (s) => s.longestStreak >= 30 },
  { id: 'hours100', emoji: '🎓', get name() { return t('100時間', '100 hours'); }, get desc() { return t('合計100時間', '100 hours in total'); }, check: (s) => s.totalMinutes >= 6000 },
];

export function earnedBadgeIds({ sessions, forest, settings }) {
  const days = Object.values(totalsByDay(sessions));
  const summary = {
    totalSets: sessions.filter((s) => s.kind !== 'partial').length,
    totalMinutes: sessions.reduce((sum, s) => sum + s.minutes, 0),
    bestDaySets: Math.max(0, ...days.map((d) => d.sets)),
    longestStreak: longestStreak(sessions),
    forestCount: forest.length,
    flowerKinds: new Set(forest.map((f) => normalizeType(f.type))).size,
    rareCount: forest.filter((f) => f.color === 'gold' || (f.type === 'rose' && f.color === 'blue') || f.color === 'choco').length,
    dexRatio: dexSummary(forest).ratio,
    dailyGoal: settings.dailyGoal,
  };
  return BADGES.filter((b) => b.check(summary)).map((b) => b.id);
}
