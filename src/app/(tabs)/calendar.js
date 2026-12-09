import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Card, ScreenHeader } from '../../components/ui';
import { colors, CONTENT_MAX_WIDTH, fonts } from '../../lib/theme';
import { dayKey, hoursParts, totalsByDay } from '../../lib/stats';
import { calendarLegend, dayIllustration, LEVEL_BG, monthGrid, WEEK_LABELS } from '../../lib/calendar';
import { t } from '../../lib/i18n';

export default function CalendarScreen() {
  const { sessions, settings, notes } = useStudy();
  const { width } = useWindowDimensions();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const byDay = totalsByDay(sessions);
  const cells = monthGrid(month.year, month.month);
  const todayKey = dayKey();
  const goal = settings.dailyGoal;

  // 月のまとめ
  const prefix = `${month.year}-${String(month.month + 1).padStart(2, '0')}`;
  const monthDays = Object.entries(byDay).filter(([k]) => k.startsWith(prefix));
  const monthSets = monthDays.reduce((sum, [, v]) => sum + v.sets, 0);
  const monthMinutes = monthDays.reduce((sum, [, v]) => sum + v.minutes, 0);
  const goalDays = monthDays.filter(([, v]) => v.sets >= goal).length;

  const move = (delta) => {
    setMonth(({ year, month: m }) => {
      const d = new Date(year, m + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  // カードの内側の幅を7等分（横向きでも大きくなりすぎないよう上限あり）
  const contentWidth = Math.min(width, CONTENT_MAX_WIDTH);
  const cellSize = Math.min(64, Math.floor((contentWidth - 32 - 24 - 6 * 4) / 7));
  const gridWidth = cellSize * 7 + 6 * 4;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ScreenHeader title={t('カレンダー', 'Calendar')} subtitle={t('がんばった日がひと目でわかる', 'See your hard-working days at a glance')} />
      <View style={styles.summary}>
        <Summary label={t('今月のセット', 'Sets this month')} value={`${monthSets}`} unit={t('セット', '')} />
        <Summary label={t('勉強時間', 'Study time')} value={hoursParts(monthMinutes).value} unit={hoursParts(monthMinutes).unit} />
        <Summary label={t('目標達成', 'Goal days')} value={`${goalDays}`} unit={t('日', '')} />
      </View>

      <Card>
        <View style={styles.monthHeader}>
          <Pressable onPress={() => move(-1)} hitSlop={12} style={styles.arrow}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.monthTitle}>
            {t(`${month.year}年 ${month.month + 1}月`, `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month.month]} ${month.year}`)}
          </Text>
          <Pressable onPress={() => move(1)} hitSlop={12} style={styles.arrow}>
            <Ionicons name="chevron-forward" size={24} color={colors.text} />
          </Pressable>
        </View>

        <View style={[styles.week, { width: gridWidth }]}>
          {WEEK_LABELS.map((w, i) => (
            <Text
              key={w}
              style={[styles.weekLabel, { width: cellSize }, i === 5 && { color: colors.water }, i === 6 && { color: colors.danger }]}
            >
              {w}
            </Text>
          ))}
        </View>

        <View style={[styles.grid, { width: gridWidth }]}>
          {cells.map((c, i) => {
            if (!c) return <View key={`e${i}`} style={{ width: cellSize, height: cellSize + 14 }} />;
            const t = byDay[c.key];
            const sets = t?.sets ?? 0;
            const ill = dayIllustration(sets, goal);
            const isToday = c.key === todayKey;
            const isFuture = c.key > todayKey;
            return (
              <Pressable
                key={c.key}
                onPress={() => !isFuture && router.push(`/day/${c.key}`)}
                style={[
                  styles.cell,
                  { width: cellSize, height: cellSize + 14, backgroundColor: LEVEL_BG[ill.level] },
                  isToday && styles.cellToday,
                  isFuture && { opacity: 0.35 },
                ]}
              >
                <Text style={[styles.dayNum, isToday && styles.dayNumToday]}>{c.day}</Text>
                <Text style={styles.dayEmoji}>{ill.emoji}</Text>
                <Text style={styles.daySets}>{sets > 0 ? `${sets}` : ''}</Text>
                {notes[c.key] ? <View style={styles.noteDot} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card title={t('イラストの見かた', 'How to read it')}>
        <View style={styles.legend}>
          {calendarLegend(goal).map((l, i) => (
            <View key={l.emoji} style={[styles.legendItem, { backgroundColor: LEVEL_BG[i + 1] }]}>
              <Text style={styles.legendEmoji}>{l.emoji}</Text>
              <Text style={styles.legendText}>{l.text}</Text>
              <Text style={styles.legendRange}>{l.range}</Text>
            </View>
          ))}
        </View>
        <View style={styles.hints}>
          <Text style={styles.hint}>{t('・右下の数字 … その日のセット数', '• Number at bottom right … sets that day')}</Text>
          <Text style={styles.hint}>{t('・左下の青い点 … メモがある日', '• Blue dot at bottom left … has a note')}</Text>
          <Text style={styles.hint}>{t('・日付をタップ … その日の記録を見る', '• Tap a date … see that day')}</Text>
        </View>
      </Card>
    </ScrollView>
  );
}

function Summary({ label, value, unit }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit && <Text style={styles.summaryUnit}>{unit}</Text>}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  summary: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  summaryItem: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 12,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.sub,
  },
  summaryValue: {
    fontFamily: fonts.number,
    fontSize: 22,
    color: colors.text,
    marginTop: 4,
  },
  summaryUnit: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sub,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  arrow: {
    padding: 4,
  },
  monthTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  week: {
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  weekLabel: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: colors.sub,
  },
  grid: {
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 4,
  },
  cell: {
    borderRadius: 10,
    alignItems: 'center',
    paddingTop: 3,
  },
  cellToday: {
    borderWidth: 2,
    borderColor: colors.work,
  },
  dayNum: {
    fontSize: 11,
    color: colors.sub,
    fontWeight: '600',
  },
  dayNumToday: {
    color: colors.work,
    fontWeight: '800',
  },
  dayEmoji: {
    fontSize: 22,
    lineHeight: 28,
  },
  daySets: {
    position: 'absolute',
    right: 4,
    bottom: 2,
    fontSize: 10,
    fontWeight: '700',
    color: colors.break,
  },
  noteDot: {
    position: 'absolute',
    left: 5,
    bottom: 5,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.water,
  },
  legend: {
    gap: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  legendEmoji: {
    fontSize: 22,
    width: 28,
    textAlign: 'center',
  },
  legendText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  legendRange: {
    fontSize: 13,
    color: colors.sub,
  },
  hints: {
    marginTop: 12,
    gap: 4,
  },
  hint: {
    fontSize: 13,
    color: colors.sub,
  },
});
