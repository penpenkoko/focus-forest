import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStudy } from '../state/StudyContext';
import { Card } from './ui';
import { Field } from './KeyboardAware';
import { colors } from '../lib/theme';

// 今日やることリスト
export default function TodoCard() {
  const { todos, addTodo, toggleTodo, removeTodo, clearDoneTodos } = useStudy();
  const [text, setText] = useState('');
  const doneCount = todos.filter((t) => t.done).length;

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    addTodo(t);
    setText('');
  };

  return (
    <Card
      title={todos.length ? `✅ 今日やること  ${doneCount}/${todos.length}` : '✅ 今日やること'}
      right={
        doneCount > 0 && (
          <Pressable onPress={clearDoneTodos} hitSlop={8}>
            <Text style={styles.clearDone}>完了を消す</Text>
          </Pressable>
        )
      }
    >
      {todos.map((t) => (
        <View key={t.id} style={styles.todoRow}>
          <Pressable onPress={() => toggleTodo(t.id)} hitSlop={6} style={styles.todoMain}>
            <Ionicons
              name={t.done ? 'checkmark-circle' : 'ellipse-outline'}
              size={26}
              color={t.done ? colors.break : colors.faint}
            />
            <Text style={[styles.todoText, t.done && styles.todoDone]}>{t.text}</Text>
          </Pressable>
          <Pressable onPress={() => removeTodo(t.id)} hitSlop={8}>
            <Ionicons name="close" size={18} color={colors.faint} />
          </Pressable>
        </View>
      ))}
      <View style={styles.todoInputRow}>
        <Field
          value={text}
          onChangeText={setText}
          onSubmitEditing={submit}
          submitBehavior="submit"
          placeholder="例：英単語 50個"
          style={styles.todoInput}
          returnKeyType="done"
        />
        <Pressable onPress={submit} style={styles.todoAdd}>
          <Ionicons name="add" size={24} color="#fff" />
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  clearDone: { color: colors.water, fontSize: 14, fontWeight: '600' },
  todoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 8 },
  todoMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  todoText: { flex: 1, fontSize: 16, color: colors.text },
  todoDone: { color: colors.faint, textDecorationLine: 'line-through' },
  todoInputRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  todoInput: { flex: 1 },
  todoAdd: {
    width: 48,
    borderRadius: 12,
    backgroundColor: colors.break,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
