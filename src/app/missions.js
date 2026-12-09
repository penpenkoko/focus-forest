import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { ProgressBar } from '../components/ui';
import { colors } from '../lib/theme';
import { COIN, GOLDEN_INTERVAL, missionContext, missionProgress, SEASONS, seasonOf, todaysMissions, WEATHERS, weatherOf } from '../lib/fun';
import { t } from '../lib/i18n';

// 毎日のミッション・ログインボーナス・今日の天気
export default function MissionsScreen() {
  const study = useStudy();
  const { claimMission, claimLogin, coins = 0, lastGoldenAt = 0 } = study;
  const { ctx, daily } = missionContext(study);
  const missions = todaysMissions();
  const weather = WEATHERS[weatherOf()];
  const season = SEASONS[seasonOf()];
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  const goldenIn = Math.max(0, GOLDEN_INTERVAL - (now - lastGoldenAt));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.coinRow}>
        <Text style={styles.coinLabel}>{t('もっているしずく', 'Your drops')}</Text>
        <Pressable onPress={() => router.push('/shop')} style={styles.coinPill}>
          <Text style={styles.coinText}>💧 {coins}</Text>
          <Ionicons name="cart" size={14} color="#fff" />
        </Pressable>
      </View>

      {/* ログインボーナス */}
      <View style={[styles.card, styles.loginCard]}>
        <Text style={styles.big}>🎁</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t('今日のログインボーナス', "Today's login bonus")}</Text>
          <Text style={styles.sub}>{t('毎日ひらくと', 'Open every day for')} 💧{COIN.login}</Text>
        </View>
        {daily.login ? (
          <Text style={styles.doneText}>{t('受けとりずみ', 'Claimed')}</Text>
        ) : (
          <Pressable onPress={claimLogin} style={({ pressed }) => [styles.claim, pressed && { opacity: 0.8 }]}>
            <Text style={styles.claimText}>{t('受けとる', 'Claim')}</Text>
          </Pressable>
        )}
      </View>

      <Text style={styles.section}>{t('今日のミッション', "Today's missions")}</Text>
      {missions.map((m) => {
        const p = missionProgress(m, ctx);
        const claimed = daily.claimed[m.id];
        return (
          <View key={m.id} style={[styles.card, claimed && { opacity: 0.6 }]}>
            <Text style={styles.big}>{m.emoji}</Text>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.title}>{m.title}</Text>
              <ProgressBar progress={p.value / p.goal} color={p.done ? colors.accent : colors.water} height={7} />
              <Text style={styles.sub}>
                {p.value} / {p.goal} · {t('ごほうび', 'Reward')} 💧{m.reward}
              </Text>
            </View>
            {claimed ? (
              <Ionicons name="checkmark-circle" size={28} color={colors.accent} />
            ) : (
              <Pressable
                disabled={!p.done}
                onPress={() => claimMission(m.id, m.reward)}
                style={({ pressed }) => [styles.claim, !p.done && styles.claimOff, pressed && { opacity: 0.8 }]}
              >
                <Text style={[styles.claimText, !p.done && { color: colors.sub }]}>{p.done ? t('受けとる', 'Claim') : t('まだ', 'Not yet')}</Text>
              </Pressable>
            )}
          </View>
        );
      })}
      <Text style={styles.hint}>{t('ミッションは毎日0時に新しくなります', 'Missions refresh every day at midnight')}</Text>

      <Text style={styles.section}>{t('今日の森', "Today's forest")}</Text>
      <View style={styles.card}>
        <Ionicons name={weather.icon} size={30} color={colors.water} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {season.emoji} {season.label}・{weather.label}
          </Text>
          <Text style={styles.sub}>{weather.note || t('森の天気は毎日かわります', 'The forest weather changes every day')}</Text>
        </View>
      </View>
      <View style={styles.card}>
        <Text style={styles.big}>🦋</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t('金色のちょうちょ', 'Golden butterfly')}</Text>
          <Text style={styles.sub}>
            {goldenIn === 0
              ? t(`いま森を飛んでいます！タップしてつかまえると 💧${COIN.golden}（夜はおやすみ）`, `It's flying in your forest now! Tap it to get 💧${COIN.golden} (it sleeps at night)`)
              : t(`あと ${Math.ceil(goldenIn / 60000)} 分で、また森にやってきます`, `It comes back in ${Math.ceil(goldenIn / 60000)} min`)}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 10,
  },
  coinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  coinLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.sub,
  },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.water,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  coinText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
  },
  loginCard: {
    backgroundColor: '#FFF6E0',
  },
  big: {
    fontSize: 30,
    width: 40,
    textAlign: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  sub: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sub,
  },
  claim: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  claimOff: {
    backgroundColor: colors.track,
  },
  claimText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 13,
  },
  doneText: {
    color: colors.accent,
    fontWeight: '800',
    fontSize: 13,
  },
  section: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginTop: 10,
  },
  hint: {
    fontSize: 12,
    color: colors.sub,
  },
});
