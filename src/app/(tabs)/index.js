import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStudy } from '../../state/StudyContext';
import TreeView from '../../components/TreeView';
import ProgressRing from '../../components/ProgressRing';
import { Button, Card, Chip, ProgressBar } from '../../components/ui';
import { Field, KeyboardAwareScroll } from '../../components/KeyboardAware';
import { colors, MODES } from '../../lib/theme';
import { WATER_TO_COMPLETE } from '../../lib/config';
import { getNextStage, getStage, isTreeComplete, waterUntilNextStage } from '../../lib/treeStages';
import { todayTotals } from '../../lib/stats';
import { BADGES } from '../../lib/badges';

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function TimerScreen() {
  const study = useStudy();
  const { timer, tree, settings, subjects, currentSubjectId, remaining, totalSeconds } = study;
  const treeRef = useRef(null);

  const mode = MODES[timer.mode];
  const today = todayTotals(study.sessions);
  const stage = getStage(tree.water, tree.type);
  const untilNext = waterUntilNextStage(tree.water);
  const nextStage = getNextStage(tree.water, tree.type);
  const treeComplete = isTreeComplete(tree.water);
  const isWork = timer.mode === 'work';
  const canChangeSubject = isWork && timer.status === 'idle';
  const progress = timer.status === 'needsWater' ? 1 : 1 - remaining / totalSeconds;

  const giveWater = () => {
    treeRef.current?.playWater();
    study.water();
  };

  let message;
  if (timer.status === 'needsWater') message = 'おつかれさま！木に水をあげよう 💧';
  else if (!isWork) message = study.breakMessage;
  else if (treeComplete) message = '木が育ちきりました！森に植えよう 🌳';
  else if (timer.status === 'running') message = '集中しよう。スマホはふせておこう 📵';
  else if (timer.status === 'paused') message = '一時停止中。「再開」で続きから始まります';
  else message = '「スタート」を押して集中しよう ✏️';

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      {study.newBadges.length > 0 && (
        <Pressable onPress={study.dismissNewBadges} style={styles.badgeBanner}>
          <Text style={styles.badgeBannerText}>
            🏅 バッジ獲得！{' '}
            {study.newBadges.map((id) => {
              const b = BADGES.find((x) => x.id === id);
              return `${b.emoji}${b.name}`;
            }).join('、')}
          </Text>
          <Ionicons name="close" size={18} color="#7A5B00" />
        </Pressable>
      )}

      {!study.guideDismissed && (
        <Card title="🔰 使い方">
          {[
            '上で勉強する科目を選ぶ',
            `「スタート」で${settings.workMinutes}分集中する`,
            '時間になったら「水やり」→ 木が育つ',
            `${WATER_TO_COMPLETE}回水やりすると大樹に。森に植えよう`,
          ].map((t, i) => (
            <View key={t} style={styles.guideRow}>
              <View style={styles.guideNum}>
                <Text style={styles.guideNumText}>{i + 1}</Text>
              </View>
              <Text style={styles.guideText}>{t}</Text>
            </View>
          ))}
          <View style={{ marginTop: 12 }}>
            <Button label="わかった" size="small" color={colors.break} onPress={() => study.setGuideDismissed(true)} />
          </View>
        </Card>
      )}

      <View style={styles.topRow}>
        <View style={[styles.modePill, { backgroundColor: mode.color }]}>
          <Text style={styles.modePillText}>{mode.label}</Text>
        </View>
        <Text style={styles.todayText}>
          今日 <Text style={styles.todayNum}>{today.sets}</Text> / {settings.dailyGoal} セット
        </Text>
      </View>

      {isWork && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subjects}>
          {subjects.map((s) => (
            <Chip
              key={s.id}
              label={s.name}
              color={s.color}
              selected={s.id === currentSubjectId}
              onPress={canChangeSubject ? () => study.selectSubject(s.id) : undefined}
            />
          ))}
        </ScrollView>
      )}

      <View style={styles.ringWrap}>
        <ProgressRing size={290} stroke={14} progress={progress} color={mode.color} trackColor={colors.track}>
          <TreeView ref={treeRef} water={tree.water} type={tree.type} scale={0.95} />
          <Text style={[styles.time, { color: mode.color }]}>{formatTime(remaining)}</Text>
        </ProgressRing>
      </View>

      <View style={styles.stageCard}>
        <View style={styles.stageRow}>
          <Text style={styles.stageName}>{stage.name}</Text>
          {nextStage ? (
            <Text style={styles.nextStage}>
              次は {nextStage.emoji} {nextStage.name}
              <Text style={styles.nextCount}>あと{untilNext}回</Text>
            </Text>
          ) : (
            <Text style={styles.nextStage}>🎉 育ちきりました</Text>
          )}
        </View>
        <ProgressBar progress={tree.water / WATER_TO_COMPLETE} color={colors.water} height={10} />
        <Text style={styles.stageCount}>
          💧 水やり {tree.water} / {WATER_TO_COMPLETE} 回（{WATER_TO_COMPLETE}回で大樹に）
        </Text>
      </View>

      <Text style={styles.message}>{message}</Text>

      <View style={styles.buttons}>
        {timer.status === 'needsWater' && (
          <Button label="水やりする" icon="water" color={colors.water} onPress={giveWater} />
        )}

        {timer.status !== 'needsWater' && treeComplete && isWork && (
          <Button label="森に植えて、新しい種をまく" icon="leaf" color={colors.break} onPress={study.plantTree} />
        )}

        {timer.status === 'running' && (
          <Button label="一時停止" icon="pause" color={mode.color} onPress={study.pause} />
        )}

        {(timer.status === 'idle' || timer.status === 'paused') && !(treeComplete && isWork) && (
          <Button
            label={timer.status === 'paused' ? '再開' : isWork ? 'スタート' : '休憩スタート'}
            icon="play"
            color={mode.color}
            onPress={study.start}
          />
        )}

        <View style={styles.subButtons}>
          {timer.status === 'paused' && (
            <View style={{ flex: 1 }}>
              <Button label="リセット" icon="refresh" variant="outline" color={colors.sub} size="small" onPress={study.reset} />
            </View>
          )}
          {!isWork && timer.status !== 'needsWater' && (
            <View style={{ flex: 1 }}>
              <Button label="休憩をスキップ" icon="play-skip-forward" variant="outline" color={colors.sub} size="small" onPress={study.skipBreak} />
            </View>
          )}
        </View>

        {__DEV__ && timer.status !== 'needsWater' && (
          <Pressable onPress={study.debugFinishSoon}>
            <Text style={styles.debug}>[開発用] 3秒で終了</Text>
          </Pressable>
        )}
      </View>

      <TodoCard />
    </KeyboardAwareScroll>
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
      title="✅ 今日やること"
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
              size={24}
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
          <Ionicons name="add" size={22} color="#fff" />
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 32,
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  modePillText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
  },
  todayText: {
    fontSize: 15,
    color: colors.sub,
  },
  todayNum: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  subjects: {
    gap: 8,
    paddingVertical: 12,
  },
  ringWrap: {
    alignItems: 'center',
    marginVertical: 8,
  },
  time: {
    fontSize: 54,
    fontWeight: '300',
    fontVariant: ['tabular-nums'],
    marginTop: 4,
  },
  stageCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 14,
    marginTop: 8,
  },
  stageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  stageName: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  nextStage: {
    fontSize: 14,
    color: colors.sub,
    fontWeight: '600',
  },
  nextCount: {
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
  message: {
    textAlign: 'center',
    fontSize: 15,
    color: colors.sub,
    marginVertical: 14,
    lineHeight: 22,
  },
  buttons: {
    gap: 10,
    marginBottom: 20,
  },
  subButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  debug: {
    textAlign: 'center',
    color: colors.faint,
    fontSize: 12,
    paddingVertical: 4,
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
    width: 44,
    borderRadius: 12,
    backgroundColor: colors.break,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
