import { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useStudy } from '../state/StudyContext';
import { BADGES } from '../lib/badges';
import { colors } from '../lib/theme';
import { router } from 'expo-router';
import GrowingTreeArt from './GrowingTreeArt';
import { getColor } from '../lib/collection';
import { getTreeType } from '../lib/treeStages';
import { WATER_TO_COMPLETE } from '../lib/config';
import { t } from '../lib/i18n';

// 成長したときのひとこと（日本語と英語の段階の名前、どちらでも引ける）
const STAGE_MESSAGES = [
  [['芽ばえ', 'Sprout'], '小さな芽が出ました。いいスタート！', 'A little sprout came up. Great start!'],
  [['若葉', 'Leaves'], '葉っぱが増えてきました', 'More leaves are growing'],
  [['つぼみ', 'Bud'], 'つぼみがふくらんできました', 'The bud is getting bigger'],
  [['咲きはじめ', 'Blooming'], '花が咲きはじめました！', "It's starting to bloom!"],
  [['満開', 'Full bloom'], '満開になりました！森に植えよう', "It's in full bloom! Plant it in your forest"],
  [['若木', 'Sapling'], 'しっかりした木になってきました', "It's becoming a sturdy tree"],
  [['大きな木', 'Big tree'], 'ここまで続けられてすごい！', 'Amazing work getting this far!'],
  [['大樹', 'Grand tree'], '立派な大樹に育ちました！森に植えよう', 'It grew into a grand tree! Plant it in your forest'],
];
function stageMessage(name) {
  const m = STAGE_MESSAGES.find(([names]) => names.includes(name));
  return m ? t(m[1], m[2]) : t('この調子でがんばろう', 'Keep it up!');
}

const SPARKLES = [
  { e: '✨', x: '12%', y: '8%', r: '-15deg' },
  { e: '🎉', x: '80%', y: '6%', r: '12deg' },
  { e: '⭐', x: '6%', y: '46%', r: '8deg' },
  { e: '✨', x: '88%', y: '40%', r: '-10deg' },
];

// 木が育ったとき・森に植えたとき・バッジをもらったときのお祝いカード
export default function Celebration() {
  const { celebration, dismissCelebration, plantTree } = useStudy();
  // どのお祝いを表示中か（お祝いが変わるたびに、少し待ってから出し直す）
  const [shown, setShown] = useState(null);
  const visible = !!celebration && shown === celebration;
  const [pop] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!celebration) return;
    // 水やりのときは、じょうろのアニメーションが終わってから出す
    const delay = celebration.kind === 'forest' ? 300 : 2600;
    const id = setTimeout(() => {
      pop.setValue(0);
      setShown(celebration);
      Animated.spring(pop, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }).start();
    }, delay);
    return () => clearTimeout(id);
  }, [celebration, pop]);

  if (!celebration) return null;

  const badges = (celebration.badges ?? []).map((id) => BADGES.find((b) => b.id === id)).filter(Boolean);

  let art;
  let title;
  let message;
  if (celebration.kind === 'stage') {
    const s = celebration.stage;
    art = <GrowingTreeArt water={celebration.water} type={celebration.type} color={celebration.color} width={130} height={130} />;
    title = t(`${s.name}に成長しました！`, `It grew into: ${s.name}!`);
    message = stageMessage(s.name);
  } else if (celebration.kind === 'forest') {
    const c = getColor(celebration.type, celebration.color);
    art = <GrowingTreeArt water={WATER_TO_COMPLETE} type={celebration.type} color={celebration.color} width={130} height={130} />;
    title = celebration.isTree ? t('森に木を植えました！', 'You planted a tree!') : t('森に花を植えました！', 'You planted a flower!');
    const label = t(`${getTreeType(celebration.type).name}（${c.name}）`, `${getTreeType(celebration.type).name} (${c.name})`);
    message = celebration.newEntry
      ? t(
          `${c.rare ? '✨レア！ ' : ''}${label} が図鑑に登録されました！
あなたの森は ${celebration.count} 本になりました`,
          `${c.rare ? '✨Rare! ' : ''}${label} was added to your plant book!
Your forest now has ${celebration.count} plants`
        )
      : t(`${label}を植えました。あなたの森は ${celebration.count} 本になりました`, `You planted ${label}. Your forest now has ${celebration.count} plants`);
  } else {
    art = <Text style={styles.artEmoji}>🏅</Text>;
    title = t('バッジを獲得しました！', 'You earned a badge!');
    message = t('コツコツ続けた証です', 'Proof of your steady effort');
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

          {celebration.kind === 'forest' ? (
            <>
              <Pressable
                onPress={() => {
                  dismissCelebration();
                  router.push('/seeds');
                }}
                style={({ pressed }) => [styles.button, pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] }]}
              >
                <Text style={styles.buttonText}>{t('次の種をえらぶ', 'Choose next seed')}</Text>
              </Pressable>
              <Pressable onPress={dismissCelebration} style={styles.subButton} hitSlop={8}>
                <Text style={styles.subButtonText}>{t('同じ種類でつづける', 'Keep the same kind')}</Text>
              </Pressable>
            </>
          ) : celebration.complete ? (
            // 満開になったら、そのまま森に植えられる
            <>
              <Pressable
                onPress={() => {
                  dismissCelebration();
                  plantTree();
                }}
                style={({ pressed }) => [styles.button, pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] }]}
              >
                <Text style={styles.buttonText}>{t('🌷 森に植える', '🌷 Plant it in the forest')}</Text>
              </Pressable>
              <Pressable onPress={dismissCelebration} style={styles.subButton} hitSlop={8}>
                <Text style={styles.subButtonText}>{t('あとで植える', 'Plant later')}</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              onPress={dismissCelebration}
              style={({ pressed }) => [styles.button, pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] }]}
            >
              <Text style={styles.buttonText}>{t('やったね！', 'Yay!')}</Text>
            </Pressable>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  subButton: {
    marginTop: 12,
  },
  subButtonText: {
    color: colors.sub,
    fontWeight: '700',
    fontSize: 14,
  },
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
