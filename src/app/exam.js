import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { Button, Card, Row, Stepper } from '../components/ui';
import { colors } from '../lib/theme';
import { dayKey } from '../lib/stats';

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
      name: name.trim() || '試験',
      date: dayKey(date),
      targetHours,
      // 目標時間は、この日からの勉強時間で数える
      startDate: exam?.startDate ?? dayKey(),
    });
    router.back();
  };

  const remove = () => {
    Alert.alert('目標日を削除しますか？', '', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: () => {
          setExam(null);
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Card title="名前">
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="例：英検2級、期末テスト"
          placeholderTextColor={colors.faint}
          style={styles.input}
        />
      </Card>

      <Card title="日付">
        <DateTimePicker
          value={date}
          mode="date"
          display="inline"
          minimumDate={new Date()}
          locale="ja-JP"
          accentColor={colors.work}
          onChange={(_, d) => d && setDate(d)}
        />
      </Card>

      <Card title="目標の勉強時間">
        <Row
          label="本番までに"
          right={<Stepper value={targetHours} min={1} max={500} step={5} unit="時間" onChange={setTargetHours} />}
          last
        />
        <Text style={styles.hint}>
          {exam ? `${exam.startDate} からの勉強時間で数えます` : '今日からの勉強時間で数えます'}
        </Text>
      </Card>

      <Button label="保存する" icon="checkmark" color={colors.break} onPress={save} />
      {exam && (
        <Text style={styles.delete} onPress={remove}>
          この目標日を削除する
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  input: {
    backgroundColor: colors.bg,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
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
