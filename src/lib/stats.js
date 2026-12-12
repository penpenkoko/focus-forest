import { t } from './i18n';
// 勉強記録 (sessions) の集計
// session = { at: 終了時刻(ms), date: 'YYYY-MM-DD', minutes, subjectId }

export function dayKey(date = new Date()) {
  const d = new Date(date);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

// その記録が何セット分か。途中で終えた記録は0（時間だけ数える）、
// ストップウォッチは水やりの回数（記録の sets）、それ以外は1
export function setsOf(s) {
  if (s.kind === 'partial') return 0;
  return s.sets ?? 1;
}

// { 'YYYY-MM-DD': { sets, minutes } }
export function totalsByDay(sessions) {
  const map = {};
  for (const s of sessions) {
    const t = (map[s.date] ??= { sets: 0, minutes: 0 });
    t.sets += setsOf(s);
    t.minutes += s.minutes;
  }
  return map;
}

export function todayTotals(sessions) {
  return totalsByDay(sessions)[dayKey()] ?? { sets: 0, minutes: 0 };
}

// 連続して勉強した日数（今日まだなら昨日から数える）
export function currentStreak(sessions) {
  const byDay = totalsByDay(sessions);
  let d = new Date();
  if (!byDay[dayKey(d)]) d = addDays(d, -1);
  let streak = 0;
  while (byDay[dayKey(d)]) {
    streak += 1;
    d = addDays(d, -1);
  }
  return streak;
}

export function longestStreak(sessions) {
  const days = Object.keys(totalsByDay(sessions)).sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const key of days) {
    run = prev && dayKey(addDays(prev, 1)) === key ? run + 1 : 1;
    best = Math.max(best, run);
    prev = new Date(`${key}T00:00:00`);
  }
  return best;
}

const WEEKDAYS_JA = ['日', '月', '火', '水', '木', '金', '土'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS = new Proxy([], { get: (_, k) => (t('ja', 'en') === 'en' ? WEEKDAYS_EN : WEEKDAYS_JA)[k] });

// 直近 n 日分の [{ key, label, minutes, isToday }]
export function lastNDays(sessions, n) {
  const byDay = totalsByDay(sessions);
  const today = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = addDays(today, i - (n - 1));
    const key = dayKey(d);
    return {
      key,
      label: n <= 7 ? WEEKDAYS[d.getDay()] : String(d.getDate()),
      minutes: byDay[key]?.minutes ?? 0,
      isToday: i === n - 1,
    };
  });
}

// 科目ごとの合計分数（多い順）。sinceDays を指定するとその日数分だけ
export function minutesBySubject(sessions, subjects, sinceDays) {
  const from = sinceDays ? dayKey(addDays(new Date(), -(sinceDays - 1))) : null;
  const map = {};
  for (const s of sessions) {
    if (from && s.date < from) continue;
    map[s.subjectId] = (map[s.subjectId] ?? 0) + s.minutes;
  }
  return Object.entries(map)
    .map(([id, minutes]) => {
      const subject = subjects.find((x) => x.id === id);
      return {
        id,
        name: subject?.name ?? t('削除した科目', 'Deleted subject'),
        color: subject?.color ?? '#A39C8E',
        minutes,
      };
    })
    .sort((a, b) => b.minutes - a.minutes);
}

// 小さな枠用の短い表記（例：45分、2.5時間、14時間）
export function formatHoursShort(min) {
  const { value, unit } = hoursParts(min);
  return `${value}${unit}`;
}

// 数字と単位を分けて返す（数字を大きく、単位を小さく表示するため）
export function hoursParts(min) {
  if (min < 60) return { value: `${min}`, unit: t('分', ' min') };
  return { value: `${Math.round((min / 60) * 10) / 10}`, unit: t('時間', ' h') };
}

export function formatMinutes(min) {
  if (min < 60) return t(`${min}分`, `${min} min`);
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? t(`${h}時間${m}分`, `${h}h ${m}m`) : t(`${h}時間`, `${h}h`);
}
