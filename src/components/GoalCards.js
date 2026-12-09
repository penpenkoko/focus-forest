import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Card, ProgressBar } from './ui';
import SeedArt from './SeedArt';
import { colors, font, fonts } from '../lib/theme';
import { dailyGoalStatus, examStatus, formatClock, weeklyGoalStatus } from '../lib/goals';
import { formatMinutes } from '../lib/stats';
import { t } from '../lib/i18n';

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
    <Card title={t('🎯 今日の目標', "🎯 Today's goal")}>
      <View style={styles.bigRow}>
        <Text style={styles.big}>{g.done}</Text>
        <Text style={styles.bigUnit}> / {g.goal} {t('セット', 'sets')}</Text>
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
        <Status text={t('今日の目標を達成しました！', 'You reached today\'s goal!')} color={colors.break} />
      ) : (
        <>
          <MiniStats
            items={[
              { label: t('あと', 'Left'), value: t(`${g.remainingSets}セット`, `${g.remainingSets} sets`) },
              { label: t('必要な時間', 'Time needed'), value: formatMinutes(g.minutesNeeded) },
              { label: t('終わる時刻', 'Done by'), value: g.achievable ? t(`${formatClock(g.finishAt)}ごろ`, `~${formatClock(g.finishAt)}`) : t('日をまたぐ', 'After midnight') },
            ]}
          />
          {g.achievable ? (
            <Status text={t('今日中に達成できます', 'You can make it today')} color={colors.break} />
          ) : (
            <Status text={t('できるところまでがんばろう', 'Do as much as you can')} color={colors.danger} />
          )}
        </>
      )}
    </Card>
  );
}

const PACE = {
  achieved: { get text() { return t('今週の目標を達成しました！', "You reached this week's goal!"); }, color: colors.break },
  ok: { get text() { return t('このペースなら達成できます', "At this pace you'll make it"); }, color: colors.break },
  hard: { get text() { return t('少しペースを上げよう 💪', 'Pick up the pace a little 💪'); }, color: colors.premium },
  tough: { get text() { return t('かなりきびしいペースです', 'This pace is very tough'); }, color: colors.danger },
};

export function WeeklyGoalCard({ sessions, settings }) {
  const w = weeklyGoalStatus(sessions, settings);
  const pace = PACE[w.pace];
  return (
    <Card title={t('📆 今週の目標', "📆 This week's goal")}>
      <View style={styles.bigRow}>
        <Text style={styles.big}>{w.done}</Text>
        <Text style={styles.bigUnit}> / {w.goal} {t('セット', 'sets')}</Text>
      </View>
      <ProgressBar progress={w.done / w.goal} color={colors.break} />
      {w.pace !== 'achieved' && (
        <MiniStats
          items={[
            { label: t('残り', 'Days left'), value: t(`${w.daysLeft}日`, `${w.daysLeft}`) },
            { label: t('あと', 'Left'), value: t(`${w.remainingSets}セット`, `${w.remainingSets} sets`) },
            { label: t('1日の目安', 'Per day'), value: t(`${w.perDay}セット`, `${w.perDay} sets`) },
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
          <Text style={styles.emptyExamText}>{t('📝 試験日・目標日を設定する', '📝 Set an exam / goal date')}</Text>
          <Text style={styles.emptyExamSub}>{t('本番までの日数と、間に合うかがわかります', 'See the days left and whether you are on track')}</Text>
        </Card>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={() => router.push('/exam')}>
      <Card title={`📝 ${e.name}`} right={<Text style={styles.edit}>{t('編集', 'Edit')}</Text>}>
        <View style={styles.bigRow}>
          {e.daysLeft > 0 ? (
            <>
              <Text style={styles.bigUnit}>{t('本番まで あと ', '')}</Text>
              <Text style={[styles.big, { color: colors.work }]}>{e.daysLeft}</Text>
              <Text style={styles.bigUnit}>{t(' 日', ' days left')}</Text>
            </>
          ) : (
            <Text style={styles.bigUnit}>{e.daysLeft === 0 ? t('今日が本番！がんばって！', "It's the big day! Good luck!") : t('終了しました', 'Finished')}</Text>
          )}
        </View>
        <ProgressBar progress={e.progress} color={colors.longBreak} />
        <MiniStats
          items={[
            { label: t('勉強した時間', 'Studied'), value: formatMinutes(e.studied) },
            { label: t('目標', 'Goal'), value: t(`${e.targetHours}時間`, `${e.targetHours}h`) },
            ...(e.remainingMinutes > 0 && e.daysLeft > 0
              ? [{ label: t('1日に必要', 'Needed per day'), value: formatMinutes(e.perDayNeeded) }]
              : []),
          ]}
        />
        {e.remainingMinutes > 0 && e.daysLeft > 0 && (
          <>
            <Text style={styles.avg}>{t('最近の平均：1日 ', 'Recent average: ')}{formatMinutes(e.avgPerDay)}{t('', ' / day')}</Text>
            {e.onTrack ? (
              <Status text={t('このペースなら間に合います', "At this pace you'll make it")} color={colors.break} />
            ) : (
              <Status text={t('少し足りません。ペースを上げよう', 'A bit short. Pick up the pace')} color={colors.work} />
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
