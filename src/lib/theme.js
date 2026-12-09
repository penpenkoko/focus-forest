import { t } from './i18n';
// アプリ全体で使う色と文字サイズ
// シンプルな配色：白と灰色を基本に、緑を1色だけアクセントに使う
export const colors = {
  bg: '#F7F8F7', // ほぼ白の背景
  card: '#FFFFFF',
  text: '#1F2B23', // 深い森の色
  sub: '#56665A',
  faint: '#8E9A90',
  border: '#E4E7E4',
  track: '#ECEFEC',
  accent: '#2F7D52', // 森の緑
  work: '#2F7D52',
  break: '#3F8CA8', // 湖の青
  longBreak: '#7A6CC8',
  water: '#3F8CA8',
  premium: '#C08A2A',
  danger: '#C8533F',
  forest: '#1E3A2A', // タブバーなどの濃い緑
  cream: '#F4E9C8',
};

// tint はモードごとの背景色、soft はリングの下地の色
// 集中と休憩が、ぱっと見てわかるように背景の色を変える（集中＝みどり、休憩＝水色、長い休憩＝むらさき）
// banner はタイマー上の大きな表示、mark は背景にうすく出す絵
export const MODES = {
  work: { get label() { return t('集中', 'Focus'); }, get short() { return t('集中', 'Focus'); }, color: colors.work, tint: '#E4EFE2', soft: '#C9DFCB', sky: ['#FFFFFF', '#FFFFFF'], glow: '#7CC48E', icon: '🔥', get banner() { return t('集中', 'Focus'); }, mark: '📖' },
  break: { get label() { return t('休憩', 'Break'); }, get short() { return t('休憩', 'Break'); }, color: colors.break, tint: '#E1EDF1', soft: '#C4DCE6', sky: ['#FFFFFF', '#FFFFFF'], glow: '#86C9DE', icon: '☕', get banner() { return t('休憩', 'Break'); }, mark: '☕' },
  longBreak: { get label() { return t('長い休憩', 'Long break'); }, get short() { return t('長い休憩', 'Long break'); }, color: colors.longBreak, tint: '#EAE7F4', soft: '#D5D1EE', sky: ['#FFFFFF', '#FFFFFF'], glow: '#AFA4EA', icon: '🌙', get banner() { return t('長い休憩', 'Long break'); }, mark: '🌙' },
};

// 数字用の丸みのある字体（_layout.js で読み込む）
export const fonts = {
  number: 'Nunito_800ExtraBold',
  numberBold: 'Nunito_700Bold',
};

// 科目に割り当てる色（順番に使う）
export const SUBJECT_COLORS = [
  '#EF6F5E', '#3B86D1', '#3FAE7A', '#D19A1E', '#8E5BB5', '#E07B39', '#3A9DB5', '#C04F82',
];

// 横向き・大きな画面での中身の最大の幅
export const CONTENT_MAX_WIDTH = 640;

export const font = {
  title: 26,
  heading: 18,
  body: 16,
  small: 13,
};
