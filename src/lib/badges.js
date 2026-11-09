import { longestStreak, totalsByDay } from './stats';

// バッジ（実績）。check が true になったら獲得
export const BADGES = [
  { id: 'first', emoji: '💧', name: 'はじめの一滴', desc: 'はじめて水やりをする', check: (s) => s.totalSets >= 1 },
  { id: 'goal', emoji: '🎯', name: '目標達成', desc: '1日の目標セットを達成する', check: (s) => s.bestDaySets >= s.dailyGoal },
  { id: 'streak3', emoji: '🔥', name: '3日連続', desc: '3日続けて勉強する', check: (s) => s.longestStreak >= 3 },
  { id: 'sets10', emoji: '⭐', name: '10セット', desc: '合計10セット勉強する', check: (s) => s.totalSets >= 10 },
  { id: 'tree1', emoji: '🌳', name: 'はじめての木', desc: '木を1本育てきる', check: (s) => s.forestCount >= 1 },
  { id: 'streak7', emoji: '📅', name: '1週間連続', desc: '7日続けて勉強する', check: (s) => s.longestStreak >= 7 },
  { id: 'day8', emoji: '💪', name: 'がんばり屋', desc: '1日に8セット勉強する', check: (s) => s.bestDaySets >= 8 },
  { id: 'hours10', emoji: '⏰', name: '10時間', desc: '合計10時間勉強する', check: (s) => s.totalMinutes >= 600 },
  { id: 'sets50', emoji: '🏆', name: '50セット', desc: '合計50セット勉強する', check: (s) => s.totalSets >= 50 },
  { id: 'tree5', emoji: '🏞️', name: '小さな森', desc: '木を5本育てきる', check: (s) => s.forestCount >= 5 },
  { id: 'streak30', emoji: '👑', name: '30日連続', desc: '30日続けて勉強する', check: (s) => s.longestStreak >= 30 },
  { id: 'hours100', emoji: '🎓', name: '100時間', desc: '合計100時間勉強する', check: (s) => s.totalMinutes >= 6000 },
];

export function earnedBadgeIds({ sessions, forest, settings }) {
  const days = Object.values(totalsByDay(sessions));
  const summary = {
    totalSets: sessions.length,
    totalMinutes: sessions.reduce((sum, s) => sum + s.minutes, 0),
    bestDaySets: Math.max(0, ...days.map((d) => d.sets)),
    longestStreak: longestStreak(sessions),
    forestCount: forest.length,
    dailyGoal: settings.dailyGoal,
  };
  return BADGES.filter((b) => b.check(summary)).map((b) => b.id);
}
