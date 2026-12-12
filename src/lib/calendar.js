import { dayKey } from './stats';
import { t } from './i18n';

// その日のセット数に応じたイラスト
export function dayIllustration(sets, goal) {
  if (sets <= 0) return { emoji: '', level: 0 };
  if (sets >= goal * 2) return { emoji: '🌸', level: 4 }; // 目標の2倍！
  if (sets >= goal) return { emoji: '🌳', level: 3 }; // 目標達成
  if (sets >= Math.ceil(goal / 2)) return { emoji: '🌿', level: 2 };
  return { emoji: '🌱', level: 1 };
}

export const LEVEL_BG = ['transparent', '#F1F7EC', '#E2F0D9', '#C9E6B8', '#FBE3EA'];

export function calendarLegend(goal) {
  const rows = [
    { emoji: '🌱', at: 1, text: t('すこし勉強', 'A little study'), range: t('1セット〜', '1+ sets') },
    { emoji: '🌿', at: Math.ceil(goal / 2), text: t('もう少しで目標', 'Almost there'), range: t(`${Math.ceil(goal / 2)}セット〜`, `${Math.ceil(goal / 2)}+ sets`) },
    { emoji: '🌳', at: goal, text: t('目標達成', 'Goal reached'), range: t(`${goal}セット〜`, `${goal}+ sets`) },
    { emoji: '🌸', at: goal * 2, text: t('目標の2倍', 'Double the goal'), range: t(`${goal * 2}セット〜`, `${goal * 2}+ sets`) },
  ];
  // 目標が小さいと同じセット数の行ができるので、実際に出るほう（上の段階）だけ残す
  return rows.filter((r, i) => i === rows.length - 1 || r.at < rows[i + 1].at);
}

// 月曜はじまりのカレンダー。null は空白マス
export function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: offset }, () => null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, key: dayKey(new Date(year, month, d)) });
  }
  while (cells.length % 7) cells.push(null);
  return cells;
}

const WEEK_JA = ['月', '火', '水', '木', '金', '土', '日'];
const WEEK_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// 言語に合わせて曜日を返す（配列のように使える）
export const WEEK_LABELS = new Proxy(WEEK_JA, { get: (arr, k) => (t('ja', 'en') === 'en' ? WEEK_EN : WEEK_JA)[k] ?? arr[k] });
