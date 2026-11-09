import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { GrowingTreeGroup } from './GrowingTreeArt';

// いつも同じ配置になる「なんちゃって乱数」（0〜1）
function rand(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

// 草原に木が生えている森のイラスト。forest = [{ id, type }]
export default function ForestScene({ forest }) {
  const [width, setWidth] = useState(0);

  const perRow = Math.max(4, Math.floor(width / 64));
  const rows = Math.max(1, Math.ceil(forest.length / perRow));
  const height = 250 + Math.max(0, rows - 2) * 36;

  // 木の位置：奥の列ほど上で小さく、手前ほど下で大きく
  const meadowTop = height * 0.5;
  const meadowBottom = height * 0.93;
  const trees = forest.map((f, i) => {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const t = rows === 1 ? 1 : row / (rows - 1); // 0: いちばん奥 → 1: いちばん手前
    const slot = (width - 40) / perRow;
    // 列ごとに並び順をずらし、左右にもばらつかせて自然に見せる
    const order = Array.from({ length: perRow }, (_, k) => k).sort((a, b) => rand(row * 37 + a) - rand(row * 37 + b));
    const place = order[col];
    const x = 20 + slot * (place + 0.5) + (rand(i + 1) - 0.5) * slot * 0.6;
    const y = meadowTop + 18 + t * (meadowBottom - meadowTop - 18) + (rand(i + 7) - 0.5) * 8;
    const scale = (0.42 + 0.3 * t) * (height / 250) * (0.9 + rand(i + 3) * 0.2);
    return { ...f, x, y, scale };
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
    <View style={styles.wrap} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#A9DBF7" />
              <Stop offset="1" stopColor="#E9F6FC" />
            </LinearGradient>
            <LinearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#B6DE96" />
              <Stop offset="1" stopColor="#9FD07E" />
            </LinearGradient>
            <LinearGradient id="meadow" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#93CC6E" />
              <Stop offset="1" stopColor="#6FB451" />
            </LinearGradient>
          </Defs>

          {/* 空・太陽・雲 */}
          <Rect x="0" y="0" width={width} height={height} fill="url(#sky)" />
          <Circle cx={width * 0.84} cy={height * 0.17} r="30" fill="#FFE68A" opacity="0.35" />
          <Circle cx={width * 0.84} cy={height * 0.17} r="19" fill="#FFD65A" />
          <Cloud x={width * 0.18} y={height * 0.15} s={1} />
          <Cloud x={width * 0.55} y={height * 0.09} s={0.75} />

          {/* 奥の丘と手前の草原 */}
          <Path
            d={`M0 ${height * 0.42} Q${width * 0.25} ${height * 0.3} ${width * 0.55} ${height * 0.4} T${width} ${height * 0.36} L${width} ${height} L0 ${height} Z`}
            fill="url(#hillBack)"
          />
          <Path
            d={`M0 ${meadowTop + 4} Q${width * 0.5} ${meadowTop - 18} ${width} ${meadowTop + 6} L${width} ${height} L0 ${height} Z`}
            fill="url(#meadow)"
          />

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

          {trees.map((t) => (
            // 育ちきった木（水やり20回）のイラストを、草原の上に植える
            <GrowingTreeGroup key={t.id} water={20} type={t.type} x={t.x} y={t.y} scale={t.scale * 0.58} soil={false} />
          ))}
        </Svg>
      )}

      {width > 0 && forest.length === 0 && (
        <View style={[styles.emptyOverlay, { top: height * 0.6 }]}>
          <Text style={styles.emptyText}>ここに あなたの森ができます 🌱</Text>
        </View>
      )}
    </View>
  );
}

function Cloud({ x, y, s }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`} opacity="0.95">
      <Circle cx="-16" cy="4" r="11" fill="#fff" />
      <Circle cx="0" cy="-2" r="15" fill="#fff" />
      <Circle cx="17" cy="4" r="10" fill="#fff" />
      <Rect x="-27" y="4" width="54" height="11" rx="5.5" fill="#fff" />
    </G>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 20,
    overflow: 'hidden',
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
