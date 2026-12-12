import { dayKey, setsOf, todayTotals, totalsByDay } from './stats';

function pad(n) {
  return String(n).padStart(2, '0');
}

export function formatClock(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// n セットにかかる分数（セットの間の休憩もふくむ）
function minutesForSets(n, settings) {
  if (n <= 0) return 0;
  return n * settings.workMinutes + (n - 1) * settings.breakMinutes;
}

// 今日の目標：あと何セットで、今日中に間に合いそうか
export function dailyGoalStatus(sessions, settings) {
  const goal = settings.dailyGoal;
  const done = todayTotals(sessions).sets;
  const remainingSets = Math.max(0, goal - done);
  const minutesNeeded = minutesForSets(remainingSets, settings);

  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const minutesLeftToday = Math.floor((midnight - now) / 60000);
  const finishAt = new Date(now.getTime() + minutesNeeded * 60000);

  return {
    goal,
    done,
    remainingSets,
    achieved: done >= goal,
    minutesNeeded,
    finishAt,
    achievable: minutesNeeded <= minutesLeftToday,
  };
}

// 週のはじまり（月曜日）
export function startOfWeek(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

// 今週の目標：あと何セットで、1日あたり何セット必要か
export function weeklyGoalStatus(sessions, settings) {
  const goal = settings.weeklyGoal;
  const from = dayKey(startOfWeek());
  const done = sessions.reduce((n, s) => n + (s.date >= from ? setsOf(s) : 0), 0);
  const remainingSets = Math.max(0, goal - done);
  const daysLeft = 7 - ((new Date().getDay() + 6) % 7); // 今日をふくむ
  const perDay = Math.ceil(remainingSets / daysLeft);

  let pace;
  if (done >= goal) pace = 'achieved';
  else if (perDay <= settings.dailyGoal) pace = 'ok';
  else if (perDay <= settings.dailyGoal * 2) pace = 'hard';
  else pace = 'tough';

  return { goal, done, remainingSets, daysLeft, perDay, pace };
}

// 試験・目標日：残り日数と、今のペースで間に合うか
export function examStatus(exam, sessions) {
  if (!exam) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${exam.date}T00:00:00`);
  const daysLeft = Math.round((target - today) / 86400000);

  const studied = sessions
    .filter((s) => s.date >= exam.startDate)
    .reduce((sum, s) => sum + s.minutes, 0);
  const targetMinutes = exam.targetHours * 60;
  const remainingMinutes = Math.max(0, targetMinutes - studied);
  const perDayNeeded = daysLeft > 0 ? Math.ceil(remainingMinutes / daysLeft) : remainingMinutes;

  // 直近7日の1日平均でこのまま続けた場合の見込み
  const byDay = totalsByDay(sessions);
  let last7 = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last7 += byDay[dayKey(d)]?.minutes ?? 0;
  }
  const avgPerDay = last7 / 7;
  const projected = studied + avgPerDay * Math.max(0, daysLeft);

  return {
    ...exam,
    daysLeft,
    studied,
    targetMinutes,
    remainingMinutes,
    perDayNeeded,
    avgPerDay: Math.round(avgPerDay),
    onTrack: studied >= targetMinutes || projected >= targetMinutes,
    progress: Math.min(1, studied / targetMinutes),
  };
}
