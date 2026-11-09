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

const MESSAGES = {
  work: { title: '1セット完了！💧', body: 'おつかれさま。アプリを開いて木に水をあげよう' },
  break: { title: '休憩おわり ⏰', body: '次のセットを始めよう' },
  longBreak: { title: '長い休憩おわり ⏰', body: 'リフレッシュできた？次のセットを始めよう' },
};

// タイマーが終わる時刻に通知を予約する（前の予約は取り消す）
export async function scheduleTimerEnd(date, mode) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.scheduleNotificationAsync({
      content: { ...MESSAGES[mode], sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  } catch {
    // 通知が使えなくてもタイマーは動かす
  }
}

export async function cancelTimerEnd() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // 何もしない
  }
}
