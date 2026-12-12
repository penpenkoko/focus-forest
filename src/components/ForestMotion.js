import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// 森の背景で、いつも少しずつ動いているもの（雲・太陽・鳥・ちょうちょ・舞い落ちる葉っぱ）。
// どれもタップの邪魔にならないよう pointerEvents="none"。
// すべて useNativeDriver で動かすので、動きが多くても重くなりにくい。

const native = { useNativeDriver: true };

// 0 → 1 を duration ミリ秒でくり返す値（delay 後にスタート）
function useLoop(duration, { delay = 0, easing = Easing.linear, reverse = false } = {}) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const step = reverse
      ? Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: duration / 2, easing, ...native }),
          Animated.timing(v, { toValue: 0, duration: duration / 2, easing, ...native }),
        ])
      : Animated.timing(v, { toValue: 1, duration, easing, ...native });
    const anim = Animated.sequence([Animated.delay(delay), Animated.loop(step, { resetBeforeIteration: !reverse })]);
    anim.start();
    return () => anim.stop();
  }, [v, duration, delay, easing, reverse]);
  return v;
}

function Cloud({ s = 1 }) {
  return (
    <Svg width={60 * s} height={32 * s} viewBox="-30 -18 60 32">
      <G opacity={0.95}>
        <Circle cx="-16" cy="4" r="11" fill="#fff" />
        <Circle cx="0" cy="-2" r="15" fill="#fff" />
        <Circle cx="17" cy="4" r="10" fill="#fff" />
        <Rect x="-27" y="4" width="54" height="11" rx="5.5" fill="#fff" />
      </G>
    </Svg>
  );
}

// 左から右へゆっくり流れる雲
function DriftingCloud({ width, top, s, duration, delay, start }) {
  const t = useLoop(duration, { delay });
  const cw = 60 * s;
  // start（0〜1）の位置から流れはじめ、右端を出たら左端から戻ってくる
  const translateX = Animated.modulo(Animated.add(t, start), 1).interpolate({
    inputRange: [0, 1],
    outputRange: [-cw, width],
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.abs, { top, transform: [{ translateX }] }]}>
      <Cloud s={s} />
    </Animated.View>
  );
}

// ふわっと光る太陽
function Sun({ x, y }) {
  const t = useLoop(4000, { reverse: true, easing: Easing.inOut(Easing.sin) });
  const glow = t.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.25] });
  const glowOpacity = t.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.2] });
  return (
    <View pointerEvents="none" style={[styles.abs, { left: x - 32, top: y - 32, width: 64, height: 64 }]}>
      <Animated.View style={[styles.sunGlow, { opacity: glowOpacity, transform: [{ scale: glow }] }]} />
      <View style={styles.sunCore} />
    </View>
  );
}

// 空を横切る鳥（羽ばたく）
function Bird({ width, top, duration, delay, s = 1 }) {
  const t = useLoop(duration, { delay });
  const flap = useLoop(500, { reverse: true, easing: Easing.inOut(Easing.quad) });
  const translateX = t.interpolate({ inputRange: [0, 1], outputRange: [-30, width + 30] });
  // 少し上下に波打ちながら飛ぶ
  const translateY = t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, -8, 0, -6, 0] });
  // 横切っている間だけ見せる（次に出てくるまでは画面の外）
  const scaleY = flap.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] });
  return (
    <Animated.View pointerEvents="none" style={[styles.abs, { top, transform: [{ translateX }, { translateY }] }]}>
      <Animated.View style={{ transform: [{ scaleY }] }}>
        <Svg width={18 * s} height={8 * s} viewBox="0 0 18 8">
          <Path d="M1 7 Q5 0 9 5 Q13 0 17 7" stroke="#3E4A55" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

// 草原の上をひらひら飛ぶちょうちょ
function Butterfly({ area, color, duration, delay, seed }) {
  const t = useLoop(duration, { delay });
  const flap = useLoop(260, { reverse: true });
  const { left, top, w, h } = area;
  // 8の字に近い道すじ
  const xs = [0.1, 0.35, 0.6, 0.85, 0.6, 0.35, 0.1].map((p) => left + ((p + seed * 0.1) % 1) * w);
  const ys = [0.6, 0.2, 0.5, 0.15, 0.7, 0.35, 0.6].map((p) => top + p * h);
  const input = xs.map((_, i) => i / (xs.length - 1));
  const translateX = t.interpolate({ inputRange: input, outputRange: xs });
  const translateY = t.interpolate({ inputRange: input, outputRange: ys });
  const wing = flap.interpolate({ inputRange: [0, 1], outputRange: [1, 0.2] });
  return (
    <Animated.View pointerEvents="none" style={[styles.abs, { left: 0, top: 0, transform: [{ translateX }, { translateY }] }]}>
      <Svg width={14} height={12} viewBox="-7 -6 14 12">
        <Ellipse cx="0" cy="0" rx="0.9" ry="4" fill="#4A3A2A" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scaleX: wing }] }]}>
        <Svg width={14} height={12} viewBox="-7 -6 14 12">
          <Ellipse cx="-3.4" cy="-1.6" rx="3.2" ry="3" fill={color} />
          <Ellipse cx="3.4" cy="-1.6" rx="3.2" ry="3" fill={color} />
          <Ellipse cx="-2.6" cy="2.4" rx="2.2" ry="2" fill={color} opacity="0.85" />
          <Ellipse cx="2.6" cy="2.4" rx="2.2" ry="2" fill={color} opacity="0.85" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

// 上からひらひら舞い落ちる葉っぱ・花びら
function FallingLeaf({ x, fromY, toY, color, duration, delay }) {
  const t = useLoop(duration, { delay, easing: Easing.inOut(Easing.sin) });
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [fromY, toY] });
  const translateX = t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [x, x + 10, x - 4, x + 12, x + 4] });
  const rotate = t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '320deg'] });
  const opacity = t.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.abs, { left: 0, top: 0, opacity, transform: [{ translateX }, { translateY }, { rotate }] }]}
    >
      <Svg width={9} height={6} viewBox="0 0 12 8">
        <Path d="M0 4 C3 0 9 0 12 4 C9 8 3 8 0 4 Z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

const LEAF_COLORS = { oak: '#5FA84A', sakura: '#F5A3C0', maple: '#F07A2E', pine: '#3D8A5A', palm: '#6DB24A' };

// 背景（空）で動くもの。木より奥に描く
export function SkyMotion({ width, height }) {
  if (!width) return null;
  return (
    <>
      <Sun x={width * 0.84} y={height * 0.17} />
      <DriftingCloud width={width} top={height * 0.08} s={1} duration={60000} delay={0} start={0.15} />
      <DriftingCloud width={width} top={height * 0.03} s={0.75} duration={85000} delay={0} start={0.6} />
      <DriftingCloud width={width} top={height * 0.2} s={0.55} duration={110000} delay={0} start={0.85} />
      <Bird width={width} top={height * 0.14} duration={14000} delay={2000} />
      <Bird width={width} top={height * 0.19} duration={14000} delay={2600} s={0.8} />
    </>
  );
}

// 木より手前で動くもの（ちょうちょ・舞い落ちる葉）
export function MeadowMotion({ width, meadowTop, meadowBottom, trees }) {
  if (!width) return null;
  const area = { left: 8, top: meadowTop - 30, w: width - 30, h: meadowBottom - meadowTop };
  // 落ち葉は手前の木から何本か選ぶ
  const sources = trees.slice(-4);
  return (
    <>
      <Butterfly area={area} color="#FFD25A" duration={16000} delay={0} seed={0} />
      <Butterfly area={area} color="#F9B4C8" duration={21000} delay={3000} seed={4} />
      {sources.map((t, i) => (
        <FallingLeaf
          key={t.id}
          x={t.x - 4}
          fromY={t.y - 150 * t.scale}
          toY={t.y + 6}
          color={LEAF_COLORS[t.type] ?? LEAF_COLORS.oak}
          duration={5200 + i * 900}
          delay={i * 1700}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute', left: 0 },
  sunGlow: {
    position: 'absolute',
    left: 2,
    top: 2,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFE68A',
  },
  sunCore: {
    position: 'absolute',
    left: 13,
    top: 13,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFD65A',
  },
});
