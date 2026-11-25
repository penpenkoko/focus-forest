import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Button, Card, Chip, Stepper } from '../../components/ui';
import { Field, KeyboardAwareScroll } from '../../components/KeyboardAware';
import { colors } from '../../lib/theme';
import { formatClock } from '../../lib/goals';

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

// 1回分の勉強記録を直す（時間・科目・教材・メモ）
export default function SessionScreen() {
  const { id } = useLocalSearchParams();
  const study = useStudy();
  const session = study.sessions.find((s) => s.id === id);
  const [minutes, setMinutes] = useState(session?.minutes ?? 25);
  const [subjectId, setSubjectId] = useState(session?.subjectId);
  const [materialId, setMaterialId] = useState(session?.materialId ?? null);
  const [memo, setMemo] = useState(session?.memo ?? '');

  if (!session) {
    return (
      <View style={styles.content}>
        <Text style={styles.sub}>この記録は見つかりませんでした</Text>
      </View>
    );
  }

  const d = new Date(session.at);
  const title = `${d.getMonth() + 1}月${d.getDate()}日（${WEEKDAYS[d.getDay()]}）${session.manual ? '' : ` ${formatClock(d)}`}`;
  const materials = study.materials.filter((m) => m.subjectId === subjectId);

  const save = () => {
    study.updateSession(session.id, { minutes, subjectId, materialId, memo: memo.trim() || undefined });
    router.back();
  };

  const remove = () => {
    Alert.alert('この記録を削除しますか？', '', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: () => {
          study.removeSession(session.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title }} />

      <Card title="勉強した時間">
        <View style={styles.row}>
          <Text style={styles.sub}>{session.kind === 'stopwatch' ? 'ストップウォッチ' : session.manual ? '手で追加' : 'タイマー'}</Text>
          <Stepper value={minutes} min={1} max={600} step={5} unit="分" onChange={setMinutes} />
        </View>
      </Card>

      <Card title="科目">
        <View style={styles.chips}>
          {study.subjects.map((s) => (
            <Chip
              key={s.id}
              label={s.name}
              color={s.color}
              selected={subjectId === s.id}
              onPress={() => {
                setSubjectId(s.id);
                setMaterialId(null);
              }}
            />
          ))}
        </View>
      </Card>

      <Card title="教材">
        {materials.length === 0 ? (
          <Text style={styles.sub}>この科目の教材は登録されていません</Text>
        ) : (
          <View style={styles.chips}>
            <Chip label="なし" selected={!materialId} onPress={() => setMaterialId(null)} />
            {materials.map((m) => (
              <Chip key={m.id} label={m.name} selected={materialId === m.id} onPress={() => setMaterialId(m.id)} />
            ))}
          </View>
        )}
      </Card>

      <Card title="メモ">
        <Field value={memo} onChangeText={setMemo} placeholder="例：長文読解 2題。単語があいまい" multiline />
      </Card>

      <View style={{ gap: 10 }}>
        <Button label="保存する" icon="checkmark" onPress={save} />
        <Button label="この記録を削除" variant="outline" color={colors.danger} onPress={remove} />
      </View>
    </KeyboardAwareScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sub: { fontSize: 14, color: colors.sub },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
