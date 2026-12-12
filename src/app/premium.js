import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Alert } from '../lib/alert';
import { router } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { Button } from '../components/ui';
import { colors } from '../lib/theme';
import { PREMIUM_PRICE_LABEL } from '../lib/config';
import { IS_TEST_PURCHASE, PURCHASE_AVAILABLE, getPremiumPrice, purchasePremium, restorePurchases } from '../lib/purchases';
import { t } from '../lib/i18n';

const FEATURES = [
  { emoji: '📱', get title() { return t('ホーム画面のウィジェット', 'Home screen widgets'); }, get desc() { return t('「わたしの森」と「タイマー」のウィジェットで、森と勉強をひと目で', 'See your forest and study progress at a glance with the "My forest" and "Timer" widgets'); } },
  { emoji: '🌻', get title() { return t('すべての種がすぐに育てられる', 'Grow every seed right away'); }, get desc() { return t('ひまわり・バラ・コスモス・ユリ・さくらなど、植えた数を待たずに解放', 'Unlock sunflowers, roses, cosmos, lilies, cherry trees and more without waiting'); } },
  { emoji: '⏱️', get title() { return t('タイマーの時間を自由に設定', 'Set your own timer lengths'); }, get desc() { return t('集中・休憩・長い休憩を好きな長さに', 'Choose any length for focus, break and long break'); } },
  { emoji: '📚', get title() { return t('科目を何個でも追加', 'Unlimited subjects'); }, get desc() { return t('無料版は3つまで', 'Free version: up to 3'); } },
  { emoji: '📊', get title() { return t('30日間のグラフ', '30-day chart'); }, get desc() { return t('1か月の勉強の流れがわかる', 'See how your study went over a month'); } },
  { emoji: '💚', get title() { return t('開発の応援', 'Support development'); }, get desc() { return t('アプリの改善に使わせていただきます', 'It helps us keep improving the app'); } },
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
        Alert.alert(t('ありがとうございます！🎉', 'Thank you! 🎉'), t('プレミアム機能が使えるようになりました', 'Premium features are now unlocked'), [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (e) {
      Alert.alert(t('購入できませんでした', 'Purchase failed'), e.message);
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    try {
      const ok = await restorePurchases();
      if (ok) setPremium(true);
      Alert.alert(ok ? t('購入を復元しました', 'Purchase restored') : t('復元できる購入はありませんでした', 'No purchase to restore'));
    } catch (e) {
      Alert.alert(t('復元できませんでした', 'Restore failed'), e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.heroEmoji}>🌷🌻🌹🌳</Text>
        <Text style={styles.heroTitle}>{t('プレミアム', 'Premium')}</Text>
        <Text style={styles.heroSub}>{t('一度の購入で、ずっと使えます', 'Buy once, use forever')}</Text>
      </View>

      {IS_TEST_PURCHASE && (
        <View style={styles.testNotice}>
          <Text style={styles.testText}>{t('🧪 テストモード：実際にはお金はかかりません', '🧪 Test mode: you will not be charged')}</Text>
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
        <Text style={styles.owned}>{t('✅ プレミアムを利用中です。ありがとうございます！', '✅ You have Premium. Thank you!')}</Text>
      ) : !PURCHASE_AVAILABLE ? (
        <Text style={styles.note}>{t('プレミアムは iPhone アプリ版で購入できます。', 'Premium can be purchased in the iPhone app.')}</Text>
      ) : (
        <>
          {busy ? (
            <ActivityIndicator size="large" color={colors.premium} style={{ marginVertical: 16 }} />
          ) : (
            <Button label={t(`${price}で購入（買い切り）`, `Buy for ${price} (one-time)`)} icon="star" color={colors.premium} onPress={buy} />
          )}
          <Pressable onPress={restore} disabled={busy} style={styles.restore}>
            <Text style={styles.restoreText}>{t('以前に購入した方はこちら（購入を復元）', 'Already purchased? Restore purchase')}</Text>
          </Pressable>
          <Text style={styles.note}>
            {t('お支払いはApple IDに請求されます。買い切りのため、自動更新はありません。', 'Payment is charged to your Apple ID. One-time purchase, no auto-renewal.')}
          </Text>
          <View style={styles.legalRow}>
            <Pressable onPress={() => router.push('/legal/terms')} hitSlop={8}>
              <Text style={styles.restoreText}>{t('利用規約', 'Terms of Use')}</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/legal/privacy')} hitSlop={8}>
              <Text style={styles.restoreText}>{t('プライバシーポリシー', 'Privacy Policy')}</Text>
            </Pressable>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  legalRow: { flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 14 },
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
