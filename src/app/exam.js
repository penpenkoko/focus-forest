import { createElement, useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { Button, Card, Row, Stepper } from '../components/ui';
import { Field, KeyboardAwareScroll } from '../components/KeyboardAware';
import { colors } from '../lib/theme';
import { dayKey } from '../lib/stats';
import { getLang, t } from '../lib/i18n';
import { Alert } from '../lib/alert';

export default function ExamScreen() {
  const { exam, setExam } = useStudy();
  const [name, setName] = useState(exam?.name ?? '');
  const [date, setDate] = useState(() => {
    if (exam) return new Date(`${exam.date}T00:00:00`);
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d;
  });
  const [targetHours, setTargetHours] = useState(exam?.targetHours ?? 30);

  const save = () => {
    setExam({
      name: name.trim() || t('試験', 'Exam'),
      date: dayKey(date),
      targetHours,
      // 目標時間は、この日からの勉強時間で数える
      startDate: exam?.startDate ?? dayKey(),
    });
    router.back();
  };

  const remove = () => {
    Alert.alert(t('目標日を削除しますか？', 'Delete this goal date?'), '', [
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
      {
        text: t('削除', 'Delete'),
        style: 'destructive',
        onPress: () => {
          setExam(null);
          router.back();
        },
      },
    ]);
  };

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <Card title={t('名前', 'Name')}>
        <Field
          value={name}
          onChangeText={setName}
          placeholder={t('例：英検2級、期末テスト', 'e.g. Final exam, TOEFL')}
          returnKeyType="done"
        />
      </Card>

      <Card title={t('日付', 'Date')}>
        {Platform.OS === 'web' ? (
          // Web 版には iPhone のカレンダーがないので、ブラウザの日付入力を使う
          createElement('input', {
            type: 'date',
            value: dayKey(date),
            min: dayKey(),
            onChange: (e) => {
              const d = new Date(`${e.target.value}T00:00:00`);
              // 今日より前の日は入れられない
              if (!Number.isNaN(d.getTime()) && dayKey(d) >= dayKey()) setDate(d);
            },
            style: { fontSize: 17, padding: 10, borderRadius: 10, border: `1px solid ${colors.border}`, color: colors.text, backgroundColor: colors.bg, fontFamily: 'inherit' },
          })
        ) : (
          <DateTimePicker
            value={date}
            mode="date"
            display="inline"
            minimumDate={new Date()}
            locale={getLang() === 'en' ? 'en-US' : 'ja-JP'}
            accentColor={colors.work}
            onChange={(_, d) => d && setDate(d)}
          />
        )}
      </Card>

      <Card title={t('目標の勉強時間', 'Target study time')}>
        <Row
          label={t('本番までに', 'By the big day')}
          right={<Stepper value={targetHours} min={1} max={500} step={5} snap unit={t('時間', 'h')} onChange={setTargetHours} />}
          last
        />
        <Text style={styles.hint}>
          {exam ? t(`${exam.startDate} からの勉強時間で数えます`, `Counting study time from ${exam.startDate}`) : t('今日からの勉強時間で数えます', 'Counting study time from today')}
        </Text>
      </Card>

      <Button label={t('保存する', 'Save')} icon="checkmark" color={colors.break} onPress={save} />
      {exam && (
        <Text style={styles.delete} onPress={remove}>
          {t('この目標日を削除する', 'Delete this goal date')}
        </Text>
      )}
    </KeyboardAwareScroll>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  hint: {
    fontSize: 12,
    color: colors.sub,
    marginTop: 8,
  },
  delete: {
    color: colors.danger,
    textAlign: 'center',
    fontSize: 15,
    paddingVertical: 18,
  },
});
