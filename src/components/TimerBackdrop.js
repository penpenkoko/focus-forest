import { StyleSheet, View } from 'react-native';

// タイマー画面の背景。かざりのない無地（色はモードごとに theme.js の sky で決める）
export default function TimerBackdrop({ mode }) {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: mode.sky[1] }]} />;
}
