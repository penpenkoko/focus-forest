import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Card, ProgressBar } from './ui';
import SeedArt from './SeedArt';
import { colors, font, fonts } from '../lib/theme';
import { dailyGoalStatus, examStatus, formatClock, weeklyGoalStatus } from '../lib/goals';
import { formatMinutes } from '../lib/stats';

// 小さな数字の箱を横に並べる（長い文章の代わりに使い、変な改行をなくす）
function MiniStats({ items }) {
  return (
    <View style={styles.mini}>
      {items.map((it) => (
        <View key={it.label} style={styles.miniItem}>
          <Text style={styles.miniLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {it.label}
          </Text>
          <Text style={[styles.miniValue, it.color && { color: it.color }]} numberOfLines={1} adjustsFontSizeToFit>
            {it.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Status({ text, color }) {
  return (
    <View style={[styles.status, { backgroundColor: `${color}1A` }]}>
      <Text style={[styles.statusText, { color }]}>{text}</Text>
    </View>
  );
}

// 今日の目標と、達成できそうか
export function DailyGoalCard({ sessions, settings }) {
  const g = dailyGoalStatus(sessions, settings);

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

      {g.achieved ? (
        <Status text="今日の目標を達成しました！" color={colors.break} />
      ) : (
        <>
          <MiniStats
            items={[
              { label: 'あと', value: `${g.remainingSets}セット` },
              { label: '必要な時間', value: formatMinutes(g.minutesNeeded) },
              { label: '終わる時刻', value: g.achievable ? `${formatClock(g.finishAt)}ごろ` : '日をまたぐ' },
            ]}
          />
          {g.achievable ? (
            <Status text="今日中に達成できます" color={colors.break} />
          ) : (
            <Status text="できるところまでがんばろう" color={colors.danger} />
          )}
        </>
      )}
    </Card>
  );
}

const PACE = {
  achieved: { text: '今週の目標を達成しました！', color: colors.break },
  ok: { text: 'このペースなら達成できます', color: colors.break },
  hard: { text: '少しペースを上げよう 💪', color: colors.premium },
  tough: { text: 'かなりきびしいペースです', color: colors.danger },
};

export function WeeklyGoalCard({ sessions, settings }) {
  const w = weeklyGoalStatus(sessions, settings);
  const pace = PACE[w.pace];
  return (
    <Card title="📆 今週の目標">
      <View style={styles.bigRow}>
        <Text style={styles.big}>{w.done}</Text>
        <Text style={styles.bigUnit}> / {w.goal} セット</Text>
      </View>
      <ProgressBar progress={w.done / w.goal} color={colors.break} />
      {w.pace !== 'achieved' && (
        <MiniStats
          items={[
            { label: '残り', value: `${w.daysLeft}日` },
            { label: 'あと', value: `${w.remainingSets}セット` },
            { label: '1日の目安', value: `${w.perDay}セット` },
          ]}
        />
      )}
      <Status text={pace.text} color={pace.color} />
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
          <Text style={styles.emptyExamSub}>本番までの日数と、間に合うかがわかります</Text>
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
              <Text style={styles.bigUnit}>本番まで あと </Text>
              <Text style={[styles.big, { color: colors.work }]}>{e.daysLeft}</Text>
              <Text style={styles.bigUnit}> 日</Text>
            </>
          ) : (
            <Text style={styles.bigUnit}>{e.daysLeft === 0 ? '今日が本番！がんばって！' : '終了しました'}</Text>
          )}
        </View>
        <ProgressBar progress={e.progress} color={colors.longBreak} />
        <MiniStats
          items={[
            { label: '勉強した時間', value: formatMinutes(e.studied) },
            { label: '目標', value: `${e.targetHours}時間` },
            ...(e.remainingMinutes > 0 && e.daysLeft > 0
              ? [{ label: '1日に必要', value: formatMinutes(e.perDayNeeded) }]
              : []),
          ]}
        />
        {e.remainingMinutes > 0 && e.daysLeft > 0 && (
          <>
            <Text style={styles.avg}>最近の平均：1日 {formatMinutes(e.avgPerDay)}</Text>
            {e.onTrack ? (
              <Status text="このペースなら間に合います" color={colors.break} />
            ) : (
              <Status text="少し足りません。ペースを上げよう" color={colors.work} />
            )}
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
    marginBottom: 10,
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
  mini: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  miniItem: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  miniLabel: {
    fontSize: 12,
    color: colors.sub,
    fontWeight: '600',
  },
  miniValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  status: {
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 10,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  avg: {
    fontSize: 13,
    color: colors.sub,
    marginTop: 10,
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
  emptyExamSub: {
    fontSize: 13,
    color: colors.sub,
    marginTop: 6,
  },
  edit: {
    color: colors.water,
    fontSize: 14,
    fontWeight: '600',
  },
});
