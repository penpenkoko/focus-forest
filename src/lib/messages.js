// 休憩中に表示する応援メッセージ
const BREAK_MESSAGES = [
  'よくがんばったね。肩をまわしてみよう',
  '水を一杯のんで、ひと休み',
  '目を閉じて、深呼吸を3回',
  '少し立ち上がって、体をのばそう',
  '遠くの景色を見て、目を休めよう',
  'ここまでの自分をほめてあげよう',
  'コツコツが一番の近道',
  '休むのも勉強のうち',
];

export function randomBreakMessage() {
  return BREAK_MESSAGES[Math.floor(Math.random() * BREAK_MESSAGES.length)];
}
