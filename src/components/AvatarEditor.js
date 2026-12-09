import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStudy } from '../state/StudyContext';
import { Card } from './ui';
import { AvatarPreview } from './Forest3D';
import { colors } from '../lib/theme';
import { AVATAR_OPTIONS, DEFAULT_AVATAR } from '../lib/three/avatar';
import { t } from '../lib/i18n';

function Choices({ options, value, onChange }) {
  return (
    <View style={styles.choices}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} onPress={() => onChange(o.id)} style={[styles.choice, on && styles.choiceOn]}>
            <Text style={[styles.choiceText, on && { color: '#fff' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Swatches({ list, value, onChange }) {
  return (
    <View style={styles.choices}>
      {list.map((c) => (
        <Pressable key={c} onPress={() => onChange(c)} style={[styles.swatch, { backgroundColor: c }, value === c && styles.swatchOn]} hitSlop={4}>
          {value === c && <Ionicons name="checkmark" size={16} color={c === '#FFFFFF' || c === '#FFD54A' ? colors.text : '#fff'} />}
        </Pressable>
      ))}
    </View>
  );
}

function Row({ label, children }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

// 森にいる「わたし」の見た目を決める（集中中はベンチで読書、休憩中は森を散歩）
export default function AvatarEditor() {
  const { settings, updateSettings } = useStudy();
  const look = { ...DEFAULT_AVATAR, ...settings.avatar };
  const set = (patch) => updateSettings({ avatar: { ...look, ...patch } });
  const O = AVATAR_OPTIONS;
  return (
    <Card title={t('森の「わたし」', 'You in the forest')}>
      <View style={styles.top}>
        <AvatarPreview look={look} size={120} />
        <Text style={styles.note}>{t('集中しているときはベンチで本を読み、休憩中は森をお散歩します', 'While you focus, you read on the bench. On breaks, you take a walk in the forest.')}</Text>
      </View>
      <Row label={t('からだ', 'Body')}>
        <Choices options={O.body} value={look.body} onChange={(v) => set({ body: v })} />
      </Row>
      <Row label={t('髪型', 'Hairstyle')}>
        <Choices options={O.hair} value={look.hair} onChange={(v) => set({ hair: v })} />
      </Row>
      <Row label={t('髪の色', 'Hair color')}>
        <Swatches list={O.hairColor} value={look.hairColor} onChange={(v) => set({ hairColor: v })} />
      </Row>
      <Row label={t('はだの色', 'Skin tone')}>
        <Swatches list={O.skin} value={look.skin} onChange={(v) => set({ skin: v })} />
      </Row>
      <Row label={t('服', 'Outfit')}>
        <Choices options={O.outfit} value={look.outfit} onChange={(v) => set({ outfit: v })} />
      </Row>
      <Row label={t('服の色', 'Outfit color')}>
        <Swatches list={O.top} value={look.top} onChange={(v) => set({ top: v })} />
      </Row>
      <Row label={t('くつの色', 'Shoes')}>
        <Swatches list={O.shoes} value={look.shoes} onChange={(v) => set({ shoes: v })} />
      </Row>
      {look.outfit !== 'dress' && (
        <>
          <Row label={t('下', 'Bottoms')}>
            <Choices options={O.bottom} value={look.bottom} onChange={(v) => set({ bottom: v })} />
          </Row>
          <Row label={t('下の色', 'Bottoms color')}>
            <Swatches list={O.bottomColor} value={look.bottomColor} onChange={(v) => set({ bottomColor: v })} />
          </Row>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  note: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.sub,
  },
  row: {
    marginTop: 10,
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choice: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  choiceOn: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  choiceText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  swatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchOn: {
    borderWidth: 3,
    borderColor: colors.accent,
  },
});
