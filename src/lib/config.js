// 初期設定
export const DEFAULT_SETTINGS = {
  workMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15,
  setsBeforeLongBreak: 4, // 何セットごとに長い休憩にするか
  dailyGoal: 4, // 1日の目標セット数
  weeklyGoal: 20, // 1週間（月〜日）の目標セット数
  autoStartNext: false, // 休憩が終わったら自動で次のセットを始める
  notifications: true,
  haptics: true,
  keepAwake: true, // タイマー中は画面を消さない
  timerStyle: 'pomodoro', // 'pomodoro'（決まった時間）か 'stopwatch'（自由に測る）
  reminder: false, // 毎日決まった時刻に「勉強しよう」と通知する
  reminderHour: 20,
  reminderMinute: 0,
  shareForest: false, // 自分の森を「みんなの森」に公開する
  shareStudy: false, // 勉強の記録をタイムラインに公開する
  shareMemo: false, // タイムラインにメモものせる
  nickname: '',
  blockedForests: [], // 見ないことにした人（ユーザーID）
  accountEmail: '', // ログインしているメールアドレス（ゲストは空）
};

// 無料で選べる時間のプリセット
export const TIME_PRESETS = [
  { label: '標準', workMinutes: 25, breakMinutes: 5 },
  { label: 'じっくり', workMinutes: 50, breakMinutes: 10 },
];

export const DEFAULT_SUBJECTS = [
  { id: 'english', name: '英語', color: '#3B82C4' },
  { id: 'math', name: '数学', color: '#E0614F' },
  { id: 'other', name: 'その他', color: '#3A9D6A' },
];

// 無料で登録できる科目の数
export const FREE_SUBJECT_LIMIT = 3;

// 木が育ちきるまでに必要な水やり（= 勉強セット）の回数
export const WATER_TO_COMPLETE = 20;

// 課金画面に表示する値段（本番ではストアの値段を表示する）
export const PREMIUM_PRICE_LABEL = '¥480';
