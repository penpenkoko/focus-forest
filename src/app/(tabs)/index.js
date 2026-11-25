import { useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStudy } from '../../state/StudyContext';
import TreeView from '../../components/TreeView';
import ProgressRing from '../../components/ProgressRing';
import { Chip } from '../../components/ui';
import { colors, fonts, MODES } from '../../lib/theme';
import { WATER_TO_COMPLETE } from '../../lib/config';
import { getNextStage, getStage, isTreeComplete, waterUntilNextStage } from '../../lib/treeStages';
import { todayTotals } from '../../lib/stats';
import { formatClock } from '../../lib/goals';

export default function TimerScreen() {
  const study = useStudy();
  const { timer, tree, settings, subjects, currentSubjectId, remaining, totalSeconds } = study;
  const treeRef = useRef(null);
  const insets = useSafeAreaInsets();
  const [middleHeight, setMiddleHeight] = useState(0);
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
  // ストップウォッチ（好きな長さで測る）
  const isStopwatch = settings.timerStyle === 'stopwatch';
  const sw = study.stopwatch;
  const swElapsed = study.stopwatchElapsed;
  const swRunning = sw.status === 'running';
  const swActive = sw.status !== 'idle';
  const setSeconds = settings.workMinutes * 60;
  const pomodoroBusy = timer.status !== 'idle' || timer.mode !== 'work';
  const canChangeStyle = !swActive && !pomodoroBusy;
  const canChangeSubject = isStopwatch ? !swActive : isWork && timer.status === 'idle';
  const progress = isStopwatch
    ? (swElapsed % setSeconds) / setSeconds
    : needsWater
      ? 1
      : 1 - remaining / totalSeconds;
  const material = study.materials.find(
    (m) => m.id === study.currentMaterialId && m.subjectId === currentSubjectId && !m.done
  );
  const digitSize = Math.min(72, Math.floor((width - 80) / 3.4));
  const goalDone = today.sets >= settings.dailyGoal;

  const giveWater = () => {
    treeRef.current?.playWater();
    study.water();
  };

  const finishStopwatch = () => {
    const before = swElapsed;
    const minutes = study.stopwatchFinish();
    if (minutes > 0) {
      const waters = Math.floor(minutes / settings.workMinutes);
      if (waters > 0) treeRef.current?.playWater();
      Alert.alert(
        `${minutes}分を記録しました`,
        waters > 0 ? `木に${waters}回水やりしました` : `${settings.workMinutes}分ごとに木に水やりできます`
      );
    } else if (before > 0) {
      Alert.alert('1分未満は記録されません');
    }
  };

  const setStyle = (style) => {
    if (style === settings.timerStyle) return;
    if (!canChangeStyle) {
      Alert.alert('計測中は切りかえられません', 'リセットか記録をしてから切りかえてください');
      return;
    }
    study.updateSettings({ timerStyle: style });
  };

  // 真ん中の大きなボタン
  let main;
  if (isStopwatch) {
    main = swRunning
      ? { icon: 'pause', color: colors.accent, label: '一時停止', onPress: study.stopwatchPause }
      : { icon: 'play', color: colors.accent, label: swActive ? '再開' : 'スタート', onPress: study.stopwatchStart };
  } else if (needsWater) main = { icon: 'water', color: colors.water, label: '水やりする', onPress: giveWater };
  else if (treeComplete && isWork && !running && !paused)
    main = { icon: 'leaf', color: colors.break, label: '森に植える', onPress: study.plantTree };
  else if (running) main = { icon: 'pause', color: mode.color, label: '一時停止', onPress: study.pause };
  else main = { icon: 'play', color: mode.color, label: paused ? '再開' : isWork ? 'スタート' : '休憩スタート', onPress: study.start };

  // 時間の下の小さな文字
  let sub;
  if (isStopwatch) {
    const left = Math.ceil((setSeconds - (swElapsed % setSeconds)) / 60);
    if (swRunning) sub = `あと${left}分で水やり1回`;
    else if (swActive) sub = '一時停止中';
    else sub = '好きなだけ測れます';
  } else if (needsWater) sub = '時間になりました！';
  else if (running) sub = `${formatClock(new Date(timer.endAt))} に終了`;
  else if (paused) sub = '一時停止中';
  else sub = `${Math.round(totalSeconds / 60)}分 ${mode.short}`;

  // 長い休憩まであと何セットか（集中中はいまのセットもふくめて数える）
  const setsLeft = settings.setsBeforeLongBreak - (timer.cycle % settings.setsBeforeLongBreak);
  let cycleText = null;
  if (isStopwatch) {
    cycleText = `${settings.workMinutes}分ごとに木に水やり`;
  } else if (timer.mode !== 'longBreak') {
    cycleText = setsLeft === 1 && isWork ? 'このセットのあとは長い休憩' : `あと${setsLeft}セットで長い休憩`;
  }

  // モード名と「あと○セットで長い休憩」（縦・横で共通）
  const modeInfo = (
    <View style={[styles.heroTop, landscape && styles.heroTopRow]}>
      <View style={styles.modeRow}>
        <View style={[styles.modeDot, { backgroundColor: isStopwatch ? colors.accent : mode.color }]} />
        <Text style={[styles.modeText, { color: isStopwatch ? colors.accent : mode.color }]}>
          {isStopwatch ? '計測' : mode.label}
        </Text>
      </View>
      {cycleText && <Text style={styles.cycleText}>{cycleText}</Text>}
    </View>
  );

  // リセット・メイン・スキップのボタン（縦・横で共通）
  const controls = isStopwatch ? (
    <View style={[styles.controls, landscape && { marginTop: 6, width: 340 }]}>
      <CircleButton icon="refresh" label="リセット" onPress={study.stopwatchReset} disabled={!swActive || swRunning} />
      <MainButton {...main} />
      <CircleButton icon="checkmark" label="記録する" onPress={finishStopwatch} disabled={swElapsed < 60} />
    </View>
  ) : (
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

  const shownSeconds = isStopwatch ? swElapsed : remaining;

  const debugLink = __DEV__ && !needsWater && !isStopwatch && (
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
        <ProgressRing size={ring} stroke={8} progress={progress} color={mode.color} trackColor={mode.soft}>
          <View style={[styles.ringInner, { width: ring - 40, height: ring - 40 }]}>
            <TreeView ref={treeRef} water={tree.water} type={tree.type} scale={ring / 260} />
          </View>
        </ProgressRing>
        <View style={styles.landscapeRight}>
          {modeInfo}
          <TimeDigits seconds={shownSeconds} color={colors.text} size={bigDigits} />
          <Text style={[styles.timeSub, { color: mode.color }]}>{sub}</Text>
          {controls}
          {debugLink}
        </View>
      </View>
    );
  }

  // ---- 縦向き：スクロールしない1画面。必要なものだけ ----
  // 真ん中の空きの高さに、輪・残り時間・その下の文字がちょうど収まる大きさを計算する
  // （文字の高さはフォントの大きさのおよそ1.4倍。余白とその下の小さな文字のぶんも確保）
  const digits = Math.max(34, Math.min(digitSize, Math.floor(middleHeight * 0.15)));
  const textBlock = Math.ceil(digits * 1.4) + 50;
  const ringMax = Math.min(width - 72, 300);
  const ring = Math.min(ringMax, middleHeight - textBlock - 12);
  // 小さすぎる画面では輪を出さず、残り時間だけ見せる（重なり防止）
  const showRing = ring >= 90;
  return (
    <View style={[styles.screen, { backgroundColor: mode.tint, paddingTop: insets.top + 8 }]}>
      <View style={styles.topBar}>
        <View style={styles.segment}>
          {[
            ['pomodoro', 'ポモドーロ'],
            ['stopwatch', 'ストップウォッチ'],
          ].map(([key, label]) => {
            const on = settings.timerStyle === key;
            return (
              <Pressable key={key} onPress={() => setStyle(key)} style={[styles.segmentItem, on && styles.segmentOn]}>
                <Text
                  style={[styles.segmentText, on && styles.segmentTextOn]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.todayPill}>
          <Text style={styles.todayText} numberOfLines={1}>
            {goalDone ? '達成 ' : '今日 '}<Text style={styles.todayNum}>{today.sets}</Text>
            <Text style={styles.todayGoal}>/{settings.dailyGoal}</Text>
          </Text>
        </View>
      </View>

      <View style={styles.subjectsSlot}>
        {(isWork || isStopwatch) && (
          // 横にはみ出して見切れないよう、入りきらない科目は次の行に折り返す
          <View style={styles.subjects}>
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
          </View>
        )}
      </View>

      {(isWork || isStopwatch) && (
        <Pressable
          onPress={() => (canChangeSubject ? router.push('/materials?pick=1') : null)}
          style={[styles.materialLine, !canChangeSubject && { opacity: 0.5 }]}
          hitSlop={6}
        >
          <Ionicons name="book-outline" size={15} color={colors.sub} />
          <Text style={styles.materialText} numberOfLines={1}>
            {material ? material.name : '教材を選ぶ'}
          </Text>
          <Ionicons name="chevron-forward" size={14} color={colors.faint} />
        </Pressable>
      )}

      {modeInfo}

      <View
        style={[styles.middle, !middleHeight && { opacity: 0 }]}
        onLayout={(e) => setMiddleHeight(Math.round(e.nativeEvent.layout.height))}
      >
        {showRing && (
          <ProgressRing size={ring} stroke={8} progress={progress} color={mode.color} trackColor={mode.soft}>
            <View style={[styles.ringInner, { width: ring - 40, height: ring - 40 }]}>
              <TreeView ref={treeRef} water={tree.water} type={tree.type} scale={ring / 260} />
            </View>
          </ProgressRing>
        )}
        <TimeDigits seconds={shownSeconds} color={colors.text} size={digits} />
        <Text style={[styles.timeSub, { color: mode.color }]} numberOfLines={1}>
          {sub}
        </Text>
      </View>

      {controls}

      {study.sessions.length === 0 && timer.status === 'idle' && !swActive ? (
        // はじめて使う人への案内
        <Text style={styles.firstHint}>
          {isStopwatch
            ? `▶で計測スタート。${settings.workMinutes}分ごとに木に水やりできます`
            : `▶を押すと${settings.workMinutes}分の集中が始まります。終わったら木に水やり`}
        </Text>
      ) : (
      <Text style={styles.treeLine} numberOfLines={1}>
        {stage.name} · 水やり {tree.water}/{WATER_TO_COMPLETE}
        {nextStage ? ` · 次の成長まであと${untilNext}回` : ' · 森に植えられます'}
      </Text>
      )}
      {debugLink}
    </View>
  );
}

// 残り時間「12:34」。1つの文字列で表示し、幅が足りなければ自動で縮める（見切れ防止）
function TimeDigits({ seconds, color, size }) {
  const h = Math.floor(seconds / 3600);
  const mm = Math.floor((seconds % 3600) / 60);
  const m = h > 0 ? `${h}:${String(mm).padStart(2, '0')}` : String(mm).padStart(2, '0');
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
    <View style={[styles.buttonCol, disabled && { opacity: 0.35 }]}>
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  date: {
    fontSize: 15,
    color: colors.sub,
    fontWeight: '700',
  },
  segment: {
    flexShrink: 1,
    flexDirection: 'row',
    backgroundColor: colors.track,
    borderRadius: 10,
    padding: 2,
  },
  segmentItem: {
    flexShrink: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  segmentOn: {
    backgroundColor: colors.card,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.sub,
  },
  segmentTextOn: {
    color: colors.text,
  },
  materialLine: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginBottom: 8,
    maxWidth: '100%',
  },
  materialText: {
    fontSize: 14,
    color: colors.sub,
    fontWeight: '600',
    flexShrink: 1,
  },
  todayPill: {
    flexShrink: 0,
    backgroundColor: colors.bg,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  todayText: {
    fontSize: 13,
    color: colors.sub,
    fontWeight: '700',
  },
  todayNum: {
    fontFamily: fonts.number,
    fontSize: 18,
    color: colors.text,
  },
  todayGoal: {
    fontFamily: fonts.numberBold,
    fontSize: 13,
    color: colors.faint,
  },
  subjectsSlot: {
    minHeight: 38,
    marginBottom: 10,
  },
  middle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  firstHint: {
    textAlign: 'center',
    fontSize: 13,
    color: colors.accent,
    fontWeight: '700',
    marginTop: 8,
    lineHeight: 19,
  },
  treeLine: {
    textAlign: 'center',
    fontSize: 13,
    color: colors.sub,
    fontWeight: '600',
    marginTop: 8,
  },
  subjects: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  modeText: {
    fontWeight: '700',
    fontSize: 15,
    letterSpacing: 1,
  },
  cycleText: {
    fontSize: 12,
    color: colors.faint,
    fontWeight: '500',
  },
  ringInner: {
    borderRadius: 999,
    backgroundColor: colors.bg,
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
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  circleBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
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
  debug: {
    textAlign: 'center',
    color: colors.faint,
    fontSize: 12,
    paddingTop: 8,
  },
});
