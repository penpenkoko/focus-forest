import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Button } from '../../components/ui';
import { colors, CONTENT_MAX_WIDTH } from '../../lib/theme';
import { legalDoc, LEGAL_UPDATED } from '../../lib/legal';
import { t } from '../../lib/i18n';

// 利用規約（/legal/terms）・プライバシーポリシー（/legal/privacy）・サポート（/legal/support）
// ?agree=1 をつけて利用規約を開くと、いちばん下に「同意する」ボタンが出る
export default function LegalScreen() {
  const { doc, agree } = useLocalSearchParams();
  const { settings, updateSettings } = useStudy();
  const kind = ['terms', 'privacy', 'support'].includes(doc) ? doc : 'support';
  const d = legalDoc(kind);
  const askAgree = kind === 'terms' && agree && !settings.agreedTermsAt;

  const accept = () => {
    updateSettings({ agreedTermsAt: Date.now() });
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: d.title }} />
      <View style={styles.inner}>
        <Text style={styles.title}>{d.title}</Text>
        {kind !== 'support' && <Text style={styles.updated}>Focus Forest　{t('最終更新', 'Last updated')}: {LEGAL_UPDATED}</Text>}
        {d.sections.map((s) => (
          <View key={s.h} style={styles.section}>
            <Text style={styles.heading}>{s.h}</Text>
            {s.p.map((p, i) => (
              <Text key={i} style={styles.text} selectable>
                {p}
              </Text>
            ))}
          </View>
        ))}
        {askAgree && (
          <View style={styles.agree}>
            <Text style={styles.agreeText}>
              {t('「みんな」の機能を使うには、この規約への同意が必要です。', 'You need to agree to these terms to use the community.')}
            </Text>
            <Button label={t('同意してはじめる', 'Agree and continue')} icon="checkmark" onPress={accept} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 48, alignItems: 'center' },
  inner: { width: '100%', maxWidth: CONTENT_MAX_WIDTH },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  updated: { fontSize: 12, color: colors.sub, marginTop: 6 },
  section: { marginTop: 22 },
  heading: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 6 },
  text: { fontSize: 14, color: colors.text, lineHeight: 23, marginBottom: 8 },
  agree: { marginTop: 28, gap: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 20 },
  agreeText: { fontSize: 14, color: colors.sub, lineHeight: 21 },
});
