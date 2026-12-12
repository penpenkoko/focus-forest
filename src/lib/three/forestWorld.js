import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FULL, makeShadow, mat, rand, shared } from './treeModels';
import { buildPlant } from './flowerModels';
import { buildDecoration, DECO_SPOTS } from './decorations';
import { buildAvatar } from './avatar';
import { WATER_TO_COMPLETE } from '../config';
import { isFlower } from '../treeStages';
import { t } from '../i18n';

// 3Dの「わたしの森」：深い森の中にひらけた花畑があり、育てた花がそこに植わっている。
// まわりは木々・池・小道・きのこ・遠くの山。空には鳥、花畑にはちょうちょやうさぎ。
// 時間帯（朝・昼・夕方・夜）で空と光が変わる。夜はホタルと星。
// three.js だけで完結しているので、画面（GLView）や指の操作とは別に作ってある。

const SPACING = 0.44; // 花と花の間かく
const PATH_ANGLE = Math.PI / 2; // 小道がのびる向き（+z 方向）
const POND_ANGLE = -2.3;
const BENCH_ANGLE = -Math.PI / 2 + 0.6; // ベンチ（花畑の奥。「わたし」が本を読む場所）
const POND_R = 1.5;

// 花の数に合わせた花畑の半径
export function meadowRadius(count) {
  return Math.max(2.6, SPACING * Math.sqrt(count + 1) + 1.5);
}

// 自分で動かしていない花の場所：ひまわりの種のように内側から外側へ（花が増えても今の花は動かない）
function autoPosition(i) {
  const r = SPACING * Math.sqrt(i + 0.5);
  const a = i * 2.39996 + (rand(i + 3) - 0.5) * 0.5;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

// 保存してある場所 { fx, fy }（0〜1）⇔ 花畑の上の座標
function posToWorld(pos, R) {
  let x = (pos.fx * 2 - 1) * R;
  let z = (pos.fy * 2 - 1) * R;
  const d = Math.hypot(x, z);
  const max = R * 0.9;
  if (d > max) {
    x *= max / d;
    z *= max / d;
  }
  return [x, z];
}
function worldToPos(x, z, R) {
  return { fx: (x / R + 1) / 2, fy: (z / R + 1) / 2 };
}

function smooth(a, b, v) {
  const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// ---- 時間帯 ----
export const TIMES = {
  morning: { get label() { return t('朝', 'Morning'); }, top: '#8CC9F0', mid: '#FCE3C8', low: '#FFD9B0', fog: '#F3E3D0', hemi: ['#FFF0DC', '#4A6A30', 1.35], sun: ['#FFD9A8', 2.1], sunPos: [-40, 18, -60], disc: '#FFE7B5' },
  day: { get label() { return t('昼', 'Day'); }, top: '#6FB8EA', mid: '#CDE9F3', low: '#F1EEDC', fog: '#DCEBE0', hemi: ['#FFF6E0', '#3F6A2A', 1.45], sun: ['#FFEACC', 2.4], sunPos: [30, 60, -55], disc: '#FFF6D5' },
  evening: { get label() { return t('夕方', 'Evening'); }, top: '#5E6FB8', mid: '#F2A97E', low: '#FFC98A', fog: '#E8B996', hemi: ['#FFD2B0', '#4A3A40', 1.15], sun: ['#FF9E5E', 2.2], sunPos: [55, 10, -50], disc: '#FFB36B' },
  night: { get label() { return t('夜', 'Night'); }, top: '#0E1838', mid: '#26315E', low: '#3B3F6B', fog: '#1E2748', hemi: ['#8EA2E0', '#141A2A', 0.75], sun: ['#AFC3FF', 0.7], sunPos: [-35, 45, -55], disc: '#F4F1DE' },
};

export function timeOfDayNow(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 9) return 'morning';
  if (h >= 9 && h < 16) return 'day';
  if (h >= 16 && h < 19) return 'evening';
  return 'night';
}

// ---- 地形 ----
function pondCenter(R) {
  const d = R + 2.2;
  return [Math.cos(POND_ANGLE) * d, Math.sin(POND_ANGLE) * d];
}

function groundHeight(x, z, R) {
  const d = Math.hypot(x, z);
  const e = Math.max(0, d - (R + 4.5));
  let h = Math.pow(e / 12, 1.7) * 4.5 + (Math.sin(x * 0.33 + 1) + Math.cos(z * 0.29)) * 0.35 * smooth(0, 6, e);
  const [px, pz] = pondCenter(R);
  h *= smooth(POND_R + 0.2, POND_R + 1.4, Math.hypot(x - px, z - pz));
  return h;
}

function makeGround(R) {
  const size = 150;
  const g = new THREE.PlaneGeometry(size, size, 90, 90).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const colors = [];
  const near = new THREE.Color('#5F9E3C');
  const far = new THREE.Color('#3F7A35');
  const hill = new THREE.Color('#6E9F4A');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (rand(i + 1) - 0.5) * 0.6;
    const z = p.getZ(i) + (rand(i + 2) - 0.5) * 0.6;
    p.setXYZ(i, x, groundHeight(x, z, R), z);
    const d = Math.hypot(x, z);
    c.copy(near).lerp(far, smooth(R + 4, R + 16, d)).lerp(hill, smooth(R + 18, R + 45, d) * 0.7);
    c.offsetHSL(0, 0, (rand(i + 5) - 0.5) * 0.05);
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
}

function makeMeadow(R) {
  const g = new THREE.CircleGeometry(R + 0.4, 48).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 1; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + Math.sin(a * 5) * 0.04 + Math.sin(a * 11 + 2) * 0.03;
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  // 天気（雪）で色を変えるので、この花畑だけの材質にする
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#8FCB5E', flatShading: true }));
  m.position.y = 0.01;
  return m;
}

function makeSky() {
  const g = new THREE.SphereGeometry(120, 24, 14);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
}

function paintSky(sky, t, grey = null, amount = 0) {
  const p = sky.geometry.attributes.position;
  const col = sky.geometry.attributes.color;
  const top = new THREE.Color(t.top);
  const mid = new THREE.Color(t.mid);
  const low = new THREE.Color(t.low);
  if (grey) [top, mid, low].forEach((c) => c.lerp(new THREE.Color(grey), amount));
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 120;
    if (y > 0.06) c.copy(mid).lerp(top, smooth(0.06, 0.65, y));
    else c.copy(low).lerp(mid, smooth(-0.1, 0.06, y));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
}

function makeStars() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: '#FFFFFF', fog: false });
  for (let i = 0; i < 90; i++) {
    const a = rand(i + 3000) * Math.PI * 2;
    const y = 0.25 + rand(i + 3001) * 0.7;
    const r = Math.sqrt(1 - y * y) * 110;
    const s = new THREE.Mesh(shared.ball(), m);
    s.position.set(Math.cos(a) * r, y * 110, Math.sin(a) * r);
    s.scale.setScalar(0.18 + rand(i + 3002) * 0.25);
    g.add(s);
  }
  return g;
}

// ---- 動かない飾り（木・石・きのこ…）は、材質ごとに1つの形にまとめて軽くする ----
function bake(root) {
  root.updateMatrixWorld(true);
  const byMaterial = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    }
    g.applyMatrix4(o.matrixWorld);
    if (!byMaterial.has(o.material)) byMaterial.set(o.material, []);
    byMaterial.get(o.material).push(g);
  });
  const out = new THREE.Group();
  for (const [material, list] of byMaterial) {
    const merged = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    if (merged) out.add(new THREE.Mesh(merged, material));
  }
  return out;
}

function addAt(parent, obj, x, y, z, s = 1, ry = 0) {
  obj.position.set(x, y, z);
  obj.scale.multiplyScalar(s);
  obj.rotation.y = ry;
  parent.add(obj);
  return obj;
}

function tree(type) {
  const g = new THREE.Group();
  FULL[type](g);
  return g;
}

function mushroom(seed) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(shared.trunk(), mat('#F4EBDD'));
  stem.scale.set(0.035, 0.1, 0.035);
  const red = rand(seed) > 0.4;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat(red ? '#D9453B' : '#C08A55'));
  cap.scale.set(0.09, 0.07, 0.09);
  cap.position.y = 0.09;
  g.add(stem, cap);
  if (red) {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + seed;
      const dot = new THREE.Mesh(shared.ball(), mat('#FFFFFF'));
      dot.scale.setScalar(0.014);
      dot.position.set(Math.cos(a) * 0.05, 0.145, Math.sin(a) * 0.05);
      g.add(dot);
    }
  }
  return g;
}

function bush(seed, colors = ['#4E9A3F', '#3D8A35', '#66B04A']) {
  const g = new THREE.Group();
  const n = 3 + Math.floor(rand(seed) * 3);
  for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(shared.blob(), mat(colors[i % colors.length]));
    const s = 0.16 + rand(seed + i) * 0.14;
    b.scale.set(s, s * 0.8, s);
    b.position.set((rand(seed + i * 3) - 0.5) * 0.35, s * 0.55, (rand(seed + i * 5) - 0.5) * 0.35);
    g.add(b);
  }
  return g;
}

function log() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.9, 7), mat('#7A5232'));
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.1;
  const end = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 7), mat('#D9B07A'));
  end.rotation.z = Math.PI / 2;
  end.position.set(0.455, 0.1, 0);
  g.add(body, end);
  return g;
}

function tuft(seed, color) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(shared.cone(), mat(color));
    const s = 0.03 + rand(seed + i) * 0.02;
    b.scale.set(s, s * 3.2, s);
    b.position.set((i - 1) * 0.03, 0, (rand(seed + i * 2) - 0.5) * 0.04);
    b.rotation.z = (i - 1) * 0.3;
    g.add(b);
  }
  return g;
}

// 小さなベンチ（花畑のふち）
function bench() {
  const g = new THREE.Group();
  const wood = mat('#A0703F');
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.2), wood);
  seat.position.y = 0.2;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.03), wood);
  back.position.set(0, 0.33, -0.09);
  g.add(seat, back);
  for (const x of [-0.3, 0.3]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.18), mat('#6E4A2A'));
    leg.position.set(x, 0.1, 0);
    g.add(leg);
  }
  return g;
}

// 灯り（夜になると光る）
function lantern(glowMat) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(shared.trunk(), mat('#4A3A2A'));
  post.scale.set(0.025, 0.6, 0.025);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.1), glowMat);
  lamp.position.y = 0.66;
  const roof = new THREE.Mesh(shared.cone(), mat('#3A2E22'));
  roof.scale.set(0.09, 0.07, 0.09);
  roof.position.y = 0.72;
  g.add(post, lamp, roof);
  return g;
}

function buildScenery(R, lampMat) {
  const root = new THREE.Group();
  const [px, pz] = pondCenter(R);
  const onPath = (x, z, width) => {
    const along = x * Math.cos(PATH_ANGLE) + z * Math.sin(PATH_ANGLE);
    const side = -x * Math.sin(PATH_ANGLE) + z * Math.cos(PATH_ANGLE);
    const wiggle = Math.sin(along * 0.8) * 0.5;
    return along > 0 && Math.abs(side - wiggle) < width;
  };
  const nearPond = (x, z, m) => Math.hypot(x - px, z - pz) < POND_R + m;
  // ベンチのまわりも空けておく（「わたし」が見えるように）
  const bx = Math.cos(BENCH_ANGLE) * (R + 0.85);
  const bz = Math.sin(BENCH_ANGLE) * (R + 0.85);
  const nearBench = (x, z, m) => Math.hypot(x - bx, z - bz) < m;

  // 森の木：花畑のまわりをぐるっと囲む（奥ほど大きく、もみの木が多め）
  const placed = [];
  // 花畑のまわりは少しひらけた草地（池・小道・ベンチ）。その外が深い森
  const inner = R + 3.6;
  const outer = R + 18;
  let tries = 0;
  while (placed.length < 150 + R * 12 && tries < 2500) {
    tries++;
    const r = inner + Math.pow(rand(tries * 3 + 1), 0.8) * (outer - inner);
    const a = rand(tries * 3 + 2) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (onPath(x, z, 1.1 + (r - R) * 0.05) || nearPond(x, z, 0.9)) continue;
    const minGap = 0.8 + (r - inner) * 0.05;
    if (placed.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < minGap * minGap)) continue;
    placed.push({ x, z, r });
  }
  placed.forEach((p, i) => {
    const k = rand(i + 300);
    const type = k < 0.42 ? 'pine' : k < 0.78 ? 'oak' : k < 0.9 ? 'maple' : 'sakura';
    const s = (1.15 + rand(i + 400) * 0.6) * (1 + ((p.r - inner) / (outer - inner)) * 0.7);
    addAt(root, tree(type), p.x, groundHeight(p.x, p.z, R) - 0.05, p.z, s, rand(i + 500) * 6);
  });

  // 遠くの山の木
  for (let i = 0; i < 140; i++) {
    const r = R + 20 + rand(i + 900) * 32;
    const a = rand(i + 901) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    addAt(root, tree(rand(i + 902) > 0.35 ? 'pine' : 'oak'), x, groundHeight(x, z, R) - 0.1, z, 2.4 + rand(i + 903) * 1.8, rand(i + 904) * 6);
  }

  // 花畑のふちの茂み
  const edgeCount = Math.round(10 + R * 3);
  for (let i = 0; i < edgeCount; i++) {
    const a = (i / edgeCount) * Math.PI * 2 + rand(i + 50) * 0.3;
    const r = R + 0.3 + rand(i + 51) * 0.6;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (onPath(x, z, 0.8) || nearPond(x, z, 0.5) || nearBench(x, z, 1.1)) continue;
    const berry = rand(i + 52) > 0.75;
    addAt(root, bush(i * 13, berry ? ['#3D8A35', '#4E9A3F', '#E8506A'] : undefined), x, 0, z, 0.8 + rand(i + 53) * 0.6, rand(i + 54) * 6);
  }

  // きのこ・倒れた木・石
  for (let i = 0; i < 26; i++) {
    const a = rand(i + 700) * Math.PI * 2;
    const r = R + 0.8 + rand(i + 701) * 5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (onPath(x, z, 0.6) || nearPond(x, z, 0.3) || nearBench(x, z, 0.9)) continue;
    const h = groundHeight(x, z, R);
    const kind = rand(i + 702);
    if (kind < 0.55) {
      for (let k = 0; k < 3; k++) addAt(root, mushroom(i * 7 + k), x + k * 0.12, h, z + (k % 2) * 0.1, 0.8 + rand(i + k) * 0.6, k);
    } else if (kind < 0.7) {
      addAt(root, log(), x, h, z, 1 + rand(i + 703) * 0.4, rand(i + 704) * 6);
    } else {
      const st = new THREE.Mesh(shared.rock(), mat(rand(i + 705) > 0.5 ? '#A7A39A' : '#8E8A82'));
      st.scale.set(0.2, 0.13, 0.17);
      addAt(root, st, x, h + 0.03, z, 1 + rand(i + 706), rand(i + 707) * 6);
    }
  }

  // 小道のわきのベンチと灯り
  {
    const a = BENCH_ANGLE;
    addAt(root, bench(), Math.cos(a) * (R + 0.85), 0, Math.sin(a) * (R + 0.85), 1.25, -a - Math.PI / 2);
    for (const k of [0, 1, 2]) {
      const along = R + 0.6 + k * 2.4;
      for (const side of [-1, 1]) {
        if ((k + (side > 0 ? 1 : 0)) % 2) continue;
        const wiggle = Math.sin(along * 0.8) * 0.5 + side * 0.75;
        const x = along * Math.cos(PATH_ANGLE) - wiggle * Math.sin(PATH_ANGLE);
        const z = along * Math.sin(PATH_ANGLE) + wiggle * Math.cos(PATH_ANGLE);
        addAt(root, lantern(lampMat), x, groundHeight(x, z, R), z, 1);
      }
    }
  }

  // 小道の飛び石
  for (let k = 0; k < 18; k++) {
    const along = R * 0.92 + k * 0.5;
    const wiggle = Math.sin(along * 0.8) * 0.5;
    const x = along * Math.cos(PATH_ANGLE) - wiggle * Math.sin(PATH_ANGLE) + (rand(k + 60) - 0.5) * 0.15;
    const z = along * Math.sin(PATH_ANGLE) + wiggle * Math.cos(PATH_ANGLE);
    const st = new THREE.Mesh(shared.rock(), mat(k % 2 ? '#CFC6B4' : '#BDB3A0'));
    st.scale.set(0.2, 0.05, 0.16);
    addAt(root, st, x, groundHeight(x, z, R) + 0.015, z, 1 + rand(k + 61) * 0.3, rand(k + 62) * 3);
  }

  // 池のふち
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const st = new THREE.Mesh(shared.rock(), mat(k % 3 ? '#A7A39A' : '#C9C4B8'));
    st.scale.set(0.16, 0.09, 0.13);
    addAt(root, st, px + Math.cos(a) * (POND_R + 0.05), 0.02, pz + Math.sin(a) * (POND_R + 0.05), 0.8 + rand(k + 80) * 0.6, a);
  }
  for (let k = 0; k < 7; k++) {
    const a = rand(k + 90) * Math.PI * 2;
    addAt(root, tuft(k * 3, '#4E8A3A'), px + Math.cos(a) * (POND_R + 0.25), 0, pz + Math.sin(a) * (POND_R + 0.25), 2.4, a);
  }

  // 草むら・野の花
  const tuftCount = Math.round(R * R * 5 + 120);
  for (let i = 0; i < tuftCount; i++) {
    const r = Math.sqrt(rand(i + 1500)) * (R + 6);
    const a = rand(i + 1600) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (nearPond(x, z, 0.1)) continue;
    addAt(root, tuft(i, r < R ? (i % 3 ? '#6FB24A' : '#A5DB74') : '#4C8C38'), x, groundHeight(x, z, R), z, 1, rand(i + 1700) * 6);
  }
  const wild = ['#FFFFFF', '#FFE07A', '#C9B6F2', '#9FD3FF'];
  for (let i = 0; i < Math.round(R * R * 2.5 + 30); i++) {
    const r = Math.sqrt(rand(i + 1800)) * (R + 3);
    const a = rand(i + 1900) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (nearPond(x, z, 0.1)) continue;
    addAt(root, new THREE.Mesh(shared.ball(), mat(wild[i % wild.length])), x, groundHeight(x, z, R) + 0.05, z, 0.025);
  }

  // 池の葉っぱとハスの花
  for (let k = 0; k < 5; k++) {
    const a = rand(k + 120) * Math.PI * 2;
    const r = rand(k + 121) * POND_R * 0.7;
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.16, 8, 0.4, Math.PI * 1.8).rotateX(-Math.PI / 2), mat('#4E9A3F'));
    pad.position.set(px + Math.cos(a) * r, 0.04, pz + Math.sin(a) * r);
    pad.rotation.y = a;
    root.add(pad);
    if (k % 2 === 0) {
      const lotus = new THREE.Mesh(shared.blob(), mat('#FFC1D6'));
      lotus.scale.set(0.06, 0.04, 0.06);
      lotus.position.set(pad.position.x, 0.07, pad.position.z);
      root.add(lotus);
    }
  }
  const baked = bake(root);

  // 池の水面（半透明なので、まとめずに別にする）
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(POND_R, 24).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: '#5DB7E0', transparent: true, opacity: 0.85 })
  );
  water.position.set(px, 0.03, pz);
  baked.add(water);
  return baked;
}

// ---- 生きもの ----
function makeBird(seed) {
  const bird = new THREE.Group();
  const dark = rand(seed) > 0.3;
  const bodyMat = mat(dark ? '#3B4250' : '#F4F1EA');
  const body = new THREE.Mesh(shared.blob(), bodyMat);
  body.scale.set(0.06, 0.05, 0.13);
  const head = new THREE.Mesh(shared.blob(), bodyMat);
  head.scale.setScalar(0.045);
  head.position.set(0, 0.03, 0.11);
  const beak = new THREE.Mesh(shared.cone(), mat('#F2A33A'));
  beak.scale.set(0.015, 0.04, 0.015);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.03, 0.15);
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.06, 0, 0, -0.06, 0.3, 0, -0.02], 3));
  wingGeo.computeVertexNormals();
  const wingMat = mat(dark ? '#4A5263' : '#E6E2D8', { side: THREE.DoubleSide });
  const left = new THREE.Mesh(wingGeo, wingMat);
  const right = new THREE.Mesh(wingGeo, wingMat);
  right.scale.x = -1;
  bird.add(body, head, beak, left, right);
  bird.userData = { left, right };
  return bird;
}

function makeButterfly(seed) {
  const b = new THREE.Group();
  const colors = ['#FFB703', '#FF8FAB', '#8ECAE6', '#FFFFFF', '#C77DFF'];
  const wingMat = mat(colors[Math.floor(rand(seed) * colors.length)], { side: THREE.DoubleSide });
  const g = new THREE.CircleGeometry(0.06, 6).rotateX(-Math.PI / 2).translate(0.06, 0, 0);
  const left = new THREE.Mesh(g, wingMat);
  const right = new THREE.Mesh(g, wingMat);
  right.scale.x = -1;
  const body = new THREE.Mesh(shared.blob(), mat('#3B2A20'));
  body.scale.set(0.012, 0.012, 0.05);
  b.add(left, right, body);
  b.userData = { left, right };
  return b;
}

function makeRabbit(seed) {
  const g = new THREE.Group();
  const fur = mat(rand(seed) > 0.5 ? '#F7F3EC' : '#C9A27E');
  const body = new THREE.Mesh(shared.blob(), fur);
  body.scale.set(0.1, 0.09, 0.13);
  body.position.y = 0.09;
  const head = new THREE.Mesh(shared.blob(), fur);
  head.scale.setScalar(0.07);
  head.position.set(0, 0.17, 0.1);
  g.add(body, head);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(shared.blob(), fur);
    ear.scale.set(0.02, 0.07, 0.012);
    ear.position.set(side * 0.03, 0.27, 0.08);
    ear.rotation.z = side * -0.15;
    const eye = new THREE.Mesh(shared.ball(), mat('#2A1E1A'));
    eye.scale.setScalar(0.011);
    eye.position.set(side * 0.035, 0.19, 0.16);
    g.add(ear, eye);
  }
  const tail = new THREE.Mesh(shared.blob(), mat('#FFFFFF'));
  tail.scale.setScalar(0.035);
  tail.position.set(0, 0.1, -0.13);
  g.add(tail);
  return g;
}

function makeSquirrel() {
  const g = new THREE.Group();
  const fur = mat('#B5652E');
  const body = new THREE.Mesh(shared.blob(), fur);
  body.scale.set(0.06, 0.08, 0.07);
  body.position.y = 0.08;
  const head = new THREE.Mesh(shared.blob(), fur);
  head.scale.setScalar(0.05);
  head.position.set(0, 0.17, 0.03);
  const tail = new THREE.Mesh(shared.blob(), mat('#C97A3F'));
  tail.scale.set(0.05, 0.12, 0.05);
  tail.position.set(0, 0.16, -0.08);
  tail.rotation.x = -0.4;
  g.add(body, head, tail);
  return g;
}

// 森のレベル：植えた花の数で、森に来る生きものが増える
export const FOREST_LEVELS = [
  { min: 0, get name() { return t('はじまりの花畑', 'First flower field'); }, get unlock() { return t('ちょうちょ', 'butterflies'); } },
  { min: 3, get name() { return t('小さな花畑', 'Little flower field'); }, get unlock() { return t('小鳥', 'little birds'); } },
  { min: 6, get name() { return t('にぎやかな花畑', 'Lively flower field'); }, get unlock() { return t('うさぎ', 'rabbits'); } },
  { min: 10, get name() { return t('花の森', 'Flower forest'); }, get unlock() { return t('りす', 'squirrels'); } },
  { min: 15, get name() { return t('ひかりの森', 'Forest of light'); }, get unlock() { return t('ホタルと光のつぶ', 'fireflies & glowing motes'); } },
  { min: 25, get name() { return t('妖精の森', 'Fairy forest'); }, get unlock() { return t('鳥の群れ', 'flocks of birds'); } },
  { min: 40, get name() { return t('伝説の花の森', 'Legendary flower forest'); }, get unlock() { return t('虹', 'a rainbow'); } },
];
export function forestLevel(count) {
  let idx = 0;
  FOREST_LEVELS.forEach((l, i) => {
    if (count >= l.min) idx = i;
  });
  return { index: idx, level: idx + 1, ...FOREST_LEVELS[idx], next: FOREST_LEVELS[idx + 1] ?? null };
}

export function createForestWorld() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#DCEBE0', 14, 70);
  const sky = makeSky();
  scene.add(sky);
  const stars = makeStars();
  scene.add(stars);

  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8), new THREE.MeshBasicMaterial({ color: '#FFF4C9', fog: false }));
  scene.add(sunDisc);

  const hemi = new THREE.HemisphereLight('#FFF6E0', '#3F6A2A', 1.45);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#FFE6B8', 2.4);
  scene.add(sun);

  // 虹（たくさん花を植えるとかかる）
  const rainbow = new THREE.Group();
  ['#FF6B6B', '#FFA94D', '#FFE066', '#69DB7C', '#4DABF7', '#9775FA'].forEach((c, i) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(26 - i * 0.9, 0.45, 4, 40, Math.PI),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, fog: false })
    );
    rainbow.add(arc);
  });
  rainbow.position.set(-10, -2, -45);
  rainbow.rotation.y = 0.35;
  scene.add(rainbow);

  const lampMat = new THREE.MeshBasicMaterial({ color: '#FFE3A0' });
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);

  let scenery = null;
  let ground = null;
  let meadow = null;
  let builtR = -1;
  let count = 0;
  let time = 'day';
  const plants = []; // { id, holder, pivot, phase, tap, data }
  const plantLayer = new THREE.Group();
  scene.add(plantLayer);
  let focused = null; // えらんでいる花（カメラが寄る）
  let emptySign = null; // 何も植えていないときの立てふだ

  const birds = [];
  for (let i = 0; i < 9; i++) {
    const b = makeBird(i + 1);
    const flock = i < 4 ? 0 : i < 7 ? 1 : 2 + i;
    b.userData.flock = flock;
    b.userData.offset = new THREE.Vector3((i % 4) * 0.35 - 0.5, (i % 3) * 0.15, (i % 4) * -0.3);
    b.userData.phase = rand(i + 5) * 6;
    scene.add(b);
    birds.push(b);
  }
  const butterflies = [];
  for (let i = 0; i < 7; i++) {
    const b = makeButterfly(i * 3 + 1);
    b.userData.seed = i * 1.7;
    scene.add(b);
    butterflies.push(b);
  }
  const rabbits = [0, 1, 2].map((i) => {
    const r = makeRabbit(i + 4);
    r.userData = { seed: i * 2.3 + 1, hop: rand(i + 77) * 3 };
    scene.add(r);
    return r;
  });
  const squirrel = makeSquirrel();
  scene.add(squirrel);

  const motes = [];
  const moteMat = new THREE.MeshBasicMaterial({ color: '#FFF6C8', transparent: true, opacity: 0.8, fog: false });
  for (let i = 0; i < 30; i++) {
    const m = new THREE.Mesh(shared.ball(), moteMat);
    m.scale.setScalar(0.024);
    m.userData = { a: rand(i + 200) * Math.PI * 2, r: rand(i + 201), y: rand(i + 202) * 1.6, speed: 0.06 + rand(i + 203) * 0.1 };
    scene.add(m);
    motes.push(m);
  }

  const leaves = [];
  const leafGeo = new THREE.CircleGeometry(0.05, 5);
  for (let i = 0; i < 14; i++) {
    // 季節で色を変えるので、1枚ずつの材質
    const l = new THREE.Mesh(leafGeo, new THREE.MeshLambertMaterial({ color: '#8FD174', side: THREE.DoubleSide }));
    l.userData = { seed: i * 3.1, t: rand(i + 300) * 10 };
    scene.add(l);
    leaves.push(l);
  }

  // 雨（線）と雪（つぶ）
  const RAIN = 260;
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(RAIN * 6), 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#C9DDF0', transparent: true, opacity: 0.6 }));
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  const rainDrops = Array.from({ length: RAIN }, (_, i) => ({ a: rand(i + 4000) * Math.PI * 2, r: Math.sqrt(rand(i + 4001)), y: rand(i + 4002) * 7 }));
  const snow = [];
  const snowMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  for (let i = 0; i < 140; i++) {
    const f = new THREE.Mesh(shared.ball(), snowMat);
    f.scale.setScalar(0.03 + rand(i + 4100) * 0.02);
    f.userData = { a: rand(i + 4101) * Math.PI * 2, r: Math.sqrt(rand(i + 4102)), y: rand(i + 4103) * 6, s: 0.25 + rand(i + 4104) * 0.3 };
    f.visible = false;
    scene.add(f);
    snow.push(f);
  }

  // ショップで買った飾り
  const decoLayer = new THREE.Group();
  scene.add(decoLayer);
  let decoIds = [];
  const decos = [];

  // 金色のちょうちょ（タップでしずくがもらえる）
  const golden = makeButterfly(0);
  const goldMat = new THREE.MeshBasicMaterial({ color: '#FFD23F', side: THREE.DoubleSide });
  golden.userData.left.material = goldMat;
  golden.userData.right.material = goldMat;
  golden.scale.setScalar(1.6);
  const goldHit = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  golden.add(goldHit);
  const sparkle = new THREE.Mesh(shared.ball(), new THREE.MeshBasicMaterial({ color: '#FFF3B0', transparent: true, opacity: 0.5 }));
  sparkle.scale.setScalar(0.09);
  golden.add(sparkle);
  golden.visible = false;
  scene.add(golden);

  // 森にいる「わたし」：集中中はベンチで読書、休憩中は散歩、それ以外は花畑のそばに立つ
  let avatar = null;
  let activity = 'stand';
  const avatarHolder = new THREE.Group();
  scene.add(avatarHolder);

  let weather = 'sunny';
  let season = 'summer';
  const SEASON_LEAVES = {
    spring: ['#F7B6CF', '#FCD5E3', '#F5A3C0', '#FFFFFF'],
    summer: ['#8FD174', '#6FB24A', '#A5DB74', '#8FD174'],
    autumn: ['#F07A2E', '#FFC870', '#D9361E', '#F2B233'],
    winter: ['#E8F0F2', '#FFFFFF', '#E8F0F2', '#FFFFFF'],
  };

  const orbit = { azimuth: 0.35, elevation: 0.5, zoom: 1, R: 2.6, auto: true };
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // 植えた数で、来てくれる生きものが増える
  function applyLevel() {
    const lv = forestLevel(count).index;
    butterflies.forEach((b) => (b.visible = time !== 'night'));
    birds.forEach((b, i) => (b.visible = time !== 'night' && (lv >= 5 ? true : lv >= 1 ? i < 2 || i === 8 : false)));
    rabbits.forEach((r, i) => (r.visible = lv >= 2 && (i === 0 || lv >= 4)));
    squirrel.visible = lv >= 3;
    rainbow.visible = lv >= 6 && time !== 'night';
    // 虹は花畑のすぐ奥に、森の大きさに合わせてかける（遠くに置くと、まわりの丘にかくれて見えない）
    const rs = (orbit.R + 5) / 26;
    rainbow.scale.setScalar(rs);
    rainbow.position.set(0, groundHeight(0, -(orbit.R + 3), orbit.R) - 0.6, -(orbit.R + 3));
    rainbow.rotation.y = 0;
    const showMotes = time === 'night' || lv >= 4;
    motes.forEach((m) => (m.visible = showMotes));
    moteMat.color.set(time === 'night' ? '#D9FF7A' : '#FFF6C8');
  }

  // 時間帯と天気から、空と光を決める
  function applyAtmosphere() {
    const t = TIMES[time];
    const grey = weather === 'snow' ? '#D5DCE4' : '#8E99A6';
    const amount = { sunny: 0, cloudy: 0.45, rain: 0.6, snow: 0.45 }[weather];
    paintSky(sky, t, grey, amount);
    scene.fog.color.set(t.fog).lerp(new THREE.Color(grey), amount);
    hemi.color.set(t.hemi[0]);
    hemi.groundColor.set(t.hemi[1]);
    hemi.intensity = t.hemi[2] * (weather === 'sunny' ? 1 : 0.85);
    sun.color.set(t.sun[0]);
    sun.intensity = t.sun[1] * { sunny: 1, cloudy: 0.5, rain: 0.35, snow: 0.55 }[weather];
    sunDisc.visible = weather === 'sunny';
    rain.visible = weather === 'rain';
    snow.forEach((f) => (f.visible = weather === 'snow'));
    if (meadow) meadow.material.color.set(weather === 'snow' ? '#E4ECEA' : '#8FCB5E');
    const lc = SEASON_LEAVES[season];
    leaves.forEach((l, i) => l.material.color.set(lc[i % lc.length]));
  }

  function setWeather(w, s) {
    weather = w ?? 'sunny';
    season = s ?? 'summer';
    applyAtmosphere();
    applyLevel();
  }

  function setTimeOfDay(key) {
    time = TIMES[key] ? key : 'day';
    const t = TIMES[time];
    applyAtmosphere();
    sun.position.set(t.sunPos[0] / 6, Math.max(3, t.sunPos[1] / 6), t.sunPos[2] / 6);
    sunDisc.position.set(...t.sunPos);
    sunDisc.material.color.set(t.disc);
    sunDisc.scale.setScalar(time === 'night' ? 0.7 : time === 'evening' ? 1.3 : 1);
    stars.visible = time === 'night';
    lampMat.color.set(time === 'night' || time === 'evening' ? '#FFD27A' : '#E8DCC0');
    applyLevel();
  }

  function placeDecorations() {
    decoLayer.clear();
    decos.length = 0;
    const R = orbit.R;
    decoIds.forEach((id) => {
      const obj = buildDecoration(id);
      const spot = DECO_SPOTS[id];
      if (!obj || !spot) return;
      if (!spot.sky) {
        const r = R + spot.dist;
        const x = Math.cos(spot.angle) * r;
        const z = Math.sin(spot.angle) * r;
        obj.position.set(x, groundHeight(x, z, R), z);
        // 花畑のほうを向く
        if (spot.face) obj.rotation.y = Math.atan2(-x, -z);
      }
      decoLayer.add(obj);
      decos.push(obj);
    });
  }

  function setAvatar(look) {
    avatarHolder.clear();
    avatar = buildAvatar(look);
    avatar.group.scale.setScalar(1.2);
    avatarHolder.add(avatar.group);
  }

  function setActivity(a) {
    const next = a ?? 'stand';
    if (next === activity && avatar) return;
    activity = next;
    // 読書中・立っているときは、「わたし」が正面に見える向きからながめる
    if (activity !== 'walk') {
      const ang = activity === 'read' ? BENCH_ANGLE : -Math.PI / 2 - 0.35;
      orbit.azimuth = Math.atan2(-Math.cos(ang), -Math.sin(ang));
    }
  }

  function setDecorations(ids) {
    decoIds = ids ?? [];
    placeDecorations();
  }

  function disposeGroup(obj) {
    obj?.traverse((o) => {
      if (o.isMesh) o.geometry.dispose();
    });
  }

  function setForest(forest) {
    count = forest.length;
    const R = meadowRadius(count);
    orbit.R = R;
    // まわりの景色は、花畑の大きさが変わったときだけ作り直す
    if (Math.abs(R - builtR) > 0.01) {
      builtR = R;
      for (const o of [scenery, ground, meadow]) {
        if (!o) continue;
        scene.remove(o);
        if (o === scenery) disposeGroup(o);
        else o.geometry.dispose();
      }
      ground = makeGround(R);
      meadow = makeMeadow(R);
      scenery = buildScenery(R, lampMat);
      scene.add(ground, meadow, scenery);
      applyAtmosphere();
      placeDecorations();
      scene.fog.near = R * 1.6 + 8;
      scene.fog.far = R * 2 + 60;
    }

    // 変わっていない花はそのまま使う（1本動かしたり植えたりするたびに全部を作り直すと、花が多い森で固まるため）
    const old = new Map(plants.map((p) => [p.id, p]));
    plants.length = 0;
    forest.forEach((f, i) => {
      // 場所は「何本目か」で決める（ほかの花を動かしても、この花の場所は変わらない）
      const [x, z] = f.pos ? posToWorld(f.pos, R) : autoPosition(i);
      const sig = `${f.type}|${f.color ?? ''}|${i}`;
      let p = old.get(f.id);
      if (p && p.sig === sig) {
        old.delete(f.id);
      } else {
        const holder = new THREE.Group();
        const flower = isFlower(f.type);
        holder.add(makeShadow(flower ? 0.24 : 0.38));
        const pivot = buildPlant(f.type, WATER_TO_COMPLETE, i, f.color);
        // 自分で育てた木は、花畑に合う大きさにする（まわりの森の木より小さめ）
        pivot.scale.setScalar((flower ? 1.45 : 0.62) * (0.9 + rand(i + 3) * 0.25));
        pivot.rotation.y = rand(i + 9) * Math.PI * 2;
        holder.add(pivot);
        holder.userData.plantId = f.id;
        plantLayer.add(holder);
        p = { id: f.id, index: i, sig, holder, pivot, phase: rand(i + 17) * 6, tap: -10 };
      }
      p.holder.position.x = x;
      p.holder.position.z = z;
      plants.push(p);
    });
    // なくなった花（と、種類や色が変わった花の前の形）を片づける
    for (const p of old.values()) {
      p.holder.traverse((o) => {
        if (o.isMesh && o.geometry.userData.baked) o.geometry.dispose();
      });
      plantLayer.remove(p.holder);
      if (focused === p) focused = null;
    }
    if (emptySign) {
      plantLayer.remove(emptySign);
      emptySign = null;
    }

    if (forest.length === 0) {
      const sign = new THREE.Group();
      const post = new THREE.Mesh(shared.trunk(), mat('#8F6440'));
      post.scale.set(0.035, 0.45, 0.035);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 0.04), mat('#C99A62'));
      board.position.y = 0.4;
      sign.add(post, board);
      sign.rotation.y = 0.3;
      emptySign = sign;
      plantLayer.add(sign);
    }
    applyLevel();
  }

  // カメラ：ふつうは花畑のまん中を見る。花をえらぶと、その花に寄る
  const target = new THREE.Vector3(0, 0.3, 0);
  const focusTarget = new THREE.Vector3(0, 0.3, 0);
  const wantPos = new THREE.Vector3();
  function placeCamera(dt) {
    focusTarget.set(focused ? focused.holder.position.x : 0, focused ? 0.35 : 0.3, focused ? focused.holder.position.z : 0);
    target.lerp(focusTarget, Math.min(1, dt * 3));
    const zoom = focused ? Math.max(orbit.zoom, 2.2) : orbit.zoom;
    const { azimuth: az } = orbit;
    // 引いて見るときは、上から森全体を見おろす
    const el = Math.min(1.35, orbit.elevation + Math.max(0, 1 - zoom) * 0.9);
    // ふつうはカメラが森の木より内側（ひらけた草地の上）に来るようにする
    const far = ((orbit.R + 2.8) / Math.cos(orbit.elevation)) / zoom;
    // 花をえらんだときは、森が広くてもその花のすぐ近くまで寄る
    const d = focused ? Math.min(far, 3) : far;
    const want = wantPos.set(target.x + Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d + 0.3, target.z + Math.cos(az) * Math.cos(el) * d);
    camera.position.lerp(want, Math.min(1, dt * 6));
    const floor = groundHeight(camera.position.x, camera.position.z, orbit.R) + 0.4;
    if (camera.position.y < floor) camera.position.y = floor;
    camera.lookAt(target);
  }

  let elapsed = 0;
  let first = true;
  function update(dt) {
    elapsed += dt;
    const t = elapsed;
    if (orbit.auto && !focused) orbit.azimuth += dt * 0.05;
    placeCamera(first ? 1 : dt);
    first = false;
    const R = orbit.R;

    for (const p of plants) {
      const since = t - p.tap;
      const bounce = since < 2.5 ? Math.sin(since * 12) * Math.exp(-since * 2.4) * 0.3 : 0;
      p.pivot.rotation.z = Math.sin(t * 1.6 + p.phase) * 0.05 + bounce;
      p.pivot.rotation.x = Math.sin(t * 1.1 + p.phase * 2) * 0.03;
      const squash = since < 1 ? 1 + Math.sin(since * 14) * Math.exp(-since * 4) * 0.08 : 1;
      p.holder.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    }

    for (const b of birds) {
      if (!b.visible) continue;
      const u = b.userData;
      const f = u.flock;
      const speed = 0.12 + (f % 3) * 0.03;
      const radius = R + 3 + (f % 3) * 2.5;
      const dir = f % 2 ? -1 : 1;
      const a = t * speed * dir + f * 2.1;
      const tx = -Math.sin(a) * dir;
      const tz = Math.cos(a) * dir;
      const height = 4.4 + (f % 3) * 0.9 + Math.sin(t * 0.4 + f) * 0.5;
      b.position.set(Math.cos(a) * radius + tz * u.offset.x - tx * u.offset.z, height + u.offset.y, Math.sin(a) * radius - tx * u.offset.x - tz * u.offset.z);
      b.rotation.set(0, Math.atan2(tx, tz), -0.25 * dir);
      const glide = Math.sin(t * 0.7 + u.phase) > 0.5 ? 0.25 : 1;
      const flap = Math.sin(t * 9 + u.phase) * 0.7 * glide;
      u.left.rotation.z = flap + 0.1;
      u.right.rotation.z = -flap - 0.1;
    }

    for (const b of butterflies) {
      if (!b.visible) continue;
      const s = b.userData.seed;
      const x = Math.sin(t * 0.23 + s) * R * 0.75 + Math.sin(t * 0.7 + s * 2) * 0.4;
      const z = Math.cos(t * 0.19 + s * 1.3) * R * 0.75 + Math.cos(t * 0.6 + s) * 0.4;
      const dx = x - b.position.x;
      const dz = z - b.position.z;
      b.position.set(x, 0.55 + Math.sin(t * 1.7 + s) * 0.18, z);
      if (Math.abs(dx) + Math.abs(dz) > 1e-4) b.rotation.y = Math.atan2(dx, dz);
      const flap = Math.sin(t * 22 + s * 5) * 1.1;
      b.userData.left.rotation.z = flap;
      b.userData.right.rotation.z = -flap;
    }

    // うさぎ：花畑のふちをぴょんぴょん
    rabbits.forEach((r, i) => {
      if (!r.visible) return;
      const u = r.userData;
      const cycle = (t + u.hop) % 4; // 4秒のうち、2秒はぴょんぴょん、2秒は休む
      const moving = cycle < 2;
      const a = u.seed + Math.floor((t + u.hop) / 4) * 0.35 * (i % 2 ? -1 : 1) + (moving ? (cycle / 2) * 0.35 * (i % 2 ? -1 : 1) : 0.35 * (i % 2 ? -1 : 1));
      const rr = R + 0.15;
      r.position.set(Math.cos(a) * rr, moving ? Math.abs(Math.sin(cycle * Math.PI * 3)) * 0.12 : 0, Math.sin(a) * rr);
      r.rotation.y = -a + (i % 2 ? Math.PI : 0);
    });

    // りす：切り株のそばで、ときどき立ち上がる
    if (squirrel.visible) {
      const a = PATH_ANGLE - 0.5;
      squirrel.position.set(Math.cos(a) * (R + 0.7), 0, Math.sin(a) * (R + 0.7));
      squirrel.rotation.y = t * 0.3;
      const up = Math.sin(t * 1.3) > 0.6;
      squirrel.scale.set(1, up ? 1.2 : 1, 1);
    }

    for (const m of motes) {
      if (!m.visible) continue;
      const u = m.userData;
      u.y += dt * u.speed;
      if (u.y > 2.2) u.y = 0.1;
      const r = u.r * (R + 1.5);
      m.position.set(Math.cos(u.a + t * 0.05) * r + Math.sin(t + u.a) * 0.15, u.y, Math.sin(u.a + t * 0.05) * r);
      m.scale.setScalar(Math.sin(t * 2.2 + u.a * 5) > -0.4 ? 0.026 : 0.001);
    }

    if (avatar) {
      if (activity === 'read') {
        // ベンチ（小道のわき）にすわる
        const a = BENCH_ANGLE;
        const r = R + 0.85;
        // 座面（ベンチの高さ 0.275）に、太ももの裏がちょうど乗る高さ
        avatarHolder.position.set(Math.cos(a) * r, -0.057, Math.sin(a) * r);
        avatarHolder.rotation.y = -a - Math.PI / 2;
        avatarHolder.translateZ(-0.02);
      } else if (activity === 'walk') {
        // 花畑のふち（花と茂みのあいだ）を、ぐるっと散歩
        const r = R - 0.7;
        const a = t * (0.32 / r);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        avatarHolder.position.set(x, 0, z);
        avatarHolder.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
        // さわっていないときは、カメラがゆっくり「わたし」を追いかける（花畑ごしに見える向き）
        if (orbit.auto && !focused) {
          const want = Math.atan2(-Math.cos(a), -Math.sin(a));
          let diff = want - orbit.azimuth;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          orbit.azimuth += diff * Math.min(1, dt * 0.8);
        }
      } else {
        const a = -Math.PI / 2 - 0.35;
        const r = R - 0.6;
        avatarHolder.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        avatarHolder.rotation.y = Math.atan2(-avatarHolder.position.x, -avatarHolder.position.z);
      }
      try {
        avatar.pose(activity, t);
      } catch {
        // 「わたし」のポーズでエラーが起きても、森は動かし続ける
      }
    }

    for (const o of decos) {
      // 飾りの動きでエラーが起きても、ほかの動きは止めない
      try {
        o.userData.animate?.(t);
      } catch {
        o.userData.animate = null;
      }
      if (o.userData.floating) {
        const a = t * 0.06;
        o.position.set(Math.cos(a) * (R + 2), 4.2 + Math.sin(t * 0.6) * 0.3, Math.sin(a) * (R + 2));
        o.rotation.y = t * 0.1;
      }
    }

    if (rain.visible) {
      const arr = rainGeo.attributes.position.array;
      const area = R + 6;
      rainDrops.forEach((d, i) => {
        d.y -= dt * 9;
        if (d.y < 0) d.y += 7;
        const x = Math.cos(d.a) * d.r * area + target.x;
        const z = Math.sin(d.a) * d.r * area + target.z;
        const k = i * 6;
        arr[k] = x;
        arr[k + 1] = d.y;
        arr[k + 2] = z;
        arr[k + 3] = x + 0.02;
        arr[k + 4] = d.y + 0.28;
        arr[k + 5] = z;
      });
      rainGeo.attributes.position.needsUpdate = true;
    }
    if (weather === 'snow') {
      const area = R + 6;
      for (const f of snow) {
        const u = f.userData;
        u.y -= dt * u.s;
        if (u.y < 0) u.y += 6;
        f.position.set(Math.cos(u.a) * u.r * area + Math.sin(t + u.a * 3) * 0.2, u.y, Math.sin(u.a) * u.r * area);
      }
    }

    if (golden.visible) {
      const x = Math.sin(t * 0.31) * R * 0.6 + Math.sin(t * 0.9) * 0.3;
      const z = Math.cos(t * 0.27) * R * 0.6;
      const dx = x - golden.position.x;
      const dz = z - golden.position.z;
      golden.position.set(x, 0.75 + Math.sin(t * 1.9) * 0.15, z);
      if (Math.abs(dx) + Math.abs(dz) > 1e-4) golden.rotation.y = Math.atan2(dx, dz);
      const flap = Math.sin(t * 20) * 1.1;
      golden.userData.left.rotation.z = flap;
      golden.userData.right.rotation.z = -flap;
      sparkle.scale.setScalar(0.07 + Math.abs(Math.sin(t * 4)) * 0.05);
    }

    for (const l of leaves) {
      const u = l.userData;
      u.t += dt;
      if (u.t > 9) {
        u.t = 0;
        u.seed += 7.3;
      }
      const a = rand(u.seed) * Math.PI * 2;
      const r = R + 0.8 + rand(u.seed + 1) * 2.5;
      const k = u.t / 9;
      l.position.set(Math.cos(a) * r + Math.sin(u.t * 1.3) * 0.4, 3.2 * (1 - k), Math.sin(a) * r + Math.cos(u.t * 1.1) * 0.4);
      l.rotation.set(u.t * 2, u.t * 1.3, u.t);
    }
  }

  function setAspect(aspect) {
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 52 : 40;
    camera.updateProjectionMatrix();
  }

  function pickTree(nx, ny) {
    raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
    const hit = raycaster.intersectObjects(plantLayer.children, true)[0];
    if (!hit) return null;
    let o = hit.object;
    while (o && !o.userData.plantId) o = o.parent;
    return o ? plants.find((p) => p.id === o.userData.plantId) : null;
  }

  // 金色のちょうちょをタップしたか
  function pickGolden(nx, ny) {
    if (!golden.visible) return false;
    raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
    return raycaster.intersectObject(golden, true).length > 0;
  }

  function groundPoint(nx, ny) {
    raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
    const p = new THREE.Vector3();
    return raycaster.ray.intersectPlane(groundPlane, p) ? p : null;
  }

  function moveTree(p, x, z) {
    const R = orbit.R;
    const d = Math.hypot(x, z);
    const max = R * 0.9;
    if (d > max) {
      x *= max / d;
      z *= max / d;
    }
    p.holder.position.x = x;
    p.holder.position.z = z;
    return worldToPos(x, z, R);
  }

  setTimeOfDay('day');

  return {
    scene,
    camera,
    orbit,
    setForest,
    setTimeOfDay,
    setWeather,
    setDecorations,
    setAvatar,
    setActivity,
    pickGolden,
    setGolden: (on) => {
      golden.visible = !!on && time !== 'night';
    },
    update,
    setAspect,
    pickTree,
    groundPoint,
    moveTree,
    shake: (p) => {
      p.tap = elapsed;
    },
    lift: (p, on) => {
      p.holder.position.y = on ? 0.12 : 0;
    },
    // 花に寄る（null で元にもどる）
    focus: (id) => {
      focused = id ? (plants.find((p) => p.id === id) ?? null) : null;
    },
    setAuto: (on) => {
      orbit.auto = on;
    },
    resetView: () => {
      focused = null;
      orbit.zoom = 1;
      orbit.elevation = 0.5;
      orbit.auto = true;
    },
  };
}

function bumpyCylinder(rTop, rBottom, h, seg, seed, amount) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, seg, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    if (Math.hypot(x, z) < 0.01) continue;
    const a = Math.atan2(z, x);
    const k = 1 + (Math.sin(a * 5 + seed) * 0.5 + Math.sin(a * 11 + seed * 2) * 0.5) * amount;
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return g;
}

// いま育てている花を1本だけ見せるシーン（くるくる回る）
export function createSingleTreeWorld() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#5C8A3A', 1.6));
  const sun = new THREE.DirectionalLight('#FFF3D6', 2.2);
  sun.position.set(3, 6, 4);
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const stand = new THREE.Group();
  scene.add(stand);

  const base = new THREE.Mesh(bumpyCylinder(0.36, 0.33, 0.07, 18, 4, 0.04), mat('#86C45E'));
  base.position.y = -0.035;
  const soil = new THREE.Mesh(bumpyCylinder(0.33, 0.22, 0.16, 18, 5, 0.05), mat('#9B6B43'));
  soil.position.y = -0.15;
  stand.add(base, soil);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const t = new THREE.Mesh(shared.cone(), mat(i % 2 ? '#5E9E3A' : '#9DD46F'));
    t.scale.set(0.025, 0.07, 0.025);
    t.position.set(Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27);
    stand.add(t);
  }

  let plant = null;
  let tap = -10;
  let elapsed = 0;

  function setTree(type, water, color) {
    if (plant) {
      stand.remove(plant);
      plant.traverse((o) => o.isMesh && o.geometry.userData.baked && o.geometry.dispose());
    }
    plant = buildPlant(type, water, 0, color);
    stand.add(plant);
    const box = new THREE.Box3().setFromObject(plant);
    const height = Math.max(0.3, box.max.y);
    const d = height * 2.1 + 0.9;
    camera.position.set(0, height * 0.6 + 0.3, d);
    camera.lookAt(0, height * 0.42 - 0.04, 0);
  }

  function update(dt) {
    elapsed += dt;
    stand.rotation.y += dt * 0.35;
    if (plant) {
      const since = elapsed - tap;
      const bounce = since < 2.5 ? Math.sin(since * 12) * Math.exp(-since * 2.4) * 0.25 : 0;
      plant.rotation.z = Math.sin(elapsed * 1.5) * 0.04 + bounce;
    }
  }

  function setAspect(aspect) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }

  return {
    scene,
    camera,
    setTree,
    update,
    setAspect,
    shake: () => {
      tap = elapsed;
    },
    spin: (d) => {
      stand.rotation.y += d;
    },
  };
}
