import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStudy } from '../state/StudyContext';
import { END_SOUNDS, getEndSound, playEndSound, stopEndSound } from '../lib/sounds';
import { colors } from '../lib/theme';
import { t } from '../lib/i18n';

const REPEATS = [1, 2, 3];

// タイマーの終わりの音をえらぶ。タップするとその音をためしに鳴らす
export default function EndSoundPicker() {
  const { settings, updateSettings } = useStudy();
  const current = getEndSound(settings);
  const repeat = settings.endRepeat ?? 1;

  // 画面を閉じたら、ためしの音を止める
  useEffect(() => stopEndSound, []);

  const pick = (s) => {
    updateSettings({ endSound: s.id, endChime: s.id !== 'off' });
    playEndSound(s, 1);
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.grid}>
        {END_SOUNDS.map((s) => {
          const on = current.id === s.id;
          return (
            <Pressable key={s.id} onPress={() => pick(s)} style={({ pressed }) => [styles.item, on && styles.itemOn, pressed && { opacity: 0.7 }]}>
              <Ionicons name={s.icon} size={22} color={on ? '#fff' : colors.accent} />
              <Text style={[styles.itemText, on && { color: '#fff' }]} numberOfLines={1} adjustsFontSizeToFit>
                {s.name}
              </Text>
              {on && s.source && <Ionicons name="volume-medium" size={12} color="rgba(255,255,255,0.85)" style={styles.playing} />}
            </Pressable>
          );
        })}
      </View>
      {current.source && (
        <View style={styles.row}>
          <Text style={styles.label}>{t('鳴らす回数', 'Repeat')}</Text>
          <View style={styles.repeats}>
            {REPEATS.map((n) => (
              <Pressable
                key={n}
                onPress={() => {
                  updateSettings({ endRepeat: n });
                  playEndSound(current, n);
                }}
                style={[styles.rep, repeat === n && styles.repOn]}
              >
                <Text style={[styles.repText, repeat === n && { color: '#fff' }]}>{t(`${n}回`, `${n}×`)}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      <Text style={styles.hint}>
        {t('タップすると音をためせます。アプリを閉じているときは、通知の音でお知らせします', 'Tap to preview. When the app is closed, the notification sound is used')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  item: {
    width: '30%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 5,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#EEF4EC',
  },
  itemOn: { backgroundColor: colors.accent },
  itemText: { fontSize: 13, fontWeight: '700', color: colors.text },
  playing: { position: 'absolute', top: 6, right: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 15, color: colors.text, fontWeight: '600' },
  repeats: { flexDirection: 'row', gap: 6 },
  rep: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, backgroundColor: colors.track },
  repOn: { backgroundColor: colors.accent },
  repText: { fontSize: 13, fontWeight: '700', color: colors.sub },
  hint: { fontSize: 12, color: colors.faint },
});
