import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Alert } from '../lib/alert';
import { useStudy } from '../state/StudyContext';
import { colors } from '../lib/theme';
import { COIN, SHOP } from '../lib/fun';
import { WATER_TO_COMPLETE } from '../lib/config';
import { t } from '../lib/i18n';

// ショップ：しずくコインで、森の飾りやどうぐを買う
export default function ShopScreen() {
  const { coins = 0, items, decorations, lucky, tree, buy, useItem: applyItem } = useStudy();
  const [tab, setTab] = useState('deco');
  const list = SHOP.filter((s) => s.kind === tab);

  const onBuy = (item) => {
    if (coins < item.price) {
      Alert.alert(
        t('しずくが足りません', 'Not enough drops'),
        t(`あと ${item.price - coins} しずくで買えます。勉強やミッションでためよう！`, `You need ${item.price - coins} more drops. Earn them by studying and doing missions!`)
      );
      return;
    }
    if (buy(item.id)) {
      Alert.alert(`${item.emoji} ${item.name}`, item.kind === 'deco' ? t('森に置きました！森を見に行こう', 'Placed in your forest! Go take a look') : t('買いました！「使う」で使えます', 'Bought! Tap Use to use it'));
    }
  };

  const onUse = (item) => {
    if (item.id === 'fertilizer' && tree.water >= WATER_TO_COMPLETE) {
      Alert.alert(t('もう育ちきっています', 'Already fully grown'), t('タイマーの画面で、森に植えよう', 'Plant it in your forest from the Timer screen'));
      return;
    }
    if (item.id === 'luckySeed' && lucky) {
      Alert.alert(t('もう使っています', 'Already in use'), t('次にえらぶ種に、効果が出ます', 'It will work on the next seed you choose'));
      return;
    }
    if (applyItem(item.id)) {
      Alert.alert(item.emoji, item.id === 'fertilizer' ? t('水やり1回分、育ちました！', 'Your plant grew by one watering!') : t('次の種は、レアな色になりやすくなりました🍀', 'Your next seed is more likely to be a rare color 🍀'));
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.heroLabel}>{t('もっているしずく', 'Your drops')}</Text>
        <Text style={styles.heroCoins}>💧 {coins}</Text>
        <Text style={styles.heroSub}>
          {t(
            `1セット勉強で +${COIN.perSet}・森に植えると +${COIN.plant}・ミッションでもらえる`,
            `+${COIN.perSet} per study set · +${COIN.plant} for planting · and from missions`
          )}
        </Text>
      </View>

      <View style={styles.tabs}>
        {[
          ['deco', t('森の飾り', 'Decorations')],
          ['tool', t('どうぐ', 'Items')],
        ].map(([id, label]) => (
          <Pressable key={id} onPress={() => setTab(id)} style={[styles.tab, tab === id && styles.tabOn]}>
            <Text style={[styles.tabText, tab === id && { color: '#fff' }]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {list.map((item) => {
        const owned = item.kind === 'deco' ? decorations.includes(item.id) : (items[item.id] ?? 0);
        const enough = coins >= item.price;
        return (
          <View key={item.id} style={styles.row}>
            <Text style={styles.emoji}>{item.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.desc}>{item.desc}</Text>
              {item.kind === 'tool' && (
                <Text style={styles.owned}>
                  {t('もっている数：', 'Owned: ')}
                  {owned}
                  {item.id === 'luckySeed' && lucky ? t('（使っています🍀）', ' (in use 🍀)') : ''}
                </Text>
              )}
            </View>
            <View style={{ gap: 6, alignItems: 'flex-end' }}>
              {item.kind === 'deco' && owned ? (
                <View style={styles.ownedTag}>
                  <Text style={styles.ownedTagText}>{t('森にあります', 'In your forest')}</Text>
                </View>
              ) : (
                <Pressable onPress={() => onBuy(item)} style={({ pressed }) => [styles.buy, !enough && styles.buyOff, pressed && { opacity: 0.8 }]}>
                  <Text style={[styles.buyText, !enough && { color: colors.sub }]}>💧{item.price}</Text>
                </Pressable>
              )}
              {item.kind === 'tool' && owned > 0 && (
                <Pressable onPress={() => onUse(item)} style={({ pressed }) => [styles.use, pressed && { opacity: 0.8 }]}>
                  <Text style={styles.useText}>{t('使う', 'Use')}</Text>
                </Pressable>
              )}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 10,
  },
  hero: {
    backgroundColor: '#2A7FB8',
    borderRadius: 20,
    padding: 16,
    gap: 4,
  },
  heroLabel: {
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '700',
    fontSize: 13,
  },
  heroCoins: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '900',
  },
  heroSub: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    fontWeight: '600',
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.card,
  },
  tabOn: {
    backgroundColor: colors.accent,
  },
  tabText: {
    fontWeight: '800',
    fontSize: 14,
    color: colors.sub,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 12,
  },
  emoji: {
    fontSize: 34,
    width: 44,
    textAlign: 'center',
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  desc: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sub,
    marginTop: 2,
  },
  owned: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
    marginTop: 4,
  },
  buy: {
    backgroundColor: colors.water,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 72,
    alignItems: 'center',
  },
  buyOff: {
    backgroundColor: colors.track,
  },
  buyText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 14,
  },
  use: {
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 72,
    alignItems: 'center',
  },
  useText: {
    color: colors.accent,
    fontWeight: '800',
  },
  ownedTag: {
    backgroundColor: '#E3F3EA',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  ownedTagText: {
    color: colors.accent,
    fontWeight: '800',
    fontSize: 12,
  },
});
