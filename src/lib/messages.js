import { t } from './i18n';
// 休憩中に表示する応援メッセージ
const BREAK_MESSAGES = [
  ['よくがんばったね。肩をまわしてみよう', 'Great work. Try rolling your shoulders'],
  ['水を一杯のんで、ひと休み', 'Drink a glass of water and rest'],
  ['目を閉じて、深呼吸を3回', 'Close your eyes and take 3 deep breaths'],
  ['少し立ち上がって、体をのばそう', 'Stand up and stretch a little'],
  ['遠くの景色を見て、目を休めよう', 'Look far away to rest your eyes'],
  ['ここまでの自分をほめてあげよう', 'Give yourself credit for getting this far'],
  ['コツコツが一番の近道', 'Steady effort is the shortest path'],
  ['休むのも勉強のうち', 'Resting is part of studying'],
];

export function randomBreakMessage() {
  const [ja, en] = BREAK_MESSAGES[Math.floor(Math.random() * BREAK_MESSAGES.length)];
  return t(ja, en);
}
