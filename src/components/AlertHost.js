import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { setAlertPresenter } from '../lib/alert';
import { colors } from '../lib/theme';

// Web 版で使う、確認・お知らせのダイアログ（lib/alert.js から呼ばれる）
export default function AlertHost() {
  const [queue, setQueue] = useState([]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    setAlertPresenter((item) => setQueue((q) => [...q, item]));
    return () => setAlertPresenter(null);
  }, []);

  const item = queue[0];
  if (!item) return null;

  const press = (button) => {
    setQueue((q) => q.slice(1));
    button.onPress?.();
  };
  // 外側をタップしたら「キャンセル」と同じ（キャンセルがなければ、ボタンが1つのときだけ閉じる）
  const cancel = item.buttons.find((b) => b.style === 'cancel') ?? (item.buttons.length === 1 ? item.buttons[0] : null);
  const column = item.buttons.length > 2;

  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => cancel && press(cancel)}>
      <Pressable style={styles.backdrop} onPress={() => cancel && press(cancel)}>
        <Pressable style={styles.box} onPress={() => {}}>
          {!!item.title && <Text style={styles.title}>{item.title}</Text>}
          {!!item.message && <Text style={styles.message}>{item.message}</Text>}
          <View style={[styles.buttons, column && styles.buttonsColumn]}>
            {item.buttons.map((b, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                onPress={() => press(b)}
                style={({ pressed }) => [styles.button, !column && styles.buttonRow, b.style === 'cancel' ? styles.buttonPlain : b.style === 'destructive' ? styles.buttonDanger : styles.buttonMain, pressed && styles.pressed]}
              >
                <Text style={[styles.buttonText, b.style === 'cancel' && styles.buttonTextPlain]}>{b.text}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  box: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.sub,
    textAlign: 'center',
    marginTop: 8,
  },
  buttons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  buttonsColumn: {
    flexDirection: 'column',
  },
  button: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  buttonRow: {
    flex: 1,
  },
  buttonMain: {
    backgroundColor: colors.accent,
  },
  buttonDanger: {
    backgroundColor: colors.danger,
  },
  buttonPlain: {
    backgroundColor: colors.track,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  buttonTextPlain: {
    color: colors.text,
  },
  pressed: {
    opacity: 0.7,
  },
});
