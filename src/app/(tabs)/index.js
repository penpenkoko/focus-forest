import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Alert } from '../../lib/alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStudy } from '../../state/StudyContext';
import TreeView from '../../components/TreeView';
import ProgressRing from '../../components/ProgressRing';
import GrowthPath from '../../components/GrowthPath';
import TimerBackdrop from '../../components/TimerBackdrop';
import SoundSheet from '../../components/SoundSheet';
import { getFocusSound } from '../../lib/sounds';
import { Chip } from '../../components/ui';
import { colors, fonts, MODES } from '../../lib/theme';
import { isTreeComplete } from '../../lib/treeStages';
import { todayTotals } from '../../lib/stats';
import { formatClock } from '../../lib/goals';
import { t } from '../../lib/i18n';

export default function TimerScreen() {
  const study = useStudy();
  const { timer, tree, settings, subjects, currentSubjectId, remaining, totalSeconds } = study;
  const treeRef = useRef(null);
  const insets = useSafeAreaInsets();
  const [middleHeight, setMiddleHeight] = useState(0);
  const [soundOpen, setSoundOpen] = useState(false);
  const sound = getFocusSound(settings.focusSound);
  const { width, height } = useWindowDimensions();
  const landscape = width > height;

  const mode = MODES[timer.mode];
  const today = todayTotals(study.sessions);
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
        t(`${minutes}分を記録しました`, `Recorded ${minutes} min`),
        waters > 0
          ? t(`花に${waters}回水やりしました`, `Watered your plant ${waters} time${waters === 1 ? '' : 's'}`)
          : t(`${settings.workMinutes}分ごとに花に水やりできます`, `You can water your plant every ${settings.workMinutes} min`)
      );
    } else if (before > 0) {
      Alert.alert(t('1分未満は記録されません', 'Less than 1 minute is not recorded'));
    }
  };

  // 集中を途中で終えて、そこまでを記録する
  const finishEarly = () => {
    Alert.alert(
      t('ここで終わりにしますか？', 'Finish this set now?'),
      t('ここまでの時間を記録します（水やりは、セットを最後までやったときだけです）', 'The time so far will be recorded (watering only happens when you finish the full set)'),
      [
        { text: t('つづける', 'Keep going'), style: 'cancel' },
        {
          text: t('記録して終わる', 'Record and finish'),
          onPress: () => {
            const minutes = study.finishEarly();
            // 確認している間に時間になっていたら、そのまま水やりへ
            if (minutes < 0) return;
            Alert.alert(minutes > 0 ? t(`${minutes}分を記録しました`, `Recorded ${minutes} min`) : t('1分未満は記録されません', 'Less than 1 minute is not recorded'));
          },
        },
      ]
    );
  };

  const setStyle = (style) => {
    if (style === settings.timerStyle) return;
    if (!canChangeStyle) {
      Alert.alert(t('計測中は切りかえられません', "Can't switch while timing"), t('リセットか記録をしてから切りかえてください', 'Reset or record first, then switch'));
      return;
    }
    study.updateSettings({ timerStyle: style });
  };

  // 真ん中の大きなボタン
  let main;
  if (isStopwatch && treeComplete && !swActive) {
    main = { icon: 'leaf', color: colors.accent, label: t('森に植える', 'Plant it'), onPress: study.plantTree };
  } else if (isStopwatch) {
    main = swRunning
      ? { icon: 'pause', color: colors.accent, label: t('一時停止', 'Pause'), onPress: study.stopwatchPause }
      : { icon: 'play', color: colors.accent, label: swActive ? t('再開', 'Resume') : t('スタート', 'Start'), onPress: study.stopwatchStart };
  } else if (needsWater) main = { icon: 'water', color: colors.water, label: t('水やりする', 'Water'), onPress: giveWater };
  else if (treeComplete && isWork && !running && !paused)
    main = { icon: 'leaf', color: colors.accent, label: t('森に植える', 'Plant it'), onPress: study.plantTree };
  else if (running) main = { icon: 'pause', color: mode.color, label: t('一時停止', 'Pause'), onPress: study.pause };
  else main = { icon: 'play', color: mode.color, label: paused ? t('再開', 'Resume') : isWork ? t('スタート', 'Start') : t('休憩スタート', 'Start break'), onPress: study.start };

  // 時間の下の小さな文字
  let sub;
  if (isStopwatch) {
    const left = Math.ceil((setSeconds - (swElapsed % setSeconds)) / 60);
    if (swRunning) sub = t(`あと${left}分で水やり1回`, `${left} min to next watering`);
    else if (swActive) sub = t('一時停止中', 'Paused');
    else sub = t('好きなだけ測れます', 'Time as long as you like');
  } else if (needsWater) sub = t('時間になりました！', "Time's up!");
  else if (running) sub = t(`${formatClock(new Date(timer.endAt))} に終了`, `Ends at ${formatClock(new Date(timer.endAt))}`);
  else if (paused) sub = t('一時停止中', 'Paused');
  else sub = t(`${Math.round(totalSeconds / 60)}分 ${mode.short}`, `${Math.round(totalSeconds / 60)} min ${mode.short}`);

  // 長い休憩まであと何セットか（集中中はいまのセットもふくめて数える）
  const setsLeft = settings.setsBeforeLongBreak - (timer.cycle % settings.setsBeforeLongBreak);
  let cycleText = null;
  if (isStopwatch) {
    cycleText = t(`${settings.workMinutes}分ごとに花に水やり`, `Water your plant every ${settings.workMinutes} min`);
  } else if (timer.mode !== 'longBreak') {
    cycleText = setsLeft === 1 && isWork ? t('このセットのあとは長い休憩', 'Long break after this set') : t(`あと${setsLeft}セットで長い休憩`, `${setsLeft} sets until a long break`);
  }

  // 背景：集中はみどり、休憩は水色、長い休憩はむらさき（ストップウォッチは集中と同じ）
  const bgMode = isStopwatch ? MODES.work : mode;
  const bg = bgMode.sky[1];
  const watermark = <TimerBackdrop mode={bgMode} width={width} height={height} />;
  const ringColor = isStopwatch ? colors.accent : mode.color;

  // モード名と「あと○セットで長い休憩」（縦・横で共通）
  const modeInfo = (
    <View style={[styles.heroTop, landscape && styles.heroTopRow]}>
      {/* いまのモードを大きく表示（色と絵で、ぱっと見てわかる） */}
      <View style={styles.modePill}>
        <View style={[styles.liveDot, { backgroundColor: ringColor, opacity: running || swRunning ? 1 : 0.35 }]} />
        <Text style={[styles.modePillText, { color: ringColor }]}>{isStopwatch ? t('計測', 'Stopwatch') : mode.banner}</Text>
      </View>
      {cycleText && (landscape || height >= 760) && <Text style={styles.cycleText}>{cycleText}</Text>}
    </View>
  );

  // リセット・メイン・スキップのボタン（縦・横で共通）
  const controls = isStopwatch ? (
    <View style={[styles.controls, landscape && { marginTop: 6, width: 340 }]}>
      <CircleButton icon="refresh" label={t('リセット', 'Reset')} onPress={study.stopwatchReset} disabled={!swActive || swRunning} />
      <MainButton {...main} />
      <CircleButton icon="checkmark" label={t('記録する', 'Record')} onPress={finishStopwatch} disabled={swElapsed < 60} />
    </View>
  ) : (
    <View style={[styles.controls, landscape && { marginTop: 6, width: 340 }]}>
      <CircleButton icon="refresh" label={t('リセット', 'Reset')} onPress={study.reset} disabled={!(running || paused)} />
      <MainButton {...main} />
      {isWork && (running || paused) ? (
        <CircleButton icon="stop" label={t('終了', 'Finish')} onPress={finishEarly} />
      ) : (
        <CircleButton
          icon="play-skip-forward"
          label={t('スキップ', 'Skip')}
          onPress={study.skipBreak}
          disabled={isWork || needsWater}
        />
      )}
    </View>
  );

  const shownSeconds = isStopwatch ? swElapsed : remaining;

  // 時間の下の文字。タイマーが動いているときは「+5分」ボタンもならべる
  const subLine = (
    <View style={styles.subLine}>
      <Text style={[styles.timeSub, { color: ringColor }]} numberOfLines={1}>
        {sub}
      </Text>
      {!isStopwatch && (running || paused) && (
        <Pressable onPress={() => study.extendTimer(5)} hitSlop={8} style={({ pressed }) => [styles.extend, { borderColor: ringColor }, pressed && { opacity: 0.6 }]}>
          <Text style={[styles.extendText, { color: ringColor }]}>{t('+5分', '+5 min')}</Text>
        </Pressable>
      )}
    </View>
  );

  const ringProps = { color: ringColor, trackColor: colors.track };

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
            backgroundColor: bg,
            paddingLeft: insets.left + 24,
            paddingRight: insets.right + 24,
            paddingTop: insets.top + 12,
            paddingBottom: insets.bottom + 8,
          },
        ]}
      >
        {watermark}
        <ProgressRing size={ring} stroke={6} progress={progress} {...ringProps}>
          <View style={[styles.ringInner, { width: ring - 56, height: ring - 56 }]}>
            <TreeView ref={treeRef} water={tree.water} type={tree.type} color={tree.color} scale={ring / 280} />
          </View>
        </ProgressRing>
        <View style={styles.landscapeRight}>
          {modeInfo}
          <TimeDigits seconds={shownSeconds} color={colors.text} size={bigDigits} />
          {subLine}
          {controls}
          {debugLink}
        </View>
      </View>
    );
  }

  // ---- 縦向き：スクロールしない1画面。必要なものだけ ----
  // 真ん中の空きの高さに、輪・残り時間・その下の文字がちょうど収まる大きさを計算する
  // （文字の高さはフォントの大きさのおよそ1.4倍。余白とその下の小さな文字のぶんも確保）
  // 真ん中の高さがまだ測れていないときは、画面の高さからおおよそで決める（表示が消えないように）
  const middle = middleHeight || Math.round(height * 0.48);
  const digits = Math.max(34, Math.min(digitSize, Math.floor(middle * 0.15)));
  const textBlock = Math.ceil(digits * 1.4) + 50;
  const ringMax = Math.min(width - 72, 300);
  const ring = Math.min(ringMax, middle - textBlock - 12);
  // 小さすぎる画面では輪を出さず、残り時間だけ見せる（重なり防止）
  const showRing = ring >= 80;
  return (
    <View style={[styles.screen, { backgroundColor: bg, paddingTop: insets.top + 8 }]}>
      {watermark}
      <View style={styles.topBar}>
        <View style={styles.segment}>
          {[
            ['pomodoro', t('ポモドーロ', 'Pomodoro')],
            ['stopwatch', t('ストップウォッチ', 'Stopwatch')],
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
        <View style={styles.topRight}>
          <Pressable
            onPress={() => setSoundOpen(true)}
            hitSlop={6}
            style={({ pressed }) => [styles.soundBtn, sound.id !== 'none' && styles.soundOn, pressed && { opacity: 0.7 }]}
          >
            <Ionicons name={sound.id === 'none' ? 'musical-notes-outline' : sound.icon} size={17} color={sound.id === 'none' ? colors.sub : '#fff'} />
          </Pressable>
          <View style={[styles.todayPill, goalDone && styles.todayDone]}>
            <Text style={[styles.todayText, goalDone && { color: '#fff' }]} numberOfLines={1}>
              {goalDone ? t('達成 ', 'Done ') : t('今日 ', 'Today ')}<Text style={[styles.todayNum, goalDone && { color: '#fff' }]}>{today.sets}</Text>
              <Text style={[styles.todayGoal, goalDone && { color: 'rgba(255,255,255,0.8)' }]}>/{settings.dailyGoal}</Text>
            </Text>
          </View>
        </View>
      </View>
      <SoundSheet visible={soundOpen} onClose={() => setSoundOpen(false)} />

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
            {material ? material.name : t('教材を選ぶ', 'Choose material')}
          </Text>
          <Ionicons name="chevron-forward" size={14} color={colors.faint} />
        </Pressable>
      )}

      {modeInfo}

      <View
        style={styles.middle}
        onLayout={(e) => setMiddleHeight(Math.round(e.nativeEvent.layout.height))}
      >
        {showRing && (
          <ProgressRing size={ring} stroke={6} progress={progress} {...ringProps}>
            <View style={[styles.ringInner, { width: ring - 56, height: ring - 56 }]}>
              <TreeView ref={treeRef} water={tree.water} type={tree.type} color={tree.color} scale={ring / 280} />
            </View>
          </ProgressRing>
        )}
        <TimeDigits seconds={shownSeconds} color={colors.text} size={digits} />
        {subLine}
      </View>

      {controls}

      {study.sessions.length === 0 && timer.status === 'idle' && !swActive && (
        // はじめて使う人への案内
        <Text style={styles.firstHint}>
          {isStopwatch
            ? t(`▶で計測スタート。${settings.workMinutes}分ごとに花に水やりできます`, `Press ▶ to start. Water your plant every ${settings.workMinutes} min`)
            : t(`▶を押すと${settings.workMinutes}分の集中が始まります。終わったら花に水やり`, `Press ▶ to focus for ${settings.workMinutes} min, then water your plant`)}
        </Text>
      )}
      {/* 植物がいまどの段階か、ひと目でわかる成長のみちのり */}
      <View style={{ marginTop: 10 }}>
        <GrowthPath
          water={tree.water}
          type={tree.type}
          color={tree.color}
          width={Math.min(width - 32, 460)}
          compact={height < 760}
          onPress={() => router.push(tree.water === 0 ? '/seeds' : '/zukan')}
          onPlant={study.plantTree}
        />
      </View>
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
          style={({ pressed }) => [styles.mainBtn, { backgroundColor: color }, pressed && styles.pressed]}
        >
          <Ionicons name={icon} size={38} color="#fff" style={icon === 'play' && { marginLeft: 5 }} />
        </Pressable>
      </View>
      <Text style={[styles.buttonLabel, { color: colors.text }]} numberOfLines={1}>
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
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  soundBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.track,
  },
  soundOn: {
    backgroundColor: colors.accent,
  },
  todayPill: {
    flexShrink: 0,
    backgroundColor: colors.track,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  todayDone: {
    backgroundColor: colors.accent,
  },
  subLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  extend: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  extendText: {
    fontSize: 12,
    fontWeight: '800',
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
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  modeIcon: {
    fontSize: 16,
  },
  modePillText: {
    fontWeight: '700',
    fontSize: 15,
    letterSpacing: 1,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  mark: {
    position: 'absolute',
    fontSize: 150,
    opacity: 0.07,
  },
  markTop: {
    top: 70,
    right: -30,
    transform: [{ rotate: '12deg' }],
  },
  markBottom: {
    bottom: 120,
    left: -40,
    transform: [{ rotate: '-14deg' }],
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
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.track,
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
