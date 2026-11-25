import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Button, Card, Chip, Stepper } from '../../components/ui';
import { SubjectBars } from '../../components/Charts';
import SeedArt from '../../components/SeedArt';
import { Field, KeyboardAwareScroll } from '../../components/KeyboardAware';
import { colors, fonts } from '../../lib/theme';
import { formatMinutes, minutesBySubject } from '../../lib/stats';
import { dayIllustration } from '../../lib/calendar';
import { formatClock } from '../../lib/goals';

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

export default function DayScreen() {
  const { date } = useLocalSearchParams();
  const study = useStudy();
  const { settings, subjects, notes } = study;
  const [manualMinutes, setManualMinutes] = useState(settings.workMinutes);
  const [manualSubject, setManualSubject] = useState(study.currentSubjectId);

  const d = new Date(`${date}T00:00:00`);
  const title = `${d.getMonth() + 1}月${d.getDate()}日（${WEEKDAYS[d.getDay()]}）`;
  const sessions = study.sessions.filter((s) => s.date === date).sort((a, b) => a.at - b.at);
  const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const ill = dayIllustration(sessions.length, settings.dailyGoal);
  const achieved = sessions.length >= settings.dailyGoal;

  const removeSession = (s) => {
    Alert.alert('この記録を削除しますか？', '', [
      { text: 'キャンセル', style: 'cancel' },
      { text: '削除', style: 'destructive', onPress: () => study.removeSession(s.id) },
    ]);
  };

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title }} />

      <View style={styles.hero}>
        {ill.emoji ? <Text style={styles.heroEmoji}>{ill.emoji}</Text> : <SeedArt size={84} />}
        <Text style={styles.heroSets}>
          {sessions.length} <Text style={styles.heroUnit}>セット</Text>
        </Text>
        <Text style={styles.heroMinutes}>{formatMinutes(minutes)}</Text>
        <Text style={[styles.heroGoal, { color: achieved ? colors.break : colors.sub }]}>
          {achieved ? '🎯 目標達成！' : `目標まであと ${settings.dailyGoal - sessions.length} セット`}
        </Text>
      </View>

      <Card title="📚 科目別">
        <SubjectBars items={minutesBySubject(sessions, subjects)} />
      </Card>

      <Card title="🕒 記録">
        {sessions.length === 0 && <Text style={styles.empty}>この日の記録はありません</Text>}
        {sessions.map((s) => {
          const subject = subjects.find((x) => x.id === s.subjectId);
          return (
            // タップすると、時間・教材・メモを直せる
            <Pressable key={s.id} style={styles.sessionRow} onPress={() => router.push(`/session/${s.id}`)}>
              <Text style={styles.sessionTime}>{s.manual ? '手動' : formatClock(new Date(s.at))}</Text>
              <View style={[styles.swatch, { backgroundColor: subject?.color ?? colors.faint }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.sessionSubject}>{subject?.name ?? '削除した科目'}</Text>
                {s.memo ? (
                  <Text style={styles.sessionMemo} numberOfLines={1}>
                    {s.memo}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.sessionMin}>{s.minutes}分</Text>
              <Pressable onPress={() => removeSession(s)} hitSlop={8}>
                <Ionicons name="trash-outline" size={18} color={colors.faint} />
              </Pressable>
            </Pressable>
          );
        })}
      </Card>

      <Card title="➕ 記録を手で追加">
        <Text style={styles.hint}>タイマー以外の勉強を追加できます</Text>
        <View style={styles.chips}>
          {subjects.map((s) => (
            <Chip key={s.id} label={s.name} color={s.color} selected={manualSubject === s.id} onPress={() => setManualSubject(s.id)} />
          ))}
        </View>
        <View style={styles.manualRow}>
          <Stepper value={manualMinutes} min={5} max={240} step={5} unit="分" onChange={setManualMinutes} />
          <View style={{ flex: 1 }}>
            <Button
              label="追加"
              icon="add"
              size="small"
              color={colors.break}
              onPress={() => study.addManualSession(date, manualMinutes, manualSubject)}
            />
          </View>
        </View>
      </Card>

      <Card title="📝 メモ・ふりかえり">
        <Field
          value={notes[date] ?? ''}
          onChangeText={(t) => study.setNote(date, t)}
          placeholder="今日できたこと、明日やること など"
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
