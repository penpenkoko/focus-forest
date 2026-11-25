import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { Button } from '../components/ui';
import { colors } from '../lib/theme';
import { PREMIUM_PRICE_LABEL } from '../lib/config';
import { IS_TEST_PURCHASE, getPremiumPrice, purchasePremium, restorePurchases } from '../lib/purchases';

const FEATURES = [
  { emoji: '🌸', title: '4種類の木が育てられる', desc: 'もみの木・さくら・もみじ・ヤシの木' },
  { emoji: '⏱️', title: 'タイマーの時間を自由に設定', desc: '集中・休憩・長い休憩を好きな長さに' },
  { emoji: '📚', title: '科目を何個でも追加', desc: '無料版は3つまで' },
  { emoji: '📊', title: '30日間のグラフ', desc: '1か月の勉強の流れがわかる' },
  { emoji: '💚', title: '開発の応援', desc: 'アプリの改善に使わせていただきます' },
];

export default function PremiumScreen() {
  const { premium, setPremium } = useStudy();
  const [busy, setBusy] = useState(false);
  const [price, setPrice] = useState(PREMIUM_PRICE_LABEL);

  // ストアの値段を表示する（国によって違うため）
  useEffect(() => {
    getPremiumPrice().then((p) => p && setPrice(p));
  }, []);

  const buy = async () => {
    setBusy(true);
    try {
      if (await purchasePremium()) {
        setPremium(true);
        Alert.alert('ありがとうございます！🎉', 'プレミアム機能が使えるようになりました', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (e) {
      Alert.alert('購入できませんでした', e.message);
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    try {
      const ok = await restorePurchases();
      if (ok) setPremium(true);
      Alert.alert(ok ? '購入を復元しました' : '復元できる購入はありませんでした');
    } catch (e) {
      Alert.alert('復元できませんでした', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.heroEmoji}>🌲🌸🍁🌴</Text>
        <Text style={styles.heroTitle}>プレミアム</Text>
        <Text style={styles.heroSub}>一度の購入で、ずっと使えます</Text>
      </View>

      {IS_TEST_PURCHASE && (
        <View style={styles.testNotice}>
          <Text style={styles.testText}>🧪 テストモード：実際にはお金はかかりません</Text>
        </View>
      )}

      <View style={styles.features}>
        {FEATURES.map((f) => (
          <View key={f.title} style={styles.feature}>
            <Text style={styles.featureEmoji}>{f.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureDesc}>{f.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      {premium ? (
        <Text style={styles.owned}>✅ プレミアムを利用中です。ありがとうございます！</Text>
      ) : (
        <>
          {busy ? (
            <ActivityIndicator size="large" color={colors.premium} style={{ marginVertical: 16 }} />
          ) : (
            <Button label={`${price}で購入（買い切り）`} icon="star" color={colors.premium} onPress={buy} />
          )}
          <Pressable onPress={restore} disabled={busy} style={styles.restore}>
            <Text style={styles.restoreText}>以前に購入した方はこちら（購入を復元）</Text>
          </Pressable>
          <Text style={styles.note}>
            お支払いはApple IDに請求されます。買い切りのため、自動更新はありません。
          </Text>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 16,
  },
  heroEmoji: {
    fontSize: 44,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    marginTop: 8,
  },
  heroSub: {
    fontSize: 15,
    color: colors.sub,
    marginTop: 4,
  },
  testNotice: {
    backgroundColor: '#E8F1FB',
    borderRadius: 12,
    padding: 10,
    marginBottom: 16,
  },
  testText: {
    color: colors.water,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  features: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    gap: 16,
    marginBottom: 20,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  featureEmoji: {
    fontSize: 30,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  featureDesc: {
    fontSize: 13,
    color: colors.sub,
    marginTop: 2,
  },
  owned: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.break,
    textAlign: 'center',
  },
  restore: {
    paddingVertical: 14,
  },
  restoreText: {
    color: colors.water,
    fontSize: 14,
    textAlign: 'center',
  },
  note: {
    fontSize: 11,
    color: colors.faint,
    textAlign: 'center',
    lineHeight: 16,
  },
});
