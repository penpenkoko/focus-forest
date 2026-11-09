import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useStudy } from '../state/StudyContext';
import { BADGES } from '../lib/badges';
import { colors } from '../lib/theme';
import GrowingTreeArt from './GrowingTreeArt';

const STAGE_MESSAGES = {
  芽ばえ: '小さな芽が出ました。いいスタート！',
  若葉: '葉っぱが増えてきました',
  若木: 'しっかりした木になってきました',
  大きな木: 'ここまで続けられてすごい！',
  大樹: '立派な大樹に育ちました！森に植えよう',
};

const SPARKLES = [
  { e: '✨', x: '12%', y: '8%', r: '-15deg' },
  { e: '🎉', x: '80%', y: '6%', r: '12deg' },
  { e: '⭐', x: '6%', y: '46%', r: '8deg' },
  { e: '✨', x: '88%', y: '40%', r: '-10deg' },
];

// 木が育ったとき・森に植えたとき・バッジをもらったときのお祝いカード
export default function Celebration() {
  const { celebration, dismissCelebration } = useStudy();
  const [visible, setVisible] = useState(false);
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!celebration) {
      setVisible(false);
      return;
    }
    // 水やりのときは、じょうろのアニメーションが終わってから出す
    const delay = celebration.kind === 'forest' ? 300 : 2600;
    const id = setTimeout(() => {
      pop.setValue(0);
      setVisible(true);
      Animated.spring(pop, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }).start();
    }, delay);
    return () => clearTimeout(id);
  }, [celebration]);

  if (!celebration) return null;

  const badges = (celebration.badges ?? []).map((id) => BADGES.find((b) => b.id === id)).filter(Boolean);

  let art;
  let title;
  let message;
  if (celebration.kind === 'stage') {
    const s = celebration.stage;
    art = <GrowingTreeArt water={celebration.water} type={celebration.type} width={130} height={130} />;
    title = `${s.name}に成長しました！`;
    message = STAGE_MESSAGES[s.name] ?? 'この調子でがんばろう';
  } else if (celebration.kind === 'forest') {
    art = <Text style={styles.artEmoji}>🏞️</Text>;
    title = '森に木を植えました！';
    message = `あなたの森は ${celebration.count} 本になりました`;
  } else {
    art = <Text style={styles.artEmoji}>🏅</Text>;
    title = 'バッジを獲得しました！';
    message = 'コツコツ続けた証です';
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismissCelebration}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.card,
            {
              opacity: pop,
              transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }],
            },
          ]}
        >
          {SPARKLES.map((s, i) => (
            <Text key={i} style={[styles.sparkle, { left: s.x, top: s.y, transform: [{ rotate: s.r }] }]}>
              {s.e}
            </Text>
          ))}
          <View style={styles.artCircle}>{art}</View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {badges.length > 0 && (
            <View style={styles.badges}>
              {badges.map((b) => (
                <View key={b.id} style={styles.badge}>
                  <Text style={styles.badgeEmoji}>{b.emoji}</Text>
                  <Text style={styles.badgeName}>{b.name}</Text>
                </View>
              ))}
            </View>
          )}

          <Pressable
            onPress={dismissCelebration}
            style={({ pressed }) => [styles.button, pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] }]}
          >
            <Text style={styles.buttonText}>やったね！</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 28, 24, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.card,
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 22,
    alignItems: 'center',
  },
  sparkle: {
    position: 'absolute',
    fontSize: 26,
  },
  artCircle: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#EEF7E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  artEmoji: {
    fontSize: 86,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    color: colors.sub,
    textAlign: 'center',
    marginTop: 8,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF1C7',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeEmoji: {
    fontSize: 18,
  },
  badgeName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7A5B00',
  },
  button: {
    alignSelf: 'stretch',
    backgroundColor: colors.break,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 22,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
  },
});
