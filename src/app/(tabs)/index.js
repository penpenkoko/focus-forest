import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStudy } from '../../state/StudyContext';
import TreeView from '../../components/TreeView';
import ProgressRing from '../../components/ProgressRing';
import { Button, Card, Chip, ProgressBar } from '../../components/ui';
import { Field, KeyboardAwareScroll } from '../../components/KeyboardAware';
import { colors, fonts, MODES } from '../../lib/theme';
import { WATER_TO_COMPLETE } from '../../lib/config';
import { getNextStage, getStage, isTreeComplete, waterUntilNextStage } from '../../lib/treeStages';
import { todayTotals } from '../../lib/stats';
import { formatClock } from '../../lib/goals';
import { BADGES } from '../../lib/badges';

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

export default function TimerScreen() {
  const study = useStudy();
  const { timer, tree, settings, subjects, currentSubjectId, remaining, totalSeconds } = study;
  const treeRef = useRef(null);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;

  const mode = MODES[timer.mode];
  const today = todayTotals(study.sessions);
  const stage = getStage(tree.water, tree.type);
  const nextStage = getNextStage(tree.water, tree.type);
  const untilNext = waterUntilNextStage(tree.water);
  const treeComplete = isTreeComplete(tree.water);
  const isWork = timer.mode === 'work';
  const running = timer.status === 'running';
  const paused = timer.status === 'paused';
  const needsWater = timer.status === 'needsWater';
  const canChangeSubject = isWork && timer.status === 'idle';
  const progress = needsWater ? 1 : 1 - remaining / totalSeconds;
  const ringSize = Math.min(240, width - 120);
  const digitSize = Math.min(72, Math.floor((width - 80) / 3.4));
  const goalDone = today.sets >= settings.dailyGoal;

  const giveWater = () => {
    treeRef.current?.playWater();
    study.water();
  };

  // 真ん中の大きなボタン
  let main;
  if (needsWater) main = { icon: 'water', color: colors.water, label: '水やりする', onPress: giveWater };
  else if (treeComplete && isWork && !running && !paused)
    main = { icon: 'leaf', color: colors.break, label: '森に植える', onPress: study.plantTree };
  else if (running) main = { icon: 'pause', color: mode.color, label: '一時停止', onPress: study.pause };
  else main = { icon: 'play', color: mode.color, label: paused ? '再開' : isWork ? 'スタート' : '休憩スタート', onPress: study.start };

  // 時間の下の小さな文字
  let sub;
  if (needsWater) sub = '時間になりました！';
  else if (running) sub = `${formatClock(new Date(timer.endAt))} に終了`;
  else if (paused) sub = '一時停止中';
  else sub = `${Math.round(totalSeconds / 60)}分 ${mode.short}`;

  let message;
  if (needsWater) message = 'おつかれさま！木に水をあげよう 💧';
  else if (!isWork) message = study.breakMessage;
  else if (treeComplete) message = '木が育ちきりました！森に植えよう 🌳';
  else if (running) message = '集中しよう。スマホはふせておこう 📵';
  else if (paused) message = '「再開」で続きから始まります';
  else message = 'スタートを押して集中しよう ✏️';

  // 長い休憩まであと何セットか（集中中はいまのセットもふくめて数える）
  const setsLeft = settings.setsBeforeLongBreak - (timer.cycle % settings.setsBeforeLongBreak);
  let cycleText = null;
  if (timer.mode !== 'longBreak') {
    cycleText = setsLeft === 1 && isWork ? 'このセットのあとは長い休憩' : `あと${setsLeft}セットで長い休憩`;
  }

  const now = new Date();

  // モード名と「あと○セットで長い休憩」（縦・横で共通）
  const modeInfo = (
    <View style={[styles.heroTop, landscape && styles.heroTopRow]}>
      <View style={[styles.modePill, { backgroundColor: mode.color }]}>
        <Text style={styles.modePillText}>
          {mode.icon} {mode.label}
        </Text>
      </View>
      {cycleText && (
        <View style={[styles.cyclePill, { backgroundColor: mode.soft }]}>
          <Text style={[styles.cycleText, { color: mode.color }]}>☕ {cycleText}</Text>
        </View>
      )}
    </View>
  );

  // リセット・メイン・スキップのボタン（縦・横で共通）
  const controls = (
    <View style={[styles.controls, landscape && { marginTop: 6, width: 340 }]}>
      <CircleButton icon="refresh" label="リセット" onPress={study.reset} disabled={!(running || paused)} />
      <MainButton {...main} />
      <CircleButton
        icon="play-skip-forward"
        label="スキップ"
        onPress={study.skipBreak}
        disabled={isWork || needsWater}
      />
    </View>
  );

  const debugLink = __DEV__ && !needsWater && (
    <Pressable onPress={study.debugFinishSoon}>
      <Text style={styles.debug}>[開発用] 3秒で終了</Text>
    </Pressable>
  );

  // ---- 横向き：タイマーだけを大きく表示 ----
  if (landscape) {
    const ring = Math.min(height - insets.top - insets.bottom - 32, width * 0.38);
    const rightWidth = width - insets.left - insets.right - ring - 72;
    const bigDigits = Math.min(Math.floor(height * 0.24), Math.floor(rightWidth / 3.4));
    return (
      <View
        style={[
          styles.landscape,
          {
            backgroundColor: mode.tint,
            paddingLeft: insets.left + 24,
            paddingRight: insets.right + 24,
            paddingTop: insets.top + 12,
            paddingBottom: insets.bottom + 8,
          },
        ]}
      >
        <ProgressRing size={ring} stroke={12} progress={progress} color={mode.color} trackColor={mode.soft}>
          <View style={[styles.ringInner, { width: ring - 40, height: ring - 40 }]}>
            <TreeView ref={treeRef} water={tree.water} type={tree.type} scale={ring / 260} />
          </View>
        </ProgressRing>
        <View style={styles.landscapeRight}>
          {modeInfo}
          <TimeDigits seconds={remaining} color={colors.text} size={bigDigits} />
          <Text style={[styles.timeSub, { color: mode.color }]}>{sub}</Text>
          {controls}
          {debugLink}
        </View>
      </View>
    );
  }

  // ---- 縦向き ----
  return (
    <KeyboardAwareScroll contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.date}>
            {now.getMonth() + 1}月{now.getDate()}日（{WEEKDAYS[now.getDay()]}）
          </Text>
          <Text style={styles.title}>今日もコツコツ 🌱</Text>
        </View>
        <View style={[styles.todayPill, goalDone && { backgroundColor: '#E5F5EC' }]}>
          <Text style={styles.todayLabel}>{goalDone ? '🎉 達成' : '🎯 今日'}</Text>
          <Text style={styles.todayNum}>
            {today.sets}
            <Text style={styles.todayGoal}>/{settings.dailyGoal}</Text>
          </Text>
        </View>
      </View>

      {study.newBadges.length > 0 && (
        <Pressable onPress={study.dismissNewBadges} style={styles.badgeBanner}>
          <Text style={styles.badgeBannerText}>
            🏅 バッジ獲得！{' '}
            {study.newBadges
              .map((id) => {
                const b = BADGES.find((x) => x.id === id);
                return `${b.emoji}${b.name}`;
              })
              .join('、')}
          </Text>
          <Ionicons name="close" size={18} color="#7A5B00" />
        </Pressable>
      )}

      {!study.guideDismissed && <GuideCard />}

      {isWork && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subjects}>
          {subjects.map((s) => (
            <View key={s.id} style={!canChangeSubject && s.id !== currentSubjectId && { opacity: 0.4 }}>
              <Chip
                label={s.name}
                color={s.color}
                selected={s.id === currentSubjectId}
                onPress={canChangeSubject ? () => study.selectSubject(s.id) : undefined}
              />
            </View>
          ))}
        </ScrollView>
      )}

      <View style={[styles.hero, { backgroundColor: mode.tint }]}>
        {modeInfo}

        <View style={styles.ringWrap}>
          <ProgressRing size={ringSize} stroke={12} progress={progress} color={mode.color} trackColor={mode.soft}>
            <View style={[styles.ringInner, { width: ringSize - 40, height: ringSize - 40 }]}>
              <TreeView ref={treeRef} water={tree.water} type={tree.type} scale={ringSize / 260} />
            </View>
          </ProgressRing>
        </View>

        <TimeDigits seconds={remaining} color={colors.text} size={digitSize} />
        <Text style={[styles.timeSub, { color: mode.color }]}>{sub}</Text>

        {controls}

        <Text style={styles.message}>{message}</Text>

        {debugLink}
      </View>

      <Card>
        <View style={styles.stageRow}>
          <View>
            <Text style={styles.stageLabel}>いま育てている木</Text>
            <Text style={styles.stageName}>{stage.name}</Text>
          </View>
          {nextStage ? (
            <View style={styles.nextBox}>
              <Text style={styles.nextEmoji}>{nextStage.emoji}</Text>
              <View>
                <Text style={styles.nextLabel}>次は {nextStage.name}</Text>
                <Text style={styles.nextCount}>あと {untilNext} 回</Text>
              </View>
            </View>
          ) : (
            <Text style={styles.nextLabel}>🎉 育ちきりました</Text>
          )}
        </View>
        <ProgressBar progress={tree.water / WATER_TO_COMPLETE} color={colors.water} height={10} />
        <Text style={styles.stageCount}>
          💧 水やり {tree.water} / {WATER_TO_COMPLETE} 回で大樹に
        </Text>
      </Card>

      <TodoCard />
    </KeyboardAwareScroll>
  );
}

// 残り時間「12:34」。1つの文字列で表示し、幅が足りなければ自動で縮める（見切れ防止）
function TimeDigits({ seconds, color, size }) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return (
    <Text
      style={[styles.time, { color, fontSize: size }]}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
    >
      {`${m}:${s}`}
    </Text>
  );
}

function MainButton({ icon, color, label, onPress }) {
  return (
    <View style={styles.buttonCol}>
      <View style={styles.buttonSlot}>
        <Pressable
          onPress={onPress}
          style={({ pressed }) => [styles.mainBtn, { backgroundColor: color, shadowColor: color }, pressed && styles.pressed]}
        >
          <Ionicons name={icon} size={38} color="#fff" style={icon === 'play' && { marginLeft: 5 }} />
        </Pressable>
      </View>
      <Text style={[styles.buttonLabel, { color: colors.text, fontWeight: '800' }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function CircleButton({ icon, label, onPress, disabled }) {
  return (
    <View style={[styles.buttonCol, disabled && { opacity: 0.3 }]}>
      {/* 真ん中の大きなボタンと同じ高さの枠に入れて、下の文字の高さをそろえる */}
      <View style={styles.buttonSlot}>
        <Pressable
          onPress={onPress}
          disabled={disabled}
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
        >
          <Ionicons name={icon} size={22} color={colors.text} />
        </Pressable>
      </View>
      <Text style={styles.buttonLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function GuideCard() {
  const { settings, setGuideDismissed } = useStudy();
  const steps = [
    '勉強する科目を選ぶ',
    `▶ を押して${settings.workMinutes}分集中`,
    '終わったら「水やり」',
    `${WATER_TO_COMPLETE}回で大樹に。森に植えよう`,
  ];
  return (
    <Card title="🔰 使い方">
      {steps.map((t, i) => (
        <View key={t} style={styles.guideRow}>
          <View style={styles.guideNum}>
            <Text style={styles.guideNumText}>{i + 1}</Text>
          </View>
          <Text style={styles.guideText}>{t}</Text>
        </View>
      ))}
      <View style={{ marginTop: 12 }}>
        <Button label="わかった" size="small" color={colors.break} onPress={() => setGuideDismissed(true)} />
      </View>
    </Card>
  );
}

function TodoCard() {
  const { todos, addTodo, toggleTodo, removeTodo, clearDoneTodos } = useStudy();
  const [text, setText] = useState('');
  const doneCount = todos.filter((t) => t.done).length;

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    addTodo(t);
    setText('');
  };

  return (
    <Card
      title={todos.length ? `✅ 今日やること  ${doneCount}/${todos.length}` : '✅ 今日やること'}
      right={
        doneCount > 0 && (
          <Pressable onPress={clearDoneTodos} hitSlop={8}>
            <Text style={styles.clearDone}>完了を消す</Text>
          </Pressable>
        )
      }
    >
      {todos.map((t) => (
        <View key={t.id} style={styles.todoRow}>
          <Pressable onPress={() => toggleTodo(t.id)} hitSlop={6} style={styles.todoMain}>
            <Ionicons
              name={t.done ? 'checkmark-circle' : 'ellipse-outline'}
              size={26}
              color={t.done ? colors.break : colors.faint}
            />
            <Text style={[styles.todoText, t.done && styles.todoDone]}>{t.text}</Text>
          </Pressable>
          <Pressable onPress={() => removeTodo(t.id)} hitSlop={8}>
            <Ionicons name="close" size={18} color={colors.faint} />
          </Pressable>
        </View>
      ))}
      <View style={styles.todoInputRow}>
        <Field
          value={text}
          onChangeText={setText}
          onSubmitEditing={submit}
          submitBehavior="submit"
          placeholder="例：英単語 50個"
          style={styles.todoInput}
          returnKeyType="done"
        />
        <Pressable onPress={submit} style={styles.todoAdd}>
          <Ionicons name="add" size={24} color="#fff" />
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  date: {
    fontSize: 13,
    color: colors.sub,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  todayPill: {
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  todayLabel: {
    fontSize: 11,
    color: colors.sub,
    fontWeight: '700',
  },
  todayNum: {
    fontFamily: fonts.number,
    fontSize: 24,
    color: colors.text,
  },
  todayGoal: {
    fontFamily: fonts.numberBold,
    fontSize: 15,
    color: colors.faint,
  },
  badgeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1C7',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    gap: 8,
  },
  badgeBannerText: {
    flex: 1,
    color: '#7A5B00',
    fontWeight: '700',
    fontSize: 14,
  },
  subjects: {
    gap: 8,
    paddingBottom: 12,
  },
  hero: {
    borderRadius: 32,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 18,
    marginBottom: 14,
  },
  heroTop: {
    alignItems: 'center',
    gap: 8,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  landscape: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  landscapeRight: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modePill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
  },
  modePillText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 14,
  },
  cyclePill: {
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  cycleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  ringWrap: {
    alignItems: 'center',
    marginTop: 14,
  },
  ringInner: {
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
  },
  time: {
    alignSelf: 'stretch',
    fontFamily: fonts.number,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    letterSpacing: 1,
    // 字体の上下・左右のはみ出しで切れないよう、内側に余白をとる
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 2,
    marginTop: 8,
  },
  timeSub: {
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 14,
  },
  buttonCol: {
    flex: 1,
    alignItems: 'center',
  },
  buttonSlot: {
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainBtn: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  circleBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  pressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.85,
  },
  buttonLabel: {
    fontSize: 12,
    color: colors.sub,
    fontWeight: '600',
    marginTop: 6,
  },
  message: {
    textAlign: 'center',
    fontSize: 14,
    color: colors.sub,
    marginTop: 14,
    lineHeight: 20,
  },
  debug: {
    textAlign: 'center',
    color: colors.faint,
    fontSize: 12,
    paddingTop: 8,
  },
  stageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  stageLabel: {
    fontSize: 12,
    color: colors.sub,
    fontWeight: '600',
  },
  stageName: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  nextBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.bg,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  nextEmoji: {
    fontSize: 26,
  },
  nextLabel: {
    fontSize: 13,
    color: colors.sub,
    fontWeight: '600',
  },
  nextCount: {
    fontSize: 15,
    color: colors.water,
    fontWeight: '800',
  },
  stageCount: {
    fontSize: 13,
    color: colors.sub,
    marginTop: 8,
  },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 5,
  },
  guideNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.break,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideNumText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 14,
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  guideText: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  clearDone: {
    color: colors.water,
    fontSize: 14,
    fontWeight: '600',
  },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 8,
  },
  todoMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  todoText: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },
  todoDone: {
    color: colors.faint,
    textDecorationLine: 'line-through',
  },
  todoInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  todoInput: {
    flex: 1,
  },
  todoAdd: {
    width: 48,
    borderRadius: 12,
    backgroundColor: colors.break,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
