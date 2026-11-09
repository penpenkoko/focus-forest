import Svg, { Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

// 種のイラスト（土の上にしずく形の種）
export default function SeedArt({ size = 56, soil = true }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="seedBody" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#C8925A" />
          <Stop offset="1" stopColor="#7E4F26" />
        </LinearGradient>
      </Defs>
      {soil && (
        <>
          <Ellipse cx="50" cy="86" rx="42" ry="10" fill="#A9825A" />
          <Ellipse cx="50" cy="84" rx="34" ry="6" fill="#BF9A6F" />
        </>
      )}
      <G rotation={-18} origin="50, 55">
        {/* 種の本体 */}
        <Path
          d="M50 16 C67 30 73 52 66 68 C60 81 40 81 34 68 C27 52 33 30 50 16 Z"
          fill="url(#seedBody)"
          stroke="#6B4220"
          strokeWidth="2"
        />
        {/* まんなかの筋 */}
        <Path d="M50 24 C46 40 46 58 50 74" stroke="#6B4220" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        {/* 光っているところ */}
        <Ellipse cx="41" cy="40" rx="4" ry="9" fill="#FFFFFF" opacity="0.35" />
      </G>
    </Svg>
  );
}
