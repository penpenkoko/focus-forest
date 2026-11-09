import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'pomodoro-tree/v1';

export async function loadState() {
  try {
    const json = await AsyncStorage.getItem(KEY);
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

export async function saveState(state) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // 保存に失敗してもアプリは動かし続ける
  }
}
