import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../lib/theme';
import { WATER_TO_COMPLETE } from '../lib/config';
import { getStage, getNextStage, waterUntilNextStage } from '../lib/treeStages';
import { t } from '../lib/i18n';

function Drop({ filled, size = 12 }) {
  return (
    <Svg width={size} height={size * 1.3} viewBox="0 0 10 13">
      <Path
        d="M5 0.6 C6.8 3.4 9.2 5.9 9.2 8.4 A4.2 4.2 0 0 1 0.8 8.4 C0.8 5.9 3.2 3.4 5 0.6 Z"
        fill={filled ? colors.water : 'none'}
        stroke={filled ? colors.water : colors.border}
        strokeWidth={1.1}
      />
    </Svg>
  );
}

// 植物の成長を1行で見せる：いまの段階・次の段階まであと何回か・水やりのしずく
export default function GrowthPath({ water, type, width, onPress, onPlant }) {
  const stage = getStage(water, type);
  const next = getNextStage(water, type);
  const untilNext = waterUntilNextStage(water);

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, { width }, pressed && { opacity: 0.6 }]}>
      <Text style={styles.title} numberOfLines={1}>
        {stage.name}
        {next && <Text style={styles.next}>{t(`　あと${untilNext}回で${next.name}`, `  ${untilNext} more to ${next.name}`)}</Text>}
      </Text>
      {!next && onPlant ? (
        // 満開になったら、いつでもここから森に植えられる
        <Pressable onPress={onPlant} hitSlop={6} style={({ pressed }) => [styles.plantBtn, pressed && { opacity: 0.8 }]}>
          <Text style={styles.plantText}>{t('森に植える', 'Plant')}</Text>
        </Pressable>
      ) : (
        <View style={styles.drops}>
          {Array.from({ length: WATER_TO_COMPLETE }, (_, i) => (
            <Drop key={i} filled={i < water} />
          ))}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 12,
    paddingBottom: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  title: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  next: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.sub,
  },
  plantBtn: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  plantText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  drops: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
