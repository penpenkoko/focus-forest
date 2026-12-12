import { useEffect, useState } from 'react';
import { t } from '../lib/i18n';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Alert } from '../lib/alert';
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
  deleteMyCommunityData,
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
  const [deletePw, setDeletePw] = useState('');

  useEffect(() => {
    getAccount().then(setAccount);
  }, []);

  if (!COMMUNITY_READY) {
    return (
      <View style={styles.center}>
        <Ionicons name="cloud-offline-outline" size={44} color={colors.faint} />
        <Text style={styles.centerTitle}>{t('ログインは準備中です', 'Sign-in is coming soon')}</Text>
        <Text style={styles.centerText}>{t('ログインしなくても、アプリはすべて使えます。', 'You can use the whole app without signing in.')}</Text>
      </View>
    );
  }
  if (account === undefined) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.accent} />;

  const localData = () => JSON.parse(study.exportData()).data;

  const done = (title) =>
    Alert.alert(title, t('記録は自動でバックアップされます', 'Your records are backed up automatically'), [{ text: 'OK', onPress: () => router.back() }]);

  // 別の端末でログインしたとき：サーバーのバックアップとこの端末の記録のどちらを使うか決める
  const restoreOrUpload = async (userEmail) => {
    // 読みこみに失敗したときは「バックアップなし」とみなさない（この端末の記録で上書きして、消してしまうため）
    const remote = await downloadUserData();
    const localCount = study.sessions.length;
    const remoteCount = remote?.data?.sessions?.length ?? 0;
    const applyRemote = () =>
      study.importData(
        JSON.stringify({ data: { ...remote.data, settings: { ...remote.data.settings, accountEmail: userEmail } } })
      );
    // accountEmail を入れると自動バックアップが始まるので、どちらの記録を使うか決まってから入れる
    if (!remote || remoteCount === 0) {
      updateSettings({ accountEmail: userEmail });
      await uploadUserData(localData()).catch(() => {});
      return done(t('ログインしました', 'Signed in'));
    }
    if (localCount === 0) {
      applyRemote();
      return done(t('記録を戻しました', 'Records restored'));
    }
    Alert.alert(t('記録がサーバーにもあります', 'The server also has records'), t(`サーバー：${remoteCount}回分\nこの端末：${localCount}回分\nどちらを使いますか？`, `Server: ${remoteCount} sessions\nThis device: ${localCount} sessions\nWhich one do you want to use?`), [
      {
        text: t('サーバーの記録', 'Server records'),
        onPress: () => {
          applyRemote();
          done(t('記録を戻しました', 'Records restored'));
        },
      },
      {
        text: t('この端末の記録', 'This device'),
        onPress: async () => {
          updateSettings({ accountEmail: userEmail });
          await uploadUserData(localData()).catch(() => {});
          done(t('ログインしました', 'Signed in'));
        },
      },
    ]);
  };

  const submit = async () => {
    if (!EMAIL_RE.test(email.trim())) return Alert.alert(t('メールアドレスを確認してください', 'Please check your email address'));
    if (password.length < 6) return Alert.alert(t('パスワードは6文字以上にしてください', 'Password must be at least 6 characters'));
    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await createAccount(email, password);
        updateSettings({ accountEmail: res.email });
        setAccount({ loggedIn: true, email: res.email });
        await uploadUserData(localData()).catch(() => {});
        done(t('登録しました', 'Account created'));
      } else {
        const res = await signIn(email, password);
        try {
          await restoreOrUpload(res.email);
        } catch (e) {
          // バックアップを確かめられなかったら、ログインをやめて元にもどす（サーバーの記録を守る）
          await logout({ keepForest: true }).catch(() => {});
          throw e;
        }
        setAccount({ loggedIn: true, email: res.email });
      }
    } catch (e) {
      Alert.alert(mode === 'register' ? t('登録できませんでした', 'Could not sign up') : t('ログインできませんでした', 'Could not sign in'), authErrorText(e));
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!EMAIL_RE.test(email.trim())) return Alert.alert(t('上にメールアドレスを入れてから押してください', 'Enter your email address above first'));
    try {
      await resetPassword(email);
      Alert.alert(t('メールを送りました', 'Email sent'), t('メールのリンクから、新しいパスワードを決めてください', 'Use the link in the email to set a new password'));
    } catch (e) {
      Alert.alert(t('送れませんでした', 'Could not send'), authErrorText(e));
    }
  };

  const signOutNow = () => {
    Alert.alert(t('ログアウトしますか？', 'Sign out?'), t('この端末の記録はそのまま残ります。もう一度ログインすると、またバックアップされます', 'Records on this device stay. Sign in again to resume backups.'), [
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
      {
        text: t('ログアウト', 'Sign out'),
        style: 'destructive',
        onPress: async () => {
          // 公開した森は、この端末で公開していたときだけ消す（別の端末で公開している森は残す）
          await logout({ keepForest: !settings.shareForest }).catch(() => {});
          updateSettings({ accountEmail: '', shareForest: false, shareStudy: false });
          setAccount({ loggedIn: false, email: null });
          setPassword('');
        },
      },
    ]);
  };

  // サーバーにある自分のデータとアカウントをすべて消す（元に戻せない）
  const runDelete = async (pw) => {
    setBusy(true);
    try {
      await deleteMyCommunityData(pw);
      updateSettings({ accountEmail: '', shareForest: false, shareStudy: false, shareMemo: false });
      setAccount({ loggedIn: false, email: null });
      setPassword('');
      setDeletePw('');
      Alert.alert(
        t('削除しました', 'Deleted'),
        t('アカウントと、サーバーにあったデータをすべて消しました。この端末の中の記録は残っています（「設定」→「すべての記録を消す」で消せます）。', 'Your account and all server data were deleted. Records on this device remain (delete them from Settings → "Delete all records").')
      );
    } catch (e) {
      Alert.alert(t('削除できませんでした', 'Could not delete'), authErrorText(e));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = (pw) => {
    Alert.alert(
      pw === undefined ? t('公開したデータを消しますか？', 'Delete your shared data?') : t('アカウントを削除しますか？', 'Delete your account?'),
      t('投稿・写真・コメント・いいね・公開した森・バックアップがすべて消えます。元に戻せません。', 'Your posts, photos, comments, likes, shared forest and backup will all be deleted. This cannot be undone.'),
      [
        { text: t('キャンセル', 'Cancel'), style: 'cancel' },
        { text: t('削除する', 'Delete'), style: 'destructive', onPress: () => runDelete(pw) },
      ]
    );
  };

  const backupNow = async () => {
    setBusy(true);
    try {
      await uploadUserData(localData());
      Alert.alert(t('バックアップしました', 'Backed up'));
    } catch (e) {
      Alert.alert(t('バックアップできませんでした', 'Backup failed'), authErrorText(e));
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
          <Text style={styles.heroTitle}>{t('ログイン中', 'Signed in')}</Text>
          <Text style={styles.heroSub}>{account.email ?? settings.accountEmail}</Text>
        </View>
        {!settings.accountEmail && account.email && (
          <Card title={t('バックアップの設定が終わっていません', 'Backup setup is not finished')}>
            <Text style={styles.text}>
              {t('ログインの途中でアプリが閉じられたようです。下のボタンで、サーバーの記録とこの端末の記録のどちらを使うかを決めてください。', 'The app seems to have closed during sign-in. Use the button below to choose between the server records and the records on this device.')}
            </Text>
            <Button
              label={t('つづける', 'Continue')}
              size="small"
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  await restoreOrUpload(account.email);
                } catch (e) {
                  Alert.alert(t('読みこめませんでした', 'Could not load'), authErrorText(e));
                } finally {
                  setBusy(false);
                }
              }}
            />
          </Card>
        )}
        <Card title={t('バックアップ', 'Backup')}>
          <Text style={styles.text}>
            {t('記録は自動でサーバーに保存されます。機種変更したときは、同じメールアドレスでログインすると元に戻せます。', 'Your records are saved to the server automatically. On a new phone, sign in with the same email to restore them.')}
          </Text>
          {last && (
            <Text style={styles.small}>
              {t('最後のバックアップ：', 'Last backup: ')}{last.getHours()}:{String(last.getMinutes()).padStart(2, '0')}
            </Text>
          )}
          <View style={{ marginTop: 12 }}>
            <Button label={t('今すぐバックアップ', 'Back up now')} icon="cloud-upload-outline" size="small" variant="outline" onPress={backupNow} disabled={busy} />
          </View>
        </Card>
        <Card>
          <Row label={t('ログアウト', 'Sign out')} onPress={signOutNow} right={<Ionicons name="log-out-outline" size={20} color={colors.danger} />} last />
        </Card>
        <Card title={t('アカウントを削除', 'Delete account')}>
          <Text style={styles.text}>
            {t('アカウント・バックアップ・投稿・写真・コメント・いいね・公開した森が、サーバーからすべて消えます。元に戻せません。確認のため、パスワードを入れてください。', 'Your account, backup, posts, photos, comments, likes and shared forest will be permanently deleted from the server. Enter your password to confirm.')}
          </Text>
          <Field
            value={deletePw}
            onChangeText={setDeletePw}
            placeholder={t('パスワード', 'Password')}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="password"
          />
          <View style={{ marginTop: 12 }}>
            <Button label={t('アカウントを削除する', 'Delete my account')} icon="trash-outline" size="small" color={colors.danger} variant="outline" onPress={() => confirmDelete(deletePw)} disabled={busy || !deletePw} />
          </View>
        </Card>
        {busy && <ActivityIndicator color={colors.accent} />}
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
        <Text style={styles.heroTitle}>{t('ゲストで利用中', 'Using as a guest')}</Text>
        <Text style={styles.heroSub}>{t('ログインしなくても、アプリはすべて使えます', 'You can use the whole app without signing in')}</Text>
      </View>

      <Card title={t('登録するとできること', 'With an account you can')}>
        <Benefit icon="cloud-done-outline" text={t('記録が自動でバックアップされる', 'Back up your records automatically')} />
        <Benefit icon="phone-portrait-outline" text={t('機種変更しても、記録・森・投稿を引きつげる', 'Keep your records, forest and posts on a new phone')} />
        <Benefit icon="sparkles-outline" text={t('いまの記録はそのまま。登録は30秒で終わります', 'Your current records stay. Signing up takes 30 seconds')} />
      </Card>

      <Segment
        value={mode}
        onChange={setMode}
        options={[
          ['register', t('はじめて登録', 'Sign up')],
          ['login', t('登録ずみの人', 'Sign in')],
        ]}
      />

      <Card>
        <Text style={styles.label}>{t('メールアドレス', 'Email')}</Text>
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
        <Text style={styles.label}>{t('パスワード（6文字以上）', 'Password (6+ characters)')}</Text>
        <View>
          <Field
            value={password}
            onChangeText={setPassword}
            placeholder={t('パスワード', 'Password')}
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
            label={mode === 'register' ? t('登録する', 'Sign up') : t('ログイン', 'Sign in')}
            icon={mode === 'register' ? 'person-add-outline' : 'log-in-outline'}
            onPress={submit}
            disabled={busy || !email.trim() || !password}
          />
        </View>
        {mode === 'login' && (
          <Pressable onPress={forgot} style={{ marginTop: 12, alignSelf: 'center' }} hitSlop={8}>
            <Text style={styles.link}>{t('パスワードを忘れたとき', 'Forgot password?')}</Text>
          </Pressable>
        )}
        {mode === 'login' && (
          <Text style={styles.small}>
            {t('ログインすると、ゲストのときに「みんな」へ出した投稿・コメント・森は消えます（この端末の勉強記録は消えません）', 'When you sign in, posts, comments and the forest you shared as a guest are removed (study records on this device are kept)')}
          </Text>
        )}
        {mode === 'register' && (
          <Text style={styles.small}>{t('iPhoneのパスワード自動入力を使うと、強いパスワードを作って覚えてくれます', 'iPhone password AutoFill can create and remember a strong password for you')}</Text>
        )}
      </Card>
      {busy && <ActivityIndicator color={colors.accent} />}

      <Card title={t('公開したデータを消す', 'Delete shared data')}>
        <Text style={styles.text}>
          {t('ゲストのまま投稿したり森を公開したりした場合、その投稿・写真・コメント・いいね・公開した森を、サーバーからすべて消せます。', 'If you posted or shared your forest as a guest, you can delete those posts, photos, comments, likes and your shared forest from the server.')}
        </Text>
        <Button label={t('公開したデータを消す', 'Delete shared data')} icon="trash-outline" size="small" color={colors.danger} variant="outline" onPress={() => confirmDelete(undefined)} disabled={busy} />
      </Card>
      <View style={styles.legalRow}>
        <Pressable onPress={() => router.push('/legal/terms')} hitSlop={8}>
          <Text style={styles.link}>{t('利用規約', 'Terms of Use')}</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/legal/privacy')} hitSlop={8}>
          <Text style={styles.link}>{t('プライバシーポリシー', 'Privacy Policy')}</Text>
        </Pressable>
      </View>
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
  legalRow: { flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 8 },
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
