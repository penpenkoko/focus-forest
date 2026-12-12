import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { GrowingTreeGroup } from './GrowingTreeArt';
import { MeadowMotion, SkyMotion } from './ForestMotion';

// いつも同じ配置になる「なんちゃって乱数」（0〜1）
function rand(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// 草原に木が生えている森のイラスト。forest = [{ id, type, pos? }]
// 木はタップすると揺れる。editing のときはドラッグで好きな場所に動かせる（onMove(id, { fx, fy })）
// 木が増えると森が横に広がり、左右にスクロールして見られる
export default function ForestScene({ forest, editing = false, onMove }) {
  const [viewWidth, setViewWidth] = useState(0);
  const [hintVisible, setHintVisible] = useState(true);

  // 森の横幅：画面に入りきらないほど木が多ければ、横に長くする（3列くらいに並ぶ幅）
  const width = viewWidth ? Math.max(viewWidth, Math.ceil(forest.length / 3) * 70 + 40) : 0;
  const scrollable = width > viewWidth + 4;

  const perRow = Math.max(4, Math.floor(width / 64));
  const rows = Math.max(1, Math.ceil(forest.length / perRow));
  const height = 250 + Math.max(0, rows - 2) * 36;

  // 木の位置：奥の列ほど上で小さく、手前ほど下で大きく
  const meadowTop = height * 0.5;
  const meadowBottom = height * 0.93;
  const meadowSpan = meadowBottom - meadowTop;
  // 奥行き（0: 奥 → 1: 手前）に合わせた木の大きさ
  const scaleAt = (y, i) => {
    const t = clamp((y - meadowTop - 18) / (meadowSpan - 18), 0, 1);
    return (0.42 + 0.3 * t) * (height / 250) * (0.9 + rand(i + 3) * 0.2) * 0.58;
  };
  const trees = forest.map((f, i) => {
    let x;
    let y;
    if (f.pos) {
      // 自分で動かした木は、その場所に
      x = f.pos.fx * width;
      y = meadowTop + f.pos.fy * meadowSpan;
    } else {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const t = rows === 1 ? 1 : row / (rows - 1); // 0: いちばん奥 → 1: いちばん手前
      const slot = (width - 40) / perRow;
      // 列ごとに並び順をずらし、左右にもばらつかせて自然に見せる
      const order = Array.from({ length: perRow }, (_, k) => k).sort((a, b) => rand(row * 37 + a) - rand(row * 37 + b));
      const place = order[col];
      x = 20 + slot * (place + 0.5) + (rand(i + 1) - 0.5) * slot * 0.6;
      y = meadowTop + 18 + t * (meadowSpan - 18) + (rand(i + 7) - 0.5) * 8;
    }
    return { ...f, x, y, scale: scaleAt(y, i) };
  });
  // 奥の木から先に描くと、手前の木が上に重なる
  trees.sort((a, b) => a.y - b.y);

  // 草むらと花（いつも同じ位置）
  const tufts = Array.from({ length: Math.floor(width / 18) }, (_, i) => ({
    x: rand(i + 101) * width,
    y: meadowTop + 6 + rand(i + 201) * (height - meadowTop - 10),
  }));
  const flowers = Array.from({ length: Math.floor(width / 40) }, (_, i) => ({
    x: rand(i + 301) * width,
    y: meadowTop + 14 + rand(i + 401) * (height - meadowTop - 20),
    color: ['#FFFFFF', '#FFE07A', '#F9B4C8'][i % 3],
  }));

  return (
    <View style={styles.wrap} onLayout={(e) => setViewWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 && (
      <ScrollView
        horizontal
        scrollEnabled={!editing}
        showsHorizontalScrollIndicator={scrollable}
        bounces={false}
        scrollEventThrottle={64}
        onScroll={(e) => hintVisible && e.nativeEvent.contentOffset.x > 20 && setHintVisible(false)}
      >
      <View style={{ width, height }}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#A9DBF7" />
              <Stop offset="1" stopColor="#E9F6FC" />
            </LinearGradient>
          </Defs>

          {/* 空（太陽・雲・鳥は ForestMotion で動かす） */}
          <Rect x="0" y="0" width={width} height={height} fill="url(#sky)" />
        </Svg>

        <SkyMotion width={width} height={height} />

      {width > 0 && (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <LinearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#B6DE96" />
              <Stop offset="1" stopColor="#9FD07E" />
            </LinearGradient>
            <LinearGradient id="meadow" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#93CC6E" />
              <Stop offset="1" stopColor="#6FB451" />
            </LinearGradient>
          </Defs>
          {/* 奥の丘と手前の草原 */}
          <Path d={wavePath(width, height, height * 0.4, height * 0.07, 260)} fill="url(#hillBack)" />
          <Path d={wavePath(width, height, meadowTop + 2, 11, Math.max(viewWidth, 300))} fill="url(#meadow)" />

          {tufts.map((g, i) => (
            <Path
              key={`g${i}`}
              d={`M${g.x - 4} ${g.y} L${g.x - 2} ${g.y - 7} L${g.x} ${g.y} L${g.x + 2} ${g.y - 9} L${g.x + 4} ${g.y}`}
              stroke="#5DA444"
              strokeWidth="1.6"
              fill="none"
              strokeLinejoin="round"
            />
          ))}
          {flowers.map((f, i) => (
            <G key={`f${i}`}>
              <Circle cx={f.x} cy={f.y} r="2.6" fill={f.color} />
              <Circle cx={f.x} cy={f.y} r="1" fill="#F2B233" />
            </G>
          ))}

        </Svg>
      )}

      {width > 0 &&
        trees.map((t) => (
          <ForestTree
            key={t.id}
            tree={t}
            editing={editing}
            onDrop={(x, y) => {
              const fx = clamp(x / width, 0.04, 0.96);
              const fy = clamp((y - meadowTop) / meadowSpan, 0.05, 1);
              onMove?.(t.id, { fx, fy });
            }}
          />
        ))}

      {width > 0 && !editing && (
        <MeadowMotion width={width} meadowTop={meadowTop} meadowBottom={meadowBottom} trees={trees} />
      )}

      </View>
      </ScrollView>
      )}

      {width > 0 && forest.length === 0 && (
        <View style={[styles.emptyOverlay, { top: height * 0.6 }]}>
          <Text style={styles.emptyText}>ここに あなたの森ができます 🌱</Text>
        </View>
      )}

      {scrollable && hintVisible && !editing && (
        <View pointerEvents="none" style={styles.panHint}>
          <Ionicons name="swap-horizontal" size={14} color="#fff" />
          <Text style={styles.panHintText}>左右にスワイプして森を見る</Text>
        </View>
      )}
    </View>
  );
}

// 横に長い丘の形（period ピクセルごとに、ゆるやかな山と谷をくり返す）
function wavePath(width, height, baseY, amp, period) {
  let d = `M0 ${baseY}`;
  const half = period / 2;
  for (let x = 0, i = 0; x < width; x += half, i += 1) {
    const cx = x + half / 2;
    const cy = baseY + (i % 2 === 0 ? -amp : amp * 0.6) * (0.8 + rand(i + 900) * 0.4);
    d += ` Q${cx} ${cy} ${Math.min(width, x + half)} ${baseY}`;
  }
  return `${d} L${width} ${height} L0 ${height} Z`;
}

// 森の1本の木。根もと (x, y) を基準に置く
const BOX_W = 180;
const BOX_H = 200;
const BASE = 195; // 箱の上から根もとまで
function ForestTree({ tree, editing, onDrop }) {
  const [sway] = useState(() => new Animated.Value(0));
  const [breeze] = useState(() => new Animated.Value(0)); // そよ風のゆれ（いつも動いている）
  const [hop] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.ValueXY());

  // 木ごとに少しずつ違う速さでゆらす
  useEffect(() => {
    const seed = [...String(tree.id)].reduce((a, c) => a + c.charCodeAt(0), 0);
    const period = 2600 + (seed % 7) * 220;
    const native = { useNativeDriver: true };
    const ease = Easing.inOut(Easing.sin);
    const anim = Animated.sequence([
      Animated.delay((seed % 5) * 300),
      Animated.loop(
        Animated.sequence([
          Animated.timing(breeze, { toValue: 1, duration: period / 2, easing: ease, ...native }),
          Animated.timing(breeze, { toValue: -1, duration: period, easing: ease, ...native }),
          Animated.timing(breeze, { toValue: 0, duration: period / 2, easing: ease, ...native }),
        ])
      ),
    ]);
    anim.start();
    return () => anim.stop();
  }, [breeze, tree.id]);
  const [dragging, setDragging] = useState(false);
  const latest = useRef({ tree, editing, onDrop });
  // 指で動かす処理（下の responder）から、いつも最新の値を読めるようにする
  useEffect(() => {
    latest.current = { tree, editing, onDrop };
  });

  const w = BOX_W * tree.scale;
  const h = BOX_H * tree.scale;

  const playSway = () => {
    Haptics.selectionAsync().catch(() => {});
    sway.setValue(0);
    hop.setValue(0);
    const native = { useNativeDriver: true };
    const step = (v, d) => Animated.timing(sway, { toValue: v, duration: d, easing: Easing.inOut(Easing.quad), ...native });
    Animated.parallel([
      Animated.sequence([step(1, 140), step(-0.8, 220), step(0.5, 200), step(-0.25, 180), step(0, 160)]),
      Animated.sequence([
        Animated.timing(hop, { toValue: 1, duration: 150, easing: Easing.out(Easing.quad), ...native }),
        Animated.spring(hop, { toValue: 0, friction: 4, tension: 120, ...native }),
      ]),
    ]).start();
  };

  // （latest は指を動かしたときにだけ読む。描画のときには読まない）
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => latest.current.editing,
      onPanResponderTerminationRequest: () => !latest.current.editing,
      onPanResponderGrant: () => {
        if (latest.current.editing) {
          setDragging(true);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
      },
      onPanResponderMove: (_, g) => {
        if (latest.current.editing) drag.setValue({ x: g.dx, y: g.dy });
      },
      onPanResponderRelease: (_, g) => {
        const { tree: t, editing: e, onDrop: drop } = latest.current;
        setDragging(false);
        drag.setValue({ x: 0, y: 0 });
        if (e && (Math.abs(g.dx) > 3 || Math.abs(g.dy) > 3)) drop(t.x + g.dx, t.y + g.dy);
        else playSway();
      },
      onPanResponderTerminate: () => {
        setDragging(false);
        drag.setValue({ x: 0, y: 0 });
      },
    })
  );

  return (
    <Animated.View
      {...responder.panHandlers}
      style={[
        styles.tree,
        {
          left: tree.x - w / 2,
          top: tree.y - (h * BASE) / BOX_H,
          width: w,
          height: h,
          zIndex: dragging ? 9999 : Math.round(tree.y),
          transformOrigin: 'bottom',
          transform: [
            { translateX: drag.x },
            { translateY: Animated.add(drag.y, hop.interpolate({ inputRange: [0, 1], outputRange: [0, -8] })) },
            { scale: dragging ? 1.12 : 1 },
            {
              rotate: Animated.add(sway, Animated.multiply(breeze, 0.22)).interpolate({
                inputRange: [-1.5, 1.5],
                outputRange: ['-12deg', '12deg'],
              }),
            },
          ],
        },
        editing && !dragging && styles.treeEditing,
      ]}
    >
      <Svg width={w} height={h} viewBox={`${-BOX_W / 2} ${-BASE} ${BOX_W} ${BOX_H}`}>
        <GrowingTreeGroup water={20} type={tree.type} color={tree.color} id={`ft-${tree.id}`} soil={false} />
      </Svg>
    </Animated.View>
  );
}


const styles = StyleSheet.create({
  wrap: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  tree: {
    position: 'absolute',
  },
  treeEditing: {
    opacity: 0.85,
  },
  panHint: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(27,29,26,0.55)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  panHintText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  emptyText: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    color: '#4A6B3A',
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    overflow: 'hidden',
  },
});
