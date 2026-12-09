import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { colors } from '../lib/theme';
import { guessLang, LANGUAGES } from '../lib/i18n';

// はじめて開いたときに、言語をえらぶ画面（あとから設定で変えられる）
export function LanguageGate() {
  const { loaded, settings, updateSettings } = useStudy();
  const [choice, setChoice] = useState(guessLang);
  const pathname = usePathname();
  // 利用規約・プライバシーポリシーは、Web から直接開かれることがあるので、そのまま読めるようにする
  if (!loaded || settings.language || pathname.startsWith('/legal')) return null;
  const en = choice === 'en';
  return (
    <Modal visible animationType="fade" statusBarTranslucent>
      <View style={styles.screen}>
        <Text style={styles.logo}>🌷</Text>
        <Text style={styles.title}>{en ? 'Choose your language' : '言語をえらんでください'}</Text>
        <Text style={styles.sub}>{en ? 'You can change this later in Settings.' : 'あとから「設定」で変えられます'}</Text>
        <View style={styles.list}>
          {LANGUAGES.map((l) => (
            <Pressable key={l.id} onPress={() => setChoice(l.id)} style={[styles.item, choice === l.id && styles.itemOn]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemLabel}>{l.label}</Text>
                <Text style={styles.itemSub}>{l.sub}</Text>
              </View>
              <Ionicons name={choice === l.id ? 'radio-button-on' : 'radio-button-off'} size={24} color={colors.accent} />
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => updateSettings({ language: choice })} style={({ pressed }) => [styles.start, pressed && { opacity: 0.85 }]}>
          <Text style={styles.startText}>{en ? 'Start' : 'はじめる'}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

// 設定画面の「言語」
export function LanguageSetting() {
  const { settings, updateSettings } = useStudy();
  const current = settings.language ?? 'ja';
  return (
    <View style={styles.inline}>
      {LANGUAGES.map((l) => (
        <Pressable key={l.id} onPress={() => updateSettings({ language: l.id })} style={[styles.chip, current === l.id && styles.chipOn]}>
          <Text style={[styles.chipText, current === l.id && { color: '#fff' }]}>{l.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 10,
  },
  logo: {
    fontSize: 64,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.text,
    textAlign: 'center',
  },
  sub: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.sub,
    textAlign: 'center',
  },
  list: {
    alignSelf: 'stretch',
    gap: 10,
    marginTop: 16,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  itemOn: {
    borderColor: colors.accent,
  },
  itemLabel: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  itemSub: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sub,
  },
  start: {
    alignSelf: 'stretch',
    backgroundColor: colors.accent,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  startText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '900',
  },
  inline: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  chipText: {
    fontWeight: '800',
    color: colors.text,
  },
});
