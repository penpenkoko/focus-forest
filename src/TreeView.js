import { forwardRef, useImperativeHandle, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { getStage, isTreeComplete, waterUntilNextStage } from './treeStages';
import { WATER_TO_COMPLETE } from './config';

// 木と地面、水やりのアニメーションを表示する
const TreeView = forwardRef(function TreeView({ water }, ref) {
  const dropY = useRef(new Animated.Value(-80)).current;
  const dropOpacity = useRef(new Animated.Value(0)).current;
  const treeScale = useRef(new Animated.Value(1)).current;

  // 親から ref.current.playWater() で水やりアニメーションを再生できる
  useImperativeHandle(ref, () => ({
    playWater() {
      dropY.setValue(-80);
      dropOpacity.setValue(1);
      Animated.sequence([
        Animated.timing(dropY, { toValue: 0, duration: 600, useNativeDriver: true }),
        Animated.timing(dropOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
      ]).start();
      Animated.sequence([
        Animated.delay(600),
        Animated.timing(treeScale, { toValue: 1.2, duration: 150, useNativeDriver: true }),
        Animated.spring(treeScale, { toValue: 1, friction: 3, useNativeDriver: true }),
      ]).start();
    },
  }));

  const stage = getStage(water);
  const untilNext = waterUntilNextStage(water);

  return (
    <View style={styles.container}>
      <View style={styles.sky}>
        <Animated.Text
          style={[styles.drop, { opacity: dropOpacity, transform: [{ translateY: dropY }] }]}
        >
          💧
        </Animated.Text>
        <Animated.Text style={{ fontSize: stage.size, transform: [{ scale: treeScale }] }}>
          {stage.emoji}
        </Animated.Text>
      </View>
      <View style={styles.ground} />
      <Text style={styles.stageName}>{stage.name}</Text>
      <Text style={styles.hint}>
        {isTreeComplete(water)
          ? '育ちきりました！森に植えよう'
          : `水やり ${water} / ${WATER_TO_COMPLETE}　・　次の成長まであと ${untilNext} 回`}
      </Text>
    </View>
  );
});

export default TreeView;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  sky: {
    height: 190,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  drop: {
    position: 'absolute',
    top: 40,
    fontSize: 32,
  },
  ground: {
    width: 220,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#8B6B4A',
    marginTop: -6,
  },
  stageName: {
    marginTop: 12,
    fontSize: 20,
    fontWeight: '700',
    color: '#3D3A33',
  },
  hint: {
    marginTop: 4,
    fontSize: 13,
    color: '#7A7468',
  },
});
