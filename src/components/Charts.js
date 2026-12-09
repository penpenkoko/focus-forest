import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';
import { formatMinutes } from '../lib/stats';
import { t } from '../lib/i18n';

// 日ごとの勉強時間の棒グラフ。days = [{ key, label, minutes, isToday }]
export function BarChart({ days, goalMinutes }) {
  const max = Math.max(goalMinutes, ...days.map((d) => d.minutes), 1);
  const height = 140;
  const dense = days.length > 10;
  return (
    <View>
      <View style={[styles.chart, { height }]}>
        <View style={[styles.goalLine, { bottom: (goalMinutes / max) * height }]} />
        {days.every((d) => d.minutes === 0) && (
          <View style={styles.chartEmpty}>
            <Text style={styles.chartEmptyEmoji}>📊</Text>
            <Text style={styles.chartEmptyText}>{t('1セット終えると、ここにグラフが出ます', 'Finish a set to see your chart here')}</Text>
          </View>
        )}
        {days.map((d, i) => (
          <View key={d.key} style={styles.barCol}>
            {!dense && d.minutes > 0 && <Text style={styles.barValue}>{d.minutes}</Text>}
            <View
              style={{
                width: dense ? '70%' : '60%',
                height: Math.max(d.minutes > 0 ? 4 : 0, (d.minutes / max) * height),
                borderRadius: 4,
                backgroundColor: d.minutes >= goalMinutes ? colors.break : d.isToday ? colors.work : '#CFE6D8',
              }}
            />
          </View>
        ))}
      </View>
      <View style={styles.labels}>
        {days.map((d, i) => (
          <Text key={d.key} style={[styles.label, d.isToday && styles.labelToday]}>
            {!dense || i % 5 === 4 || d.isToday ? d.label : ''}
          </Text>
        ))}
      </View>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, { backgroundColor: colors.break }]} />
          <Text style={styles.legendText}>{t('目標達成', 'Goal reached')}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendLine} />
          <Text style={styles.legendText}>{t('1日の目標 ', 'Daily goal ')}{formatMinutes(goalMinutes)}</Text>
        </View>
      </View>
    </View>
  );
}

// 科目ごとの横棒。items = [{ id, name, color, minutes }]
export function SubjectBars({ items }) {
  if (!items.length) {
    return <Text style={styles.empty}>{t('📚 勉強すると、科目ごとの時間がここに出ます', '📚 Study to see time per subject here')}</Text>;
  }
  const total = items.reduce((sum, x) => sum + x.minutes, 0);
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.stack}>
        {items.map((x) => (
          <View key={x.id} style={{ flex: x.minutes, backgroundColor: x.color }} />
        ))}
      </View>
      {items.map((x) => (
        <View key={x.id} style={styles.subjectRow}>
          <View style={[styles.swatch, { backgroundColor: x.color }]} />
          <Text style={styles.subjectName} numberOfLines={1}>
            {x.name}
          </Text>
          <Text style={styles.subjectValue}>
            {formatMinutes(x.minutes)}
            <Text style={styles.subjectPct}>　{Math.round((x.minutes / total) * 100)}%</Text>
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.faint,
  },
  chartEmpty: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chartEmptyEmoji: {
    fontSize: 30,
    opacity: 0.5,
  },
  chartEmptyText: {
    fontSize: 13,
    color: colors.sub,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barValue: {
    fontSize: 10,
    color: colors.sub,
    marginBottom: 2,
  },
  labels: {
    flexDirection: 'row',
    marginTop: 6,
  },
  label: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    color: colors.sub,
  },
  labelToday: {
    color: colors.work,
    fontWeight: '700',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 16,
    rowGap: 4,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendBox: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendLine: {
    width: 14,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.faint,
  },
  legendText: {
    fontSize: 12,
    color: colors.sub,
  },
  empty: {
    color: colors.sub,
    fontSize: 14,
  },
  stack: {
    flexDirection: 'row',
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  subjectName: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  subjectValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  subjectPct: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.sub,
  },
});
