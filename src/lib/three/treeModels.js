import * as THREE from 'three';
// 成長は「水やり20回で育ちきる」目もりで考える（実際の回数は treeStages の growth20 で直す）
const WATER_TO_COMPLETE = 20;

// three.js で作る、ローポリ（カクカクした）3Dの木。
// buildTree(type, water) → THREE.Group（根元が y = 0、大樹で高さ 約1.7）

export const PALETTES = {
  oak: ['#8FD174', '#4E9A3F', '#2C6528'],
  sakura: ['#FFE0EA', '#F5A3C0', '#D46F92'],
  maple: ['#FFC870', '#F07A2E', '#B53E1A'],
  pine: ['#6DBA82', '#2F7A4D', '#1B4D33'],
  palm: ['#9AD468', '#4F9A3A', '#2C6524'],
};
const TRUNK = '#7A5232';
const TRUNK_DARK = '#5A3A1E';
export const SPROUT = ['#A8DE7A', '#62A944', '#3D7A2B'];

// 同じ色・形は使い回す（木が100本あっても軽くするため）
const materials = new Map();
export function mat(color, opts) {
  const key = color + (opts ? JSON.stringify(opts) : '');
  if (!materials.has(key)) {
    materials.set(key, new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts }));
  }
  return materials.get(key);
}

const geometries = new Map();
export function geo(key, make) {
  if (!geometries.has(key)) geometries.set(key, make());
  return geometries.get(key);
}
const G = {
  blob: () => geo('blob', () => new THREE.IcosahedronGeometry(1, 1)),
  rock: () => geo('rock', () => new THREE.DodecahedronGeometry(1, 0)),
  ball: () => geo('ball', () => new THREE.IcosahedronGeometry(1, 0)),
  trunk: () => geo('trunk', () => new THREE.CylinderGeometry(0.7, 1, 1, 7).translate(0, 0.5, 0)),
  cone: () => geo('cone', () => new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0)),
  frond: () => geo('frond', () => new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0)),
  leaf: () =>
    geo('leaf', () => {
      // 芽の葉っぱ：ひし形を少しふくらませた形
      const g = new THREE.OctahedronGeometry(1, 0);
      g.scale(0.5, 0.12, 1).translate(0, 0, 0.9);
      return g;
    }),
  shadow: () => geo('shadow', () => new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2)),
  mound: () => geo('mound', () => new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)),
};

export const shadowMaterial = new THREE.MeshBasicMaterial({ color: '#1E3A12', transparent: true, opacity: 0.18, depthWrite: false });

// いつも同じ結果になる乱数（0〜1）
export function rand(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function mesh(geometry, material, { x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0 } = {}) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  // 先に傾けて（X）、それから向きを回す（Y）
  m.rotation.set(rx, ry, rz, 'YXZ');
  return m;
}

function trunk(group, { h, r, x = 0, z = 0, y = 0, rx = 0, rz = 0, color = TRUNK }) {
  group.add(mesh(G.trunk(), mat(color), { x, y, z, sx: r, sy: h, sz: r, rx, rz }));
}

// こんもりした葉っぱのかたまり
function canopy(group, colors, blobs) {
  blobs.forEach(([x, y, z, r, c, flat = 1]) => {
    group.add(mesh(G.blob(), mat(colors[c]), { x, y, z, sx: r, sy: r * flat, sz: r }));
  });
}

function oak(group, colors = PALETTES.oak, flat = 1) {
  trunk(group, { h: 0.8, r: 0.12 });
  trunk(group, { h: 0.35, r: 0.05, y: 0.55, x: 0.05, rz: -0.7 });
  trunk(group, { h: 0.3, r: 0.05, y: 0.6, x: -0.04, rz: 0.8 });
  canopy(group, colors, [
    [0, 1.12, 0, 0.5, 1, flat],
    [0.32, 0.98, 0.12, 0.36, 0, flat],
    [-0.34, 0.95, 0.08, 0.38, 2, flat],
    [0.05, 0.95, -0.32, 0.36, 2, flat],
    [-0.08, 1.38, 0.1, 0.34, 0, flat],
    [0.12, 0.92, 0.34, 0.3, 0, flat],
  ]);
}

function sakura(group, c = PALETTES.sakura) {
  trunk(group, { h: 0.7, r: 0.11, color: '#6E4630' });
  trunk(group, { h: 0.45, r: 0.06, y: 0.55, x: 0.04, rz: -0.6, color: '#6E4630' });
  trunk(group, { h: 0.42, r: 0.06, y: 0.55, x: -0.04, rz: 0.65, color: '#6E4630' });
  canopy(group, c, [
    [0, 1.1, 0, 0.46, 1],
    [0.4, 0.98, 0.05, 0.36, 0],
    [-0.42, 0.98, 0.02, 0.36, 1],
    [0.08, 1.0, -0.34, 0.34, 2],
    [-0.05, 1.0, 0.36, 0.32, 0],
    [0.1, 1.36, 0.05, 0.3, 0],
  ]);
  // 小さな花びら
  for (let i = 0; i < 10; i++) {
    const a = rand(i + 5) * Math.PI * 2;
    const yy = 0.85 + rand(i + 9) * 0.55;
    const rr = 0.45 + rand(i + 13) * 0.15;
    group.add(mesh(G.ball(), mat('#FFFFFF'), { x: Math.cos(a) * rr, y: yy, z: Math.sin(a) * rr, sx: 0.05 }));
  }
}

function maple(group, p = PALETTES.maple) {
  oak(group, p, 0.82);
  for (let i = 0; i < 6; i++) {
    const a = rand(i + 21) * Math.PI * 2;
    group.add(
      mesh(G.ball(), mat(i % 2 ? '#D9361E' : '#FFB347'), {
        x: Math.cos(a) * 0.55,
        y: 0.85 + rand(i + 31) * 0.45,
        z: Math.sin(a) * 0.55,
        sx: 0.06,
      })
    );
  }
}

function pine(group, p = PALETTES.pine) {
  trunk(group, { h: 0.45, r: 0.1, color: TRUNK_DARK });
  const [light, mid, dark] = p;
  const tiers = [
    [0.3, 0.62, 0.7, dark],
    [0.68, 0.5, 0.6, mid],
    [1.02, 0.38, 0.5, mid],
    [1.32, 0.24, 0.42, light],
  ];
  tiers.forEach(([y, r, h, color], i) => {
    group.add(mesh(G.cone(), mat(color), { y, sx: r, sy: h, sz: r, ry: i * 0.4 }));
  });
}

function palm(group, p = PALETTES.palm) {
  // 少し曲がった幹を、輪切りを積み重ねて作る
  let x = 0;
  let y = 0;
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const lean = 0.05 + i * 0.035;
    trunk(group, { h: 0.26, r: 0.085 - i * 0.006, x, y, rz: -lean, color: i % 2 ? '#8F6440' : '#A57B52' });
    x += Math.sin(lean) * 0.24;
    y += Math.cos(lean) * 0.24;
  }
  const top = new THREE.Group();
  top.position.set(x, y, 0);
  group.add(top);
  const [light, mid, dark] = p;
  const n = 7;
  for (let i = 0; i < n; i++) {
    const frond = new THREE.Group();
    frond.rotation.y = (i / n) * Math.PI * 2 + 0.3;
    // 外側へ伸びて、先が垂れる葉
    const blade = mesh(G.frond(), mat([light, mid, dark][i % 3]), { sx: 0.035, sy: 0.78, sz: 0.14, rz: -1.3 - rand(i) * 0.35 });
    frond.add(blade);
    top.add(frond);
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    top.add(mesh(G.ball(), mat('#6B4220'), { x: Math.cos(a) * 0.08, y: -0.06, z: Math.sin(a) * 0.08, sx: 0.065 }));
  }
}

export const FULL = { oak: (g, p) => oak(g, p), sakura, maple, pine, palm };

// 種：土の山に、豆がちょこんと
export function seed(group) {
  group.add(mesh(G.mound(), mat('#8B5E3C'), { sx: 0.32, sy: 0.12, sz: 0.32 }));
  group.add(mesh(G.blob(), mat('#C9925A'), { y: 0.13, sx: 0.08, sy: 0.06, sz: 0.06, rz: 0.4 }));
}

// 芽：茎と葉っぱ（leaves 枚）
export function sprout(group, leaves, height) {
  group.add(mesh(G.mound(), mat('#8B5E3C'), { sx: 0.3, sy: 0.08, sz: 0.3 }));
  group.add(mesh(G.trunk(), mat(SPROUT[2]), { sx: 0.025, sy: height, sz: 0.025 }));
  for (let i = 0; i < leaves; i++) {
    const top = i < 2;
    const leaf = mesh(G.leaf(), mat(SPROUT[i % 2]), {
      y: top ? height : height * 0.55,
      sx: 0.12 + (i < 2 ? 0.03 : 0),
      ry: (i % 2) * Math.PI + (top ? 0.3 : Math.PI / 2 + 0.3),
      rx: -0.45,
    });
    group.add(leaf);
  }
}

// 成長の度合い：水やりの回数に合わせて見た目を決める
// palette：葉の色（明るい・ふつう・暗い）。なければその種類のいつもの色
export function buildTree(type = 'oak', water = WATER_TO_COMPLETE, palette) {
  const group = new THREE.Group();
  if (water <= 0) {
    seed(group);
  } else if (water < 3) {
    sprout(group, 2, 0.18 + water * 0.05);
  } else if (water < 6) {
    sprout(group, 4, 0.32 + (water - 3) * 0.05);
  } else {
    const body = new THREE.Group();
    (FULL[type] ?? FULL.oak)(body, palette);
    // 若木 0.45 → 大樹 1.0
    const t = Math.min(1, (water - 6) / (WATER_TO_COMPLETE - 6));
    body.scale.setScalar(0.45 + t * 0.55);
    group.add(body);
  }
  return group;
}

// 木の足元の影
export function makeShadow(radius = 0.55) {
  const s = new THREE.Mesh(G.shadow(), shadowMaterial);
  s.scale.setScalar(radius);
  s.position.y = 0.012;
  s.renderOrder = 1;
  return s;
}

export const shared = G;
