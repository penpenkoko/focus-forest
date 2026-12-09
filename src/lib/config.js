// 初期設定
import { t } from './i18n';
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
  reminderSkipStudied: true, // 今日もう勉強した日はリマインダーを出さない
  focusSound: 'none', // 集中中に流す音（lib/sounds.js）
  soundVolume: 0.6,
  soundInBreak: false, // 休憩中も音を流す
  endChime: true, // （前の版の設定）時間になったらチャイムを鳴らす
  endSound: 'chime', // 時間になったときの音（lib/sounds.js の END_SOUNDS）
  endRepeat: 1, // 終わりの音を何回鳴らすか
  shareForest: false, // 自分の森を「みんなの森」に公開する
  shareStudy: false, // 勉強の記録をタイムラインに公開する
  shareMemo: false, // タイムラインにメモものせる
  nickname: '',
  language: null, // 'ja' | 'en'。null のときは、はじめに言語をえらぶ画面が出る
  avatar: null, // 森にいる「わたし」の見た目（lib/three/avatar.js の DEFAULT_AVATAR と同じ形）
  forestTime: 'auto', // 3Dの森の時間帯：'auto'（いまの時刻）| 'morning' | 'day' | 'evening' | 'night'
  blockedForests: [], // 見ないことにした人（ユーザーID）
  accountEmail: '', // ログインしているメールアドレス（ゲストは空）
  agreedTermsAt: null, // 利用規約（みんなの機能のルール）に同意した日時。null のあいだは投稿・コメント・公開ができない
};

// 無料で選べる時間のプリセット
export const TIME_PRESETS = [
  { get label() { return t('標準', 'Standard'); }, workMinutes: 25, breakMinutes: 5 },
  { get label() { return t('短め', 'Short'); }, workMinutes: 15, breakMinutes: 3 },
  { get label() { return t('じっくり', 'Deep'); }, workMinutes: 50, breakMinutes: 10 },
];

export const DEFAULT_SUBJECTS = [
  { id: 'english', name: '英語', color: '#3B82C4' },
  { id: 'math', name: '数学', color: '#E0614F' },
  { id: 'other', name: 'その他', color: '#3A9D6A' },
];

// 無料で登録できる科目の数
export const FREE_SUBJECT_LIMIT = 3;

// 木が育ちきるまでに必要な水やり（= 勉強セット）の回数
export const WATER_TO_COMPLETE = 5; // 水やり5回で満開 → 森に植えられる（1回ごとに1段階育つ）

// 課金画面に表示する値段（本番ではストアの値段を表示する）
export const PREMIUM_PRICE_LABEL = '¥480';
