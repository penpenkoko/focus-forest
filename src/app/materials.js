import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Alert } from '../lib/alert';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { Button, Card, Chip, ProgressBar, Stepper } from '../components/ui';
import { Field, KeyboardAwareScroll } from '../components/KeyboardAware';
import { colors } from '../lib/theme';
import { formatMinutes } from '../lib/stats';
import { t } from '../lib/i18n';

// 教材（参考書・問題集など）の一覧。?pick=1 で開くと、タイマーで使う教材を選ぶ画面になる
export default function MaterialsScreen() {
  const { pick } = useLocalSearchParams();
  const picking = pick === '1';
  const study = useStudy();
  const { materials, subjects, sessions, currentSubjectId, currentMaterialId } = study;
  const [name, setName] = useState('');
  const [pages, setPages] = useState('');
  const [subjectId, setSubjectId] = useState(currentSubjectId);
  const [openId, setOpenId] = useState(null);

  const minutesOf = (id) => sessions.filter((s) => s.materialId === id).reduce((sum, s) => sum + s.minutes, 0);

  const add = () => {
    const n = name.trim();
    if (!n) return;
    const id = study.addMaterial({ name: n, subjectId, totalPages: parseInt(pages, 10) || 0 });
    setName('');
    setPages('');
    if (picking && subjectId === currentSubjectId) {
      study.selectMaterial(id);
      router.back();
    }
  };

  const choose = (id) => {
    study.selectMaterial(id);
    router.back();
  };

  const remove = (m) => {
    Alert.alert(t(`「${m.name}」を削除しますか？`, `Delete "${m.name}"?`), t('これまでの勉強記録は残ります', 'Your study records will be kept'), [
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
      { text: t('削除', 'Delete'), style: 'destructive', onPress: () => study.removeMaterial(m.id) },
    ]);
  };

  // 選ぶときは、いまの科目の教材だけを出す
  const list = picking ? materials.filter((m) => m.subjectId === currentSubjectId && !m.done) : materials;
  const groups = subjects
    .map((s) => ({ subject: s, items: list.filter((m) => m.subjectId === s.id) }))
    .filter((g) => g.items.length > 0);
  // 科目を消したあとに残った教材も、ここから片づけられるようにする
  const orphans = picking ? [] : list.filter((m) => !subjects.some((s) => s.id === m.subjectId));
  if (orphans.length) groups.push({ subject: { id: '_deleted', name: t('削除した科目', 'Deleted subject'), color: colors.faint }, items: orphans });

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      {picking && (
        <Pressable onPress={() => choose(null)} style={[styles.pickRow, !currentMaterialId && styles.pickRowOn]}>
          <Text style={styles.pickText}>{t('教材を選ばない', 'No material')}</Text>
          {!currentMaterialId && <Ionicons name="checkmark" size={20} color={colors.accent} />}
        </Pressable>
      )}

      {groups.length === 0 && (
        <Text style={styles.empty}>
          {picking
            ? t('この科目の教材はまだありません。下から登録できます', 'No materials for this subject yet. Add one below.')
            : t('参考書や問題集を登録すると、教材ごとの勉強時間と進み具合がわかります', 'Add your textbooks and workbooks to track time and progress for each.')}
        </Text>
      )}

      {groups.map(({ subject, items }) => (
        <View key={subject.id} style={{ marginBottom: 6 }}>
          <View style={styles.groupHead}>
            <View style={[styles.swatch, { backgroundColor: subject.color }]} />
            <Text style={styles.groupTitle}>{subject.name}</Text>
          </View>
          {items.map((m) => {
            const progress = m.totalPages ? m.page / m.totalPages : 0;
            const open = openId === m.id;
            const selected = currentMaterialId === m.id;
            return (
              <Card key={m.id} style={[styles.material, m.done && { opacity: 0.6 }]}>
                <Pressable onPress={() => (picking ? choose(m.id) : setOpenId(open ? null : m.id))}>
                  <View style={styles.materialHead}>
                    <Text style={styles.materialName} numberOfLines={1}>
                      {m.name}
                    </Text>
                    {m.done && <Text style={styles.doneTag}>{t('完了', 'Done')}</Text>}
                    {picking ? (
                      selected && <Ionicons name="checkmark" size={20} color={colors.accent} />
                    ) : (
                      <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.faint} />
                    )}
                  </View>
                  <Text style={styles.materialSub}>
                    {t('勉強時間 ', 'Study time ')}
                    {formatMinutes(minutesOf(m.id))}
                    {m.totalPages ? t(`　${m.page} / ${m.totalPages} ページ（${Math.round(progress * 100)}%）`, `  p.${m.page} / ${m.totalPages} (${Math.round(progress * 100)}%)`) : ''}
                  </Text>
                  {m.totalPages > 0 && (
                    <View style={{ marginTop: 8 }}>
                      <ProgressBar progress={progress} color={subject.color} height={6} />
                    </View>
                  )}
                </Pressable>

                {open && !picking && (
                  <View style={styles.editBox}>
                    {m.totalPages > 0 && (
                      <View style={styles.editRow}>
                        <Text style={styles.editLabel}>{t('いまのページ', 'Current page')}</Text>
                        <Stepper
                          value={m.page}
                          min={0}
                          max={m.totalPages}
                          step={1}
                          onChange={(v) => study.updateMaterial(m.id, { page: v, done: v >= m.totalPages ? true : m.done })}
                        />
                      </View>
                    )}
                    <View style={styles.editButtons}>
                      <Button
                        label={m.done ? t('使用中に戻す', 'Mark as in use') : t('完了にする', 'Mark as done')}
                        size="small"
                        variant="outline"
                        color={colors.accent}
                        onPress={() => study.updateMaterial(m.id, { done: !m.done })}
                      />
                      <Button label={t('削除', 'Delete')} size="small" variant="outline" color={colors.danger} onPress={() => remove(m)} />
                    </View>
                  </View>
                )}
              </Card>
            );
          })}
        </View>
      ))}

      <Card title={t('教材を登録', 'Add material')}>
        <Text style={styles.label}>{t('科目', 'Subject')}</Text>
        <View style={styles.chips}>
          {subjects.map((s) => (
            <Chip key={s.id} label={s.name} color={s.color} selected={subjectId === s.id} onPress={() => setSubjectId(s.id)} />
          ))}
        </View>
        <Text style={styles.label}>{t('教材の名前', 'Name')}</Text>
        <Field value={name} onChangeText={setName} placeholder={t('例：英単語ターゲット1900', 'e.g. Vocabulary book 1900')} returnKeyType="next" />
        <Text style={styles.label}>{t('ページ数（わからなければ空でOK）', 'Pages (optional)')}</Text>
        <Field value={pages} onChangeText={setPages} placeholder={t('例：320', 'e.g. 320')} keyboardType="number-pad" />
        <View style={{ marginTop: 14 }}>
          <Button label={t('登録する', 'Add')} icon="add" onPress={add} disabled={!name.trim()} />
        </View>
      </Card>
    </KeyboardAwareScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  empty: { color: colors.sub, fontSize: 14, lineHeight: 21, marginBottom: 16 },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  pickRowOn: { borderColor: colors.accent },
  pickText: { fontSize: 15, fontWeight: '600', color: colors.text },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8, marginTop: 4 },
  swatch: { width: 10, height: 10, borderRadius: 5 },
  groupTitle: { fontSize: 13, fontWeight: '700', color: colors.sub },
  material: { padding: 14, marginBottom: 8 },
  materialHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  materialName: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  doneTag: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  materialSub: { fontSize: 12, color: colors.sub, marginTop: 4 },
  editBox: { marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, gap: 12 },
  editRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  editLabel: { fontSize: 14, color: colors.text },
  editButtons: { flexDirection: 'row', gap: 8 },
  label: { fontSize: 13, color: colors.sub, fontWeight: '600', marginTop: 12, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
