import { HStack, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

// ホーム画面・ロック画面のウィジェット。
// 'widget' の関数の中では、外の定数やフックは使えない（必要な値は props で受け取る）
const StudyWidget = (props, environment) => {
  'widget';
  const family = environment.widgetFamily ?? 'systemSmall';
  const nowMs = (environment.date ?? new Date()).getTime();

  const ja = props.lang !== 'en';
  const L = (j, e) => (ja ? j : e);
  // 森の色（生成りの背景に、深い緑）
  const bg = '#F1EFE4';
  const text = '#1F2B23';
  const sub = '#56665A';
  const green = '#2F7D52';
  const accent = props.mode === 'work' ? '#2F7D52' : props.mode === 'longBreak' ? '#7A6CC8' : '#3F8CA8';
  const modeLabel = props.mode === 'work' ? L('集中', 'Focus') : props.mode === 'longBreak' ? L('長い休憩', 'Long break') : L('休憩', 'Break');

  // プレミアム（課金）でないときは、案内だけ
  if (!props.premium) {
    const small = family === 'systemSmall' || family.startsWith('accessory');
    return (
      <VStack spacing={6} modifiers={[containerBackground(bg, 'widget'), widgetURL('studyapp://premium')]}>
        <Text modifiers={[font({ size: small ? 28 : 36 })]}>⏱️</Text>
        <Text modifiers={[font({ size: small ? 13 : 16, weight: 'bold' }), foregroundStyle(text), lineLimit(2), minimumScaleFactor(0.7)]}>
          {L('ウィジェットはプレミアムで使えます', 'Widgets are a Premium feature')}
        </Text>
        {!small && (
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(sub)]}>{L('タップしてくわしく見る', 'Tap to learn more')}</Text>
        )}
      </VStack>
    );
  }

  const running = props.status === 'running' && props.endAt > nowMs;
  const waiting = props.status === 'needsWater' || (props.status === 'running' && props.endAt <= nowMs);
  const goalDone = props.todaySets >= props.dailyGoal;
  const todayProgress = Math.min(1, props.todaySets / Math.max(1, props.dailyGoal));
  const weekProgress = Math.min(1, props.weekSets / Math.max(1, props.weeklyGoal));

  const timer = (size) =>
    running ? (
      <HStack spacing={4}>
        <Text modifiers={[font({ size: size * 0.7, weight: 'bold' }), foregroundStyle(accent)]}>{modeLabel}</Text>
        <Text
          timerInterval={{ lower: new Date(nowMs), upper: new Date(props.endAt) }}
          countsDown
          modifiers={[font({ size, weight: 'bold', design: 'rounded' }), foregroundStyle(accent)]}
        />
      </HStack>
    ) : waiting && props.mode === 'work' ? (
      <Text modifiers={[font({ size: size * 0.8, weight: 'bold' }), foregroundStyle('#3B82C4')]}>{L('💧 水やりしよう', '💧 Time to water')}</Text>
    ) : (
      <Text modifiers={[font({ size: size * 0.75, weight: 'semibold' }), foregroundStyle(sub)]}>
        {props.streak > 0 ? L(`🔥 ${props.streak}日連続`, `🔥 ${props.streak}-day streak`) : L('▶︎ タップして開始', '▶︎ Tap to start')}
      </Text>
    );

  // ---- ロック画面（丸） ----
  if (family === 'accessoryCircular') {
    return (
      <VStack spacing={0} modifiers={[containerBackground('#00000000', 'widget')]}>
        <Text modifiers={[font({ size: 18 })]}>{props.stageEmoji}</Text>
        <Text modifiers={[font({ size: 13, weight: 'bold', design: 'rounded' })]}>
          {`${props.todaySets}/${props.dailyGoal}`}
        </Text>
      </VStack>
    );
  }

  // ---- ロック画面（横長） ----
  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2} modifiers={[containerBackground('#00000000', 'widget')]}>
        <Text modifiers={[font({ size: 13, weight: 'bold' })]}>
          {`${props.stageEmoji} ${L('今日', 'Today')} ${props.todaySets}/${props.dailyGoal}`}
        </Text>
        <ProgressView value={todayProgress} />
        {running ? (
          <Text
            timerInterval={{ lower: new Date(nowMs), upper: new Date(props.endAt) }}
            countsDown
            modifiers={[font({ size: 13, weight: 'semibold', design: 'rounded' })]}
          />
        ) : (
          <Text modifiers={[font({ size: 12 })]}>{goalDone ? L('🎯 目標達成！', '🎯 Goal reached!') : L(`あと${props.dailyGoal - props.todaySets}セット`, `${props.dailyGoal - props.todaySets} sets to go`)}</Text>
        )}
      </VStack>
    );
  }

  // ---- ホーム画面（小） ----
  if (family === 'systemSmall') {
    return (
      <VStack
        alignment="leading"
        spacing={6}
        modifiers={[containerBackground(bg, 'widget'), widgetURL('studyapp://'), frame({ maxWidth: 1000, maxHeight: 1000, alignment: 'topLeading' })]}
      >
        <HStack>
          <Text modifiers={[font({ size: 40 })]}>{props.stageEmoji}</Text>
          <Spacer />
          <VStack alignment="trailing" spacing={0}>
            <Text modifiers={[font({ size: 26, weight: 'heavy', design: 'rounded' }), foregroundStyle(goalDone ? green : text)]}>
              {`${props.todaySets}`}
            </Text>
            <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(sub)]}>{`/ ${props.dailyGoal}${L('セット', ' sets')}`}</Text>
          </VStack>
        </HStack>
        <ProgressView value={todayProgress} />
        <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(goalDone ? green : sub), lineLimit(1)]}>
          {goalDone ? L('🎯 今日の目標達成！', '🎯 Daily goal reached!') : L(`今日あと${props.dailyGoal - props.todaySets}セット`, `${props.dailyGoal - props.todaySets} sets left today`)}
        </Text>
        <Spacer />
        {timer(18)}
      </VStack>
    );
  }

  // ---- ホーム画面（中） ----
  return (
    <HStack spacing={14} modifiers={[containerBackground(bg, 'widget'), widgetURL('studyapp://')]}>
      <VStack spacing={2} modifiers={[frame({ width: 96 })]}>
        <Text modifiers={[font({ size: 56 })]}>{props.stageEmoji}</Text>
        <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(text), lineLimit(1), minimumScaleFactor(0.7)]}>
          {props.stageName}
        </Text>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle('#3B82C4')]}>{`💧 ${props.water}/${props.waterMax}`}</Text>
      </VStack>

      <VStack alignment="leading" spacing={5}>
        {timer(20)}
        <HStack>
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(sub)]}>{L('今日', 'Today')}</Text>
          <Spacer />
          <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(goalDone ? green : text)]}>
            {goalDone ? `🎯 ${props.todaySets}/${props.dailyGoal}` : `${props.todaySets}/${props.dailyGoal}${L('セット', '')}`}
          </Text>
        </HStack>
        <ProgressView value={todayProgress} />
        <HStack>
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(sub)]}>{L('今週', 'This week')}</Text>
          <Spacer />
          <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(text)]}>{`${props.weekSets}/${props.weeklyGoal}${L('セット', '')}`}</Text>
        </HStack>
        <ProgressView value={weekProgress} />
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(sub), lineLimit(1), minimumScaleFactor(0.7)]}>
          {props.examName
            ? L(`📝 ${props.examName}まで あと${props.examDaysLeft}日　🔥${props.streak}日連続`, `📝 ${props.examDaysLeft} days to ${props.examName}  🔥${props.streak}`)
            : L(`🔥 ${props.streak}日連続　🌳 森 ${props.forestCount}本`, `🔥 ${props.streak}-day streak  🌳 ${props.forestCount} plants`)}
        </Text>
      </VStack>
    </HStack>
  );
};

export default createWidget('StudyWidget', StudyWidget, {
  premium: false,
  lang: 'ja',
  waterMax: 5,
  stageEmoji: '🫘',
  stageName: '種',
  water: 0,
  todaySets: 0,
  dailyGoal: 4,
  weekSets: 0,
  weeklyGoal: 20,
  streak: 0,
  forestCount: 0,
  mode: 'work',
  status: 'idle',
  endAt: 0,
  examName: '',
  examDaysLeft: 0,
});
