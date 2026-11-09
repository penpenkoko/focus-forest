import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, font, fonts } from '../lib/theme';

// 白い角丸の箱
export function Card({ title, right, children, style }) {
  return (
    <View style={[styles.card, style]}>
      {(title || right) && (
        <View style={styles.cardHeader}>
          {title && (
            <Text style={styles.cardTitle} numberOfLines={1}>
              {title}
            </Text>
          )}
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

export function Button({ label, icon, color = colors.work, onPress, variant = 'solid', size = 'large', disabled }) {
  const solid = variant === 'solid';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        size === 'small' && styles.buttonSmall,
        solid ? { backgroundColor: color } : { borderColor: color, borderWidth: 2 },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.75 },
      ]}
    >
      {icon && <Ionicons name={icon} size={size === 'small' ? 16 : 20} color={solid ? '#fff' : color} />}
      <Text style={[styles.buttonText, size === 'small' && styles.buttonTextSmall, { color: solid ? '#fff' : color }]}>
        {label}
      </Text>
    </Pressable>
  );
}

// 選択式の小さなボタン
export function Chip({ label, selected, color = colors.text, onPress, locked }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        selected ? { backgroundColor: color, borderColor: color } : { borderColor: colors.border },
      ]}
    >
      {locked && <Ionicons name="lock-closed" size={12} color={colors.premium} />}
      <Text style={[styles.chipText, { color: selected ? '#fff' : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

// − 数字 ＋ で値を変える
export function Stepper({ value, onChange, min = 1, max = 99, step = 1, unit = '', locked, onLockedPress }) {
  const change = (delta) => {
    if (locked) return onLockedPress?.();
    onChange(Math.min(max, Math.max(min, value + delta)));
  };
  return (
    <View style={styles.stepper}>
      <Pressable onPress={() => change(-step)} style={styles.stepBtn} hitSlop={8}>
        <Ionicons name="remove" size={20} color={value <= min ? colors.faint : colors.text} />
      </Pressable>
      <Text style={styles.stepValue}>
        {value}
        <Text style={styles.stepUnit}>{unit}</Text>
      </Text>
      <Pressable onPress={() => change(step)} style={styles.stepBtn} hitSlop={8}>
        <Ionicons name="add" size={20} color={value >= max ? colors.faint : colors.text} />
      </Pressable>
    </View>
  );
}

export function ProgressBar({ progress, color = colors.break, height = 10 }) {
  return (
    <View style={[styles.barTrack, { height, borderRadius: height / 2 }]}>
      <View
        style={{
          width: `${Math.min(1, Math.max(0, progress)) * 100}%`,
          height,
          borderRadius: height / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

// 設定画面などの1行
export function Row({ label, sub, right, onPress, last }) {
  const content = (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub && <Text style={styles.rowSub}>{sub}</Text>}
      </View>
      {right}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}

export function PremiumTag() {
  return (
    <View style={styles.premiumTag}>
      <Ionicons name="star" size={10} color="#fff" />
      <Text style={styles.premiumTagText}>プレミアム</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  cardTitle: {
    flexShrink: 1,
    fontSize: font.heading,
    fontWeight: '700',
    color: colors.text,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
  },
  buttonSmall: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
  },
  buttonTextSmall: {
    fontSize: 14,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    backgroundColor: colors.card,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.track,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    minWidth: 52,
    textAlign: 'center',
    fontFamily: fonts.numberBold,
    fontSize: 19,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  stepUnit: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.sub,
  },
  barTrack: {
    backgroundColor: colors.track,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowLabel: {
    fontSize: font.body,
    color: colors.text,
  },
  rowSub: {
    fontSize: font.small,
    color: colors.sub,
    marginTop: 2,
  },
  premiumTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.premium,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  premiumTagText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
});
