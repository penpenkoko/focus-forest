import { HStack, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  padding,
  progressViewStyle,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

// ホーム画面・ロック画面のウィジェット。
// 'widget' の関数の中では、外の定数やフックは使えない（必要な値は props で受け取る）
const StudyWidget = (props, environment) => {
  'widget';
  const family = environment.widgetFamily ?? 'systemSmall';
  const nowMs = (environment.date ?? new Date()).getTime();

  const bg = '#F6F3EA';
  const text = '#2E2B26';
  const sub = '#6F695E';
  const green = '#3A9D6A';
  const accent = props.mode === 'work' ? '#E0614F' : props.mode === 'longBreak' ? '#2F8A9E' : '#3A9D6A';
  const modeLabel = props.mode === 'work' ? '集中' : props.mode === 'longBreak' ? '長い休憩' : '休憩';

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
      <Text modifiers={[font({ size: size * 0.8, weight: 'bold' }), foregroundStyle('#3B82C4')]}>💧 水やりしよう</Text>
    ) : (
      <Text modifiers={[font({ size: size * 0.75, weight: 'semibold' }), foregroundStyle(sub)]}>
        {props.streak > 0 ? `🔥 ${props.streak}日連続` : '▶︎ タップして開始'}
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
          {`${props.stageEmoji} 今日 ${props.todaySets}/${props.dailyGoal}セット`}
        </Text>
        <ProgressView value={todayProgress} />
        {running ? (
          <Text
            timerInterval={{ lower: new Date(nowMs), upper: new Date(props.endAt) }}
            countsDown
            modifiers={[font({ size: 13, weight: 'semibold', design: 'rounded' })]}
          />
        ) : (
          <Text modifiers={[font({ size: 12 })]}>{goalDone ? '🎯 目標達成！' : `あと${props.dailyGoal - props.todaySets}セット`}</Text>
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
        modifiers={[containerBackground(bg, 'widget'), frame({ maxWidth: 1000, maxHeight: 1000, alignment: 'topLeading' })]}
      >
        <HStack>
          <Text modifiers={[font({ size: 40 })]}>{props.stageEmoji}</Text>
          <Spacer />
          <VStack alignment="trailing" spacing={0}>
            <Text modifiers={[font({ size: 26, weight: 'heavy', design: 'rounded' }), foregroundStyle(goalDone ? green : text)]}>
              {`${props.todaySets}`}
            </Text>
            <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(sub)]}>{`/ ${props.dailyGoal}セット`}</Text>
          </VStack>
        </HStack>
        <ProgressView value={todayProgress} />
        <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(goalDone ? green : sub), lineLimit(1)]}>
          {goalDone ? '🎯 今日の目標達成！' : `今日あと${props.dailyGoal - props.todaySets}セット`}
        </Text>
        <Spacer />
        {timer(18)}
      </VStack>
    );
  }

  // ---- ホーム画面（中） ----
  return (
    <HStack spacing={14} modifiers={[containerBackground(bg, 'widget')]}>
      <VStack spacing={2} modifiers={[frame({ width: 96 })]}>
        <Text modifiers={[font({ size: 56 })]}>{props.stageEmoji}</Text>
        <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(text), lineLimit(1), minimumScaleFactor(0.7)]}>
          {props.stageName}
        </Text>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle('#3B82C4')]}>{`💧 ${props.water}/20`}</Text>
      </VStack>

      <VStack alignment="leading" spacing={5}>
        {timer(20)}
        <HStack>
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(sub)]}>今日</Text>
          <Spacer />
          <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(goalDone ? green : text)]}>
            {goalDone ? `🎯 ${props.todaySets}/${props.dailyGoal}` : `${props.todaySets}/${props.dailyGoal}セット`}
          </Text>
        </HStack>
        <ProgressView value={todayProgress} />
        <HStack>
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(sub)]}>今週</Text>
          <Spacer />
          <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(text)]}>{`${props.weekSets}/${props.weeklyGoal}セット`}</Text>
        </HStack>
        <ProgressView value={weekProgress} />
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(sub), lineLimit(1), minimumScaleFactor(0.7)]}>
          {props.examName
            ? `📝 ${props.examName}まで あと${props.examDaysLeft}日　🔥${props.streak}日連続`
            : `🔥 ${props.streak}日連続　🌳 森 ${props.forestCount}本`}
        </Text>
      </VStack>
    </HStack>
  );
};

export default createWidget('StudyWidget', StudyWidget, {
  stageEmoji: '🌰',
  stageName: 'たね',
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
