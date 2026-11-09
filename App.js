import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import TreeView from './src/TreeView';
import { isTreeComplete } from './src/treeStages';
import { loadState, saveState } from './src/storage';
import { BREAK_MINUTES, WORK_MINUTES } from './src/config';

const WORK_SEC = WORK_MINUTES * 60;
const BREAK_SEC = BREAK_MINUTES * 60;

const COLORS = {
  work: '#D9534F',
  break: '#3A9D6A',
  water: '#3B82C4',
};

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function App() {
  const [loaded, setLoaded] = useState(false);

  // タイマー
  const [mode, setMode] = useState('work'); // 'work' | 'break'
  const [status, setStatus] = useState('idle'); // 'idle' | 'running' | 'paused' | 'needsWater'
  const [endAt, setEndAt] = useState(null); // 動いているときの終了予定時刻 (ms)
  const [remaining, setRemaining] = useState(WORK_SEC);

  // 木と記録
  const [water, setWater] = useState(0);
  const [forest, setForest] = useState(0); // 育てきった木の本数
  const [totalSets, setTotalSets] = useState(0);

  const treeRef = useRef(null);

  // 起動時に前回の状態を読み込む
  useEffect(() => {
    loadState().then((saved) => {
      if (saved) {
        setMode(saved.mode);
        setStatus(saved.status);
        setEndAt(saved.endAt);
        setRemaining(saved.remaining);
        setWater(saved.water);
        setForest(saved.forest);
        setTotalSets(saved.totalSets);
      }
      setLoaded(true);
    });
  }, []);

  // 状態が変わるたびに保存する
  useEffect(() => {
    if (!loaded) return;
    saveState({ mode, status, endAt, remaining, water, forest, totalSets });
  }, [loaded, mode, status, endAt, remaining, water, forest, totalSets]);

  // 終了予定時刻から残り時間を計算する（アプリを閉じていてもズレない）
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemaining(left);
      if (left > 0) return;
      setEndAt(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (mode === 'work') {
        setStatus('needsWater');
      } else {
        setMode('work');
        setStatus('idle');
        setRemaining(WORK_SEC);
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [status, endAt, mode]);

  const start = () => {
    setEndAt(Date.now() + remaining * 1000);
    setStatus('running');
  };

  const pause = () => {
    setRemaining(Math.max(0, Math.ceil((endAt - Date.now()) / 1000)));
    setEndAt(null);
    setStatus('paused');
  };

  const reset = () => {
    setEndAt(null);
    setStatus('idle');
    setRemaining(mode === 'work' ? WORK_SEC : BREAK_SEC);
  };

  // 1セット終わったら水やり → そのまま休憩を始める
  const giveWater = () => {
    treeRef.current?.playWater();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setWater((w) => w + 1);
    setTotalSets((n) => n + 1);
    setMode('break');
    setRemaining(BREAK_SEC);
    setEndAt(Date.now() + BREAK_SEC * 1000);
    setStatus('running');
  };

  const skipBreak = () => {
    setMode('work');
    setEndAt(null);
    setStatus('idle');
    setRemaining(WORK_SEC);
  };

  const plantInForest = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setForest((n) => n + 1);
    setWater(0);
  };

  // 開発中だけ表示：残り時間を 3 秒にして動作を確認する
  const debugFinish = () => {
    setEndAt(Date.now() + 3000);
    setStatus('running');
  };

  if (!loaded) return null;

  const accent = COLORS[mode];
  const treeComplete = isTreeComplete(water);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />

        <View style={styles.header}>
          <Text style={[styles.modeLabel, { color: accent }]}>
            {mode === 'work' ? '集中タイム' : '休憩タイム'}
          </Text>
          <Text style={styles.sub}>
            これまで {totalSets} セット（{totalSets * WORK_MINUTES} 分）
          </Text>
        </View>

        <TreeView ref={treeRef} water={water} />

        <Text style={[styles.timer, { color: accent }]}>{formatTime(remaining)}</Text>

        <View style={styles.buttons}>
          {status === 'needsWater' && (
            <Button label="💧 水やりする" color={COLORS.water} onPress={giveWater} />
          )}

          {status !== 'needsWater' && treeComplete && mode === 'work' && (
            <Button label="🌳 森に植えて、新しいたねをまく" color={COLORS.break} onPress={plantInForest} />
          )}

          {status === 'running' && <Button label="一時停止" color={accent} onPress={pause} />}

          {(status === 'idle' || status === 'paused') && !(treeComplete && mode === 'work') && (
            <Button
              label={status === 'paused' ? '再開' : mode === 'work' ? 'スタート' : '休憩スタート'}
              color={accent}
              onPress={start}
            />
          )}

          {status === 'paused' && <Button label="リセット" color="#9A948A" onPress={reset} outline />}

          {mode === 'break' && status !== 'needsWater' && (
            <Button label="休憩をスキップ" color="#9A948A" onPress={skipBreak} outline />
          )}

          {__DEV__ && status !== 'needsWater' && (
            <Pressable onPress={debugFinish}>
              <Text style={styles.debug}>[開発用] 3秒で終了</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.forest}>
          <Text style={styles.sub}>わたしの森（{forest} 本）</Text>
          <Text style={styles.forestTrees}>{forest > 0 ? '🌳'.repeat(forest) : 'まだ木がありません'}</Text>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Button({ label, color, onPress, outline = false }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        outline ? { borderColor: color, borderWidth: 2 } : { backgroundColor: color },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.buttonText, outline && { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F1E8',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  header: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  modeLabel: {
    fontSize: 22,
    fontWeight: '700',
  },
  sub: {
    fontSize: 13,
    color: '#7A7468',
    marginTop: 4,
  },
  timer: {
    fontSize: 72,
    fontWeight: '200',
    fontVariant: ['tabular-nums'],
    marginVertical: 16,
  },
  buttons: {
    width: '100%',
    maxWidth: 360,
    gap: 10,
  },
  button: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  debug: {
    textAlign: 'center',
    color: '#B0A99C',
    fontSize: 12,
    paddingVertical: 6,
  },
  forest: {
    marginTop: 'auto',
    marginBottom: 16,
    alignItems: 'center',
  },
  forestTrees: {
    fontSize: 24,
    marginTop: 4,
    textAlign: 'center',
  },
});
