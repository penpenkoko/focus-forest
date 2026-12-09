import { t } from './i18n';
import * as Notifications from 'expo-notifications';

export async function ensureNotificationPermission() {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.status === 'granted') return true;
    const result = await Notifications.requestPermissionsAsync();
    return result.status === 'granted';
  } catch {
    return false;
  }
}

// 通知の種類ごとの名前。名前を分けて、タイマーの通知を消しても毎日の通知は残るようにする
const TIMER_ID = 'timer-end';
const REMINDER_ID = 'daily-reminder';

const MESSAGES = {
  work: { get title() { return t('1セット完了！', 'Set complete!'); }, get body() { return t('おつかれさま。アプリを開いて花に水をあげよう', 'Nice work. Open the app and water your plant'); } },
  break: { get title() { return t('休憩おわり', 'Break is over'); }, get body() { return t('次のセットを始めよう', 'Start your next set'); } },
  longBreak: { get title() { return t('長い休憩おわり', 'Long break is over'); }, get body() { return t('リフレッシュできた？次のセットを始めよう', 'Feeling refreshed? Start your next set'); } },
};

// タイマーが終わる時刻に通知を予約する（前の予約は取り消す）
export async function scheduleTimerEnd(date, mode) {
  try {
    await Notifications.cancelScheduledNotificationAsync(TIMER_ID).catch(() => {});
    await Notifications.scheduleNotificationAsync({
      identifier: TIMER_ID,
      content: { ...MESSAGES[mode], sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  } catch {
    // 通知が使えなくてもタイマーは動かす
  }
}

export async function cancelTimerEnd() {
  try {
    await Notifications.cancelScheduledNotificationAsync(TIMER_ID);
  } catch {
    // 何もしない
  }
}

// これから14日分のリマインダー（1日ずつ予約するので「今日はもう勉強した」日だけ外せる）
const REMINDER_DAYS = 14;
const reminderContent = () => ({
  title: t('勉強の時間です', 'Time to study'),
  body: t('今日も1セットだけ始めてみよう。花が待っています', 'Just start one set today. Your plant is waiting'),
  sound: true,
});

// 毎日 hour:minute に「勉強しよう」と通知する。skipToday のときは今日の分を出さない
export async function scheduleDailyReminder(hour, minute, skipToday = false) {
  try {
    if (!(await ensureNotificationPermission())) return false;
    await cancelDailyReminder();
    const now = new Date();
    for (let i = 0; i < REMINDER_DAYS; i++) {
      if (i === 0 && skipToday) continue;
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute, 0);
      if (date <= now) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: `${REMINDER_ID}-${i}`,
        content: reminderContent(),
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
      });
    }
    return true;
  } catch {
    return false;
  }
}

export async function cancelDailyReminder() {
  // 前の版の「毎日くり返す」予約も消す
  const ids = [REMINDER_ID, ...Array.from({ length: REMINDER_DAYS }, (_, i) => `${REMINDER_ID}-${i}`)];
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
}
