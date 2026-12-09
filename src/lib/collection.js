import { getTreeType, normalizeType, TREE_TYPES } from './treeStages';
import { t } from './i18n';

// 図鑑のしくみ
// - 花や木には「色」がいくつもある。どの色が咲くかは、種をえらんだときに決まる（咲くまでお楽しみ）
// - どの種類にも、めったに咲かない「金色」のレアがある
// - 植えた数が増えると、新しい種が解放される（プレミアムならすべてすぐ育てられる）

const GOLD = { id: 'gold', get name() { return t('きらきら金色', 'Sparkling gold'); }, hex: '#F2C230', rare: true, weight: 0.05 };

export const COLORS = {
  tulip: [
    { id: 'red', get name() { return t('赤', 'Red'); }, hex: '#EE4B57' },
    { id: 'pink', get name() { return t('ピンク', 'Pink'); }, hex: '#FF8FA3' },
    { id: 'yellow', get name() { return t('黄色', 'Yellow'); }, hex: '#FFC93C' },
    { id: 'orange', get name() { return t('オレンジ', 'Orange'); }, hex: '#F57C2B' },
    { id: 'purple', get name() { return t('むらさき', 'Purple'); }, hex: '#A55FD0' },
    { id: 'white', get name() { return t('白', 'White'); }, hex: '#F4F1EA' },
    GOLD,
  ],
  sunflower: [
    { id: 'yellow', get name() { return t('黄色', 'Yellow'); }, hex: '#FFC21A' },
    { id: 'lemon', get name() { return t('レモン', 'Lemon'); }, hex: '#FFE45C' },
    { id: 'orange', get name() { return t('オレンジ', 'Orange'); }, hex: '#F59A1E' },
    { id: 'velvet', get name() { return t('ベルベット', 'Velvet'); }, hex: '#B5532A' },
    GOLD,
  ],
  rose: [
    { id: 'red', get name() { return t('赤', 'Red'); }, hex: '#E0304A' },
    { id: 'pink', get name() { return t('ピンク', 'Pink'); }, hex: '#FF7A8F' },
    { id: 'white', get name() { return t('白', 'White'); }, hex: '#F6EFEA' },
    { id: 'yellow', get name() { return t('黄色', 'Yellow'); }, hex: '#FFD45C' },
    { id: 'blue', get name() { return t('青いバラ', 'Blue rose'); }, hex: '#6F8FE8', rare: true, weight: 0.08 },
    GOLD,
  ],
  lavender: [
    { id: 'purple', get name() { return t('むらさき', 'Purple'); }, hex: '#9C7FE0' },
    { id: 'lilac', get name() { return t('うすむらさき', 'Lilac'); }, hex: '#C3B1F0' },
    { id: 'white', get name() { return t('白', 'White'); }, hex: '#EFECF6' },
    { id: 'pink', get name() { return t('ピンク', 'Pink'); }, hex: '#E59AD0' },
    GOLD,
  ],
  daisy: [
    { id: 'white', get name() { return t('白', 'White'); }, hex: '#FFFFFF' },
    { id: 'pink', get name() { return t('ピンク', 'Pink'); }, hex: '#FFC1D9' },
    { id: 'yellow', get name() { return t('黄色', 'Yellow'); }, hex: '#FFE680' },
    { id: 'sky', get name() { return t('水色', 'Sky blue'); }, hex: '#A9D8FF' },
    GOLD,
  ],
  cosmos: [
    { id: 'pink', get name() { return t('ピンク', 'Pink'); }, hex: '#F79AC0' },
    { id: 'white', get name() { return t('白', 'White'); }, hex: '#FAF6F8' },
    { id: 'deep', get name() { return t('濃いピンク', 'Deep pink'); }, hex: '#D9488A' },
    { id: 'yellow', get name() { return t('黄色', 'Yellow'); }, hex: '#F5D547' },
    { id: 'choco', get name() { return t('チョコレート', 'Chocolate'); }, hex: '#6A2A22', rare: true, weight: 0.06 },
    GOLD,
  ],
  gerbera: [
    { id: 'red', get name() { return t('赤', 'Red'); }, hex: '#E8343B' },
    { id: 'orange', get name() { return t('オレンジ', 'Orange'); }, hex: '#F7882F' },
    { id: 'yellow', get name() { return t('黄色', 'Yellow'); }, hex: '#FFD23F' },
    { id: 'pink', get name() { return t('ピンク', 'Pink'); }, hex: '#FF7FAE' },
    { id: 'white', get name() { return t('白', 'White'); }, hex: '#FAF7F0' },
    GOLD,
  ],
  hydrangea: [
    { id: 'blue', get name() { return t('青', 'Blue'); }, hex: '#6F9BE8' },
    { id: 'purple', get name() { return t('むらさき', 'Purple'); }, hex: '#9B7FD9' },
    { id: 'pink', get name() { return t('ピンク', 'Pink'); }, hex: '#F29BC4' },
    { id: 'white', get name() { return t('白', 'White'); }, hex: '#F3F5F0' },
    { id: 'green', get name() { return t('ライムグリーン', 'Lime green'); }, hex: '#B8D98A' },
    GOLD,
  ],
  lily: [
    { id: 'white', get name() { return t('白', 'White'); }, hex: '#FAF8F2' },
    { id: 'pink', get name() { return t('ピンク', 'Pink'); }, hex: '#F07AA8' },
    { id: 'orange', get name() { return t('オレンジ', 'Orange'); }, hex: '#F0782E' },
    { id: 'yellow', get name() { return t('黄色', 'Yellow'); }, hex: '#F8D347' },
    GOLD,
  ],
  oak: [
    { id: 'green', get name() { return t('緑', 'Green'); }, hex: '#4E9A3F' },
    { id: 'lime', get name() { return t('黄緑', 'Lime'); }, hex: '#8CC63F' },
    { id: 'deep', get name() { return t('深緑', 'Deep green'); }, hex: '#2E6B30' },
    GOLD,
  ],
  pine: [
    { id: 'green', get name() { return t('緑', 'Green'); }, hex: '#2F7A4D' },
    { id: 'teal', get name() { return t('青緑', 'Teal'); }, hex: '#2F6F7A' },
    { id: 'snow', get name() { return t('雪げしょう', 'Snowy'); }, hex: '#DDE9EC' },
    GOLD,
  ],
  sakura: [
    { id: 'pink', get name() { return t('ピンク', 'Pink'); }, hex: '#F5A3C0' },
    { id: 'white', get name() { return t('白', 'White'); }, hex: '#FBEFF3' },
    { id: 'deep', get name() { return t('濃いピンク', 'Deep pink'); }, hex: '#E46A97' },
    GOLD,
  ],
  maple: [
    { id: 'red', get name() { return t('赤', 'Red'); }, hex: '#D9361E' },
    { id: 'orange', get name() { return t('だいだい', 'Amber'); }, hex: '#F07A2E' },
    { id: 'yellow', get name() { return t('黄色', 'Yellow'); }, hex: '#F2B233' },
    GOLD,
  ],
  palm: [
    { id: 'green', get name() { return t('緑', 'Green'); }, hex: '#4F9A3A' },
    { id: 'lime', get name() { return t('黄緑', 'Lime'); }, hex: '#93C83E' },
    GOLD,
  ],
};

// 植えた本数でひらく種（プレミアムならすべて）
export const UNLOCK_AT = {
  tulip: 0,
  oak: 0,
  daisy: 1,
  cosmos: 2,
  sunflower: 3,
  gerbera: 4,
  sakura: 5,
  lavender: 7,
  maple: 9,
  hydrangea: 10,
  rose: 12,
  lily: 14,
  pine: 15,
  palm: 20,
};

export function isUnlocked(type, plantedCount, premium) {
  return premium || plantedCount >= (UNLOCK_AT[type] ?? 0);
}

export function colorsOf(type) {
  return COLORS[normalizeType(type)];
}

export function getColor(type, colorId) {
  const list = colorsOf(type);
  return list.find((c) => c.id === colorId) ?? list[0];
}

// 種をえらんだときに、咲く色を決める（ふつうの色は同じくらい、レアはまれ）
// boost：レアの出やすさ（幸運のおまもりで5倍）
export function rollColor(type, random = Math.random, boost = 1) {
  const list = colorsOf(type);
  const rareWeight = list.filter((c) => c.rare).reduce((s, c) => s + c.weight * boost, 0);
  const normal = list.filter((c) => !c.rare);
  const each = (1 - rareWeight) / normal.length;
  let r = random();
  for (const c of list) {
    r -= c.rare ? c.weight * boost : each;
    if (r <= 0) return c.id;
  }
  return list[0].id;
}

// 色からイラスト用の明るい・ふつう・暗い色を作る
export function shades(hex) {
  const n = parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const mix = (t, to) => rgb.map((v) => Math.round(v + (to - v) * t));
  const toHex = (a) => `#${a.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  // 白っぽい色は、暗い色をあまり暗くしない（灰色に見えないように）
  const lum = (rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11) / 255;
  return [toHex(mix(0.4, 255)), hex, toHex(mix(0.32 * (1 - lum * 0.6), 0))];
}

const key = (type, colorId) => `${normalizeType(type)}:${colorId ?? colorsOf(type)[0].id}`;

// 図鑑の集まりぐあい
export function dexSummary(forest) {
  const found = new Map(); // 'tulip:red' → { count, first }
  forest.forEach((f) => {
    const k = key(f.type, f.color);
    const e = found.get(k);
    if (e) e.count += 1;
    else found.set(k, { count: 1, first: f.completedAt });
  });
  const total = TREE_TYPES.reduce((s, t) => s + COLORS[t.id].length, 0);
  const species = TREE_TYPES.map((t) => {
    const colors = COLORS[t.id].map((c) => ({ ...c, ...(found.get(`${t.id}:${c.id}`) ?? { count: 0 }) }));
    const count = colors.reduce((s, c) => s + c.count, 0);
    const firsts = colors.filter((c) => c.first).map((c) => c.first);
    return { ...t, colors, count, found: colors.filter((c) => c.count > 0).length, first: firsts.length ? Math.min(...firsts) : null };
  });
  return { found: found.size, total, ratio: found.size / total, species };
}

export function isNewEntry(forest, type, colorId) {
  const k = key(type, colorId);
  return !forest.some((f) => key(f.type, f.color) === k);
}

export function isNewSpecies(forest, type) {
  const t = normalizeType(type);
  return !forest.some((f) => normalizeType(f.type) === t);
}

// 図鑑の称号
export const DEX_TITLES = [
  { ratio: 0, get name() { return t('植物図鑑ビギナー', 'Plant book beginner'); } },
  { ratio: 0.1, get name() { return t('見習い植物学者', 'Apprentice botanist'); } },
  { ratio: 0.25, get name() { return t('花さがしの名人', 'Flower-finding master'); } },
  { ratio: 0.5, get name() { return t('森の植物学者', 'Forest botanist'); } },
  { ratio: 0.75, get name() { return t('花と木の博士', 'Doctor of flowers & trees'); } },
  { ratio: 1, get name() { return t('伝説の植物博士', 'Legendary botanist'); } },
];
export function dexTitle(ratio) {
  let i = 0;
  DEX_TITLES.forEach((d, k) => {
    if (ratio >= d.ratio - 1e-9) i = k;
  });
  return { ...DEX_TITLES[i], next: DEX_TITLES[i + 1] ?? null };
}

export function colorLabel(type, colorId) {
  const t = getTreeType(type);
  const c = getColor(type, colorId);
  return `${t.name}（${c.name}）`;
}
