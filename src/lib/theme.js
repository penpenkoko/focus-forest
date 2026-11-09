// アプリ全体で使う色と文字サイズ
export const colors = {
  bg: '#F6F3EA',
  card: '#FFFFFF',
  text: '#2E2B26',
  sub: '#6F695E',
  faint: '#A39C8E',
  border: '#E6E0D2',
  track: '#ECE6D8',
  work: '#E0614F',
  break: '#3A9D6A',
  longBreak: '#2F8A9E',
  water: '#3B82C4',
  premium: '#C9971A',
  danger: '#C8463A',
};

export const MODES = {
  work: { label: '集中タイム', short: '集中', color: colors.work },
  break: { label: '休憩タイム', short: '休憩', color: colors.break },
  longBreak: { label: '長い休憩', short: '長い休憩', color: colors.longBreak },
};

// 科目に割り当てる色（順番に使う）
export const SUBJECT_COLORS = [
  '#E0614F', '#3B82C4', '#3A9D6A', '#C9971A', '#8E5BB5', '#D9792B', '#2F8A9E', '#B5487A',
];

export const font = {
  title: 26,
  heading: 18,
  body: 16,
  small: 13,
};
