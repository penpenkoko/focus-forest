import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// 森に植える木のイラスト（SVG の中で使う）。
// 原点 (0, 0) が根もと、高さはおよそ 100。x, y, scale で置く場所と大きさを決める
export default function TreeArt({ type, x, y, scale }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Ellipse cx="0" cy="0" rx="20" ry="4.5" fill="#000" opacity="0.13" />
      {TREES[type] ?? TREES.oak}
    </G>
  );
}

const trunk = (color = '#8B5E3C') => <Rect x="-4" y="-42" width="8" height="42" rx="2" fill={color} />;

const TREES = {
  // ふつうの木：丸く茂った緑
  oak: (
    <>
      {trunk()}
      <Circle cx="-17" cy="-50" r="18" fill="#3E9B4F" />
      <Circle cx="17" cy="-50" r="18" fill="#3E9B4F" />
      <Circle cx="0" cy="-66" r="26" fill="#4CAF5C" />
      <Circle cx="-9" cy="-74" r="11" fill="#6CC47A" />
      <Circle cx="12" cy="-56" r="4" fill="#6CC47A" />
    </>
  ),
  // もみの木：三角を重ねた深い緑
  pine: (
    <>
      <Rect x="-3.5" y="-20" width="7" height="20" rx="2" fill="#7A5236" />
      <Path d="M0 -60 L32 -16 L-32 -16 Z" fill="#2E8B5E" />
      <Path d="M0 -82 L27 -40 L-27 -40 Z" fill="#33996A" />
      <Path d="M0 -104 L21 -64 L-21 -64 Z" fill="#3BAA76" />
      <Path d="M0 -104 L-21 -64 L-8 -64 Z" fill="#52BE8A" opacity="0.6" />
    </>
  ),
  // さくら：ピンクの花
  sakura: (
    <>
      {trunk('#7B4B3A')}
      <Path d="M0 -36 L-14 -52" stroke="#7B4B3A" strokeWidth="4" strokeLinecap="round" />
      <Path d="M0 -40 L13 -55" stroke="#7B4B3A" strokeWidth="4" strokeLinecap="round" />
      <Circle cx="-18" cy="-54" r="17" fill="#F4A7C0" />
      <Circle cx="18" cy="-54" r="17" fill="#F4A7C0" />
      <Circle cx="0" cy="-68" r="24" fill="#F8BBD0" />
      <Circle cx="-8" cy="-76" r="9" fill="#FDE1EA" />
      <Circle cx="-20" cy="-58" r="2.2" fill="#fff" />
      <Circle cx="10" cy="-62" r="2.2" fill="#fff" />
      <Circle cx="20" cy="-48" r="2.2" fill="#fff" />
      <Circle cx="-4" cy="-52" r="2.2" fill="#fff" />
    </>
  ),
  // もみじ：赤とオレンジ
  maple: (
    <>
      {trunk('#7A4A2E')}
      <Circle cx="-17" cy="-50" r="18" fill="#D9542B" />
      <Circle cx="17" cy="-52" r="17" fill="#E8762F" />
      <Circle cx="0" cy="-67" r="25" fill="#EF8A3A" />
      <Circle cx="-8" cy="-75" r="10" fill="#F6B25A" />
      <Circle cx="10" cy="-58" r="4" fill="#C9431F" />
    </>
  ),
  // ヤシの木：曲がった幹と大きな葉
  palm: (
    <>
      <Path d="M0 0 C5 -30 -3 -62 7 -88" stroke="#A47A4E" strokeWidth="8" fill="none" strokeLinecap="round" />
      <Path d="M2 -20 L-3 -22 M3 -40 L-2 -42 M2 -60 L-3 -62" stroke="#8A6340" strokeWidth="2" />
      <Path d="M7 -88 Q32 -100 46 -80 Q28 -88 7 -88 Z" fill="#3E9B4F" />
      <Path d="M7 -88 Q-18 -100 -32 -80 Q-14 -88 7 -88 Z" fill="#3E9B4F" />
      <Path d="M7 -88 Q26 -78 30 -58 Q18 -76 7 -88 Z" fill="#4CAF5C" />
      <Path d="M7 -88 Q-12 -78 -16 -58 Q-4 -76 7 -88 Z" fill="#4CAF5C" />
      <Path d="M7 -88 Q12 -110 30 -112 Q14 -102 7 -88 Z" fill="#5BBE6B" />
      <Circle cx="4" cy="-84" r="4" fill="#7A5236" />
      <Circle cx="11" cy="-83" r="4" fill="#6B4630" />
    </>
  ),
};
