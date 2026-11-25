import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScroll } from '../../components/KeyboardAware';
import TodoCard from '../../components/TodoCard';
import { MaterialsCard, RecentSessionsCard, SubjectDonut, WeekReportCard } from '../../components/Reports';
import { router } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Card, Chip, ScreenHeader, Segment } from '../../components/ui';
import { DailyGoalCard, ExamCard, WeeklyGoalCard } from '../../components/GoalCards';
import { BarChart } from '../../components/Charts';
import { colors, fonts } from '../../lib/theme';
import { currentStreak, formatHoursShort, lastNDays, longestStreak, minutesBySubject, todayTotals } from '../../lib/stats';
import { BADGES, earnedBadgeIds } from '../../lib/badges';

export default function StatsScreen() {
  const study = useStudy();
  const { sessions, settings, subjects, premium } = study;
  const [range, setRange] = useState(7);
  const [subjectRange, setSubjectRange] = useState(7);
  // 長くなりすぎないよう、3つに分けて表示する
  const [section, setSection] = useState('goal');

  const today = todayTotals(sessions);
  const totalMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const earned = earnedBadgeIds(study);

  const selectRange = (n) => {
    if (n === 30 && !premium) return router.push('/premium');
    setRange(n);
  };

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <ScreenHeader title="目標・記録" subtitle="目標の進み具合と、これまでの勉強" />
      <Segment
        value={section}
        onChange={setSection}
        options={[
          ['goal', '目標'],
          ['log', '記録'],
          ['analysis', '分析'],
        ]}
      />

      {section === 'goal' && (
        <>
          <DailyGoalCard sessions={sessions} settings={settings} />
          <TodoCard />
          <WeeklyGoalCard sessions={sessions} settings={settings} />
          <ExamCard exam={study.exam} sessions={sessions} />
        </>
      )}

      {section === 'log' && (
        <>
          <RecentSessionsCard limit={30} />
          <MaterialsCard />
        </>
      )}

      {section === 'analysis' && (
        <>
      <WeekReportCard />

      <View style={styles.tiles}>
        <Tile emoji="⏱️" label="今日" value={formatHoursShort(today.minutes)} />
        <Tile emoji="🔥" label="連続" value={`${currentStreak(sessions)}日`} />
        <Tile emoji="🏅" label="最長連続" value={`${longestStreak(sessions)}日`} />
        <Tile emoji="📚" label="合計" value={formatHoursShort(totalMinutes)} />
      </View>

      <Card
        title="📊 勉強時間"
        right={
          <View style={styles.toggle}>
            <Chip label="7日" selected={range === 7} onPress={() => selectRange(7)} />
            <Chip label="30日" selected={range === 30} locked={!premium} onPress={() => selectRange(30)} />
          </View>
        }
      >
        <BarChart days={lastNDays(sessions, range)} goalMinutes={settings.dailyGoal * settings.workMinutes} />
      </Card>

      <Card
        title="📚 科目別"
        right={
          <View style={styles.toggle}>
            <Chip label="7日" selected={subjectRange === 7} onPress={() => setSubjectRange(7)} />
            <Chip label="全期間" selected={subjectRange === 0} onPress={() => setSubjectRange(0)} />
          </View>
        }
      >
        <SubjectDonut items={minutesBySubject(sessions, subjects, subjectRange || undefined)} />
      </Card>


      <Card title={`🏅 バッジ  ${earned.length} / ${BADGES.length}`}>
        <View style={styles.badges}>
          {BADGES.map((b) => {
            const got = earned.includes(b.id);
            return (
              <View key={b.id} style={styles.badge}>
                <View style={[styles.badgeCircle, !got && styles.badgeLocked]}>
                  <Text style={[styles.badgeEmoji, !got && { opacity: 0.25 }]}>{got ? b.emoji : '🔒'}</Text>
                </View>
                <Text style={[styles.badgeName, !got && { color: colors.faint }]} numberOfLines={1} adjustsFontSizeToFit>
                  {b.name}
                </Text>
                <Text style={styles.badgeDesc} numberOfLines={1} adjustsFontSizeToFit>
                  {b.desc}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>
        </>
      )}
    </KeyboardAwareScroll>
  );
}

function Tile({ emoji, label, value }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>
        {emoji} {label}
      </Text>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  tile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
  },
  tileLabel: {
    fontSize: 13,
    color: colors.sub,
  },
  tileValue: {
    fontFamily: fonts.number,
    fontSize: 24,
    color: colors.text,
    marginTop: 4,
  },
  toggle: {
    flexDirection: 'row',
    gap: 6,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 14,
  },
  badge: {
    width: '33.33%',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFF1C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLocked: {
    backgroundColor: colors.track,
  },
  badgeEmoji: {
    fontSize: 28,
  },
  badgeName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginTop: 6,
  },
  badgeDesc: {
    fontSize: 12,
    color: colors.sub,
    textAlign: 'center',
    marginTop: 2,
  },
});
