import * as THREE from 'three';
import { t } from '../i18n';

// 森にいる「わたし」（3Dの人）。見た目は設定の avatar で変えられる。
// buildAvatar(look) → { group, pose(name, t) }
//   pose: 'walk'（歩く）| 'read'（すわって本を読む）| 'stand'（立っている）
// 大きさ：身長 およそ 1.0（足もとが y = 0）。
// 体は「関節」でつながっている（腰→ひざ→足首、肩→ひじ→手）ので、すき間なく自然に動く。

export const DEFAULT_AVATAR = {
  body: 'girl', // 'girl' | 'boy'
  hair: 'long',
  hairColor: '#3B2A20',
  skin: '#F6D3B8',
  outfit: 'tshirt', // 'tshirt' | 'shirt' | 'hoodie' | 'dress'
  top: '#F28FA8', // 上の服の色
  bottom: 'skirt', // 'pants' | 'shorts' | 'skirt'
  bottomColor: '#4A5A8A',
  shoes: '#3A3030',
};

const opt = (id, ja, en) => ({
  id,
  get label() {
    return t(ja, en);
  },
});

export const AVATAR_OPTIONS = {
  body: [opt('girl', '女の子', 'Girl'), opt('boy', '男の子', 'Boy')],
  hair: [
    opt('short', 'ショート', 'Short'),
    opt('spiky', 'ツンツン', 'Spiky'),
    opt('mash', 'マッシュ', 'Mushroom'),
    opt('bob', 'ボブ', 'Bob'),
    opt('long', 'ロング', 'Long'),
    opt('wavy', 'ゆるふわ', 'Wavy'),
    opt('ponytail', 'ポニーテール', 'Ponytail'),
    opt('twintails', 'ツインテール', 'Twin tails'),
    opt('bun', 'おだんご', 'Bun'),
    opt('braid', 'みつあみ', 'Braid'),
  ],
  hairColor: ['#1E1612', '#3B2A20', '#6B4428', '#A0683A', '#E3B75E', '#C9C4D6', '#E27A9A', '#5A7FD0'],
  skin: ['#FBE2CF', '#F6D3B8', '#E9BE98', '#C98E64', '#9A6544', '#6E452E'],
  outfit: [opt('tshirt', 'Tシャツ', 'T-shirt'), opt('shirt', 'シャツ', 'Shirt'), opt('hoodie', 'パーカー', 'Hoodie'), opt('dress', 'ワンピース', 'Dress')],
  top: ['#F28FA8', '#7FB8E0', '#9BD46F', '#FFD54A', '#FFFFFF', '#7A6FD6', '#E8774A', '#3A3F4A'],
  bottom: [opt('pants', 'ズボン', 'Pants'), opt('shorts', '短パン', 'Shorts'), opt('skirt', 'スカート', 'Skirt')],
  bottomColor: ['#4A5A8A', '#2E3440', '#8A6A4A', '#C9B79C', '#D9453B', '#5E9E3A', '#E9E4DA'],
  shoes: ['#3A3030', '#FFFFFF', '#C0392B', '#3D6FB8', '#8A6A4A'],
};

// ---- 材質と形（使い回す） ----
const mats = new Map();
function m(color, side) {
  const key = color + (side ? 'd' : '');
  if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color, side: side ? THREE.DoubleSide : THREE.FrontSide }));
  return mats.get(key);
}
const geos = new Map();
function geo(key, make) {
  if (!geos.has(key)) geos.set(key, make());
  return geos.get(key);
}
const SPHERE = () => geo('sphere', () => new THREE.SphereGeometry(1, 20, 14));
// 半径 r・全体の長さ len のカプセル。上はしが原点で、下へのびる（手足・髪の束）
const capsule = (r, len) =>
  geo(`cap:${r}:${len}`, () => new THREE.CapsuleGeometry(r, Math.max(0.001, len - r * 2), 6, 12).translate(0, -len / 2, 0));
const CYL = () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 14).translate(0, -0.5, 0));
const BOX = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));

function mesh(g, color, { s = [1, 1, 1], p = [0, 0, 0], r = [0, 0, 0], side = false } = {}) {
  const x = new THREE.Mesh(g, m(color, side));
  x.scale.set(...s);
  x.position.set(...p);
  x.rotation.set(...r);
  return x;
}

// 手足の1本ぶん：半径 r・長さ len のカプセル（関節の位置が原点）
function segment(color, r, len) {
  // 関節の丸みが重なるよう、少し上から始める
  return mesh(capsule(r, len + r), color, { p: [0, r * 0.5, 0] });
}

// 回転体（胴・スカート）：profile = [[半径, 高さ], ...]
function lathe(key, profile) {
  return geo(`lathe:${key}`, () => new THREE.LatheGeometry(profile.map(([rr, y]) => new THREE.Vector2(rr, y)), 24));
}

// すわったときのスカート：太ももの上にかぶさって、ひざの方へのびる布
// （腰の座標で：太ももは +z 方向へ、高さ y = -0.02 にある）
// L: 前への長さ、flare: すそがどれだけ広がるか、droop: すそがどれだけ下にたれるか
function seatedSkirtGeo(L, flare, droop) {
  return geo(`seated:${L}:${flare}:${droop}`, () => {
    const SU = 10; // 長さの方向
    const SV = 16; // まわりの方向（左わき → 上 → 右わき）
    const pos = [];
    const idx = [];
    const SIDE = Math.PI / 2 + 0.45; // わきの下まで布がたれる
    for (let i = 0; i <= SU; i++) {
      const u = i / SU;
      const z = -0.07 + u * (L + 0.07); // おしりの後ろから、すそまで
      const ahead = Math.max(0, z) / L; // 0: 腰 → 1: すそ
      const halfW = 0.1 + flare * ahead; // 横はば（すそで広がる）
      const halfH = 0.06 + 0.012 * ahead; // 高さ（太ももを包むふくらみ）
      for (let j = 0; j <= SV; j++) {
        const th = -SIDE + (j / SV) * SIDE * 2;
        let x = halfW * Math.sin(th);
        let y = -0.02 + halfH * Math.cos(th);
        // わきは座面の方へたれる。すそは前に少したれる
        const sideness = Math.max(0, Math.abs(th) - 1.0) / (SIDE - 1.0);
        y -= sideness * (0.012 + 0.02 * ahead);
        x *= 1 + sideness * 0.08;
        y -= droop * Math.pow(ahead, 3);
        // おしりの後ろは、腰に向かって少し細く
        if (z < 0) x *= 1 + (z / 0.07) * 0.12;
        pos.push(x, y, z);
      }
    }
    for (let i = 0; i < SU; i++) {
      for (let j = 0; j < SV; j++) {
        const a0 = i * (SV + 1) + j;
        const b0 = a0 + SV + 1;
        idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}

// ---- 髪 ----
// 頭の中心は (0, HEAD_Y, 0)、半径 HR
const HR = 0.105;
const HEAD_Y = 0.1;

// 頭をおおう髪（顔の前だけあける）。open: 顔の前をあける角度（ラジアン）、down: どこまで下をおおうか（0〜π）
function hairShell(key, open, down, scale = 1.07) {
  return geo(`shell:${key}`, () => {
    const start = Math.PI / 2 + open / 2;
    return new THREE.SphereGeometry(HR * scale, 24, 16, start, Math.PI * 2 - open, 0, down);
  });
}

function buildHair(head, style, color) {
  const add = (g, opts) => {
    const x = mesh(g, color, opts);
    head.add(x);
    return x;
  };
  // 頭のてっぺん（どの髪型も）
  add(hairShell('cap', 0.0001, Math.PI * 0.42, 1.06), { p: [0, HEAD_Y, -0.004] });
  // 前髪（おでこにかかる部分）：顔の前だけ、はば w（ラジアン）
  const bangs = (len = 0.36, w = 1.25) =>
    add(
      geo(`bangs${len}${w}`, () => new THREE.SphereGeometry(HR * 1.075, 24, 12, Math.PI / 2 - w / 2, w, 0, Math.PI * len)),
      { p: [0, HEAD_Y + 0.003, 0.002], side: true }
    );
  // 横と後ろ（顔の前はあける）
  const sides = (down, open = 1.6, scale = 1.09) => add(hairShell(`side${down}${open}${scale}`, open, Math.PI * down, scale), { p: [0, HEAD_Y, -0.006], side: true });

  switch (style) {
    case 'short':
      bangs(0.3, 1.1);
      sides(0.55, 1.9, 1.075);
      break;
    case 'spiky': {
      sides(0.5, 2.0, 1.07);
      const cone = geo('cone', () => new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0));
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const tilt = 0.5 + (i % 3) * 0.15;
        head.add(
          mesh(cone, color, {
            s: [0.032, 0.07, 0.032],
            p: [Math.sin(a) * 0.05, HEAD_Y + 0.08, Math.cos(a) * 0.05 - 0.01],
            r: [Math.cos(a) * tilt, 0, -Math.sin(a) * tilt],
          })
        );
      }
      bangs(0.26, 1.0);
      break;
    }
    case 'mash':
      add(hairShell('mash', 1.5, Math.PI * 0.6, 1.12), { p: [0, HEAD_Y + 0.005, -0.004], side: true });
      bangs(0.42, 1.7);
      break;
    case 'bob':
      sides(0.72, 1.55, 1.13);
      bangs(0.36, 1.3);
      break;
    case 'long':
    case 'wavy': {
      sides(0.7, 1.55, 1.12);
      bangs(0.36, 1.25);
      // 背中にかかる長い髪
      head.add(mesh(SPHERE(), color, { s: [0.115, 0.2, 0.06], p: [0, HEAD_Y - 0.14, -0.065] }));
      for (const side of [-1, 1]) head.add(mesh(SPHERE(), color, { s: [0.04, 0.13, 0.04], p: [side * 0.085, HEAD_Y - 0.1, -0.01] }));
      if (style === 'wavy') {
        for (let i = 0; i < 7; i++) {
          const a = (i / 6) * Math.PI - Math.PI / 2;
          head.add(mesh(SPHERE(), color, { s: [0.04, 0.045, 0.04], p: [Math.sin(a) * 0.1, HEAD_Y - 0.25 + Math.abs(Math.cos(a)) * 0.02, -0.05 - Math.cos(a) * 0.03] }));
        }
      }
      break;
    }
    case 'ponytail': {
      sides(0.55, 1.75, 1.08);
      bangs(0.34, 1.2);
      head.add(mesh(SPHERE(), '#F28FA8', { s: [0.022, 0.022, 0.022], p: [0, HEAD_Y + 0.05, -0.105] }));
      const tail = new THREE.Group();
      tail.position.set(0, HEAD_Y + 0.05, -0.11);
      tail.add(mesh(capsule(0.033, 0.19), color, { s: [1, 1, 0.85], r: [0.35, 0, 0] }));
      head.add(tail);
      head.userData.swing = tail;
      break;
    }
    case 'twintails': {
      sides(0.55, 1.75, 1.08);
      bangs(0.34, 1.25);
      const tails = [];
      for (const side of [-1, 1]) {
        head.add(mesh(SPHERE(), '#F28FA8', { s: [0.02, 0.02, 0.02], p: [side * 0.1, HEAD_Y + 0.04, -0.03] }));
        const tail = new THREE.Group();
        tail.position.set(side * 0.105, HEAD_Y + 0.04, -0.035);
        tail.add(mesh(capsule(0.029, 0.2), color, { s: [1, 1, 0.9], r: [0.15, 0, side * 0.25] }));
        head.add(tail);
        tails.push(tail);
      }
      head.userData.swings = tails;
      break;
    }
    case 'bun':
      sides(0.55, 1.8, 1.08);
      bangs(0.32, 1.15);
      head.add(mesh(SPHERE(), color, { s: [0.055, 0.05, 0.055], p: [0, HEAD_Y + 0.11, -0.04] }));
      break;
    case 'braid': {
      sides(0.6, 1.65, 1.09);
      bangs(0.34, 1.2);
      const braid = new THREE.Group();
      braid.position.set(0, HEAD_Y - 0.03, -0.1);
      for (let i = 0; i < 6; i++) {
        braid.add(mesh(SPHERE(), color, { s: [0.028 - i * 0.002, 0.03, 0.026], p: [i % 2 ? 0.006 : -0.006, -i * 0.042, -i * 0.006] }));
      }
      braid.add(mesh(SPHERE(), '#F28FA8', { s: [0.016, 0.012, 0.016], p: [0, -0.25, -0.036] }));
      head.add(braid);
      head.userData.swing = braid;
      break;
    }
    default:
      bangs();
      sides(0.6);
  }
}

// ---- 顔 ----
function buildFace(head, skin, hairColor) {
  const f = (g, c, o) => head.add(mesh(g, c, o));
  f(SPHERE(), skin, { s: [HR, HR * 1.06, HR * 0.98], p: [0, HEAD_Y, 0] });
  for (const side of [-1, 1]) {
    const x = side * 0.036;
    f(SPHERE(), '#2A1E1A', { s: [0.013, 0.017, 0.008], p: [x, HEAD_Y - 0.008, 0.096] }); // 目
    f(SPHERE(), '#FFFFFF', { s: [0.004, 0.005, 0.003], p: [x + 0.004, HEAD_Y - 0.002, 0.103] }); // 目の光
    f(BOX(), hairColor, { s: [0.022, 0.005, 0.004], p: [x, HEAD_Y + 0.022, 0.098], r: [0, 0, -side * 0.12] }); // まゆ
    f(SPHERE(), '#F4A0A8', { s: [0.016, 0.009, 0.004], p: [side * 0.058, HEAD_Y - 0.032, 0.088] }); // ほっぺ
    f(SPHERE(), skin, { s: [0.016, 0.024, 0.014], p: [side * 0.103, HEAD_Y - 0.008, 0] }); // 耳
  }
  f(SPHERE(), '#E8A98E', { s: [0.007, 0.006, 0.006], p: [0, HEAD_Y - 0.024, 0.104] }); // 鼻
  // 口（にっこり）
  head.add(
    mesh(geo('smile', () => new THREE.TorusGeometry(0.014, 0.0035, 6, 12, Math.PI)), '#C8505A', {
      p: [0, HEAD_Y - 0.042, 0.096],
      r: [0, 0, Math.PI],
    })
  );
}

export function buildAvatar(look = DEFAULT_AVATAR) {
  const a = { ...DEFAULT_AVATAR, ...look };
  const girl = a.body === 'girl';
  const dress = a.outfit === 'dress';
  const root = new THREE.Group();

  // 腰（ここから上下に体がつながる）
  const HIP = 0.5;
  const hips = new THREE.Group();
  hips.position.y = HIP;
  root.add(hips);
  const spine = new THREE.Group(); // 上半身（腰を中心にひねる）
  hips.add(spine);

  // ---- 足：腰 → ひざ → 足首 ----
  const legColorTop = dress || a.bottom === 'skirt' || a.bottom === 'shorts' ? a.skin : a.bottomColor;
  const legColorLow = a.bottom === 'pants' && !dress ? a.bottomColor : a.skin;
  const legs = [-1, 1].map((side) => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.052, -0.02, 0);
    thigh.add(segment(legColorTop, 0.043, 0.23));
    const knee = new THREE.Group();
    knee.position.y = -0.22;
    knee.add(segment(legColorLow, 0.037, 0.22));
    const ankle = new THREE.Group();
    ankle.position.y = -0.21;
    ankle.add(mesh(SPHERE(), a.shoes, { s: [0.042, 0.03, 0.075], p: [0, -0.012, 0.022] })); // くつ
    ankle.add(mesh(BOX(), '#FFFFFF', { s: [0.07, 0.008, 0.13], p: [0, -0.037, 0.02] })); // くつ底
    knee.add(ankle);
    thigh.add(knee);
    hips.add(thigh);
    return { thigh, knee, ankle };
  });

  // ---- 腰まわり・服の下 ----
  let skirtStand = null;
  let skirtSit = null;
  hips.add(mesh(SPHERE(), dress ? a.top : a.bottomColor, { s: [0.098, 0.065, 0.072] }));
  if (dress || a.bottom === 'skirt') {
    const skirtProfile = dress
      ? [
          [0.09, 0.02],
          [0.12, -0.08],
          [0.16, -0.2],
          [0.162, -0.205],
        ]
      : [
          [0.09, 0.02],
          [0.12, -0.06],
          [0.15, -0.15],
          [0.152, -0.155],
        ];
    const color = dress ? a.top : a.bottomColor;
    // 立っているとき・歩くとき：ふわっと広がるスカート
    skirtStand = mesh(lathe(dress ? 'dress' : 'skirt', skirtProfile), color, { s: [1, 1, 0.8], side: true });
    hips.add(skirtStand);
    // すわったとき：腰まわりの短い部分 ＋ 太ももにかぶさる布
    skirtSit = new THREE.Group();
    skirtSit.add(
      mesh(
        lathe('waist', [
          [0.09, 0.02],
          [0.105, -0.02],
          [0.11, -0.035],
        ]),
        color,
        { s: [1, 1, 0.8], side: true }
      )
    );
    skirtSit.add(mesh(seatedSkirtGeo(dress ? 0.21 : 0.19, dress ? 0.05 : 0.045, dress ? 0.035 : 0.025), color, { side: true }));
    skirtSit.visible = false;
    hips.add(skirtSit);
  } else if (a.bottom === 'shorts') {
    // 短パンは、太ももの上半分だけ
    legs.forEach((leg) => leg.thigh.add(mesh(capsule(0.05, 0.14), a.bottomColor, { p: [0, 0.02, 0] })));
  }

  // ---- 胴 ----
  const chest = girl ? 0.088 : 0.098;
  spine.add(
    mesh(
      lathe(girl ? 'torsoG' : 'torsoB', [
        [0.0, 0.0],
        [0.088, 0.0],
        [0.082, 0.07],
        [chest, 0.17],
        [girl ? 0.098 : 0.11, 0.25],
        [0.07, 0.3],
        [0.0, 0.31],
      ]),
      a.top,
      { s: [1, 1, 0.74] }
    )
  );
  if (a.outfit === 'shirt') {
    // えりとボタン
    for (const side of [-1, 1]) spine.add(mesh(BOX(), '#FFFFFF', { s: [0.05, 0.03, 0.01], p: [side * 0.025, 0.285, 0.05], r: [0.3, 0, side * 0.5] }));
    for (let i = 0; i < 3; i++) spine.add(mesh(SPHERE(), '#FFFFFF', { s: [0.007, 0.007, 0.004], p: [0, 0.22 - i * 0.06, 0.074 - i * 0.002] }));
  }
  if (a.outfit === 'hoodie') {
    spine.add(mesh(geo('hood', () => new THREE.TorusGeometry(0.06, 0.028, 8, 16, Math.PI * 1.3)), a.top, { p: [0, 0.3, -0.03], r: [Math.PI / 2 + 0.3, 0, Math.PI * 0.85] }));
    spine.add(mesh(BOX(), '#FFFFFF', { s: [0.004, 0.07, 0.004], p: [-0.025, 0.24, 0.074] }));
    spine.add(mesh(BOX(), '#FFFFFF', { s: [0.004, 0.07, 0.004], p: [0.025, 0.24, 0.074] }));
    spine.add(mesh(BOX(), a.top, { s: [0.11, 0.05, 0.012], p: [0, 0.07, 0.066] })); // ポケット
  }
  if (dress) spine.add(mesh(CYL(), '#FFFFFF', { s: [0.09, 0.012, 0.068], p: [0, 0.07, 0] })); // ベルト

  // ---- 首と頭（首は胴の中から頭の中まで通して、すき間ができないように） ----
  spine.add(mesh(CYL(), a.skin, { s: [0.03, 0.1, 0.03], p: [0, 0.37, 0] }));
  const head = new THREE.Group();
  head.position.y = 0.355;
  head.scale.setScalar(1.18); // 少し大きめの頭で、かわいく
  spine.add(head);
  buildFace(head, a.skin, a.hairColor);
  buildHair(head, a.hair, a.hairColor);

  // ---- 腕：肩 → ひじ → 手 ----
  const longSleeve = a.outfit === 'hoodie' || a.outfit === 'shirt';
  const arms = [-1, 1].map((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (girl ? 0.108 : 0.12), 0.265, 0);
    shoulder.add(segment(longSleeve ? a.top : a.skin, 0.028, 0.15));
    shoulder.add(mesh(capsule(0.035, longSleeve ? 0.16 : 0.09), a.top, { p: [0, 0.02, 0] })); // そで
    const elbow = new THREE.Group();
    elbow.position.y = -0.14;
    elbow.add(segment(longSleeve ? a.top : a.skin, 0.025, 0.13));
    elbow.add(mesh(SPHERE(), a.skin, { s: [0.028, 0.032, 0.024], p: [0, -0.135, 0.004] })); // 手
    shoulder.add(elbow);
    spine.add(shoulder);
    return { shoulder, elbow };
  });

  // ---- 本（読むときだけ）。背（とじ目）を軸に、左右に開いた形 ----
  const book = new THREE.Group();
  const OPEN = 0.24;
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    g.add(mesh(BOX(), '#B03A2E', { s: [0.085, 0.006, 0.12], p: [side * 0.0425, 0, 0] }));
    g.add(mesh(BOX(), '#FFF8E7', { s: [0.08, 0.012, 0.112], p: [side * 0.04, 0.008, 0] }));
    // 文字の行
    for (let i = 0; i < 5; i++) g.add(mesh(BOX(), '#B8AE98', { s: [0.06, 0.001, 0.004], p: [side * 0.04, 0.0145, -0.04 + i * 0.02] }));
    g.rotation.z = side * OPEN;
    book.add(g);
  }
  const flip = new THREE.Group();
  flip.position.y = 0.016;
  const flipPage = mesh(BOX(), '#FFFDF4', { s: [0.078, 0.002, 0.108], p: [0.039, 0, 0] });
  flip.add(flipPage);
  book.add(flip);
  book.visible = false;
  spine.add(book);

  const setLeg = (leg, hip, knee, foot = 0) => {
    leg.thigh.rotation.set(hip, 0, 0);
    leg.knee.rotation.set(knee, 0, 0);
    leg.ankle.rotation.set(foot, 0, 0);
  };
  const setArm = (arm, sx, sz, el) => {
    arm.shoulder.rotation.set(sx, 0, sz);
    arm.elbow.rotation.set(el, 0, 0);
  };
  const hairSwing = (amount) => {
    const s = head.userData.swing;
    if (s) s.rotation.x = amount;
    head.userData.swings?.forEach((x, i) => (x.rotation.x = amount * (i ? 1 : 0.8)));
  };

  function pose(name, time) {
    book.visible = name === 'read';
    // スカートは、すわっているかどうかで形を切りかえる
    if (skirtStand) {
      skirtStand.visible = name !== 'read';
      skirtSit.visible = name === 'read';
      skirtStand.rotation.set(0, 0, 0);
    }
    if (name === 'walk') {
      // 歩く：足は「ふみだす→けりだす」、ひざは前にふるときに曲がる。腕は足と反対にふる
      const p = time * 6.2;
      [0, 1].forEach((i) => {
        const ph = p + i * Math.PI;
        const swing = Math.sin(ph);
        const knee = 0.06 + 0.7 * Math.max(0, Math.cos(ph));
        setLeg(legs[i], -0.42 * swing, knee, -0.25 * Math.max(0, -swing) + 0.1 * Math.max(0, swing));
        setArm(arms[i], 0.38 * swing, (i ? -1 : 1) * 0.07, -0.25 - 0.25 * Math.max(0, -swing));
      });
      hips.position.y = HIP + 0.012 * Math.cos(p * 2) - 0.006;
      if (skirtStand) skirtStand.rotation.set(0.04 * Math.cos(p * 2), 0, 0.03 * Math.sin(p));
      hips.rotation.set(0, 0.07 * Math.sin(p), 0.02 * Math.sin(p));
      spine.rotation.set(0.04, -0.12 * Math.sin(p), -0.02 * Math.sin(p));
      head.rotation.set(-0.03, 0.06 * Math.sin(p) + Math.sin(time * 0.7) * 0.15, 0);
      hairSwing(0.15 + 0.12 * Math.sin(p * 2));
      return;
    }
    if (name === 'read') {
      // ベンチにすわって、ひざの上で本を読む
      hips.position.y = 0.34;
      hips.rotation.set(0, 0, 0);
      spine.rotation.set(0.12, 0, 0);
      legs.forEach((leg) => setLeg(leg, -1.5, 1.5, 0.05));
      book.position.set(0, 0.15, 0.17);
      book.rotation.set(-0.7, 0, 0);

      // 6秒ごとに1枚めくる：右手がページをつまんで、右から左へくるっと
      const CYCLE = 6;
      const k = (time % CYCLE) / CYCLE;
      const start = 0.78;
      let turn = 0;
      let reach = 0;
      if (k > start - 0.08 && k < start) reach = (k - (start - 0.08)) / 0.08;
      if (k >= start) {
        const q = Math.min(1, (k - start) / 0.16);
        turn = q * q * (3 - 2 * q);
        reach = 1 - Math.max(0, (k - start - 0.12) / 0.1);
      }
      reach = Math.max(0, Math.min(1, reach));
      flip.rotation.z = OPEN + turn * (Math.PI - 2 * OPEN);
      flip.visible = k > start - 0.08;
      flipPage.rotation.z = Math.sin(turn * Math.PI) * -0.25;

      setArm(arms[0], -0.55, 0.25, -1.1);
      setArm(arms[1], -0.55 - reach * 0.25, -0.25 - reach * 0.12 + turn * (1 - turn) * 0.8, -1.1 + reach * 0.2);
      const scan = (time * 0.9) % 1;
      head.rotation.set(
        0.35 + Math.sin(time * 0.5) * 0.03 + turn * (1 - turn) * 0.2,
        (scan < 0.85 ? -0.08 + (scan / 0.85) * 0.16 : 0.08 - ((scan - 0.85) / 0.15) * 0.16) * (1 - reach),
        0
      );
      hairSwing(0.1);
      return;
    }
    // 立っている：ゆっくり呼吸して、ときどき体重を移す
    const b = Math.sin(time * 1.6);
    const shift = Math.sin(time * 0.4);
    hips.position.y = HIP - 0.004 + b * 0.002;
    hips.rotation.set(0, 0, shift * 0.025);
    spine.rotation.set(0, 0, -shift * 0.02);
    setLeg(legs[0], 0.02, 0.04 + Math.max(0, shift) * 0.1);
    setLeg(legs[1], -0.02, 0.04 + Math.max(0, -shift) * 0.1);
    setArm(arms[0], 0.05 + b * 0.02, 0.1, -0.12);
    setArm(arms[1], 0.05 - b * 0.02, -0.1, -0.12);
    head.rotation.set(0, Math.sin(time * 0.35) * 0.35, Math.sin(time * 0.5) * 0.04);
    hairSwing(0.08);
  }

  pose('stand', 0);
  return { group: root, pose };
}

// 設定画面のプレビュー用：「わたし」だけのシーン（くるっと回る・ときどき歩く）
export function createAvatarWorld() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#7A9A60', 1.6));
  const sun = new THREE.DirectionalLight('#FFF3D6', 2.1);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 28), new THREE.MeshLambertMaterial({ color: '#8FCB5E' }));
  ground.position.y = -0.025;
  scene.add(ground);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 20);
  camera.position.set(0, 0.8, 2.5);
  camera.lookAt(0, 0.52, 0);
  const holder = new THREE.Group();
  scene.add(holder);
  let av = null;
  let time = 0;
  return {
    scene,
    camera,
    setLook(look) {
      holder.clear();
      av = buildAvatar(look);
      holder.add(av.group);
    },
    update(dt) {
      time += dt;
      holder.rotation.y = Math.sin(time * 0.5) * 0.8;
      av?.pose(Math.sin(time * 0.25) > 0.2 ? 'walk' : 'stand', time);
    },
    setAspect(asp) {
      camera.aspect = asp;
      camera.updateProjectionMatrix();
    },
  };
}
