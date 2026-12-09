import { forwardRef, useImperativeHandle, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import GrowingTreeArt from './GrowingTreeArt';
import WateringCanArt from './WateringCanArt';
import { t } from '../lib/i18n';

const DROP_COUNT = 7;

// 木と地面、じょうろで水やりするアニメーションを表示する。
// 木をタップすると、ゆらゆら揺れてぴょんと弾む
const TreeView = forwardRef(function TreeView({ water, type, color, scale = 1 }, ref) {
  const can = useRef(new Animated.Value(0)).current; // 0: 見えない → 1: 定位置
  const tilt = useRef(new Animated.Value(0)).current; // 0: まっすぐ → 1: 傾ける
  const pour = useRef(new Animated.Value(0)).current; // 水滴が流れる進み具合
  const pouring = useRef(new Animated.Value(0)).current; // 水滴の表示 0/1
  const treeScale = useRef(new Animated.Value(1)).current;
  const sway = useRef(new Animated.Value(0)).current; // -1〜1 で左右に揺れる
  const hop = useRef(new Animated.Value(0)).current; // 上に弾む
  const grow = useRef(new Animated.Value(0)).current; // 「+1 成長！」の表示

  const playSway = () => {
    Haptics.selectionAsync().catch(() => {});
    sway.stopAnimation();
    hop.stopAnimation();
    sway.setValue(0);
    hop.setValue(0);
    const native = { useNativeDriver: true };
    Animated.parallel([
      Animated.sequence([
        Animated.timing(sway, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), ...native }),
        Animated.timing(sway, { toValue: -0.8, duration: 220, easing: Easing.inOut(Easing.quad), ...native }),
        Animated.timing(sway, { toValue: 0.5, duration: 200, easing: Easing.inOut(Easing.quad), ...native }),
        Animated.timing(sway, { toValue: -0.25, duration: 180, easing: Easing.inOut(Easing.quad), ...native }),
        Animated.timing(sway, { toValue: 0, duration: 160, easing: Easing.out(Easing.quad), ...native }),
      ]),
      Animated.sequence([
        Animated.timing(hop, { toValue: 1, duration: 160, easing: Easing.out(Easing.quad), ...native }),
        Animated.spring(hop, { toValue: 0, friction: 4, tension: 120, ...native }),
      ]),
    ]).start();
  };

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
          // 「+1 成長！」がふわっと浮かんで消える
          Animated.sequence([
            Animated.timing(grow, { toValue: 0, duration: 1, ...native }),
            Animated.timing(grow, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), ...native }),
          ]),
        ]),
      ]).start();
    },
  }));

  const width = 190 * scale;
  const height = 150 * scale;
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
      {/* 水やりの回数に合わせて少しずつ育つイラスト */}
      <Pressable onPress={playSway} hitSlop={8}>
        <Animated.View
          style={{
            transformOrigin: 'bottom',
            transform: [
              { translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [0, -10 * scale] }) },
              { scale: treeScale },
              { rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] }) },
            ],
          }}
        >
          <GrowingTreeArt water={water} type={type} color={color} width={150 * scale} height={height} />
        </Animated.View>
      </Pressable>

      <Animated.Text
        pointerEvents="none"
        style={[
          styles.grow,
          {
            fontSize: Math.max(13, 16 * scale),
            top: height * 0.1,
            opacity: grow.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [0, 1, 1, 0] }),
            transform: [{ translateY: grow.interpolate({ inputRange: [0, 1], outputRange: [10, -24 * scale] }) }],
          },
        ]}
      >
        {t('🌱 +1 成長！', '🌱 +1 growth!')}
      </Animated.Text>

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
  drop: {
    position: 'absolute',
    backgroundColor: '#5BB0E6',
  },
  can: {
    position: 'absolute',
  },
  grow: {
    position: 'absolute',
    alignSelf: 'center',
    fontWeight: '800',
    color: '#2F8A4F',
    textShadowColor: 'rgba(255,255,255,0.9)',
    textShadowRadius: 4,
  },
});
