import { forwardRef, useImperativeHandle, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { getStage } from '../lib/treeStages';
import SeedArt from './SeedArt';
import WateringCanArt from './WateringCanArt';

const DROP_COUNT = 7;

// 木と地面、じょうろで水やりするアニメーションを表示する
const TreeView = forwardRef(function TreeView({ water, type, scale = 1 }, ref) {
  const can = useRef(new Animated.Value(0)).current; // 0: 見えない → 1: 定位置
  const tilt = useRef(new Animated.Value(0)).current; // 0: まっすぐ → 1: 傾ける
  const pour = useRef(new Animated.Value(0)).current; // 水滴が流れる進み具合
  const pouring = useRef(new Animated.Value(0)).current; // 水滴の表示 0/1
  const treeScale = useRef(new Animated.Value(1)).current;

  // 親から ref.current.playWater() で水やりアニメーションを再生できる
  useImperativeHandle(ref, () => ({
    playWater() {
      can.setValue(0);
      tilt.setValue(0);
      pour.setValue(0);
      pouring.setValue(0);
      const native = { useNativeDriver: true };
      Animated.sequence([
        // じょうろが現れる
        Animated.timing(can, { toValue: 1, duration: 350, easing: Easing.out(Easing.back(1.5)), ...native }),
        // 傾ける
        Animated.timing(tilt, { toValue: 1, duration: 250, easing: Easing.inOut(Easing.quad), ...native }),
        // 水を注ぐ
        Animated.timing(pouring, { toValue: 1, duration: 1, ...native }),
        Animated.timing(pour, { toValue: 1, duration: 1300, easing: Easing.linear, ...native }),
        Animated.timing(pouring, { toValue: 0, duration: 150, ...native }),
        // 戻して消える。同時に木が弾む
        Animated.parallel([
          Animated.timing(tilt, { toValue: 0, duration: 250, ...native }),
          Animated.sequence([
            Animated.delay(150),
            Animated.timing(can, { toValue: 0, duration: 300, ...native }),
          ]),
          Animated.sequence([
            Animated.timing(treeScale, { toValue: 1.2, duration: 160, ...native }),
            Animated.spring(treeScale, { toValue: 1, friction: 3, ...native }),
          ]),
        ]),
      ]).start();
    },
  }));

  const stage = getStage(water, type);
  const width = 190 * scale;
  const height = 130 * scale;
  const canSize = 64 * scale;
  const canLeft = width / 2 + 2 * scale;
  const canTop = -4 * scale;
  // 水滴が出る位置（32度傾けたときの注ぎ口の先）と、落ちる距離
  const dropX = canLeft + canSize * 0.04;
  const dropTop = canTop + canSize * 0.6;
  const fall = height * 0.5;

  const canStyle = {
    opacity: can,
    transform: [
      { translateX: can.interpolate({ inputRange: [0, 1], outputRange: [40 * scale, 0] }) },
      { translateY: can.interpolate({ inputRange: [0, 1], outputRange: [-24 * scale, 0] }) },
      { rotate: tilt.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-32deg'] }) },
    ],
  };

  return (
    <View style={[styles.container, { width, height }]}>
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

      {/* 水滴：少しずつずらして、上から下へくり返し落とす */}
      {Array.from({ length: DROP_COUNT }, (_, i) => {
        const phase = Animated.modulo(Animated.add(Animated.multiply(pour, 3), i / DROP_COUNT), 1);
        const sway = ((i % 3) - 1) * 5 * scale;
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={[
              styles.drop,
              {
                left: dropX + sway,
                top: dropTop,
                width: 6 * scale,
                height: 10 * scale,
                borderRadius: 4 * scale,
                opacity: Animated.multiply(
                  pouring,
                  phase.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] })
                ),
                transform: [
                  { translateY: phase.interpolate({ inputRange: [0, 1], outputRange: [0, fall] }) },
                  { translateX: phase.interpolate({ inputRange: [0, 1], outputRange: [0, -6 * scale] }) },
                ],
              },
            ]}
          />
        );
      })}

      <Animated.View pointerEvents="none" style={[styles.can, { left: canLeft, top: canTop }, canStyle]}>
        <WateringCanArt size={canSize} />
      </Animated.View>
    </View>
  );
});

export default TreeView;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  ground: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#B08D65',
    marginTop: -4,
  },
  drop: {
    position: 'absolute',
    backgroundColor: '#5BB0E6',
  },
  can: {
    position: 'absolute',
  },
});
