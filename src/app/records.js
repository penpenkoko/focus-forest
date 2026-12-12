import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStudy } from '../state/StudyContext';
import { Chip } from '../components/ui';
import { colors, fonts } from '../lib/theme';
import { dayKey, formatMinutes } from '../lib/stats';
import { formatClock } from '../lib/goals';
import { t } from '../lib/i18n';

const RANGES = [
  [7, () => t('7日', '7 days')],
  [30, () => t('30日', '30 days')],
  [0, () => t('全期間', 'All time')],
];

function dateTitle(key) {
  const d = new Date(`${key}T00:00:00`);
  const wd = t('ja', 'en') === 'en' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['日', '月', '火', '水', '木', '金', '土'];
  if (key === dayKey()) return t('今日', 'Today');
  return t(`${d.getMonth() + 1}月${d.getDate()}日（${wd[d.getDay()]}）`, `${wd[d.getDay()]}, ${d.getMonth() + 1}/${d.getDate()}`);
}

// すべての勉強記録。科目・期間でしぼりこみ、メモや教材の名前で探せる
export default function RecordsScreen() {
  const { sessions, subjects, materials } = useStudy();
  const [subjectId, setSubjectId] = useState(null);
  const [range, setRange] = useState(30);
  const [query, setQuery] = useState('');

  const [openedAt] = useState(() => Date.now());
  const { rows, total, count } = useMemo(() => {
    const from = range ? dayKey(new Date(openedAt - (range - 1) * 86400000)) : null;
    const q = query.trim().toLowerCase();
    const list = sessions
      .filter((s) => (!subjectId || s.subjectId === subjectId) && (!from || s.date >= from))
      .filter((s) => {
        if (!q) return true;
        const m = materials.find((x) => x.id === s.materialId)?.name ?? '';
        const sub = subjects.find((x) => x.id === s.subjectId)?.name ?? '';
        return `${s.memo ?? ''} ${m} ${sub}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.at - a.at);
    // 日ごとにまとめる（見出し → その日の記録）
    const out = [];
    let cur = null;
    for (const s of list) {
      if (!cur || cur.date !== s.date) {
        cur = { type: 'day', id: `d-${s.date}`, date: s.date, minutes: 0 };
        out.push(cur);
      }
      cur.minutes += s.minutes;
      out.push({ type: 'session', id: s.id, s });
    }
    return { rows: out, total: list.reduce((a, s) => a + s.minutes, 0), count: list.length };
  }, [sessions, subjects, materials, subjectId, range, query, openedAt]);

  const header = (
    <View style={styles.header}>
      <View style={styles.search}>
        <Ionicons name="search" size={16} color={colors.faint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('メモ・教材・科目で探す', 'Search memos, materials, subjects')}
          placeholderTextColor={colors.faint}
          style={styles.searchInput}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>
      <View style={styles.chips}>
        {RANGES.map(([n, label]) => (
          <Chip key={n} label={label()} selected={range === n} onPress={() => setRange(n)} />
        ))}
      </View>
      <View style={styles.chips}>
        <Chip label={t('すべて', 'All')} selected={!subjectId} onPress={() => setSubjectId(null)} />
        {subjects.map((s) => (
          <Chip key={s.id} label={s.name} color={s.color} selected={subjectId === s.id} onPress={() => setSubjectId(s.id)} />
        ))}
      </View>
      <View style={styles.summary}>
        <Text style={styles.summaryValue}>{formatMinutes(total)}</Text>
        <Text style={styles.summaryLabel}>{t(`${count}回の記録`, `${count} records`)}</Text>
        <Pressable onPress={() => router.push(`/day/${dayKey()}`)} style={styles.addBtn} hitSlop={6}>
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={styles.addText}>{t('記録を追加', 'Add')}</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.id}
      ListHeaderComponent={header}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      ListEmptyComponent={<Text style={styles.empty}>{t('記録が見つかりませんでした', 'No records found')}</Text>}
      renderItem={({ item }) => {
        if (item.type === 'day') {
          return (
            <Pressable onPress={() => router.push(`/day/${item.date}`)} style={styles.dayRow}>
              <Text style={styles.dayTitle}>{dateTitle(item.date)}</Text>
              <Text style={styles.dayTotal}>{formatMinutes(item.minutes)}</Text>
            </Pressable>
          );
        }
        const s = item.s;
        const subject = subjects.find((x) => x.id === s.subjectId);
        const material = materials.find((m) => m.id === s.materialId);
        return (
          <Pressable onPress={() => router.push(`/session/${s.id}`)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
            <Text style={styles.time}>{s.manual ? t('手動', 'Manual') : formatClock(new Date(s.at))}</Text>
            <View style={[styles.bar, { backgroundColor: subject?.color ?? colors.faint }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.subject} numberOfLines={1}>
                {subject?.name ?? t('削除した科目', 'Deleted subject')}
                {material ? <Text style={styles.material}>　{material.name}</Text> : null}
              </Text>
              {s.memo ? (
                <Text style={styles.memo} numberOfLines={2}>
                  {s.memo}
                </Text>
              ) : null}
            </View>
            <Text style={styles.min}>{t(`${s.minutes}分`, `${s.minutes} min`)}</Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  header: { gap: 10, marginBottom: 8 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  summary: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
  },
  summaryValue: { fontFamily: fonts.number, fontSize: 24, color: colors.text },
  summaryLabel: { flex: 1, fontSize: 13, color: colors.sub },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignSelf: 'center',
  },
  addText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 4,
  },
  dayTitle: { fontSize: 14, fontWeight: '800', color: colors.text },
  dayTotal: { fontSize: 13, fontWeight: '700', color: colors.accent },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 6,
  },
  time: { width: 44, fontSize: 12, color: colors.sub, fontWeight: '600' },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  subject: { fontSize: 15, fontWeight: '700', color: colors.text },
  material: { fontSize: 13, fontWeight: '500', color: colors.sub },
  memo: { fontSize: 13, color: colors.sub, marginTop: 2 },
  min: { fontFamily: fonts.numberBold, fontSize: 14, color: colors.text },
  empty: { textAlign: 'center', color: colors.faint, marginTop: 30 },
});
