import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { growth20, isFlower, normalizeType } from '../treeStages';
import { getColor, shades } from '../collection';
import { buildTree, geo, mat, rand, seed, sprout } from './treeModels';

// three.js で作る、本物に近い形の3Dの花。
// 花びら・葉っぱは「なめらかに反った面」で作り、根もとほど少し暗くして立体感を出す。
// buildPlant(type, water, variant, colorId) → THREE.Group（根元が y = 0）

const LEAF = '#4E9A3A';
const LEAF_LIGHT = '#78BE56';
const LEAF_GREY = '#7FA67A'; // ラベンダーの葉

// ---- 形 ----

// 花びらの輪郭（u: 根もと 0 → 先 1 での幅 0〜1）
const OUTLINES = {
  oval: (u) => Math.pow(Math.sin(Math.PI * Math.min(u, 0.999)), 0.7) * (1 - u * 0.15),
  round: (u) => Math.pow(Math.sin(Math.PI * Math.min(0.15 + u * 0.85, 0.999)), 0.5),
  strap: (u) => (u < 0.12 ? 0.35 + (u / 0.12) * 0.65 : u < 0.82 ? 1 : Math.cos(((u - 0.82) / 0.18) * (Math.PI / 2)) * 0.9 + 0.1),
  wedge: (u) => (u < 0.9 ? 0.18 + 0.82 * Math.pow(u / 0.9, 0.8) : 1),
  lance: (u) => Math.pow(Math.sin(Math.PI * Math.min(u, 0.999)), 0.9) * (1 - u * 0.35),
  leaf: (u) => Math.pow(Math.sin(Math.PI * Math.min(u, 0.999)), 0.85) * (1 - u * 0.2),
};

// 反った花びら・葉っぱの面。長さ1（+y 方向）、くぼみは -z 側
// cup: 横方向のくぼみ、curl: 先が内側(+)／外側(-)へ反る、teeth: 先のギザギザ（コスモス）
function petalGeo(shape, width, cup, curl = 0, teeth = 0) {
  return geo(`petal:${shape}:${width}:${cup}:${curl}:${teeth}`, () => {
    const SU = 8;
    const SV = 4;
    const pos = [];
    const col = [];
    const outline = OUTLINES[shape];
    for (let i = 0; i <= SU; i++) {
      const u = i / SU;
      const w = outline(u) * width * 0.5;
      for (let j = 0; j <= SV; j++) {
        const v = (j / SV) * 2 - 1;
        let y = u;
        if (teeth && i === SU) y -= (1 - Math.abs(Math.cos(v * Math.PI * 1.5))) * teeth;
        const x = v * w;
        const z = -(cup * v * v * w + curl * u * u * 0.5);
        pos.push(x, y, z);
        // 根もとは少し暗く、先とふちは明るく（本物の花びらのような濃淡）
        const k = 0.68 + 0.32 * Math.pow(u, 0.6) + Math.abs(v) * 0.04;
        col.push(k, k, k);
      }
    }
    const idx = [];
    for (let i = 0; i < SU; i++) {
      for (let j = 0; j < SV; j++) {
        const a = i * (SV + 1) + j;
        const b = a + SV + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}

const G = {
  stem: () => geo('fstem2', () => new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0)),
  dome: () => geo('fdome', () => new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2)),
  ball: () => geo('fball2', () => new THREE.SphereGeometry(1, 8, 6)),
  disc: () => geo('fdisc2', () => new THREE.CylinderGeometry(1, 1, 1, 16)),
};

// なめらかな材質（花びら・葉は両面、濃淡つき）
const soft = (hex) => mat(hex, { flatShading: false, side: THREE.DoubleSide, vertexColors: true });
const smooth = (hex) => mat(hex, { flatShading: false });

function shade(hex, k) {
  const c = new THREE.Color(hex);
  if (k > 1) c.lerp(new THREE.Color('#FFFFFF'), k - 1);
  else c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}

// ---- 部品 ----

// 花びら1枚。parent の中で、向き a（ラジアン）へ、傾き tilt（0: まっすぐ上 → π/2: 真横）で置く
function petal(parent, { geometry, hex, size, a, tilt, y = 0, r = 0 }) {
  const holder = new THREE.Group();
  holder.rotation.y = a;
  const m = new THREE.Mesh(geometry, soft(hex));
  m.scale.setScalar(size);
  m.rotation.x = tilt;
  m.position.set(0, y, r);
  holder.add(m);
  parent.add(holder);
  return holder;
}

function stem(parent, h, { r = 0.012, bend = 0, x = 0, z = 0, dir = 0, hex = LEAF } = {}) {
  const s = new THREE.Group();
  s.position.set(x, 0, z);
  s.rotation.set(0, dir, 0);
  const m = new THREE.Mesh(G.stem(), smooth(shade(hex, 0.85)));
  m.scale.set(r, h, r);
  m.rotation.z = bend;
  s.add(m);
  parent.add(s);
  // 茎の先（parent の座標）
  const tip = new THREE.Vector3(-Math.sin(bend) * h, Math.cos(bend) * h, 0);
  tip.applyAxisAngle(new THREE.Vector3(0, 1, 0), dir);
  tip.x += x;
  tip.z += z;
  return tip;
}

// 葉っぱ（茎の y の高さから外へ）
function leaf(parent, { y = 0, a, size, lift = 0.5, width = 0.34, cup = 0.25, curl = -0.25, hex = LEAF, x = 0, z = 0 }) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = a;
  const m = new THREE.Mesh(petalGeo('leaf', width, cup, curl), soft(hex));
  m.scale.setScalar(size);
  m.rotation.x = Math.PI / 2 - lift;
  holder.add(m);
  parent.add(holder);
}

// 花の頭：top の位置に置き、face の角度だけ前に傾ける
function head(parent, top, face = 0, dir = 0) {
  const h = new THREE.Group();
  h.position.copy(top);
  h.rotation.set(face, dir, 0, 'YXZ');
  parent.add(h);
  return h;
}

// 閉じたつぼみ（花びらを立てて重ねる＋緑のがく）
function bud(h, hex, size, n = 5) {
  for (let i = 0; i < n; i++) {
    petal(h, { geometry: petalGeo('oval', 0.7, 0.6), hex, size, a: (i / n) * Math.PI * 2, tilt: 0.06 });
  }
  for (let i = 0; i < 4; i++) {
    petal(h, { geometry: petalGeo('lance', 0.5, 0.5), hex: LEAF, size: size * 0.7, a: (i / 4) * Math.PI * 2 + 0.4, tilt: 0.35 });
  }
}

// 放射状に花びらが並ぶ花（ひまわり・マーガレット・コスモス・ガーベラ）
function radial(h, { hex, n, size, shape, width, cup, curl = 0, teeth = 0, tilt, rings = 1, centerHex, centerR, centerH = 0.5, ringGap = 0 }) {
  for (let ring = 0; ring < rings; ring++) {
    const g = petalGeo(shape, width, cup, curl, teeth);
    const s = size * (1 - ring * 0.18);
    for (let i = 0; i < n; i++) {
      const a = ((i + ring * 0.5) / n) * Math.PI * 2 + (rand(i * 7 + ring) - 0.5) * 0.08;
      petal(h, {
        geometry: g,
        hex: ring ? shade(hex, 0.92) : hex,
        size: s * (0.92 + rand(i + ring * 31) * 0.16),
        a,
        tilt: Math.PI / 2 - tilt - ring * 0.12 + (rand(i * 3 + ring) - 0.5) * 0.12,
        y: ring * ringGap,
        r: centerR * 0.55,
      });
    }
  }
  const c = new THREE.Mesh(G.dome(), smooth(centerHex));
  c.scale.set(centerR, centerR * centerH, centerR);
  h.add(c);
}

// ---- 花の種類ごと ----

const BUILD = {
  tulip(group, { hex, g, open, v }) {
    const h = (0.42 + g * 0.3) * (0.9 + rand(v) * 0.2);
    const top = stem(group, h, { r: 0.012, bend: (rand(v + 1) - 0.5) * 0.12 });
    for (let i = 0; i < 2; i++) {
      leaf(group, { y: 0.02, a: rand(v + 2) * 6 + i * Math.PI, size: 0.26 + g * 0.12, lift: 1.15, width: 0.26, cup: 0.45, curl: -0.15, hex: i ? LEAF : LEAF_LIGHT });
    }
    const hd = head(group, top);
    // 外側3枚・内側3枚の花びらで、カップの形
    const tilt = 0.04 + open * 0.38;
    const size = 0.1 + open * 0.035;
    const outer = petalGeo('oval', 0.66, 0.55, 0.06);
    const inner = petalGeo('oval', 0.6, 0.6, 0.1);
    for (let i = 0; i < 3; i++) {
      petal(hd, { geometry: inner, hex: shade(hex, 0.92), size: size * 0.96, a: (i / 3) * Math.PI * 2 + Math.PI / 3, tilt: tilt * 0.7 });
      petal(hd, { geometry: outer, hex, size, a: (i / 3) * Math.PI * 2, tilt });
    }
  },

  rose(group, { hex, g, open, v }) {
    const h = (0.36 + g * 0.24) * (0.9 + rand(v) * 0.2);
    const top = stem(group, h, { r: 0.011 });
    // 小葉が3枚ずつの葉
    for (let i = 0; i < 3; i++) {
      const y = h * (0.25 + i * 0.2);
      const a = i * 2.3 + rand(v + i);
      for (let k = -1; k <= 1; k++) leaf(group, { y, a: a + k * 0.5, size: 0.06 + (k === 0 ? 0.015 : 0), lift: 0.5, width: 0.55, cup: 0.2, curl: -0.1 });
    }
    const hd = head(group, top);
    if (open === 0) {
      bud(hd, hex, 0.05, 5);
      return;
    }
    // うずまき状に重なる花びら（内側は立ち、外側ほど開く）
    const n = 8 + Math.round(open * 12);
    const round = petalGeo('round', 0.95, 0.7, 0.12);
    const outerG = petalGeo('round', 1.0, 0.55, -0.18);
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1);
      petal(hd, {
        geometry: t > 0.7 ? outerG : round,
        // 色の濃さは3段階にまとめる（花びら1枚ずつ別の色にすると、1本のバラで描く回数が20回を超える）
        hex: shade(hex, 1.02 - (Math.round(t * 2) / 2) * 0.12),
        size: 0.028 + t * (0.03 + open * 0.025),
        a: k * 2.39996,
        tilt: 0.08 + t * (0.25 + open * 0.95),
        y: (1 - t) * 0.012,
        r: t * 0.008,
      });
    }
    for (let i = 0; i < 5; i++) {
      petal(hd, { geometry: petalGeo('lance', 0.4, 0.3, -0.3), hex: LEAF, size: 0.05, a: (i / 5) * Math.PI * 2, tilt: 1.7 });
    }
  },

  sunflower(group, { hex, g, open, v }) {
    const h = (0.62 + g * 0.45) * (0.9 + rand(v) * 0.2);
    const top = stem(group, h, { r: 0.02, bend: 0.06 });
    for (let i = 0; i < 4; i++) {
      leaf(group, { y: h * (0.18 + i * 0.18), a: i * 2.4 + rand(v), size: 0.17 - i * 0.02, lift: 0.4, width: 0.75, cup: 0.25, curl: -0.3 });
    }
    const hd = head(group, top, 1.0, rand(v + 3) * 6);
    if (open === 0) {
      bud(hd, LEAF_LIGHT, 0.06, 7);
      return;
    }
    radial(hd, {
      hex,
      n: 18,
      size: 0.06 + open * 0.05,
      shape: 'strap',
      width: 0.3,
      cup: 0.25,
      curl: -0.08,
      tilt: 0.05,
      rings: 2,
      centerHex: '#4A2C14',
      centerR: 0.07 + open * 0.025,
      centerH: 0.35,
      ringGap: -0.004,
    });
    // 花の中心の、種のつぶつぶ（明るいふち）
    const ring = new THREE.Mesh(G.disc(), smooth('#7A4A1E'));
    ring.scale.set(0.05 + open * 0.02, 0.012, 0.05 + open * 0.02);
    ring.position.y = 0.012;
    hd.add(ring);
  },

  daisy(group, { hex, g, open, v }) {
    for (let i = 0; i < 4; i++) leaf(group, { y: 0.02 + i * 0.05, a: i * 1.9 + rand(v), size: 0.08, lift: 0.7, width: 0.3, cup: 0.2, curl: -0.2 });
    for (let k = 0; k < 3; k++) {
      const h = (0.28 + g * 0.24) * (k === 1 ? 1 : 0.82) * (0.9 + rand(v + k) * 0.2);
      const top = stem(group, h, { r: 0.008, bend: (k - 1) * 0.28, dir: rand(v + k * 5) * 0.6 });
      const hd = head(group, top, 0.5 + rand(v + k) * 0.3, k * 2.1);
      if (open === 0) bud(hd, LEAF_LIGHT, 0.03, 5);
      else
        radial(hd, { hex, n: 22, size: 0.035 + open * 0.03, shape: 'strap', width: 0.22, cup: 0.15, tilt: 0.06, centerHex: '#F5C21B', centerR: 0.025, centerH: 0.7 });
    }
  },

  cosmos(group, { hex, g, open, v }) {
    // 細い葉
    for (let i = 0; i < 8; i++) {
      leaf(group, { y: 0.04 + i * 0.04, a: i * 2.2 + rand(v), size: 0.08, lift: 0.6, width: 0.12, cup: 0.1, curl: -0.3, hex: i % 2 ? LEAF : LEAF_LIGHT });
    }
    for (let k = 0; k < 3; k++) {
      const h = (0.38 + g * 0.3) * (0.85 + rand(v + k) * 0.3);
      const top = stem(group, h, { r: 0.006, bend: (k - 1) * 0.22, dir: k * 2.1 + rand(v) });
      const hd = head(group, top, 0.55, rand(v + k) * 6);
      if (open === 0) bud(hd, LEAF_LIGHT, 0.025, 5);
      else
        radial(hd, { hex, n: 8, size: 0.045 + open * 0.035, shape: 'wedge', width: 0.6, cup: 0.18, teeth: 0.07, tilt: 0.2, centerHex: '#F2B81C', centerR: 0.016, centerH: 0.8 });
    }
  },

  gerbera(group, { hex, g, open, v }) {
    // 根もとの大きな葉（ロゼット）
    for (let i = 0; i < 6; i++) leaf(group, { y: 0.01, a: (i / 6) * Math.PI * 2 + rand(v), size: 0.15, lift: 0.25, width: 0.4, cup: 0.2, curl: -0.2 });
    const h = (0.36 + g * 0.26) * (0.9 + rand(v) * 0.2);
    const top = stem(group, h, { r: 0.009, bend: 0.08 });
    const hd = head(group, top, 0.55, rand(v + 1) * 6);
    if (open === 0) {
      bud(hd, LEAF_LIGHT, 0.04, 6);
      return;
    }
    radial(hd, { hex, n: 26, size: 0.05 + open * 0.045, shape: 'strap', width: 0.24, cup: 0.12, tilt: 0.04, centerHex: '#3E2A14', centerR: 0.028, centerH: 0.5 });
    radial(hd, { hex: shade(hex, 0.85), n: 18, size: 0.028, shape: 'strap', width: 0.2, cup: 0.2, tilt: 0.45, centerHex: '#5B6B1E', centerR: 0.02, centerH: 0.6 });
  },

  hydrangea(group, { hex, g, open, v }) {
    const heads = 3;
    for (let k = 0; k < heads; k++) {
      const dir = (k / heads) * Math.PI * 2 + rand(v);
      const h = (0.26 + g * 0.18) * (0.85 + rand(v + k) * 0.3);
      const top = stem(group, h, { r: 0.012, bend: 0.3, dir });
      for (let i = 0; i < 3; i++) {
        leaf(group, { y: h * (0.3 + i * 0.22), a: dir + i * 2.1, size: 0.12, lift: 0.4, width: 0.6, cup: 0.25, curl: -0.25, x: top.x * (0.3 + i * 0.2), z: top.z * (0.3 + i * 0.2) });
      }
      const R = (0.05 + open * 0.06) * (0.9 + rand(v + k * 3) * 0.2);
      const ball = head(group, top);
      if (open === 0) {
        const b = new THREE.Mesh(G.ball(), smooth(LEAF_LIGHT));
        b.scale.setScalar(R * 0.9);
        ball.add(b);
        continue;
      }
      // 小さな4枚花びらの花が、ボールのように集まる
      const core = new THREE.Mesh(G.ball(), smooth(shade(hex, 0.7)));
      core.scale.setScalar(R * 0.82);
      ball.add(core);
      const up = new THREE.Vector3(0, 1, 0);
      const count = 30;
      const pg = petalGeo('round', 1.0, 0.25);
      for (let i = 0; i < count; i++) {
        const y = 1 - (i / (count - 1)) * 1.3; // 下のほうは少なめ
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const a = i * 2.39996;
        const n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).normalize();
        const floret = new THREE.Group();
        floret.position.copy(n).multiplyScalar(R * 0.82);
        floret.quaternion.setFromUnitVectors(up, n);
        const fh = rand(i + k * 50) > 0.5 ? hex : shade(hex, 1.12);
        for (let p = 0; p < 4; p++) petal(floret, { geometry: pg, hex: fh, size: R * 0.42, a: (p / 4) * Math.PI * 2 + i, tilt: 1.35 });
        ball.add(floret);
      }
    }
  },

  lily(group, { hex, g, open, v }) {
    const h = (0.5 + g * 0.35) * (0.9 + rand(v) * 0.2);
    const top = stem(group, h, { r: 0.011, bend: 0.05 });
    for (let i = 0; i < 9; i++) {
      leaf(group, { y: h * (0.1 + i * 0.08), a: i * 2.4 + rand(v), size: 0.09, lift: 0.75, width: 0.2, cup: 0.25, curl: -0.15 });
    }
    // 横向きに咲く
    const hd = head(group, top, 1.1, rand(v + 2) * 6);
    if (open === 0) {
      for (let i = 0; i < 3; i++) petal(hd, { geometry: petalGeo('lance', 0.5, 0.6), hex: shade(hex, 0.9), size: 0.12, a: (i / 3) * Math.PI * 2, tilt: 0.05 });
      return;
    }
    // 6枚の花びらが、先で外へ反りかえる
    const pg = petalGeo('lance', 0.4, 0.35, -0.6 * open);
    for (let i = 0; i < 6; i++) {
      petal(hd, { geometry: pg, hex: i % 2 ? shade(hex, 0.95) : hex, size: 0.11 + open * 0.05, a: (i / 6) * Math.PI * 2 + (i % 2) * 0.1, tilt: 0.3 + open * 0.55 });
    }
    // しべ
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const holder = new THREE.Group();
      holder.rotation.set(0.35, a, 0, 'YXZ');
      const s = new THREE.Mesh(G.stem(), smooth('#CFE3A0'));
      s.scale.set(0.0025, 0.1, 0.0025);
      const anther = new THREE.Mesh(G.ball(), smooth('#B5502A'));
      anther.scale.set(0.006, 0.012, 0.006);
      anther.position.y = 0.1;
      holder.add(s, anther);
      hd.add(holder);
    }
  },

  lavender(group, { hex, g, open, v }) {
    for (let i = 0; i < 6; i++) {
      leaf(group, { y: 0.01 + i * 0.015, a: i * 1.1 + rand(v), size: 0.12, lift: 1.0, width: 0.12, cup: 0.2, curl: -0.1, hex: LEAF_GREY });
    }
    const n = 6;
    for (let k = 0; k < n; k++) {
      const h = (0.34 + g * 0.24) * (0.85 + rand(v + k * 3) * 0.3);
      const top = stem(group, h, { r: 0.005, bend: (k - (n - 1) / 2) * 0.1 + (rand(v + k) - 0.5) * 0.08, dir: k * 0.5, hex: LEAF_GREY });
      // 小さな花が穂のように集まる
      const len = 0.08 + open * 0.1;
      const spike = head(group, top, (k - (n - 1) / 2) * 0.1);
      const count = Math.round(10 + open * 14);
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const r = 0.012 * (1 - t * 0.5);
        const a = i * 2.39996;
        const b = new THREE.Mesh(G.ball(), smooth(open === 0 ? LEAF_GREY : rand(v + i + k) > 0.5 ? hex : shade(hex, 0.8)));
        b.scale.set(r, r * 1.3, r);
        b.position.set(Math.cos(a) * r * 0.9, t * len, Math.sin(a) * r * 0.9);
        spike.add(b);
      }
    }
  },
};

// 形をまとめて1つにする（花びらがたくさんあっても軽く描ける）
function bake(root) {
  root.updateMatrixWorld(true);
  const byMat = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(g.attributes)) {
      if (name === 'position' || name === 'normal' || (name === 'color' && o.material.vertexColors)) continue;
      g.deleteAttribute(name);
    }
    g.applyMatrix4(o.matrixWorld);
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(g);
  });
  const out = new THREE.Group();
  for (const [material, list] of byMat) {
    const merged = mergeGeometries(list, false);
    list.forEach((x) => x.dispose());
    if (merged) {
      merged.userData.baked = true;
      out.add(new THREE.Mesh(merged, material));
    }
  }
  return out;
}

// 水やりの回数 water に合わせた花や木（種 → 芽 → 葉 → つぼみ → 満開 / 若木 → 大樹）
// colorId：図鑑の色（collection.js）。variant：同じ種類でも形を少し変える番号
export function buildPlant(type, water, variant = 0, colorId) {
  const key = normalizeType(type);
  const w = growth20(water);
  const hex = getColor(key, colorId).hex;
  const group = new THREE.Group();
  if (w <= 0) seed(group);
  else if (w < 3) sprout(group, 2, 0.12 + w * 0.04);
  else if (w < 6) sprout(group, 4, 0.22 + (w - 3) * 0.04);
  else if (!isFlower(key)) group.add(buildTree(key, w, shades(hex)));
  else {
    const g = (w - 6) / 14; // 0〜1 の成長
    const open = w < 11 ? 0 : (w - 10) / 10; // 0: つぼみ → 1: 満開
    (BUILD[key] ?? BUILD.tulip)(group, { hex, g, open, v: variant * 13 + 1 });
  }
  return bake(group);
}
