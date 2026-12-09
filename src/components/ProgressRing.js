import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Stop } from 'react-native-svg';

// 円形のプログレス。progress は 0〜1
// colorTo を渡すとグラデーション、ticks で目もり、knob で先端の丸を表示する
export default function ProgressRing({ size, stroke, progress, color, colorTo, trackColor, ticks = 0, knob = false, children }) {
  const p = Math.min(1, Math.max(0, progress));
  const pad = knob ? stroke * 0.6 : 0;
  const r = (size - stroke) / 2 - pad;
  const circumference = 2 * Math.PI * r;
  const center = size / 2;
  const angle = -Math.PI / 2 + p * 2 * Math.PI;
  const kx = center + r * Math.cos(angle);
  const ky = center + r * Math.sin(angle);
  const id = `ring-${String(color).replace('#', '')}`;
  const tickR1 = r - stroke / 2 - 5;
  const tickR2 = tickR1 - 5;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colorTo ?? color} />
            <Stop offset="1" stopColor={color} />
          </LinearGradient>
        </Defs>
        <Circle cx={center} cy={center} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
        {Array.from({ length: ticks }, (_, i) => {
          const a = (i / ticks) * 2 * Math.PI - Math.PI / 2;
          const big = i % (ticks / 4) === 0;
          const r2 = big ? tickR2 - 2 : tickR2;
          return (
            <Line
              key={i}
              x1={center + tickR1 * Math.cos(a)}
              y1={center + tickR1 * Math.sin(a)}
              x2={center + r2 * Math.cos(a)}
              y2={center + r2 * Math.sin(a)}
              stroke={p > 0 && i / ticks <= p ? color : trackColor}
              strokeOpacity={p > 0 && i / ticks <= p ? 0.55 : 1}
              strokeWidth={big ? 2 : 1.2}
              strokeLinecap="round"
            />
          );
        })}
        {p > 0 && (
          <Circle
            cx={center}
            cy={center}
            r={r}
            stroke={colorTo ? `url(#${id})` : color}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - p)}
            rotation={-90}
            origin={`${center}, ${center}`}
          />
        )}
        {knob && p > 0 && p < 1 && (
          <>
            <Circle cx={kx} cy={ky} r={stroke * 1.05} fill={color} opacity={0.18} />
            <Circle cx={kx} cy={ky} r={stroke * 0.72} fill="#fff" stroke={color} strokeWidth={stroke * 0.32} />
          </>
        )}
      </Svg>
      {children}
    </View>
  );
}
