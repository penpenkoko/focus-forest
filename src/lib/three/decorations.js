import * as THREE from 'three';
import { mat, shared } from './treeModels';

// ショップで買える森の飾り（3D）。buildDecoration(id) → THREE.Group
// userData.animate(t) があれば、毎フレーム動かす

const WOOD = '#A0703F';
const WOOD_DARK = '#6E4A2A';
const STONE = '#B9B4AA';

function box(w, h, d, color) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
}

function post(h, r = 0.03, color = WOOD_DARK) {
  const m = new THREE.Mesh(shared.trunk(), mat(color));
  m.scale.set(r, h, r);
  return m;
}

const BUILD = {
  sign() {
    const g = new THREE.Group();
    g.add(post(0.55));
    const board = box(0.6, 0.28, 0.04, '#D9A86A');
    board.position.y = 0.5;
    const trim = box(0.64, 0.04, 0.05, WOOD_DARK);
    trim.position.y = 0.65;
    // 看板の花かざり
    const f1 = new THREE.Mesh(shared.ball(), mat('#FF8FA3'));
    f1.scale.setScalar(0.04);
    f1.position.set(-0.26, 0.66, 0.03);
    const f2 = new THREE.Mesh(shared.ball(), mat('#FFE07A'));
    f2.scale.setScalar(0.04);
    f2.position.set(0.26, 0.66, 0.03);
    g.add(board, trim, f1, f2);
    return g;
  },

  birdhouse() {
    const g = new THREE.Group();
    g.add(post(0.7));
    const house = box(0.18, 0.2, 0.18, '#7FB8E0');
    house.position.y = 0.8;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.12, 4), mat('#D9453B'));
    roof.position.y = 0.96;
    roof.rotation.y = Math.PI / 4;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.035, 10), mat('#2A1E1A'));
    hole.position.set(0, 0.82, 0.091);
    const bird = new THREE.Mesh(shared.blob(), mat('#F2C230'));
    bird.scale.set(0.045, 0.04, 0.055);
    bird.position.set(0, 1.03, 0.02);
    g.add(house, roof, hole, bird);
    g.userData.animate = (t) => {
      bird.position.y = 1.03 + Math.abs(Math.sin(t * 3)) * 0.02;
      bird.rotation.y = Math.sin(t * 0.8) * 0.8;
    };
    return g;
  },

  swing() {
    const g = new THREE.Group();
    for (const x of [-0.35, 0.35]) {
      for (const z of [-0.18, 0.18]) {
        const p = post(0.95, 0.025);
        p.position.set(x, 0, z);
        p.rotation.x = z > 0 ? -0.18 : 0.18;
        g.add(p);
      }
    }
    const bar = new THREE.Mesh(shared.trunk(), mat(WOOD_DARK));
    bar.scale.set(0.025, 0.8, 0.025);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0.4, 0.92, 0);
    g.add(bar);
    const seatPivot = new THREE.Group();
    seatPivot.position.y = 0.92;
    const seat = box(0.26, 0.03, 0.12, WOOD);
    seat.position.y = -0.62;
    for (const x of [-0.11, 0.11]) {
      const rope = post(0.62, 0.006, '#D9C9A8');
      rope.position.set(x, -0.62, 0);
      seatPivot.add(rope);
    }
    seatPivot.add(seat);
    g.add(seatPivot);
    g.userData.animate = (t) => {
      seatPivot.rotation.x = Math.sin(t * 1.4) * 0.35;
    };
    return g;
  },

  windmill() {
    const g = new THREE.Group();
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 1.1, 8), mat('#F2EBDD'));
    tower.position.y = 0.55;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 8), mat('#D9453B'));
    cap.position.y = 1.2;
    const door = box(0.1, 0.16, 0.02, WOOD_DARK);
    door.position.set(0, 0.08, 0.2);
    const hub = new THREE.Group();
    hub.position.set(0, 1.0, 0.16);
    for (let i = 0; i < 4; i++) {
      const blade = box(0.08, 0.5, 0.01, '#FFFFFF');
      blade.position.y = 0.27;
      const arm = new THREE.Group();
      arm.rotation.z = (i / 4) * Math.PI * 2;
      arm.add(blade);
      hub.add(arm);
    }
    g.add(tower, cap, door, hub);
    g.userData.animate = (t) => {
      hub.rotation.z = t * 1.2;
    };
    return g;
  },

  fountain() {
    const g = new THREE.Group();
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.16, 16), mat(STONE));
    basin.position.y = 0.08;
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(0.37, 16).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: '#6EC6E8', transparent: true, opacity: 0.85 })
    );
    water.position.y = 0.165;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.4, 8), mat(STONE));
    pillar.position.y = 0.3;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.06, 12), mat(STONE));
    bowl.position.y = 0.5;
    g.add(basin, water, pillar, bowl);
    const drops = [];
    const dropMat = new THREE.MeshBasicMaterial({ color: '#BFE8FA', transparent: true, opacity: 0.85 });
    for (let i = 0; i < 10; i++) {
      const d = new THREE.Mesh(shared.ball(), dropMat);
      d.scale.setScalar(0.018);
      g.add(d);
      drops.push(d);
    }
    g.userData.animate = (t) => {
      drops.forEach((d, i) => {
        const k = (t * 0.8 + i / drops.length) % 1;
        const a = (i / drops.length) * Math.PI * 2;
        const r = 0.05 + k * 0.25;
        d.position.set(Math.cos(a) * r, 0.55 + Math.sin(k * Math.PI) * 0.18 - k * 0.3, Math.sin(a) * r);
      });
    };
    return g;
  },

  cabin() {
    const g = new THREE.Group();
    const body = box(0.9, 0.55, 0.7, '#B07B4A');
    body.position.y = 0.275;
    g.add(body);
    // 丸太のすじ
    for (let i = 0; i < 4; i++) {
      const log = box(0.92, 0.025, 0.72, WOOD_DARK);
      log.position.y = 0.08 + i * 0.13;
      g.add(log);
    }
    const roofGeo = new THREE.CylinderGeometry(0.01, 0.62, 0.4, 4, 1);
    const roof = new THREE.Mesh(roofGeo, mat('#7A3E2A'));
    roof.position.y = 0.75;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.15, 1, 0.95);
    const door = box(0.18, 0.32, 0.02, '#5A3A1E');
    door.position.set(0, 0.16, 0.36);
    const win = box(0.16, 0.14, 0.02, '#FFE3A0');
    win.position.set(0.28, 0.33, 0.36);
    const chimney = box(0.1, 0.25, 0.1, '#8E8A82');
    chimney.position.set(-0.22, 0.85, -0.1);
    g.add(roof, door, win, chimney);
    const smoke = [];
    const smokeMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.5 });
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(shared.blob(), smokeMat);
      g.add(s);
      smoke.push(s);
    }
    g.userData.animate = (t) => {
      smoke.forEach((s, i) => {
        const k = (t * 0.25 + i / smoke.length) % 1;
        s.position.set(-0.22 + Math.sin(k * 4 + i) * 0.05, 1.0 + k * 0.7, -0.1);
        s.scale.setScalar(0.05 + k * 0.08);
      });
    };
    return g;
  },

  balloon() {
    const g = new THREE.Group();
    const ball = new THREE.Group();
    const colors = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF'];
    for (let i = 0; i < 8; i++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.5, 4, 10, (i / 8) * Math.PI * 2, Math.PI / 4), mat(colors[i % 4]));
      seg.scale.set(1, 1.15, 1);
      ball.add(seg);
    }
    ball.position.y = 0.9;
    const basket = box(0.22, 0.16, 0.22, WOOD);
    basket.position.y = 0.1;
    g.add(ball, basket);
    for (const [x, z] of [
      [-0.1, -0.1],
      [0.1, -0.1],
      [-0.1, 0.1],
      [0.1, 0.1],
    ]) {
      const rope = post(0.45, 0.004, '#5A3A1E');
      rope.position.set(x, 0.18, z);
      g.add(rope);
    }
    g.userData.floating = true;
    return g;
  },
};

export function buildDecoration(id) {
  const make = BUILD[id];
  return make ? make() : null;
}

// 飾りを置く場所（花畑のまわり。小道と池はよける）：angle（ラジアン）と、花畑のふちからの距離
export const DECO_SPOTS = {
  sign: { angle: Math.PI / 2 - 0.32, dist: 0.9, face: true },
  birdhouse: { angle: 0.25, dist: 1.4 },
  swing: { angle: 2.7, dist: 2.2, face: true },
  windmill: { angle: -0.45, dist: 2.8, face: true },
  fountain: { angle: -1.25, dist: 1.7 },
  cabin: { angle: 0.95, dist: 3.0, face: true },
  balloon: { angle: 0, dist: 0, sky: true },
};
