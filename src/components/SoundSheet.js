import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStudy } from '../state/StudyContext';
import { router } from 'expo-router';
import { FOCUS_SOUNDS, getEndSound } from '../lib/sounds';
import { colors } from '../lib/theme';
import { t } from '../lib/i18n';

const VOLUMES = [
  [0.3, () => t('小', 'Low')],
  [0.6, () => t('中', 'Mid')],
  [1, () => t('大', 'High')],
];

// 集中中に流す音をえらぶシート（タイマー画面の右上から開く）
export default function SoundSheet({ visible, onClose }) {
  const { settings, updateSettings } = useStudy();
  const insets = useSafeAreaInsets();
  const volume = settings.soundVolume ?? 0.6;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.grabber} />
        <Text style={styles.title}>{t('集中サウンド', 'Focus sounds')}</Text>
        <Text style={styles.sub}>{t('集中しているあいだだけ流れます', 'Plays only while you focus')}</Text>

        <View style={styles.grid}>
          {FOCUS_SOUNDS.map((s) => {
            const on = (settings.focusSound ?? 'none') === s.id;
            return (
              <Pressable
                key={s.id}
                onPress={() => updateSettings({ focusSound: s.id })}
                style={({ pressed }) => [styles.item, on && styles.itemOn, pressed && { opacity: 0.7 }]}
              >
                <Ionicons name={s.icon} size={24} color={on ? '#fff' : colors.accent} />
                <Text style={[styles.itemText, on && { color: '#fff' }]} numberOfLines={1} adjustsFontSizeToFit>
                  {s.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>{t('音量', 'Volume')}</Text>
          <View style={styles.volumes}>
            {VOLUMES.map(([v, label]) => (
              <Pressable key={v} onPress={() => updateSettings({ soundVolume: v })} style={[styles.vol, volume === v && styles.volOn]}>
                <Text style={[styles.volText, volume === v && { color: '#fff' }]}>{label()}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('休憩中も流す', 'Also during breaks')}</Text>
          <Switch value={!!settings.soundInBreak} onValueChange={(v) => updateSettings({ soundInBreak: v })} />
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('終わりの音', 'Timer sound')}</Text>
          <Pressable
            hitSlop={8}
            onPress={() => {
              onClose();
              router.push('/settings');
            }}
          >
            <Text style={styles.link}>{getEndSound(settings).name} ›</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,30,20,0.35)' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, color: colors.sub, marginTop: 2, marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  item: {
    width: '30%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#EEF4EC',
  },
  itemOn: { backgroundColor: colors.accent },
  itemText: { fontSize: 13, fontWeight: '700', color: colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  label: { fontSize: 15, color: colors.text, fontWeight: '600' },
  link: { fontSize: 15, color: colors.accent, fontWeight: '700' },
  volumes: { flexDirection: 'row', gap: 6 },
  vol: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, backgroundColor: colors.track },
  volOn: { backgroundColor: colors.accent },
  volText: { fontSize: 13, fontWeight: '700', color: colors.sub },
});
