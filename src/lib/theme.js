// アプリ全体で使う色と文字サイズ
export const colors = {
  bg: '#F7F5F0',
  card: '#FFFFFF',
  text: '#2B2A27',
  sub: '#75706A',
  faint: '#A9A39A',
  border: '#E8E3D9',
  track: '#EEE9DF',
  work: '#EF6F5E',
  break: '#3FAE7A',
  longBreak: '#3A9DB5',
  water: '#3B86D1',
  premium: '#D19A1E',
  danger: '#D2493D',
};

// tint はモードごとの背景色、soft はリングの下地の色
export const MODES = {
  work: { label: '集中タイム', short: '集中', color: colors.work, tint: '#FDEDE9', soft: '#F8D3CB', icon: '✏️' },
  break: { label: '休憩タイム', short: '休憩', color: colors.break, tint: '#E5F5EC', soft: '#C4E8D4', icon: '☕' },
  longBreak: { label: '長い休憩', short: '長い休憩', color: colors.longBreak, tint: '#E2F2F6', soft: '#C1E2EB', icon: '🛋️' },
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
