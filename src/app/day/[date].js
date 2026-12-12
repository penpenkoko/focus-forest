import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Button, Card, Chip, Stepper } from '../../components/ui';
import { SubjectBars } from '../../components/Charts';
import SeedArt from '../../components/SeedArt';
import { Field, KeyboardAwareScroll } from '../../components/KeyboardAware';
import { colors, fonts } from '../../lib/theme';
import { formatMinutes, minutesBySubject, setsOf } from '../../lib/stats';
import { dayIllustration } from '../../lib/calendar';
import { formatClock } from '../../lib/goals';
import { t } from '../../lib/i18n';

const WEEKDAYS = new Proxy([], { get: (_, k) => (t('ja', 'en') === 'en' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['日', '月', '火', '水', '木', '金', '土'])[k] });

export default function DayScreen() {
  const { date } = useLocalSearchParams();
  const study = useStudy();
  const { settings, subjects, notes } = study;
  const [manualMinutes, setManualMinutes] = useState(settings.workMinutes);
  const [manualSubject, setManualSubject] = useState(study.currentSubjectId);

  const d = new Date(`${date}T00:00:00`);
  const title = t(`${d.getMonth() + 1}月${d.getDate()}日（${WEEKDAYS[d.getDay()]}）`, `${WEEKDAYS[d.getDay()]}, ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]} ${d.getDate()}`);
  const sessions = study.sessions.filter((s) => s.date === date).sort((a, b) => a.at - b.at);
  const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0);
  // 途中で終えた記録は、時間だけ数える（カレンダーや目標と同じ数え方）
  const sets = sessions.reduce((n, s) => n + setsOf(s), 0);
  const ill = dayIllustration(sets, settings.dailyGoal);
  const achieved = sets >= settings.dailyGoal;

  const removeSession = (s) => {
    Alert.alert(t('この記録を削除しますか？', 'Delete this record?'), '', [
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
      { text: t('削除', 'Delete'), style: 'destructive', onPress: () => study.removeSession(s.id) },
    ]);
  };

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title }} />

      <View style={styles.hero}>
        {ill.emoji ? <Text style={styles.heroEmoji}>{ill.emoji}</Text> : <SeedArt size={84} />}
        <Text style={styles.heroSets}>
          {sets} <Text style={styles.heroUnit}>{t('セット', 'sets')}</Text>
        </Text>
        <Text style={styles.heroMinutes}>{formatMinutes(minutes)}</Text>
        <Text style={[styles.heroGoal, { color: achieved ? colors.break : colors.sub }]}>
          {achieved ? t('🎯 目標達成！', '🎯 Goal reached!') : t(`目標まであと ${settings.dailyGoal - sets} セット`, `${settings.dailyGoal - sets} ${settings.dailyGoal - sets === 1 ? 'set' : 'sets'} to goal`)}
        </Text>
      </View>

      <Card title={t('📚 科目別', '📚 By subject')}>
        <SubjectBars items={minutesBySubject(sessions, subjects)} />
      </Card>

      <Card title={t('🕒 記録', '🕒 Records')}>
        {sessions.length === 0 && <Text style={styles.empty}>{t('この日の記録はありません', 'No records for this day')}</Text>}
        {sessions.map((s) => {
          const subject = subjects.find((x) => x.id === s.subjectId);
          return (
            // タップすると、時間・教材・メモを直せる
            <Pressable key={s.id} style={styles.sessionRow} onPress={() => router.push(`/session/${s.id}`)}>
              <Text style={styles.sessionTime}>{s.manual ? t('手動', 'Manual') : formatClock(new Date(s.at))}</Text>
              <View style={[styles.swatch, { backgroundColor: subject?.color ?? colors.faint }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.sessionSubject}>{subject?.name ?? t('削除した科目', 'Deleted subject')}</Text>
                {s.memo ? (
                  <Text style={styles.sessionMemo} numberOfLines={1}>
                    {s.memo}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.sessionMin}>{t(`${s.minutes}分`, `${s.minutes} min`)}</Text>
              <Pressable onPress={() => removeSession(s)} hitSlop={8}>
                <Ionicons name="trash-outline" size={18} color={colors.faint} />
              </Pressable>
            </Pressable>
          );
        })}
      </Card>

      <Card title={t('➕ 記録を手で追加', '➕ Add a record')}>
        <Text style={styles.hint}>{t('タイマー以外の勉強を追加できます', 'Add study you did without the timer')}</Text>
        <View style={styles.chips}>
          {subjects.map((s) => (
            <Chip key={s.id} label={s.name} color={s.color} selected={manualSubject === s.id} onPress={() => setManualSubject(s.id)} />
          ))}
        </View>
        <View style={styles.manualRow}>
          <Stepper value={manualMinutes} min={5} max={240} step={5} unit={t('分', 'min')} onChange={setManualMinutes} />
          <View style={{ flex: 1 }}>
            <Button
              label={t('追加', 'Add')}
              icon="add"
              size="small"
              color={colors.break}
              onPress={() => study.addManualSession(date, manualMinutes, manualSubject)}
            />
          </View>
        </View>
      </Card>

      <Card title={t('📝 メモ・ふりかえり', '📝 Notes & reflection')}>
        <Field
          value={notes[date] ?? ''}
          onChangeText={(t) => study.setNote(date, t)}
          placeholder={t('今日できたこと、明日やること など', 'What you did today, what to do tomorrow…')}
          multiline
        />
      </Card>
    </KeyboardAwareScroll>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 16,
  },
  heroEmoji: {
    fontSize: 72,
  },
  heroSets: {
    fontFamily: fonts.number,
    fontSize: 44,
    color: colors.text,
  },
  heroUnit: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.sub,
  },
  heroMinutes: {
    fontSize: 16,
    color: colors.sub,
  },
  heroGoal: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 6,
  },
  empty: {
    color: colors.sub,
    fontSize: 14,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  sessionTime: {
    width: 44,
    fontSize: 14,
    color: colors.sub,
    fontVariant: ['tabular-nums'],
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  sessionSubject: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  sessionMemo: {
    fontSize: 12,
    color: colors.sub,
    marginTop: 2,
  },
  sessionMin: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  hint: {
    fontSize: 13,
    color: colors.sub,
    marginBottom: 10,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  manualRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
