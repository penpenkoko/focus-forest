// アプリ全体で使う色と文字サイズ
export const colors = {
  bg: '#F6F7F5',
  card: '#FFFFFF',
  text: '#1B1D1A',
  sub: '#6B706A',
  faint: '#A6ABA4',
  border: '#E7E9E5',
  track: '#EDEFEB',
  accent: '#22A06B',
  work: '#22A06B',
  break: '#3A8FB7',
  longBreak: '#6B6FD6',
  water: '#3A8FB7',
  premium: '#C8921A',
  danger: '#D2493D',
};

// tint はモードごとの背景色、soft はリングの下地の色
export const MODES = {
  work: { label: '集中', short: '集中', color: colors.work, tint: '#FFFFFF', soft: '#E3F3EA', icon: '' },
  break: { label: '休憩', short: '休憩', color: colors.break, tint: '#FFFFFF', soft: '#E1EEF4', icon: '' },
  longBreak: { label: '長い休憩', short: '長い休憩', color: colors.longBreak, tint: '#FFFFFF', soft: '#E7E8F8', icon: '' },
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
