import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Card, ProgressBar } from './ui';
import SeedArt from './SeedArt';
import { colors, font, fonts } from '../lib/theme';
import { dailyGoalStatus, examStatus, formatClock, weeklyGoalStatus } from '../lib/goals';
import { formatMinutes } from '../lib/stats';

// 今日の目標と、達成できそうか
export function DailyGoalCard({ sessions, settings }) {
  const g = dailyGoalStatus(sessions, settings);
  let message;
  let messageColor = colors.sub;
  if (g.achieved) {
    message = '🎉 今日の目標を達成しました！';
    messageColor = colors.break;
  } else if (g.achievable) {
    message = `あと ${g.remainingSets} セット（約${formatMinutes(g.minutesNeeded)}）。今から始めれば ${formatClock(g.finishAt)} ごろ達成できます`;
  } else {
    message = `あと ${g.remainingSets} セット。今日中の達成はむずかしそう。できるところまでがんばろう`;
    messageColor = colors.work;
  }

  return (
    <Card title="🎯 今日の目標">
      <View style={styles.bigRow}>
        <Text style={styles.big}>{g.done}</Text>
        <Text style={styles.bigUnit}> / {g.goal} セット</Text>
      </View>
      <View style={styles.dots}>
        {Array.from({ length: Math.max(g.goal, g.done) }, (_, i) =>
          i < g.done ? (
            <Text key={i} style={styles.dot}>
              🌳
            </Text>
          ) : (
            <View key={i} style={styles.seedDot}>
              <SeedArt size={26} soil={false} />
            </View>
          )
        )}
      </View>
      <Text style={[styles.message, { color: messageColor }]}>{message}</Text>
    </Card>
  );
}

const PACE_TEXT = {
  achieved: { text: '🎉 今週の目標を達成しました！', color: colors.break },
  ok: { text: 'このペースなら達成できます 👍', color: colors.break },
  hard: { text: '少しペースを上げよう 💪', color: colors.premium },
  tough: { text: '達成はかなりむずかしそう。目標の見直しもアリ', color: colors.work },
};

export function WeeklyGoalCard({ sessions, settings }) {
  const w = weeklyGoalStatus(sessions, settings);
  const pace = PACE_TEXT[w.pace];
  return (
    <Card title="📆 今週の目標">
      <View style={styles.bigRow}>
        <Text style={styles.big}>{w.done}</Text>
        <Text style={styles.bigUnit}> / {w.goal} セット</Text>
      </View>
      <ProgressBar progress={w.done / w.goal} color={colors.break} />
      {w.pace !== 'achieved' && (
        <Text style={styles.message}>
          残り {w.daysLeft} 日で {w.remainingSets} セット → 1日 {w.perDay} セットが目安
        </Text>
      )}
      <Text style={[styles.message, { color: pace.color, fontWeight: '700' }]}>{pace.text}</Text>
    </Card>
  );
}

export function ExamCard({ exam, sessions }) {
  const e = examStatus(exam, sessions);
  if (!e) {
    return (
      <Pressable onPress={() => router.push('/exam')}>
        <Card style={styles.emptyExam}>
          <Text style={styles.emptyExamText}>📝 試験日・目標日を設定する</Text>
          <Text style={styles.message}>本番までのカウントダウンと、間に合うかの予測が見られます</Text>
        </Card>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={() => router.push('/exam')}>
      <Card title={`📝 ${e.name}`} right={<Text style={styles.edit}>編集</Text>}>
        <View style={styles.bigRow}>
          {e.daysLeft > 0 ? (
            <>
              <Text style={styles.bigUnit}>あと </Text>
              <Text style={[styles.big, { color: colors.work }]}>{e.daysLeft}</Text>
              <Text style={styles.bigUnit}> 日</Text>
            </>
          ) : (
            <Text style={styles.bigUnit}>{e.daysLeft === 0 ? '今日が本番！がんばって！' : '終了しました'}</Text>
          )}
        </View>
        <Text style={styles.message}>
          勉強時間 {formatMinutes(e.studied)} / 目標 {e.targetHours}時間
        </Text>
        <ProgressBar progress={e.progress} color={colors.longBreak} />
        {e.remainingMinutes > 0 && e.daysLeft > 0 && (
          <>
            <Text style={styles.message}>
              1日 {formatMinutes(e.perDayNeeded)} 必要（最近の平均 {formatMinutes(e.avgPerDay)}/日）
            </Text>
            <Text style={[styles.message, { fontWeight: '700', color: e.onTrack ? colors.break : colors.work }]}>
              {e.onTrack ? 'このペースなら間に合います 👍' : 'このままだと少し足りません。ペースを上げよう'}
            </Text>
          </>
        )}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bigRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  big: {
    fontFamily: fonts.number,
    fontSize: 40,
    color: colors.text,
  },
  bigUnit: {
    fontSize: font.body,
    color: colors.sub,
    fontWeight: '600',
  },
  dots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 4,
  },
  dot: {
    fontSize: 22,
    lineHeight: 28,
  },
  seedDot: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.55,
  },
  message: {
    fontSize: 14,
    color: colors.sub,
    marginTop: 8,
    lineHeight: 20,
  },
  emptyExam: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    shadowOpacity: 0,
  },
  emptyExamText: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  edit: {
    color: colors.water,
    fontSize: 14,
    fontWeight: '600',
  },
});
