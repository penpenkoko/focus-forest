import { forwardRef, useImperativeHandle, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { getStage } from '../lib/treeStages';
import SeedArt from './SeedArt';

// 木と地面、水やりのアニメーションを表示する
const TreeView = forwardRef(function TreeView({ water, type, scale = 1 }, ref) {
  const dropY = useRef(new Animated.Value(-60)).current;
  const dropOpacity = useRef(new Animated.Value(0)).current;
  const treeScale = useRef(new Animated.Value(1)).current;

  // 親から ref.current.playWater() で水やりアニメーションを再生できる
  useImperativeHandle(ref, () => ({
    playWater() {
      dropY.setValue(-60);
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

  const stage = getStage(water, type);
  const height = 130 * scale;

  return (
    <View style={[styles.container, { height }]}>
      <Animated.Text
        style={[styles.drop, { opacity: dropOpacity, transform: [{ translateY: dropY }] }]}
      >
        💧
      </Animated.Text>
      {stage.isSeed ? (
        <Animated.View style={{ transform: [{ scale: treeScale }], marginBottom: -6 * scale }}>
          <SeedArt size={stage.size * scale} soil={false} />
        </Animated.View>
      ) : (
        <Animated.Text
          style={{ fontSize: stage.size * scale, lineHeight: stage.size * scale * 1.15, transform: [{ scale: treeScale }] }}
        >
          {stage.emoji}
        </Animated.Text>
      )}
      <View style={[styles.ground, { width: 120 * scale }]} />
    </View>
  );
});

export default TreeView;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  drop: {
    position: 'absolute',
    top: 10,
    fontSize: 28,
  },
  ground: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#B08D65',
    marginTop: -4,
  },
});
