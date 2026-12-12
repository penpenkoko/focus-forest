import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Button, Card, Chip, Stepper } from '../../components/ui';
import { Field, KeyboardAwareScroll } from '../../components/KeyboardAware';
import { colors } from '../../lib/theme';
import { formatClock } from '../../lib/goals';
import { t } from '../../lib/i18n';

const WEEKDAYS = new Proxy([], { get: (_, k) => (t('ja', 'en') === 'en' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['日', '月', '火', '水', '木', '金', '土'])[k] });

// 1回分の勉強記録を直す（時間・科目・教材・メモ）
export default function SessionScreen() {
  const { id } = useLocalSearchParams();
  const study = useStudy();
  const session = study.sessions.find((s) => s.id === id);
  const [minutes, setMinutes] = useState(session?.minutes ?? 25);
  const [subjectId, setSubjectId] = useState(session?.subjectId);
  // 消した教材を指していたら「なし」にする
  const [materialId, setMaterialId] = useState(() => (study.materials.some((m) => m.id === session?.materialId) ? session.materialId : null));
  const [memo, setMemo] = useState(session?.memo ?? '');

  if (!session) {
    return (
      <View style={styles.content}>
        <Text style={styles.sub}>{t('この記録は見つかりませんでした', 'This record was not found')}</Text>
      </View>
    );
  }

  const d = new Date(session.at);
  const title = t(
    `${d.getMonth() + 1}月${d.getDate()}日（${WEEKDAYS[d.getDay()]}）${session.manual ? '' : ` ${formatClock(d)}`}`,
    `${WEEKDAYS[d.getDay()]}, ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]} ${d.getDate()}${session.manual ? '' : ` ${formatClock(d)}`}`
  );
  const materials = study.materials.filter((m) => m.subjectId === subjectId);

  const save = () => {
    study.updateSession(session.id, {
      minutes,
      subjectId,
      materialId,
      memo: memo.trim() || undefined,
      // ストップウォッチの記録は、時間を直したらセット数も合わせる
      ...(session.kind === 'stopwatch' ? { sets: Math.floor(minutes / study.settings.workMinutes) } : {}),
    });
    router.back();
  };

  const remove = () => {
    Alert.alert(t('この記録を削除しますか？', 'Delete this record?'), '', [
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
      {
        text: t('削除', 'Delete'),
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

      <Card title={t('勉強した時間', 'Study time')}>
        <View style={styles.row}>
          <Text style={styles.sub}>{session.kind === 'stopwatch' ? t('ストップウォッチ', 'Stopwatch') : session.kind === 'partial' ? t('タイマー（途中まで）', 'Timer (partial)') : session.manual ? t('手で追加', 'Added manually') : t('タイマー', 'Timer')}</Text>
          <Stepper value={minutes} min={1} max={600} step={5} snap unit={t('分', 'min')} onChange={setMinutes} />
        </View>
      </Card>

      <Card title={t('科目', 'Subject')}>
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

      <Card title={t('教材', 'Material')}>
        {materials.length === 0 ? (
          <Text style={styles.sub}>{t('この科目の教材は登録されていません', 'No materials for this subject')}</Text>
        ) : (
          <View style={styles.chips}>
            <Chip label={t('なし', 'None')} selected={!materialId} onPress={() => setMaterialId(null)} />
            {materials.map((m) => (
              <Chip key={m.id} label={m.name} selected={materialId === m.id} onPress={() => setMaterialId(m.id)} />
            ))}
          </View>
        )}
      </Card>

      <Card title={t('メモ', 'Memo')}>
        <Field value={memo} onChangeText={setMemo} placeholder={t('例：長文読解 2題。単語があいまい', 'e.g. 2 reading passages. Need to review words')} multiline />
      </Card>

      <View style={{ gap: 10 }}>
        <Button label={t('保存する', 'Save')} icon="checkmark" onPress={save} />
        <Button label={t('この記録を削除', 'Delete this record')} variant="outline" color={colors.danger} onPress={remove} />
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
