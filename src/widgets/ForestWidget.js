import { HStack, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  cornerRadius,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  padding,
  tint,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

// 「わたしの森」ウィジェット：森の本数・レベル・最近植えた花・育てている花・いまの「わたし」をひと目で。
// プレミアム（課金）のときだけ中身が見える。
// 'widget' の関数の中では、外の定数やフックは使えない（文字はアプリ側で作って props で受け取る）
const ForestWidget = (props, environment) => {
  'widget';
  const family = environment.widgetFamily ?? 'systemSmall';
  const nowMs = (environment.date ?? new Date()).getTime();

  // 森の色
  const bg = '#1E3A2A';
  const card = '#2A4D38';
  const cream = '#F4E9C8';
  const mint = '#9BE3B8';
  const soft = '#B9CDBF';
  const water = '#7CC4E4';

  // ---- プレミアムでないとき ----
  if (!props.premium) {
    const small = family === 'systemSmall' || family.startsWith('accessory');
    return (
      <VStack spacing={6} modifiers={[containerBackground(bg, 'widget'), widgetURL('studyapp://premium')]}>
        <Text modifiers={[font({ size: small ? 30 : 40 })]}>🌳</Text>
        <Text modifiers={[font({ size: small ? 13 : 16, weight: 'bold' }), foregroundStyle(cream), lineLimit(2), minimumScaleFactor(0.7)]}>
          {props.lockTitle}
        </Text>
        {!small && (
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(soft), lineLimit(2), minimumScaleFactor(0.7)]}>
            {props.lockSub}
          </Text>
        )}
      </VStack>
    );
  }

  const running = props.status === 'running' && props.endAt > nowMs;
  const plantProgress = Math.min(1, props.water / Math.max(1, props.waterMax));
  const levelProgress = Math.min(1, Math.max(0, props.levelProgress));

  // 小さな部品
  const levelChip = (
    <Text
      modifiers={[
        font({ size: 11, weight: 'heavy', design: 'rounded' }),
        foregroundStyle(bg),
        padding({ horizontal: 7, vertical: 2 }),
        background(mint),
        cornerRadius(8),
      ]}
    >
      {props.levelShort}
    </Text>
  );

  const plantRow = (emojiSize) => (
    <HStack spacing={6}>
      <Text modifiers={[font({ size: emojiSize })]}>{props.plantEmoji}</Text>
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(cream), lineLimit(1), minimumScaleFactor(0.7)]}>{props.plantLine}</Text>
        <ProgressView value={plantProgress} modifiers={[tint(water)]} />
        <Text modifiers={[font({ size: 10, weight: 'semibold' }), foregroundStyle(soft), lineLimit(1), minimumScaleFactor(0.7)]}>{props.waterLine}</Text>
      </VStack>
    </HStack>
  );

  const meLine = running ? (
    <HStack spacing={4}>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(cream), lineLimit(1)]}>{props.meText}</Text>
      <Spacer />
      <Text
        timerInterval={{ lower: new Date(nowMs), upper: new Date(props.endAt) }}
        countsDown
        modifiers={[font({ size: 13, weight: 'bold', design: 'rounded' }), foregroundStyle(mint)]}
      />
    </HStack>
  ) : (
    <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(cream), lineLimit(1), minimumScaleFactor(0.7)]}>{props.meText}</Text>
  );

  // ---- ロック画面（横長） ----
  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2} modifiers={[containerBackground('#00000000', 'widget'), widgetURL('studyapp://forest')]}>
        <Text modifiers={[font({ size: 13, weight: 'bold' }), lineLimit(1)]}>{`🌳 ${props.countText} · ${props.levelShort}`}</Text>
        <ProgressView value={plantProgress} />
        <Text modifiers={[font({ size: 12 }), lineLimit(1), minimumScaleFactor(0.7)]}>{`${props.plantEmoji} ${props.plantLine}`}</Text>
      </VStack>
    );
  }

  // ---- ホーム画面（小）：本数とレベル、最近植えた花、育てている花 ----
  if (family === 'systemSmall') {
    return (
      <VStack
        alignment="leading"
        spacing={5}
        modifiers={[containerBackground(bg, 'widget'), widgetURL('studyapp://forest'), frame({ maxWidth: 1000, maxHeight: 1000, alignment: 'topLeading' })]}
      >
        <HStack>
          <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(soft)]}>{props.title}</Text>
          <Spacer />
          {levelChip}
        </HStack>
        <Text modifiers={[font({ size: 30, weight: 'heavy', design: 'rounded' }), foregroundStyle(cream), lineLimit(1), minimumScaleFactor(0.6)]}>
          {props.countText}
        </Text>
        <Text modifiers={[font({ size: 16 }), lineLimit(1), minimumScaleFactor(0.5)]}>{props.recentShort || '🌱'}</Text>
        <Spacer />
        {plantRow(24)}
      </VStack>
    );
  }

  // ---- ホーム画面（中）：左に森、右に育てている花と「わたし」 ----
  if (family === 'systemMedium') {
    return (
      <HStack spacing={12} modifiers={[containerBackground(bg, 'widget'), widgetURL('studyapp://forest')]}>
        <VStack alignment="leading" spacing={4} modifiers={[frame({ width: 128, alignment: 'leading' })]}>
          <HStack spacing={6}>
            <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(soft), lineLimit(1)]}>{props.title}</Text>
            {levelChip}
          </HStack>
          <Text modifiers={[font({ size: 30, weight: 'heavy', design: 'rounded' }), foregroundStyle(cream), lineLimit(1), minimumScaleFactor(0.6)]}>
            {props.countText}
          </Text>
          <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(mint), lineLimit(1), minimumScaleFactor(0.7)]}>{props.levelName}</Text>
          <ProgressView value={levelProgress} modifiers={[tint(mint)]} />
          <Text modifiers={[font({ size: 10, weight: 'semibold' }), foregroundStyle(soft), lineLimit(2), minimumScaleFactor(0.7)]}>{props.nextText}</Text>
        </VStack>
        <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 8 }), background(card), cornerRadius(14)]}>
          {plantRow(30)}
          <Text modifiers={[font({ size: 15 }), lineLimit(1), minimumScaleFactor(0.5)]}>{props.recentLong || '🌱'}</Text>
          {meLine}
          <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(soft), lineLimit(1), minimumScaleFactor(0.7)]}>{props.infoLine}</Text>
        </VStack>
      </HStack>
    );
  }

  // ---- ホーム画面（大）：森のようすをぜんぶ ----
  return (
    <VStack alignment="leading" spacing={8} modifiers={[containerBackground(bg, 'widget'), widgetURL('studyapp://forest')]}>
      <HStack>
        <VStack alignment="leading" spacing={0}>
          <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(soft)]}>{props.title}</Text>
          <Text modifiers={[font({ size: 32, weight: 'heavy', design: 'rounded' }), foregroundStyle(cream), lineLimit(1)]}>{props.countText}</Text>
        </VStack>
        <Spacer />
        <VStack alignment="trailing" spacing={2}>
          {levelChip}
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(mint), lineLimit(1)]}>{props.levelName}</Text>
        </VStack>
      </HStack>
      <ProgressView value={levelProgress} modifiers={[tint(mint)]} />
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(soft), lineLimit(1), minimumScaleFactor(0.7)]}>{props.nextText}</Text>

      <VStack alignment="leading" spacing={4} modifiers={[padding({ all: 10 }), background(card), cornerRadius(14), frame({ maxWidth: 1000, alignment: 'leading' })]}>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(soft)]}>{props.recentTitle}</Text>
        <Text modifiers={[font({ size: 22 }), lineLimit(1), minimumScaleFactor(0.5)]}>{props.recentRow1 || '🌱'}</Text>
        {props.recentRow2 ? <Text modifiers={[font({ size: 22 }), lineLimit(1), minimumScaleFactor(0.5)]}>{props.recentRow2}</Text> : null}
      </VStack>

      <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 10 }), background(card), cornerRadius(14), frame({ maxWidth: 1000, alignment: 'leading' })]}>
        {plantRow(34)}
        {meLine}
      </VStack>

      <Spacer />
      <HStack>
        <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(cream), lineLimit(1), minimumScaleFactor(0.7)]}>{props.infoLine}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(mint), lineLimit(1)]}>{props.dexText}</Text>
      </HStack>
    </VStack>
  );
};

export default createWidget('ForestWidget', ForestWidget, {
  premium: false,
  lockTitle: 'プレミアムで使えます',
  lockSub: 'タップしてくわしく見る',
  title: 'わたしの森',
  countText: '0本',
  levelShort: 'Lv.1',
  levelName: 'はじまりの花畑',
  levelProgress: 0,
  nextText: '',
  recentShort: '',
  recentLong: '',
  recentTitle: '最近植えた花や木',
  recentRow1: '',
  recentRow2: '',
  plantEmoji: '🫘',
  plantLine: '種',
  waterLine: '水やり 0/5',
  water: 0,
  waterMax: 5,
  meText: '',
  infoLine: '',
  dexText: '',
  status: 'idle',
  endAt: 0,
});
