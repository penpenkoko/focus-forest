import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { growth20 } from '../lib/treeStages';
import { getColor, shades } from '../lib/collection';
import { FlowerBody, FLOWER_COLORS } from './FlowerArt';

// このファイルの絵は「水やり20回で育ちきる」目もりで描く（実際の回数は growth20 で直す）
const WATER_TO_COMPLETE = 20;

// 水やりの回数 (0〜20) で少しずつ育つ木のイラスト。
// 座標の原点 (0, 0) が根もと。上がマイナス方向で、育ちきると高さはおよそ 180。

// いつも同じ形になる「なんちゃって乱数」（0〜1）
function rand(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

// 葉の色（明るい・ふつう・暗い）
const PALETTES = {
  oak: ['#8FD174', '#4E9A3F', '#2C6528'],
  sakura: ['#FFE0EA', '#F5A3C0', '#D46F92'],
  maple: ['#FFC870', '#F07A2E', '#B53E1A'],
  pine: ['#6DBA82', '#2F7A4D', '#1B4D33'],
  palm: ['#9AD468', '#4F9A3A', '#2C6524'],
};

// 若い芽の色（どの木も同じ）
const SPROUT = ['#A8DE7A', '#62A944', '#3D7A2B'];

function Gradients({ id, type, pal }) {
  const [light, mid, dark] = pal ?? PALETTES[type] ?? PALETTES.oak;
  return (
    <Defs>
      <RadialGradient id={`${id}-leaf`} cx="40%" cy="25%" r="80%">
        <Stop offset="0" stopColor={light} />
        <Stop offset="0.45" stopColor={mid} />
        <Stop offset="1" stopColor={dark} />
      </RadialGradient>
      {/* 茂みの下側（日かげ）用 */}
      <LinearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={mid} />
        <Stop offset="1" stopColor={dark} />
      </LinearGradient>
      <RadialGradient id={`${id}-sprout`} cx="30%" cy="30%" r="80%">
        <Stop offset="0" stopColor={SPROUT[0]} />
        <Stop offset="0.6" stopColor={SPROUT[1]} />
        <Stop offset="1" stopColor={SPROUT[2]} />
      </RadialGradient>
      <LinearGradient id={`${id}-bark`} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#5A3A1E" />
        <Stop offset="0.45" stopColor="#8F6440" />
        <Stop offset="1" stopColor="#4E3219" />
      </LinearGradient>
      <LinearGradient id={`${id}-stem`} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#4F8F33" />
        <Stop offset="1" stopColor="#7CC155" />
      </LinearGradient>
      <LinearGradient id={`${id}-tier`} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor={light} />
        <Stop offset="0.5" stopColor={mid} />
        <Stop offset="1" stopColor={dark} />
      </LinearGradient>
      <RadialGradient id={`${id}-soil`} cx="50%" cy="30%" r="70%">
        <Stop offset="0" stopColor="#A57B52" />
        <Stop offset="1" stopColor="#6E4B2C" />
      </RadialGradient>
      <RadialGradient id={`${id}-seed`} cx="35%" cy="30%" r="80%">
        <Stop offset="0" stopColor="#D49A62" />
        <Stop offset="1" stopColor="#7A4B22" />
      </RadialGradient>
      <RadialGradient id={`${id}-nut`} cx="35%" cy="30%" r="75%">
        <Stop offset="0" stopColor="#A9794A" />
        <Stop offset="1" stopColor="#5A3A1E" />
      </RadialGradient>
    </Defs>
  );
}

// 葉っぱ1枚（原点から angle の向きに長さ len）
function Leaf({ x, y, angle, len, fill, rib = '#3D7A2B' }) {
  const L = len;
  return (
    <G transform={`translate(${x} ${y}) rotate(${angle})`}>
      <Path
        d={`M0 0 C${L * 0.3} ${-L * 0.4} ${L * 0.75} ${-L * 0.34} ${L} 0 C${L * 0.75} ${L * 0.34} ${L * 0.3} ${L * 0.4} 0 0 Z`}
        fill={fill}
      />
      <Path d={`M${L * 0.06} 0 L${L * 0.88} 0`} stroke={rib} strokeWidth={Math.max(0.6, L * 0.05)} opacity="0.55" />
    </G>
  );
}

function Soil({ id, w }) {
  const rx = 24 + Math.min(w, 12) * 2.2;
  return (
    <G>
      <Ellipse cx="0" cy="2" rx={rx} ry={rx * 0.22} fill={`url(#${id}-soil)`} />
      <Ellipse cx={-rx * 0.4} cy="0" rx="2.2" ry="1.4" fill="#C7A27A" opacity="0.8" />
      <Ellipse cx={rx * 0.5} cy="3" rx="1.8" ry="1.2" fill="#C7A27A" opacity="0.8" />
      {w >= 6 &&
        [-0.7, -0.35, 0.4, 0.75].map((p, i) => (
          <Path
            key={i}
            d={`M${rx * p - 3} 1 L${rx * p - 1.5} -5 L${rx * p} 1 L${rx * p + 1.5} -7 L${rx * p + 3} 1`}
            stroke="#5E9E3A"
            strokeWidth="1.3"
            fill="none"
          />
        ))}
    </G>
  );
}

// 種（0回）
function Seed({ id }) {
  return (
    <G transform="translate(0 -4) rotate(-18)">
      <Path
        d="M0 -14 C8 -8 11 2 8 9 C5 14 -5 14 -8 9 C-11 2 -8 -8 0 -14 Z"
        fill={`url(#${id}-seed)`}
        stroke="#6B4220"
        strokeWidth="1"
      />
      <Path d="M0 -10 C-2 -3 -2 5 0 11" stroke="#6B4220" strokeWidth="1.2" fill="none" />
      <Ellipse cx="-3.5" cy="-5" rx="1.6" ry="3.5" fill="#fff" opacity="0.35" />
    </G>
  );
}

// 芽〜苗（1〜5回）：茎が伸びて葉が増える
function Sprout({ id, w }) {
  const h = 14 + (w - 1) * 13;
  const fill = `url(#${id}-sprout)`;
  const leaves = [];
  if (w <= 2) {
    // 双葉
    const len = 11 + w * 3;
    leaves.push(<Leaf key="c1" x={0} y={-h} angle={-155} len={len} fill={fill} />);
    leaves.push(<Leaf key="c2" x={0} y={-h} angle={-25} len={len} fill={fill} />);
  } else {
    // 下に小さな双葉、上に向かって本葉が増える
    leaves.push(<Leaf key="c1" x={0} y={-h * 0.3} angle={-165} len={9} fill={fill} />);
    leaves.push(<Leaf key="c2" x={0} y={-h * 0.3} angle={-15} len={9} fill={fill} />);
    for (let i = 0; i < w - 2; i++) {
      const y = -h * (0.5 + i * 0.16);
      const side = i % 2 ? 1 : -1;
      const len = 13 + w * 1.6 - i;
      leaves.push(<Leaf key={`t${i}`} x={0} y={y} angle={side > 0 ? -30 : -150} len={len} fill={fill} />);
    }
    leaves.push(<Leaf key="top1" x={0} y={-h} angle={-115} len={8 + w} fill={fill} />);
    leaves.push(<Leaf key="top2" x={0} y={-h} angle={-65} len={8 + w} fill={fill} />);
  }
  return (
    <G>
      {w === 1 && (
        // 割れた種のから
        <G>
          <Path d="M-9 -2 C-8 -7 -3 -8 -1 -5 Z" fill={`url(#${id}-seed)`} />
          <Path d="M9 -2 C8 -7 3 -8 1 -5 Z" fill={`url(#${id}-seed)`} />
        </G>
      )}
      <Path
        d={`M0 0 C-3 ${-h * 0.35} 3 ${-h * 0.7} 0 ${-h}`}
        stroke={`url(#${id}-stem)`}
        strokeWidth={2 + w * 0.5}
        fill="none"
        strokeLinecap="round"
      />
      {leaves}
    </G>
  );
}

// 広葉樹（ふつうの木・さくら・もみじ）：幹が太くなり、茂みが広がる
function Broadleaf({ id, type, w, pal }) {
  const g = (w - 6) / (WATER_TO_COMPLETE - 6);
  // 6回目はまだ細い若木。そこから少しずつ太く・大きくなる
  const H = 46 + g * 44;
  const R = 17 + g * 43;
  const wb = 4 + g * 14;
  const wt = 2.5 + g * 5;
  const cy = -H - R * 0.45;
  const [light, mid, dark] = pal ?? PALETTES[type];
  const leaf = `url(#${id}-leaf)`;
  const bark = `url(#${id}-bark)`;

  const branchCount = 2 + Math.floor(g * 3);
  const branches = Array.from({ length: branchCount }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const y0 = -H * (0.55 + 0.1 * i);
    return (
      <Path
        key={i}
        d={`M0 ${y0} Q${side * R * 0.25} ${y0 - R * 0.15} ${side * R * 0.55} ${y0 - R * 0.4}`}
        stroke={bark}
        strokeWidth={Math.max(1.5, wt * 0.75 - i * 0.3)}
        strokeLinecap="round"
        fill="none"
      />
    );
  });

  // 葉のかたまり：内側の大きめのかたまり＋ふちの小さなかたまり（デコボコの輪郭）
  const n = 9 + Math.floor(g * 12);
  const clusters = Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 + rand(k + 1) * 0.6;
    const dist = R * (0.3 + rand(k + 11) * 0.38);
    return {
      x: Math.cos(a) * dist * 1.15,
      y: cy + Math.sin(a) * dist * 0.8,
      r: R * (0.3 + rand(k + 21) * 0.16),
    };
  });
  const edge = 12 + Math.floor(g * 10);
  for (let k = 0; k < edge; k++) {
    const a = (k / edge) * Math.PI * 2 + rand(k + 81) * 0.3;
    clusters.push({
      x: Math.cos(a) * R * 0.95,
      y: cy + Math.sin(a) * R * 0.72,
      r: R * (0.16 + rand(k + 91) * 0.08),
    });
  }
  clusters.push({ x: 0, y: cy - R * 0.12, r: R * 0.5 });
  // 下の茂みから描いて、上の茂みを重ねる（上から光が当たって見える）
  clusters.sort((a, b) => b.y - a.y);

  // 葉っぱの質感：茂みの上に小さな葉を散らす（上の方ほど明るい）
  const specks = Array.from({ length: 16 + Math.floor(g * 34) }, (_, k) => {
    const a = rand(k + 31) * Math.PI * 2;
    const d = Math.sqrt(rand(k + 41)) * R * 0.92;
    const y = cy + Math.sin(a) * d * 0.78;
    return {
      x: Math.cos(a) * d * 1.1,
      y,
      len: 3 + rand(k + 51) * 2.5 + g * 1.5,
      angle: rand(k + 57) * 360,
      upper: y < cy,
    };
  });

  // さくらの花・もみじの赤い葉
  const accents =
    type === 'sakura' || type === 'maple'
      ? Array.from({ length: 10 + Math.floor(g * 26) }, (_, k) => {
          const a = rand(k + 61) * Math.PI * 2;
          const d = Math.sqrt(rand(k + 71)) * R;
          return { x: Math.cos(a) * d * 1.1, y: cy + Math.sin(a) * d * 0.82 };
        })
      : [];

  // 育ちきったら、花びら・葉が舞う
  const falling =
    w >= WATER_TO_COMPLETE && (type === 'sakura' || type === 'maple')
      ? [
          { x: -R * 1.1, y: cy + R * 0.9, a: 20 },
          { x: R * 1.0, y: cy + R * 1.2, a: -30 },
          { x: -R * 0.5, y: -10, a: 60 },
          { x: R * 0.6, y: -18, a: 10 },
        ]
      : [];

  return (
    <G>
      <Ellipse cx="0" cy="1" rx={R * 0.85} ry="4" fill="#000" opacity="0.12" />
      {/* 幹 */}
      <Path
        d={`M${-wb / 2 - 3} 0 Q${-wb / 2} -2 ${-wb / 2} -6 C${-wb / 2} ${-H * 0.4} ${-wt / 2} ${-H * 0.7} ${-wt / 2} ${-H} L${wt / 2} ${-H} C${wt / 2} ${-H * 0.7} ${wb / 2} ${-H * 0.4} ${wb / 2} -6 Q${wb / 2} -2 ${wb / 2 + 3} 0 Z`}
        fill={bark}
      />
      <Path
        d={`M${-wb * 0.15} -4 C${-wb * 0.2} ${-H * 0.3} ${-wt * 0.1} ${-H * 0.6} ${-wt * 0.15} ${-H * 0.85}`}
        stroke="#3E2814"
        strokeWidth="0.9"
        opacity="0.5"
        fill="none"
      />
      <Path
        d={`M${wb * 0.2} -10 C${wb * 0.15} ${-H * 0.35} ${wt * 0.2} ${-H * 0.55} ${wt * 0.2} ${-H * 0.7}`}
        stroke="#3E2814"
        strokeWidth="0.8"
        opacity="0.4"
        fill="none"
      />
      {branches}
      {/* 茂み：奥の暗い影 → 光の当たった茂み */}
      <Ellipse cx="0" cy={cy + R * 0.12} rx={R * 1.08} ry={R * 0.82} fill={dark} />
      {clusters.map((c, i) => (
        // 下半分のかたまりは日かげの色、上半分は光が当たった色
        <Circle key={i} cx={c.x} cy={c.y} r={c.r} fill={c.y > cy + R * 0.25 ? `url(#${id}-shade)` : leaf} />
      ))}
      {specks.map((s, i) => (
        <Leaf
          key={`s${i}`}
          x={s.x}
          y={s.y}
          angle={s.angle}
          len={s.len}
          fill={s.upper ? light : dark}
          rib={dark}
        />
      ))}
      {accents.map((p, i) =>
        type === 'sakura' ? (
          <G key={`a${i}`}>
            <Circle cx={p.x} cy={p.y} r="2.4" fill="#FFFFFF" opacity="0.9" />
            <Circle cx={p.x} cy={p.y} r="0.9" fill="#F06292" />
          </G>
        ) : (
          <Circle key={`a${i}`} cx={p.x} cy={p.y} r="2.2" fill={i % 2 ? '#D9361E' : '#FFB347'} opacity="0.85" />
        )
      )}
      {falling.map((f, i) =>
        type === 'sakura' ? (
          <Ellipse key={`f${i}`} cx={f.x} cy={f.y} rx="2.6" ry="1.6" fill="#F8BBD0" transform={`rotate(${f.a} ${f.x} ${f.y})`} />
        ) : (
          <Leaf key={`f${i}`} x={f.x} y={f.y} angle={f.a} len={7} fill={mid} rib="#8A2E12" />
        )
      )}
    </G>
  );
}

// もみの木：段が増えて高くなる
function Pine({ id, w, pal }) {
  const g = (w - 6) / (WATER_TO_COMPLETE - 6);
  const trunkH = 10 + g * 18;
  const total = 46 + g * 119;
  const baseW = 18 + g * 38;
  const tiers = 3 + Math.floor(g * 3);
  const step = (total - trunkH) / tiers;
  const [, , dark] = pal ?? PALETTES.pine;
  const tierEls = [];
  for (let k = 0; k < tiers; k++) {
    const yb = -trunkH - k * step;
    const half = baseW * (1 - (k / tiers) * 0.72);
    const top = yb - step * 1.55;
    const teeth = 6;
    let d = `M${-half} ${yb}`;
    for (let i = 1; i <= teeth; i++) {
      const x = -half + (2 * half * i) / teeth;
      const xm = x - half / teeth;
      d += ` L${xm} ${yb + 4} L${x} ${yb}`;
    }
    d += ` L0 ${top} Z`;
    tierEls.push(<Path key={k} d={d} fill={`url(#${id}-tier)`} stroke={dark} strokeWidth="0.8" />);
  }
  return (
    <G>
      <Ellipse cx="0" cy="1" rx={baseW * 0.9} ry="4" fill="#000" opacity="0.12" />
      <Path d={`M-4 0 L-3 ${-trunkH - 6} L3 ${-trunkH - 6} L4 0 Z`} fill={`url(#${id}-bark)`} />
      {tierEls}
    </G>
  );
}

// ヤシの木：幹が伸びて葉が増え、実がなる
function Palm({ id, w, pal }) {
  const g = (w - 6) / (WATER_TO_COMPLETE - 6);
  const Ht = 55 + g * 70;
  const lean = 12 + g * 12;
  const width = 6 + g * 4;
  const top = { x: lean, y: -Ht };
  const point = (t) => ({
    // 2次ベジェ曲線 (0,0) → (lean*0.15, -Ht*0.55) → top
    x: 2 * (1 - t) * t * (lean * 0.15) + t * t * top.x,
    y: 2 * (1 - t) * t * (-Ht * 0.55) + t * t * top.y,
  });
  const rings = Array.from({ length: 6 + Math.floor(g * 6) }, (_, i) => point((i + 1) / (8 + g * 6)));
  const fronds = 5 + Math.floor(g * 4);
  const L = 30 + g * 32;
  const leaf = `url(#${id}-leaf)`;
  const [, , dark] = pal ?? PALETTES.palm;
  return (
    <G>
      <Ellipse cx={lean * 0.6} cy="1" rx={L * 0.8} ry="4" fill="#000" opacity="0.12" />
      <Path
        d={`M0 0 Q${lean * 0.15} ${-Ht * 0.55} ${top.x} ${top.y}`}
        stroke={`url(#${id}-bark)`}
        strokeWidth={width}
        strokeLinecap="round"
        fill="none"
      />
      {rings.map((p, i) => (
        <Path key={i} d={`M${p.x - width / 2} ${p.y} q${width / 2} 2 ${width} 0`} stroke="#4E3219" strokeWidth="0.9" fill="none" opacity="0.6" />
      ))}
      {Array.from({ length: fronds }, (_, i) => {
        const angle = -175 + (170 / (fronds - 1)) * i + (rand(i + 5) - 0.5) * 8;
        return (
          <G key={`f${i}`} transform={`translate(${top.x} ${top.y}) rotate(${angle})`}>
            <Path d={`M0 0 Q${L * 0.5} ${-L * 0.28} ${L} ${L * 0.22} Q${L * 0.5} ${-L * 0.02} 0 0 Z`} fill={leaf} />
            <Path d={`M0 0 Q${L * 0.5} ${-L * 0.15} ${L} ${L * 0.22}`} stroke={dark} strokeWidth="0.9" fill="none" />
            {[0.25, 0.4, 0.55, 0.7, 0.85].map((t) => (
              <Path
                key={t}
                d={`M${L * t} ${-L * 0.13 + t * t * L * 0.3} l${L * 0.06} ${L * 0.1}`}
                stroke={dark}
                strokeWidth="0.8"
                opacity="0.6"
              />
            ))}
          </G>
        );
      })}
      {w >= 12 &&
        [-4, 3, 0].slice(0, w >= 16 ? 3 : 2).map((dx, i) => (
          <Circle key={`n${i}`} cx={top.x + dx} cy={top.y + 5 + (i === 2 ? 4 : 0)} r={3.2 + g} fill={`url(#${id}-nut)`} />
        ))}
    </G>
  );
}

// SVG の中に置く用（森のイラストなど）
// type が花（チューリップなど）なら花、前の木の種類なら木を描く
// color は図鑑の色（collection.js の id）。なければその種類のいちばん最初の色
export function GrowingTreeGroup({ water, type = 'tulip', color, x = 0, y = 0, scale = 1, id, soil = true }) {
  const w = growth20(water);
  const hex = getColor(type, color).hex;
  const pal = shades(hex);
  const gid = id ?? `gt-${type}-${hex.slice(1)}`;
  let body;
  if (w === 0) body = <Seed id={gid} />;
  else if (w <= 5) body = <Sprout id={gid} w={w} />;
  else if (FLOWER_COLORS[type]) body = <FlowerBody type={type} w={w} petal={pal} />;
  else if (type === 'pine') body = <Pine id={gid} w={w} pal={pal} />;
  else if (type === 'palm') body = <Palm id={gid} w={w} pal={pal} />;
  else body = <Broadleaf id={gid} type={PALETTES[type] ? type : 'oak'} w={w} pal={pal} />;

  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Gradients id={gid} type={PALETTES[type] ? type : 'oak'} pal={pal} />
      {soil && <Soil id={gid} w={w} />}
      {body}
    </G>
  );
}

// 単体で表示する用。種と芽は少し近くから見せ、木になってからは同じ距離で見せる
// （引いて見せると大きさが変わらず「育っていない」ように見えるため）
// fit: 小さなアイコン用。どの段階も枠いっぱいに見えるように近づける
export default function GrowingTreeArt({ water, type = 'tulip', color, width, height, fit }) {
  const w = water;
  const w20 = growth20(water);
  // 花は木より小さいので、少し近くから見せる
  const wanted = fit
    ? fitZoom(w20, !!FLOWER_COLORS[type])
    : w20 === 0 ? 2.2 : w20 <= 5 ? 1.6 - (w20 - 1) * 0.1 : FLOWER_COLORS[type] ? 1.2 : 1;
  // 背の高い花（ひまわりなど）は、花の先が枠の上で切れないところまで引いて見せる
  const top = tallFlowerTop(type, w20);
  const zoom = top ? Math.min(wanted, (200 * 0.93 * height) / width / top) : wanted;
  const vw = 200 / zoom;
  const vh = (vw * height) / width;
  return (
    <Svg width={width} height={height} viewBox={`${-vw / 2} ${-vh * 0.93} ${vw} ${vh}`}>
      <GrowingTreeGroup water={w} type={type} color={color} />
    </Svg>
  );
}

// 背の高い花の、地面からてっぺんまでの高さ（FlowerArt.js の茎と花の大きさに合わせる）。ほかは null
function tallFlowerTop(type, w20) {
  if (w20 <= 5 || (type !== 'sunflower' && type !== 'lavender')) return null;
  const g = (w20 - 6) / 14;
  const open = w20 < 11 ? 0 : (w20 - 10) / 10;
  if (type === 'sunflower') return 70 + g * 85 + (open ? 44 : 22);
  return 58 + g * 60 + (open ? 26 + open * 18 : 28);
}

// アイコン用の近さ（20目もりの成長ぐあいごと）
function fitZoom(w20, flower) {
  if (w20 === 0) return 3.4;
  if (w20 <= 1) return 3.2;
  if (w20 <= 3) return 2.5;
  if (w20 <= 6) return flower ? 1.9 : 1.7;
  if (w20 <= 11) return flower ? 1.45 : 1.3;
  return flower ? 1.2 : 1.05;
}
