import { t } from './i18n';
// 森をもっと楽しくするしくみ：しずくコイン・ショップ・毎日のミッション・天気と季節

// ---- しずくコイン ----
export const COIN = {
  perSet: 10, // 1セット（水やり1回）ごと
  plant: 30, // 森に植えたとき
  login: 10, // 毎日はじめて開いたとき
  golden: 5, // 金色のちょうちょをつかまえたとき
  rainBonus: 2, // 雨の日は水やりのコインが2倍
};
export const GOLDEN_INTERVAL = 20 * 60 * 1000; // 金色のちょうちょは20分に1回

// ---- ショップ ----
// kind: 'deco'（森の飾り。買うと森に置かれる）| 'tool'（使うどうぐ）
export const SHOP = [
  { id: 'sign', kind: 'deco', get name() { return t('ようこその看板', 'Welcome sign'); }, emoji: '🪧', price: 40, get desc() { return t('森の入り口に立つ、かわいい看板', 'A cute sign at the forest entrance'); } },
  { id: 'birdhouse', kind: 'deco', get name() { return t('小鳥の巣箱', 'Birdhouse'); }, emoji: '🐦', price: 60, get desc() { return t('小鳥がとまりにくる巣箱', 'A birdhouse where little birds visit'); } },
  { id: 'swing', kind: 'deco', get name() { return t('木のブランコ', 'Wooden swing'); }, emoji: '🛝', price: 100, get desc() { return t('風でゆらゆらゆれるブランコ', 'A swing that sways in the breeze'); } },
  { id: 'windmill', kind: 'deco', get name() { return t('風車', 'Windmill'); }, emoji: '🌬️', price: 120, get desc() { return t('くるくる回る小さな風車', 'A little windmill that spins round and round'); } },
  { id: 'fountain', kind: 'deco', get name() { return t('噴水', 'Fountain'); }, emoji: '⛲', price: 150, get desc() { return t('花畑のそばの、石の噴水', 'A stone fountain by the flower field'); } },
  { id: 'cabin', kind: 'deco', get name() { return t('森の小屋', 'Forest cabin'); }, emoji: '🛖', price: 200, get desc() { return t('勉強の休けいにぴったりの小屋', 'A cozy cabin for study breaks'); } },
  { id: 'balloon', kind: 'deco', get name() { return t('気球', 'Hot-air balloon'); }, emoji: '🎈', price: 250, get desc() { return t('森の上をふわふわ浮かぶ気球', 'A balloon floating over the forest'); } },
  { id: 'fertilizer', kind: 'tool', get name() { return t('肥料', 'Fertilizer'); }, emoji: '🧪', price: 30, get desc() { return t('いま育てている花や木に、水やり1回分', 'Gives one watering to your current plant'); } },
  { id: 'luckySeed', kind: 'tool', get name() { return t('幸運のおまもり', 'Lucky charm'); }, emoji: '🍀', price: 80, get desc() { return t('次にえらぶ種が、レアな色になりやすい（5倍）', 'Your next seed is 5x more likely to be a rare color'); } },
];
export const getShopItem = (id) => SHOP.find((s) => s.id === id);

// ---- 日付 ----
export function dayKeyOf(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

// ---- 毎日のミッション（日付ごとに3つ） ----
// check(ctx) → { value, goal }。ctx = { sets, minutes, flags }
const MISSION_POOL = [
  { id: 'sets2', emoji: '💧', get title() { return t('2セット勉強する', 'Study 2 sets'); }, reward: 20, check: (c) => ({ value: c.sets, goal: 2 }) },
  { id: 'sets4', emoji: '🔥', get title() { return t('4セット勉強する', 'Study 4 sets'); }, reward: 40, check: (c) => ({ value: c.sets, goal: 4 }) },
  { id: 'min60', emoji: '⏰', get title() { return t('合計60分勉強する', 'Study 60 minutes total'); }, reward: 30, check: (c) => ({ value: c.minutes, goal: 60 }) },
  { id: 'min30', emoji: '⏱️', get title() { return t('合計30分勉強する', 'Study 30 minutes total'); }, reward: 15, check: (c) => ({ value: c.minutes, goal: 30 }) },
  { id: 'photo', emoji: '📸', get title() { return t('森の写真を撮る', 'Take a photo of your forest'); }, reward: 10, check: (c) => ({ value: c.flags.photo ? 1 : 0, goal: 1 }) },
  { id: 'tap', emoji: '👆', get title() { return t('森の花や木をタップして見る', 'Tap a flower or tree in your forest'); }, reward: 5, check: (c) => ({ value: c.flags.tap ? 1 : 0, goal: 1 }) },
  { id: 'zukan', emoji: '📖', get title() { return t('図鑑をひらく', 'Open the plant book'); }, reward: 5, check: (c) => ({ value: c.flags.zukan ? 1 : 0, goal: 1 }) },
  { id: 'golden', emoji: '🦋', get title() { return t('金色のちょうちょをつかまえる', 'Catch the golden butterfly'); }, reward: 15, check: (c) => ({ value: c.flags.golden ? 1 : 0, goal: 1 }) },
];

export function todaysMissions(key = dayKeyOf()) {
  // 勉強のミッションを1つは必ず入れる
  const study = MISSION_POOL.filter((m) => /^(sets|min)/.test(m.id));
  const other = MISSION_POOL.filter((m) => !/^(sets|min)/.test(m.id));
  const first = study[Math.floor(hash(`${key}a`) * study.length)];
  // 2つめは森で遊ぶミッション、3つめはどちらでも（同じなかまの勉強ミッションは重ねない）
  const others = [...other].sort((a, b) => hash(key + a.id) - hash(key + b.id));
  const family = first.id.replace(/\d+$/, '');
  const third = [...others.slice(1), ...study.filter((m) => m !== first && !m.id.startsWith(family))].sort(
    (a, b) => hash(`${key}c${a.id}`) - hash(`${key}c${b.id}`)
  )[0];
  return [first, others[0], third];
}

export function missionProgress(m, ctx) {
  const { value, goal } = m.check(ctx);
  return { value: Math.min(value, goal), goal, done: value >= goal };
}

// ---- 季節と天気 ----
export function seasonOf(date = new Date()) {
  const m = date.getMonth() + 1;
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}
export const SEASONS = {
  spring: { get label() { return t('春', 'Spring'); }, emoji: '🌸' },
  summer: { get label() { return t('夏', 'Summer'); }, emoji: '🌻' },
  autumn: { get label() { return t('秋', 'Autumn'); }, emoji: '🍁' },
  winter: { get label() { return t('冬', 'Winter'); }, emoji: '⛄' },
};

export const WEATHERS = {
  sunny: { get label() { return t('晴れ', 'Sunny'); }, icon: 'sunny', note: '' },
  cloudy: { get label() { return t('くもり', 'Cloudy'); }, icon: 'cloudy', note: '' },
  rain: { get label() { return t('雨', 'Rain'); }, icon: 'rainy', get note() { return t('雨の日は、水やりのしずくが2倍！', 'Rainy days give double drops for watering!'); } },
  snow: { get label() { return t('雪', 'Snow'); }, icon: 'snow', get note() { return t('雪の日は森がまっ白に', 'On snowy days the forest turns white'); } },
};

// その日の天気（日付で決まるので、1日の中では変わらない）
export function weatherOf(date = new Date()) {
  const r = hash(`w${dayKeyOf(date)}`);
  const season = seasonOf(date);
  if (season === 'winter' && r < 0.3) return 'snow';
  if (r < 0.62) return 'sunny';
  if (r < 0.82) return 'cloudy';
  return season === 'winter' ? 'snow' : 'rain';
}

// 今日の勉強の数（ミッション用）
export function missionContext(study) {
  const today = dayKeyOf();
  const list = study.sessions.filter((s) => s.date === today);
  const daily = study.daily?.date === today ? study.daily : { flags: {}, claimed: {}, login: false };
  return {
    ctx: {
      sets: list.reduce((n, s) => n + Math.max(1, Math.floor(s.minutes / study.settings.workMinutes)), 0),
      minutes: list.reduce((n, s) => n + s.minutes, 0),
      flags: daily.flags,
    },
    daily,
  };
}

// 受けとれるごほうびの数（森の画面のバッジ用）
export function claimableCount(study) {
  const { ctx, daily } = missionContext(study);
  const missions = todaysMissions().filter((m) => missionProgress(m, ctx).done && !daily.claimed[m.id]).length;
  return missions + (daily.login ? 0 : 1);
}
