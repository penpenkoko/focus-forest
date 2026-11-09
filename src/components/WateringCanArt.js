import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// じょうろのイラスト（注ぎ口が左向き）
export default function WateringCanArt({ size = 64 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* 取っ手 */}
      <Path d="M48 44 C48 16 82 16 82 44" stroke="#2F7FB8" strokeWidth="7" fill="none" strokeLinecap="round" />
      {/* 注ぎ口 */}
      <Path d="M42 60 L12 34 L7 41 L42 74 Z" fill="#4FA3D9" stroke="#2F7FB8" strokeWidth="2.5" strokeLinejoin="round" />
      {/* シャワーの先 */}
      <G rotation={-40} origin="9, 37">
        <Ellipse cx="9" cy="37" rx="5" ry="9" fill="#2F7FB8" />
        <Circle cx="7" cy="33" r="1.2" fill="#BFE3F7" />
        <Circle cx="7" cy="37" r="1.2" fill="#BFE3F7" />
        <Circle cx="7" cy="41" r="1.2" fill="#BFE3F7" />
      </G>
      {/* 本体 */}
      <Rect x="38" y="40" width="52" height="44" rx="10" fill="#4FA3D9" stroke="#2F7FB8" strokeWidth="2.5" />
      {/* ふちとツヤ */}
      <Rect x="36" y="38" width="56" height="8" rx="4" fill="#2F7FB8" />
      <Rect x="46" y="52" width="6" height="22" rx="3" fill="#FFFFFF" opacity="0.4" />
    </Svg>
  );
}
