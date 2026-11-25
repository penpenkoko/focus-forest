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
  work: { title: '1セット完了！', body: 'おつかれさま。アプリを開いて木に水をあげよう' },
  break: { title: '休憩おわり', body: '次のセットを始めよう' },
  longBreak: { title: '長い休憩おわり', body: 'リフレッシュできた？次のセットを始めよう' },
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

// 毎日 hour:minute に「勉強しよう」と通知する
export async function scheduleDailyReminder(hour, minute) {
  try {
    if (!(await ensureNotificationPermission())) return false;
    await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {});
    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_ID,
      content: { title: '勉強の時間です', body: '今日も1セットだけ始めてみよう。木が待っています', sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelDailyReminder() {
  try {
    await Notifications.cancelScheduledNotificationAsync(REMINDER_ID);
  } catch {
    // 何もしない
  }
}
