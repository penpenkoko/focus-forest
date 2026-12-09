import { Circle, Ellipse, G, Path } from 'react-native-svg';
// 「水やり20回で育ちきる」目もりで描く（実際の回数は treeStages の growth20 で直す）
const WATER_TO_COMPLETE = 20;

// 水やり6回目から：つぼみ → 咲きはじめ → 満開 になる花のイラスト（2D）。
// 座標の原点 (0, 0) が根もと。上がマイナス方向で、満開のとき高さはおよそ 150。

export const FLOWER_COLORS = {
  tulip: { petal: ['#FF9AA2', '#EE4B57', '#B8222E'] },
  sunflower: { petal: ['#FFE36E', '#FFC21A', '#E89A00'], center: ['#7A4A22', '#3E2410'] },
  rose: { petal: ['#FF8D9C', '#E0304A', '#9E1530'] },
  lavender: { petal: ['#D9CBF7', '#A68AE6', '#6D50BD'] },
  daisy: { petal: ['#FFFFFF', '#F2F2F8', '#D9D9E6'], center: ['#FFD54A', '#F0A800'] },
  cosmos: { petal: ['#FFD0E2', '#F79AC0', '#D9669A'], center: ['#F7C930', '#D99A00'] },
  gerbera: { petal: ['#FF8A8F', '#E8343B', '#B01E24'], center: ['#5B4220', '#2E1E0E'] },
  hydrangea: { petal: ['#B8CDF5', '#6F9BE8', '#4A6FC0'] },
  lily: { petal: ['#FFFFFF', '#FAF8F2', '#E3DCCB'] },
};

const LEAF = ['#8FD174', '#5BA344', '#3D7A2B'];

function rand(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function Leaf({ x, y, angle, len, width = 0.38, fill }) {
  const L = len;
  const W = L * width;
  return (
    <G transform={`translate(${x} ${y}) rotate(${angle})`}>
      <Path d={`M0 0 C${L * 0.3} ${-W} ${L * 0.75} ${-W * 0.85} ${L} 0 C${L * 0.75} ${W * 0.85} ${L * 0.3} ${W} 0 0 Z`} fill={fill} />
      <Path d={`M${L * 0.06} 0 L${L * 0.88} 0`} stroke={LEAF[2]} strokeWidth={Math.max(0.6, L * 0.04)} opacity="0.5" />
    </G>
  );
}

// 1枚の花びら（原点から上に長さ len）
function petalPath(len, width) {
  const w = len * width;
  return `M0 0 C${-w} ${-len * 0.25} ${-w} ${-len * 0.85} 0 ${-len} C${w} ${-len * 0.85} ${w} ${-len * 0.25} 0 0 Z`;
}

function Stem({ h, bend = 0, width = 3 }) {
  return (
    <Path
      d={`M0 0 C${-3 + bend} ${-h * 0.35} ${3 + bend} ${-h * 0.7} ${bend} ${-h}`}
      stroke={LEAF[1]}
      strokeWidth={width}
      fill="none"
      strokeLinecap="round"
    />
  );
}

// つぼみ（緑のがくに、花の色が少しのぞく）
function Bud({ x, y, color, size }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d={petalPath(size * 1.5, 0.5)} fill={color} />
      <Path d={`M0 0 C${-size * 0.8} ${-size * 0.3} ${-size * 0.6} ${-size} ${-size * 0.15} ${-size * 1.1} L0 ${-size * 0.4} L${size * 0.15} ${-size * 1.1} C${size * 0.6} ${-size} ${size * 0.8} ${-size * 0.3} 0 0 Z`} fill={LEAF[1]} />
    </G>
  );
}

function Tulip({ x, y, open, c }) {
  const s = 16 + open * 8;
  const a = 8 + open * 26;
  const [light, mid, dark] = c.petal;
  return (
    <G transform={`translate(${x} ${y + 4})`}>
      <Path d={petalPath(s * 1.5, 0.5)} fill={dark} transform={`rotate(${-a * 0.5})`} />
      <Path d={petalPath(s * 1.5, 0.5)} fill={dark} transform={`rotate(${a * 0.5})`} />
      <Path d={petalPath(s * 1.45, 0.48)} fill={mid} transform={`rotate(${-a})`} />
      <Path d={petalPath(s * 1.45, 0.48)} fill={mid} transform={`rotate(${a})`} />
      <Path d={petalPath(s * 1.4, 0.45)} fill={light} />
      <Ellipse cx={-s * 0.12} cy={-s * 0.8} rx={s * 0.08} ry={s * 0.35} fill="#fff" opacity="0.35" />
    </G>
  );
}

// 中心のまわりに花びらが放射状に並ぶ花（ひまわり・マーガレット）
function Radial({ x, y, open, c, n, len, width, centerR, seed = 0 }) {
  const [light, mid, dark] = c.petal;
  const L = len * (0.45 + open * 0.55);
  const petals = [];
  for (let k = 0; k < n * 2; k++) {
    const back = k >= n;
    const i = back ? k - n : k;
    const angle = (i / n) * 360 + (back ? 180 / n : 0) + seed;
    petals.push(
      <Path
        key={k}
        d={petalPath(L, width)}
        fill={back ? dark : i % 2 ? mid : light}
        transform={`rotate(${angle}) translate(0 ${-centerR * 0.6})`}
      />
    );
  }
  return (
    <G transform={`translate(${x} ${y})`}>
      {petals.slice(n)}
      {petals.slice(0, n)}
      <Circle r={centerR} fill={c.center[1]} />
      <Circle r={centerR * 0.78} fill={c.center[0]} />
      {Array.from({ length: 8 }, (_, k) => (
        <Circle
          key={`d${k}`}
          cx={Math.cos(k * 2.4) * centerR * 0.45}
          cy={Math.sin(k * 2.4) * centerR * 0.45}
          r={centerR * 0.1}
          fill={c.center[1]}
          opacity="0.6"
        />
      ))}
    </G>
  );
}

function Rose({ x, y, open, c }) {
  const s = 12 + open * 12;
  const [light, mid, dark] = c.petal;
  const outer = Array.from({ length: 6 }, (_, k) => {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    return <Circle key={k} cx={Math.cos(a) * s * 0.55} cy={Math.sin(a) * s * 0.45} r={s * 0.55} fill={k % 2 ? dark : mid} />;
  });
  return (
    <G transform={`translate(${x} ${y})`}>
      {open > 0.2 && outer}
      <Circle r={s * 0.72} fill={mid} />
      <Circle cx={-s * 0.08} cy={-s * 0.08} r={s * 0.5} fill={light} />
      <Path
        d={`M${-s * 0.35} 0 C${-s * 0.3} ${-s * 0.45} ${s * 0.35} ${-s * 0.45} ${s * 0.3} 0 C${s * 0.25} ${s * 0.3} ${-s * 0.15} ${s * 0.3} ${-s * 0.12} 0 C${-s * 0.1} ${-s * 0.2} ${s * 0.12} ${-s * 0.2} ${s * 0.1} 0`}
        stroke={dark}
        strokeWidth={Math.max(1, s * 0.07)}
        fill="none"
        strokeLinecap="round"
      />
    </G>
  );
}

// ラベンダーの穂（小さな花のつぶが縦に並ぶ）
function Spike({ x, y, open, c, len, seed }) {
  const n = Math.round(5 + open * 9);
  const [light, mid, dark] = c.petal;
  return (
    <G transform={`translate(${x} ${y})`}>
      {Array.from({ length: n }, (_, k) => {
        const t = k / Math.max(1, n - 1);
        const yy = -t * len;
        const r = 3.4 * (1 - t * 0.45) * (0.7 + open * 0.3);
        const side = k % 2 ? 1 : -1;
        return (
          <G key={k}>
            <Ellipse cx={side * r * 0.6} cy={yy} rx={r} ry={r * 1.25} fill={rand(seed + k) > 0.5 ? mid : dark} />
            <Ellipse cx={-side * r * 0.5} cy={yy - r * 0.6} rx={r * 0.8} ry={r} fill={light} />
          </G>
        );
      })}
    </G>
  );
}

// petal：花びらの色（明るい・ふつう・暗い）。図鑑の色ごとに変わる
export function FlowerBody({ type, w, petal }) {
  const base = FLOWER_COLORS[type] ?? FLOWER_COLORS.tulip;
  const c = petal ? { ...base, petal } : base;
  const g = (w - 6) / (WATER_TO_COMPLETE - 6); // 0〜1 の成長
  const open = w < 11 ? 0 : (w - 10) / (WATER_TO_COMPLETE - 10); // 0: つぼみ → 1: 満開
  const H = (type === 'sunflower' ? 70 : 58) + g * (type === 'sunflower' ? 85 : 60);

  // 葉っぱ（ひまわりは大きなハート形、チューリップは根もとから長い葉）
  let leaves;
  if (type === 'tulip') {
    leaves = [
      <Leaf key="l1" x={0} y={-2} angle={-118} len={30 + g * 26} width={0.26} fill={LEAF[1]} />,
      <Leaf key="l2" x={0} y={-2} angle={-62} len={28 + g * 24} width={0.26} fill={LEAF[0]} />,
    ];
  } else {
    const pairs = type === 'sunflower' ? 3 : 2;
    const len = type === 'sunflower' ? 20 + g * 14 : 13 + g * 8;
    const width = type === 'sunflower' ? 0.5 : type === 'lavender' ? 0.2 : 0.36;
    leaves = [];
    for (let i = 0; i < pairs; i++) {
      const y = -H * (0.18 + i * 0.22);
      leaves.push(<Leaf key={`a${i}`} x={0} y={y} angle={-160 + i * 8} len={len - i * 3} width={width} fill={LEAF[1]} />);
      leaves.push(<Leaf key={`b${i}`} x={0} y={y - 4} angle={-20 - i * 8} len={len - i * 3} width={width} fill={LEAF[0]} />);
    }
  }

  let heads;
  if (open === 0) {
    const size = 7 + g * 10;
    if (type === 'lavender') {
      heads = [-14, 0, 14].map((dx, i) => (
        <G key={i}>
          <Spike x={dx * 0.6} y={-H + Math.abs(dx) * 0.6} open={0} c={{ petal: [LEAF[0], LEAF[1], LEAF[2]] }} len={14 + g * 10} seed={i * 9} />
        </G>
      ));
    } else {
      heads = <Bud x={0} y={-H + 2} color={c.petal[1]} size={size} />;
    }
  } else if (type === 'tulip') {
    heads = <Tulip x={0} y={-H} open={open} c={c} />;
  } else if (type === 'sunflower') {
    heads = <Radial x={0} y={-H} open={open} c={c} n={14} len={22} width={0.32} centerR={11 + open * 5} />;
  } else if (type === 'rose') {
    heads = <Rose x={0} y={-H} open={open} c={c} />;
  } else if (type === 'lavender') {
    heads = [-14, 0, 14].map((dx, i) => (
      <Spike key={i} x={dx * 0.6} y={-H + Math.abs(dx) * 0.6} open={open} c={c} len={22 + open * 18} seed={i * 9} />
    ));
  } else if (type === 'cosmos') {
    heads = (
      <G>
        {open > 0.4 && <Radial x={20} y={-H * 0.78} open={open - 0.3} c={c} n={8} len={16} width={0.5} centerR={3.5} seed={20} />}
        <Radial x={0} y={-H} open={open} c={c} n={8} len={20} width={0.52} centerR={4} />
      </G>
    );
  } else if (type === 'gerbera') {
    heads = (
      <G>
        <Radial x={0} y={-H} open={open} c={c} n={20} len={20} width={0.22} centerR={7} />
        <Radial x={0} y={-H} open={open * 0.6} c={c} n={14} len={9} width={0.22} centerR={6} seed={8} />
      </G>
    );
  } else if (type === 'hydrangea') {
    const R = 14 + open * 14;
    const [light, mid, dark] = c.petal;
    heads = (
      <G transform={`translate(0 ${-H})`}>
        <Circle r={R * 0.85} fill={dark} />
        {Array.from({ length: 26 }, (_, k) => {
          const a = k * 2.39996;
          const d = Math.sqrt((k + 0.5) / 26) * R * 0.85;
          const fx = Math.cos(a) * d;
          const fy = Math.sin(a) * d * 0.85;
          const fill = rand(k + 3) > 0.5 ? light : mid;
          const s = 3.2 + open * 1.6;
          return (
            <G key={k} transform={`translate(${fx} ${fy}) rotate(${k * 37})`}>
              {[0, 90, 180, 270].map((r) => (
                <Ellipse key={r} cx="0" cy={-s * 0.7} rx={s * 0.55} ry={s * 0.75} fill={fill} transform={`rotate(${r})`} />
              ))}
              <Circle r={s * 0.25} fill={dark} />
            </G>
          );
        })}
      </G>
    );
  } else if (type === 'lily') {
    const [light, mid, dark] = c.petal;
    const L = 20 + open * 12;
    heads = (
      <G transform={`translate(0 ${-H})`}>
        {[-75, -40, -10, 15, 45, 78].map((a, i) => (
          <Path key={i} d={petalPath(L, 0.32)} fill={i % 2 ? mid : light} stroke={dark} strokeWidth="0.6" transform={`rotate(${a * (0.5 + open * 0.5)})`} />
        ))}
        {open > 0.3 &&
          [-20, -8, 4, 16].map((a, i) => (
            <G key={`s${i}`} transform={`rotate(${a})`}>
              <Path d={`M0 0 L0 ${-L * 0.8}`} stroke="#CFE3A0" strokeWidth="1" />
              <Ellipse cx="0" cy={-L * 0.8} rx="1.4" ry="2.4" fill="#B5502A" />
            </G>
          ))}
      </G>
    );
  } else {
    heads = (
      <G>
        {open > 0.5 && <Radial x={-22} y={-H * 0.68} open={open - 0.4} c={c} n={12} len={13} width={0.3} centerR={5} seed={10} />}
        <Radial x={0} y={-H} open={open} c={c} n={13} len={18} width={0.3} centerR={6 + open * 2} />
      </G>
    );
  }

  return (
    <G>
      {type === 'lavender' ? (
        <G>
          <Stem h={H - 8} bend={-8} width={2.2} />
          <Stem h={H} width={2.4} />
          <Stem h={H - 8} bend={8} width={2.2} />
        </G>
      ) : (
        <Stem h={H} width={type === 'sunflower' ? 4 + g * 2 : 3} />
      )}
      {type === 'daisy' && open > 0.5 && <Path d={`M0 ${-H * 0.4} Q-14 ${-H * 0.5} -22 ${-H * 0.68}`} stroke={LEAF[1]} strokeWidth="2.2" fill="none" />}
      {leaves}
      {heads}
    </G>
  );
}
