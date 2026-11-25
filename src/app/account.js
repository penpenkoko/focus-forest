import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { Button, Card, Row } from '../components/ui';
import { Field, KeyboardAwareScroll } from '../components/KeyboardAware';
import { colors } from '../lib/theme';
import {
  COMMUNITY_READY,
  downloadUserData,
  getAccount,
  logout,
  sendLoginCode,
  uploadUserData,
  verifyLoginCode,
} from '../lib/community';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ログイン（メールに届く6けたのコードだけ。パスワードはいらない）
export default function AccountScreen() {
  const study = useStudy();
  const { settings, updateSettings } = study;
  const [account, setAccount] = useState(undefined);
  const [step, setStep] = useState('email'); // 'email' → 'code'
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getAccount().then(setAccount);
  }, []);

  if (!COMMUNITY_READY) {
    return (
      <View style={styles.center}>
        <Ionicons name="cloud-offline-outline" size={44} color={colors.faint} />
        <Text style={styles.centerTitle}>ログインは準備中です</Text>
        <Text style={styles.centerText}>ログインしなくても、アプリはすべて使えます。</Text>
      </View>
    );
  }
  if (account === undefined) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.accent} />;

  const send = async () => {
    if (!EMAIL_RE.test(email.trim())) return Alert.alert('メールアドレスを確認してください');
    setBusy(true);
    try {
      await sendLoginCode(email);
      setStep('code');
    } catch (e) {
      Alert.alert('送れませんでした', e.message);
    } finally {
      setBusy(false);
    }
  };

  // ログインできたら、サーバーのバックアップとこの端末の記録のどちらを使うか決める
  const afterLogin = async (session) => {
    updateSettings({ accountEmail: session.email ?? email.trim() });
    const remote = await downloadUserData().catch(() => null);
    const localCount = study.sessions.length;
    const remoteCount = remote?.data?.sessions?.length ?? 0;
    const finish = () => {
      Alert.alert('ログインしました', '記録は自動でバックアップされます', [{ text: 'OK', onPress: () => router.back() }]);
    };
    if (!remote || remoteCount === 0) {
      await uploadUserData(JSON.parse(study.exportData()).data).catch(() => {});
      return finish();
    }
    if (localCount === 0) {
      study.importData(JSON.stringify({ data: { ...remote.data, settings: { ...remote.data.settings, accountEmail: session.email } } }));
      return finish();
    }
    // 両方に記録があるときは選んでもらう
    Alert.alert('記録がサーバーにもあります', `サーバー：${remoteCount}回分\nこの端末：${localCount}回分\nどちらを使いますか？`, [
      {
        text: 'サーバーの記録',
        onPress: () => {
          study.importData(JSON.stringify({ data: { ...remote.data, settings: { ...remote.data.settings, accountEmail: session.email } } }));
          finish();
        },
      },
      {
        text: 'この端末の記録',
        onPress: async () => {
          await uploadUserData(JSON.parse(study.exportData()).data).catch(() => {});
          finish();
        },
      },
    ]);
  };

  const verify = async () => {
    if (!/^\d{6}$/.test(code.trim())) return Alert.alert('6けたの数字を入れてください');
    setBusy(true);
    try {
      const session = await verifyLoginCode(email, code);
      setAccount({ loggedIn: true, email: session.email });
      await afterLogin(session);
    } catch (e) {
      Alert.alert('ログインできませんでした', e.message);
    } finally {
      setBusy(false);
    }
  };

  const signOut = () => {
    Alert.alert('ログアウトしますか？', 'この端末の記録はそのまま残ります。もう一度ログインすると、またバックアップされます', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: 'ログアウト',
        style: 'destructive',
        onPress: async () => {
          await logout();
          updateSettings({ accountEmail: '', shareForest: false, shareStudy: false });
          setAccount({ loggedIn: false, email: null });
          setStep('email');
          setCode('');
        },
      },
    ]);
  };

  const backupNow = async () => {
    setBusy(true);
    try {
      await uploadUserData(JSON.parse(study.exportData()).data);
      Alert.alert('バックアップしました');
    } catch (e) {
      Alert.alert('バックアップできませんでした', e.message);
    } finally {
      setBusy(false);
    }
  };

  // ---- ログイン中 ----
  if (account.loggedIn) {
    const last = study.lastBackupAt ? new Date(study.lastBackupAt) : null;
    return (
      <KeyboardAwareScroll contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={30} color="#fff" />
          </View>
          <Text style={styles.heroTitle}>ログイン中</Text>
          <Text style={styles.heroSub}>{account.email ?? settings.accountEmail}</Text>
        </View>
        <Card title="バックアップ">
          <Text style={styles.text}>
            記録は自動でサーバーに保存されます。機種変更したときは、同じメールアドレスでログインすると元に戻せます。
          </Text>
          {last && (
            <Text style={styles.small}>
              最後のバックアップ：{last.getHours()}:{String(last.getMinutes()).padStart(2, '0')}
            </Text>
          )}
          <View style={{ marginTop: 12 }}>
            <Button label="今すぐバックアップ" icon="cloud-upload-outline" size="small" variant="outline" onPress={backupNow} disabled={busy} />
          </View>
        </Card>
        <Card>
          <Row label="ログアウト" onPress={signOut} right={<Ionicons name="log-out-outline" size={20} color={colors.danger} />} last />
        </Card>
      </KeyboardAwareScroll>
    );
  }

  // ---- ログインしていない ----
  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={[styles.avatar, { backgroundColor: colors.faint }]}>
          <Ionicons name="person-outline" size={30} color="#fff" />
        </View>
        <Text style={styles.heroTitle}>ゲストで利用中</Text>
        <Text style={styles.heroSub}>ログインしなくても、アプリはすべて使えます</Text>
      </View>

      <Card title="ログインするとできること">
        <Benefit icon="cloud-done-outline" text="記録が自動でバックアップされる" />
        <Benefit icon="phone-portrait-outline" text="機種変更しても、記録・森を引きつげる" />
        <Benefit icon="key-outline" text="パスワードはいりません（メールに届くコードだけ）" />
      </Card>

      {step === 'email' ? (
        <Card title="メールアドレスでログイン">
          <Field
            value={email}
            onChangeText={setEmail}
            placeholder="example@mail.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={send}
          />
          <View style={{ marginTop: 12 }}>
            <Button label="コードを送る" icon="mail-outline" onPress={send} disabled={busy || !email.trim()} />
          </View>
          <Text style={styles.small}>はじめての人も、そのまま登録されます</Text>
        </Card>
      ) : (
        <Card title="届いたコードを入力">
          <Text style={styles.text}>{email.trim()} に6けたのコードを送りました。</Text>
          <Field
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            style={styles.codeInput}
            maxLength={6}
            onSubmitEditing={verify}
          />
          <View style={{ marginTop: 12, gap: 8 }}>
            <Button label="ログイン" icon="log-in-outline" onPress={verify} disabled={busy || code.length !== 6} />
            <Button
              label="メールアドレスを変える"
              size="small"
              variant="outline"
              color={colors.sub}
              onPress={() => {
                setStep('email');
                setCode('');
              }}
            />
          </View>
          <Text style={styles.small}>メールが届かないときは、迷惑メールのフォルダも見てください</Text>
        </Card>
      )}
      {busy && <ActivityIndicator color={colors.accent} />}
    </KeyboardAwareScroll>
  );
}

function Benefit({ icon, text }) {
  return (
    <View style={styles.benefit}>
      <Ionicons name={icon} size={20} color={colors.accent} />
      <Text style={styles.benefitText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  centerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  centerText: { fontSize: 14, color: colors.sub, textAlign: 'center', lineHeight: 21 },
  hero: { alignItems: 'center', marginVertical: 16, gap: 4 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  heroTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  heroSub: { fontSize: 14, color: colors.sub },
  text: { fontSize: 14, color: colors.text, lineHeight: 21, marginBottom: 8 },
  small: { fontSize: 12, color: colors.sub, marginTop: 10, lineHeight: 18 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  benefitText: { fontSize: 14, color: colors.text, flex: 1 },
  codeInput: { fontSize: 24, letterSpacing: 8, textAlign: 'center' },
});
