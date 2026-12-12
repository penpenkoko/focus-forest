import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { Card } from './ui';
import { colors, fonts } from '../lib/theme';
import { dayKey, formatMinutes, hoursParts } from '../lib/stats';
import { formatClock, startOfWeek } from '../lib/goals';
import { t } from '../lib/i18n';

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function sumBetween(sessions, from, to) {
  const a = dayKey(from);
  const b = dayKey(to);
  return sessions.filter((s) => s.date >= a && s.date <= b).reduce((sum, s) => sum + s.minutes, 0);
}

function BigValue({ minutes, size = 30 }) {
  const { value, unit } = hoursParts(minutes);
  return (
    <Text style={[styles.big, { fontSize: size }]}>
      {value}
      <Text style={styles.bigUnit}>{unit}</Text>
    </Text>
  );
}

// 今週と先週の比較、今月の合計
export function WeekReportCard() {
  const { sessions } = useStudy();
  const thisStart = startOfWeek();
  const lastStart = addDays(thisStart, -7);
  const today = new Date();
  const daysSoFar = ((today.getDay() + 6) % 7) + 1;
  const thisWeek = sumBetween(sessions, thisStart, today);
  // 先週の「同じ曜日まで」と比べると公平
  const lastSameDays = sumBetween(sessions, lastStart, addDays(lastStart, daysSoFar - 1));
  const lastWeek = sumBetween(sessions, lastStart, addDays(thisStart, -1));
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const thisMonth = sumBetween(sessions, monthStart, today);
  const diff = thisWeek - lastSameDays;

  let diffText;
  if (lastSameDays === 0 && thisWeek === 0) diffText = t('まだ記録がありません', 'No records yet');
  else if (lastSameDays === 0) diffText = t('先週の同じ曜日までは記録なし', 'No records for the same days last week');
  else if (diff >= 0) diffText = t(`先週の同じ曜日までより ${formatMinutes(diff)} 多い`, `${formatMinutes(diff)} more than this time last week`);
  else diffText = t(`先週の同じ曜日までより ${formatMinutes(-diff)} 少ない`, `${formatMinutes(-diff)} less than this time last week`);

  return (
    <Card title={t('週の振り返り', 'Weekly review')}>
      <View style={styles.reportRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.caption}>{t('今週', 'This week')}</Text>
          <BigValue minutes={thisWeek} />
        </View>
        <View style={styles.reportSide}>
          <Text style={styles.caption}>{t('1日平均', 'Daily average')}</Text>
          <Text style={styles.sideValue}>{formatMinutes(Math.round(thisWeek / daysSoFar))}</Text>
        </View>
      </View>
      <View style={[styles.diff, { backgroundColor: diff >= 0 ? '#E8F5EE' : '#F6EFE6' }]}>
        <Ionicons
          name={diff >= 0 ? 'trending-up' : 'trending-down'}
          size={16}
          color={diff >= 0 ? colors.accent : colors.premium}
        />
        <Text style={[styles.diffText, { color: diff >= 0 ? colors.accent : colors.premium }]}>{diffText}</Text>
      </View>
      <View style={styles.miniRow}>
        <View style={styles.mini}>
          <Text style={styles.caption}>{t('先週の合計', 'Last week')}</Text>
          <Text style={styles.sideValue}>{formatMinutes(lastWeek)}</Text>
        </View>
        <View style={styles.mini}>
          <Text style={styles.caption}>{t('今月の合計', 'This month')}</Text>
          <Text style={styles.sideValue}>{formatMinutes(thisMonth)}</Text>
        </View>
      </View>
    </Card>
  );
}

// 科目の割合のドーナツグラフ。items = [{ id, name, color, minutes }]
export function SubjectDonut({ items }) {
  const total = items.reduce((sum, x) => sum + x.minutes, 0);
  if (!total) return <Text style={styles.empty}>{t('勉強すると、科目の割合がここに出ます', 'Study to see your subject breakdown here')}</Text>;
  const size = 132;
  const stroke = 18;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  // それぞれの科目の、輪の上での長さと始まりの位置
  const segments = [];
  for (const x of items) {
    const len = (x.minutes / total) * c;
    const offset = segments.length ? segments[segments.length - 1].offset + segments[segments.length - 1].len : 0;
    segments.push({ x, len, offset });
  }
  return (
    <View style={styles.donutWrap}>
      <View>
        <Svg width={size} height={size}>
          <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
            {segments.map(({ x, len, offset }) => (
              <Circle
                key={x.id}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={x.color}
                strokeWidth={stroke}
                strokeDasharray={`${Math.max(0, len - 1.5)} ${c}`}
                strokeDashoffset={-offset}
              />
            ))}
          </G>
        </Svg>
        <View style={styles.donutCenter} pointerEvents="none">
          <BigValue minutes={total} size={20} />
        </View>
      </View>
      <View style={{ flex: 1, gap: 8 }}>
        {items.slice(0, 6).map((x) => (
          <View key={x.id} style={styles.legendRow}>
            <View style={[styles.swatch, { backgroundColor: x.color }]} />
            <Text style={styles.legendName} numberOfLines={1}>
              {x.name}
            </Text>
            <Text style={styles.legendPct}>{Math.round((x.minutes / total) * 100)}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// 最近の記録（タップで編集）
export function RecentSessionsCard({ limit = 8 }) {
  const { sessions, subjects, materials } = useStudy();
  const recent = [...sessions].sort((a, b) => b.at - a.at).slice(0, limit);
  return (
    <Card
      title={t('最近の記録', 'Recent records')}
      right={
        sessions.length > 0 && (
          <Pressable onPress={() => router.push('/records')} hitSlop={8}>
            <Text style={{ color: colors.accent, fontSize: 14, fontWeight: '700' }}>{t('すべて・検索 ›', 'All & search ›')}</Text>
          </Pressable>
        )
      }
    >
      {recent.length === 0 && <Text style={styles.empty}>{t('タイマーで勉強すると、ここに記録が並びます', 'Your timer sessions will be listed here')}</Text>}
      {recent.map((s, i) => {
        const subject = subjects.find((x) => x.id === s.subjectId);
        const material = materials.find((m) => m.id === s.materialId);
        const d = new Date(s.at);
        return (
          <Pressable
            key={s.id}
            onPress={() => router.push(`/session/${s.id}`)}
            style={({ pressed }) => [styles.sessionRow, i < recent.length - 1 && styles.sessionBorder, pressed && { opacity: 0.6 }]}
          >
            <View style={styles.sessionDate}>
              <Text style={styles.sessionDay}>
                {d.getMonth() + 1}/{d.getDate()}
              </Text>
              <Text style={styles.sessionTime}>{s.manual ? t('手動', 'Manual') : formatClock(d)}</Text>
            </View>
            <View style={[styles.bar, { backgroundColor: subject?.color ?? colors.faint }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.sessionSubject} numberOfLines={1}>
                {subject?.name ?? t('削除した科目', 'Deleted subject')}
                {material ? <Text style={styles.sessionMaterial}>　{material.name}</Text> : null}
              </Text>
              {s.memo ? (
                <Text style={styles.sessionMemo} numberOfLines={1}>
                  {s.memo}
                </Text>
              ) : null}
            </View>
            <Text style={styles.sessionMin}>{t(`${s.minutes}分`, `${s.minutes} min`)}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.faint} />
          </Pressable>
        );
      })}
    </Card>
  );
}

// 教材の進み具合（上位いくつか）
export function MaterialsCard() {
  const { materials, subjects, sessions } = useStudy();
  const active = materials.filter((m) => !m.done);
  return (
    <Card
      title={t('教材', 'Materials')}
      right={
        <Pressable onPress={() => router.push('/materials')} hitSlop={8}>
          <Text style={styles.link}>{materials.length ? t('管理', 'Manage') : t('登録する', 'Add')}</Text>
        </Pressable>
      }
    >
      {active.length === 0 && (
        <Text style={styles.empty}>{t('参考書や問題集を登録すると、教材ごとの時間と進み具合を記録できます', 'Add textbooks and workbooks to track time and progress for each.')}</Text>
      )}
      {active.slice(0, 4).map((m) => {
        const subject = subjects.find((s) => s.id === m.subjectId);
        const minutes = sessions.filter((s) => s.materialId === m.id).reduce((sum, s) => sum + s.minutes, 0);
        const pct = m.totalPages ? Math.round((m.page / m.totalPages) * 100) : null;
        return (
          <View key={m.id} style={styles.materialRow}>
            <View style={[styles.swatch, { backgroundColor: subject?.color ?? colors.faint }]} />
            <Text style={styles.materialName} numberOfLines={1}>
              {m.name}
            </Text>
            <Text style={styles.materialValue}>
              {formatMinutes(minutes)}
              {pct !== null ? `・${pct}%` : ''}
            </Text>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  big: { fontFamily: fonts.number, color: colors.text },
  bigUnit: { fontSize: 14, fontWeight: '700', color: colors.sub, fontFamily: undefined },
  caption: { fontSize: 12, color: colors.sub, fontWeight: '600', marginBottom: 2 },
  reportRow: { flexDirection: 'row', alignItems: 'flex-end' },
  reportSide: { alignItems: 'flex-end' },
  sideValue: { fontSize: 16, fontWeight: '700', color: colors.text },
  diff: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, padding: 10, marginTop: 12 },
  diffText: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  miniRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  mini: { flex: 1, backgroundColor: colors.bg, borderRadius: 12, padding: 10 },
  empty: { fontSize: 14, color: colors.sub, lineHeight: 20 },
  donutWrap: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  donutCenter: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  swatch: { width: 10, height: 10, borderRadius: 5 },
  legendName: { flex: 1, fontSize: 14, color: colors.text },
  legendPct: { fontSize: 13, fontWeight: '700', color: colors.sub },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  sessionBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  sessionDate: { width: 44 },
  sessionDay: { fontSize: 14, fontWeight: '700', color: colors.text },
  sessionTime: { fontSize: 12, color: colors.sub },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  sessionSubject: { fontSize: 15, fontWeight: '600', color: colors.text },
  sessionMaterial: { fontSize: 13, fontWeight: '400', color: colors.sub },
  sessionMemo: { fontSize: 12, color: colors.sub, marginTop: 2 },
  sessionMin: { fontSize: 15, fontWeight: '700', color: colors.text },
  link: { color: colors.accent, fontWeight: '700', fontSize: 14 },
  materialRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  materialName: { flex: 1, fontSize: 14, color: colors.text },
  materialValue: { fontSize: 13, fontWeight: '600', color: colors.sub },
});
