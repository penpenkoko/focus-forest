import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStudy } from '../state/StudyContext';
import { Card } from './ui';
import { Field } from './KeyboardAware';
import { colors } from '../lib/theme';
import { t } from '../lib/i18n';

// 今日やることリスト。「毎日」にしたものは、次の日にまた未完了にもどる。
// 「1回だけ」のものは、終わらせた次の日に自動で片づく
export default function TodoCard() {
  const { todos, addTodo, toggleTodo, removeTodo, clearDoneTodos, editTodo, moveTodo } = useStudy();
  const [text, setText] = useState('');
  const [repeat, setRepeat] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editText, setEditText] = useState('');
  const doneCount = todos.filter((x) => x.done).length;
  const allDone = todos.length > 0 && doneCount === todos.length;

  const submit = () => {
    const v = text.trim();
    if (!v) return;
    addTodo(v, repeat);
    setText('');
  };

  const saveEdit = (id) => {
    const v = editText.trim();
    if (v) editTodo(id, { text: v });
    setEditing(null);
  };

  return (
    <Card
      title={todos.length ? t(`✅ 今日やること  ${doneCount}/${todos.length}`, `✅ To-do today  ${doneCount}/${todos.length}`) : t('✅ 今日やること', '✅ To-do today')}
      right={
        doneCount > 0 && (
          <Pressable onPress={clearDoneTodos} hitSlop={8}>
            <Text style={styles.clearDone}>{t('完了を消す', 'Clear done')}</Text>
          </Pressable>
        )
      }
    >
      {todos.length > 0 && (
        <View style={styles.progress}>
          <View style={[styles.progressFill, { width: `${(doneCount / todos.length) * 100}%` }]} />
        </View>
      )}
      {allDone && <Text style={styles.allDone}>{t('🎉 ぜんぶ終わりました！', '🎉 All done!')}</Text>}
      {todos.map((x, i) => (
        <View key={x.id} style={styles.todoRow}>
          <Pressable onPress={() => toggleTodo(x.id)} hitSlop={6}>
            <Ionicons name={x.done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={x.done ? colors.accent : colors.faint} />
          </Pressable>
          {editing === x.id ? (
            <Field
              value={editText}
              onChangeText={setEditText}
              onSubmitEditing={() => saveEdit(x.id)}
              onBlur={() => saveEdit(x.id)}
              autoFocus
              returnKeyType="done"
              style={{ flex: 1 }}
            />
          ) : (
            <Pressable
              style={{ flex: 1 }}
              onPress={() => toggleTodo(x.id)}
              onLongPress={() => {
                setEditing(x.id);
                setEditText(x.text);
              }}
            >
              <Text style={[styles.todoText, x.done && styles.todoDone]}>{x.text}</Text>
            </Pressable>
          )}
          <Pressable onPress={() => editTodo(x.id, { repeat: !x.repeat })} hitSlop={6} style={[styles.repeatTag, x.repeat && styles.repeatOn]}>
            <Ionicons name="repeat" size={13} color={x.repeat ? '#fff' : colors.faint} />
            {x.repeat && <Text style={styles.repeatText}>{t('毎日', 'Daily')}</Text>}
          </Pressable>
          {i > 0 && (
            <Pressable onPress={() => moveTodo(x.id, -1)} hitSlop={6}>
              <Ionicons name="chevron-up" size={18} color={colors.faint} />
            </Pressable>
          )}
          <Pressable onPress={() => removeTodo(x.id)} hitSlop={8}>
            <Ionicons name="close" size={18} color={colors.faint} />
          </Pressable>
        </View>
      ))}
      <View style={styles.todoInputRow}>
        <View style={styles.todoInput}>
          <Field
            value={text}
            onChangeText={setText}
            onSubmitEditing={submit}
            submitBehavior="submit"
            placeholder={t('例：英単語 50個', 'e.g. 50 English words')}
            returnKeyType="done"
          />
        </View>
        <Pressable onPress={() => setRepeat((r) => !r)} style={[styles.repeatToggle, repeat && styles.repeatOn]}>
          <Ionicons name="repeat" size={16} color={repeat ? '#fff' : colors.sub} />
          <Text style={[styles.repeatToggleText, repeat && { color: '#fff' }]}>{t('毎日', 'Daily')}</Text>
        </Pressable>
        <Pressable onPress={submit} style={styles.todoAdd}>
          <Ionicons name="add" size={24} color="#fff" />
        </Pressable>
      </View>
      <Text style={styles.hint}>{t('長押しで文字を直せます。「毎日」は次の日にまた出てきます', 'Long-press to edit. "Daily" items come back every day')}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  clearDone: { color: colors.water, fontSize: 14, fontWeight: '600' },
  progress: { height: 6, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden', marginBottom: 6 },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
  allDone: { fontSize: 14, fontWeight: '800', color: colors.accent, paddingVertical: 4 },
  todoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 8 },
  todoText: { fontSize: 16, color: colors.text },
  todoDone: { color: colors.faint, textDecorationLine: 'line-through' },
  repeatTag: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 5, paddingVertical: 3, borderRadius: 8 },
  repeatOn: { backgroundColor: colors.accent },
  repeatText: { fontSize: 11, fontWeight: '800', color: '#fff' },
  todoInputRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  todoInput: { flex: 1, minWidth: 0 },
  repeatToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: colors.track,
  },
  repeatToggleText: { fontSize: 13, fontWeight: '700', color: colors.sub },
  todoAdd: {
    width: 44,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: { fontSize: 12, color: colors.faint, marginTop: 8 },
});
