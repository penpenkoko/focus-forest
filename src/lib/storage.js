import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'pomodoro-tree/v2';
const OLD_KEY = 'pomodoro-tree/v1';

export async function loadState() {
  try {
    const json = await AsyncStorage.getItem(KEY);
    if (json) return JSON.parse(json);

    // 前のバージョンのデータがあれば、木の成長と森だけ引き継ぐ
    const old = await AsyncStorage.getItem(OLD_KEY);
    if (old) {
      const o = JSON.parse(old);
      return {
        tree: { water: o.water ?? 0, type: 'oak' },
        forest: Array.from({ length: o.forest ?? 0 }, (_, i) => ({
          id: `old-${i}`,
          type: 'oak',
          completedAt: Date.now(),
        })),
      };
    }
    return null;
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
