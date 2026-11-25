import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { Button, Card, Row, Segment } from '../components/ui';
import { Field, KeyboardAwareScroll } from '../components/KeyboardAware';
import { colors } from '../lib/theme';
import {
  authErrorText,
  COMMUNITY_READY,
  createAccount,
  downloadUserData,
  getAccount,
  logout,
  resetPassword,
  signIn,
  uploadUserData,
} from '../lib/community';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// アカウント。ログインしなくても使える（ゲスト）。
// 「登録」はいまのゲストをそのまま本登録にするので、記録も投稿もそのまま残る。
export default function AccountScreen() {
  const study = useStudy();
  const { settings, updateSettings } = study;
  const [account, setAccount] = useState(undefined);
  const [mode, setMode] = useState('register'); // 'register'（はじめて）| 'login'（登録ずみ）
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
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

  const localData = () => JSON.parse(study.exportData()).data;

  const done = (title) =>
    Alert.alert(title, '記録は自動でバックアップされます', [{ text: 'OK', onPress: () => router.back() }]);

  // 別の端末でログインしたとき：サーバーのバックアップとこの端末の記録のどちらを使うか決める
  const restoreOrUpload = async (userEmail) => {
    const remote = await downloadUserData().catch(() => null);
    const localCount = study.sessions.length;
    const remoteCount = remote?.data?.sessions?.length ?? 0;
    const applyRemote = () =>
      study.importData(
        JSON.stringify({ data: { ...remote.data, settings: { ...remote.data.settings, accountEmail: userEmail } } })
      );
    if (!remote || remoteCount === 0) {
      await uploadUserData(localData()).catch(() => {});
      return done('ログインしました');
    }
    if (localCount === 0) {
      applyRemote();
      return done('記録を戻しました');
    }
    Alert.alert('記録がサーバーにもあります', `サーバー：${remoteCount}回分\nこの端末：${localCount}回分\nどちらを使いますか？`, [
      {
        text: 'サーバーの記録',
        onPress: () => {
          applyRemote();
          done('記録を戻しました');
        },
      },
      {
        text: 'この端末の記録',
        onPress: async () => {
          await uploadUserData(localData()).catch(() => {});
          done('ログインしました');
        },
      },
    ]);
  };

  const submit = async () => {
    if (!EMAIL_RE.test(email.trim())) return Alert.alert('メールアドレスを確認してください');
    if (password.length < 6) return Alert.alert('パスワードは6文字以上にしてください');
    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await createAccount(email, password);
        updateSettings({ accountEmail: res.email });
        setAccount({ loggedIn: true, email: res.email });
        await uploadUserData(localData()).catch(() => {});
        done('登録しました');
      } else {
        const res = await signIn(email, password);
        updateSettings({ accountEmail: res.email });
        setAccount({ loggedIn: true, email: res.email });
        await restoreOrUpload(res.email);
      }
    } catch (e) {
      Alert.alert(mode === 'register' ? '登録できませんでした' : 'ログインできませんでした', authErrorText(e));
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!EMAIL_RE.test(email.trim())) return Alert.alert('上にメールアドレスを入れてから押してください');
    try {
      await resetPassword(email);
      Alert.alert('メールを送りました', 'メールのリンクから、新しいパスワードを決めてください');
    } catch (e) {
      Alert.alert('送れませんでした', authErrorText(e));
    }
  };

  const signOutNow = () => {
    Alert.alert('ログアウトしますか？', 'この端末の記録はそのまま残ります。もう一度ログインすると、またバックアップされます', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: 'ログアウト',
        style: 'destructive',
        onPress: async () => {
          await logout().catch(() => {});
          updateSettings({ accountEmail: '', shareForest: false, shareStudy: false });
          setAccount({ loggedIn: false, email: null });
          setPassword('');
        },
      },
    ]);
  };

  const backupNow = async () => {
    setBusy(true);
    try {
      await uploadUserData(localData());
      Alert.alert('バックアップしました');
    } catch (e) {
      Alert.alert('バックアップできませんでした', authErrorText(e));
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
          <Row label="ログアウト" onPress={signOutNow} right={<Ionicons name="log-out-outline" size={20} color={colors.danger} />} last />
        </Card>
      </KeyboardAwareScroll>
    );
  }

  // ---- ゲスト ----
  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={[styles.avatar, { backgroundColor: colors.faint }]}>
          <Ionicons name="person-outline" size={30} color="#fff" />
        </View>
        <Text style={styles.heroTitle}>ゲストで利用中</Text>
        <Text style={styles.heroSub}>ログインしなくても、アプリはすべて使えます</Text>
      </View>

      <Card title="登録するとできること">
        <Benefit icon="cloud-done-outline" text="記録が自動でバックアップされる" />
        <Benefit icon="phone-portrait-outline" text="機種変更しても、記録・森・投稿を引きつげる" />
        <Benefit icon="sparkles-outline" text="いまの記録はそのまま。登録は30秒で終わります" />
      </Card>

      <Segment
        value={mode}
        onChange={setMode}
        options={[
          ['register', 'はじめて登録'],
          ['login', '登録ずみの人'],
        ]}
      />

      <Card>
        <Text style={styles.label}>メールアドレス</Text>
        <Field
          value={email}
          onChangeText={setEmail}
          placeholder="example@mail.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <Text style={styles.label}>パスワード（6文字以上）</Text>
        <View>
          <Field
            value={password}
            onChangeText={setPassword}
            placeholder="パスワード"
            secureTextEntry={!showPw}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            textContentType={mode === 'register' ? 'newPassword' : 'password'}
            returnKeyType="done"
            onSubmitEditing={submit}
            style={{ paddingRight: 44 }}
          />
          <Pressable onPress={() => setShowPw((v) => !v)} style={styles.eye} hitSlop={8}>
            <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.sub} />
          </Pressable>
        </View>
        <View style={{ marginTop: 14 }}>
          <Button
            label={mode === 'register' ? '登録する' : 'ログイン'}
            icon={mode === 'register' ? 'person-add-outline' : 'log-in-outline'}
            onPress={submit}
            disabled={busy || !email.trim() || !password}
          />
        </View>
        {mode === 'login' && (
          <Pressable onPress={forgot} style={{ marginTop: 12, alignSelf: 'center' }} hitSlop={8}>
            <Text style={styles.link}>パスワードを忘れたとき</Text>
          </Pressable>
        )}
        {mode === 'register' && (
          <Text style={styles.small}>iPhoneのパスワード自動入力を使うと、強いパスワードを作って覚えてくれます</Text>
        )}
      </Card>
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
  label: { fontSize: 13, color: colors.sub, fontWeight: '600', marginTop: 10, marginBottom: 6 },
  link: { fontSize: 14, color: colors.accent, fontWeight: '700' },
  eye: { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  benefitText: { fontSize: 14, color: colors.text, flex: 1 },
});
