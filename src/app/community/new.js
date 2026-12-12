import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Button, Card } from '../../components/ui';
import { Field, KeyboardAwareScroll } from '../../components/KeyboardAware';
import { colors } from '../../lib/theme';
import { formatMinutes } from '../../lib/stats';
import { formatClock } from '../../lib/goals';
import { authErrorText, checkPostText, createPost, newPostId, PHOTO_READY } from '../../lib/community';
import { t } from '../../lib/i18n';

const MAX = 300;

// 投稿を書く画面。ひとこと・今日の勉強の記録・写真（ノートや、わたしの森の写真）をのせられる
// 森の画面から来たとき（?from=forest&photo=...）は、森の写真と最新の勉強の記録を最初から入れておく
export default function NewPostScreen() {
  const study = useStudy();
  const { settings, subjects, materials } = study;
  const params = useLocalSearchParams();
  const fromForest = params.from === 'forest';
  // 今日と昨日の記録から選べる
  const [openedAt] = useState(() => Date.now());
  const recent = [...study.sessions].sort((a, b) => b.at - a.at).filter((s) => openedAt - s.at < 2 * 86400000).slice(0, 6);
  const [text, setText] = useState(() => (fromForest ? t(`わたしの森が${study.forest.length}本になりました🌷 `, `My forest now has ${study.forest.length} plants 🌷 `) : ''));
  const [imageUri, setImageUri] = useState(PHOTO_READY && typeof params.photo === 'string' ? params.photo : null);
  const [sessionId, setSessionId] = useState(() => (fromForest ? (recent[0]?.id ?? null) : null));
  const [busy, setBusy] = useState(false);
  // この画面からの投稿は1つだけ（送り直しても同じ投稿になる）
  const postId = useRef(null);
  const tried = useRef(false);

  const session = recent.find((s) => s.id === sessionId);

  if (!settings.agreedTermsAt) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerText}>
          {t('投稿はほかの人に見られます。はじめに「みんな」のルール（利用規約）を読んで、同意してください。', 'Posts are visible to others. Please read and agree to the community rules (Terms of Use) first.')}
        </Text>
        <Button label={t('ルールを読む', 'Read the rules')} size="small" onPress={() => router.push('/legal/terms?agree=1')} />
      </View>
    );
  }

  if (!settings.nickname) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerText}>{t('投稿するには、先にニックネームを決めてください', 'Set a nickname before posting')}</Text>
        <Button label={t('公開の設定へ', 'Go to Sharing')} size="small" onPress={() => router.replace('/community?tab=settings')} />
      </View>
    );
  }

  const pick = async (fromCamera) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert(t('写真を使うには、設定アプリで許可してください', 'Please allow photo access in the Settings app'));
    const opts = { mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.6 };
    const res = fromCamera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets?.[0]) setImageUri(res.assets[0].uri);
  };

  const choosePhoto = () => {
    Alert.alert(t('写真をのせる', 'Add a photo'), t('ノートや問題集など。顔や名前・住所が写らないように気をつけてください', 'Notes, workbooks, etc. Make sure faces, names and addresses aren\'t visible.'), [
      { text: t('カメラで撮る', 'Take a photo'), onPress: () => pick(true) },
      { text: t('アルバムから選ぶ', 'Choose from library'), onPress: () => pick(false) },
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
    ]);
  };

  const submit = async () => {
    if (!text.trim() && !imageUri && !session) return Alert.alert(t('ひとこと・記録・写真のどれかを入れてください', 'Add some text, a record or a photo'));
    const err = checkPostText(text, MAX);
    if (err) return Alert.alert(err);
    setBusy(true);
    try {
      postId.current ??= newPostId();
      const retry = tried.current;
      tried.current = true;
      await createPost({ text, imageUri, session, subjects, materials, nickname: settings.nickname, postId: postId.current, retry });
      router.back();
    } catch (e) {
      console.warn('createPost failed', e?.code, e?.message);
      Alert.alert(t('投稿できませんでした', 'Could not post'), authErrorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.name}>{settings.nickname}</Text>
        <Field
          value={text}
          onChangeText={setText}
          placeholder={t('今日の勉強はどうだった？（例：英単語100個おわった！明日は長文）', 'How did studying go today? (e.g. Finished 100 words! Reading tomorrow)')}
          multiline
          maxLength={MAX}
          style={styles.input}
        />
        <Text style={[styles.count, text.length > MAX - 20 && { color: colors.danger }]}>
          {text.length} / {MAX}
        </Text>

        {imageUri && (
          <View>
            <Image source={{ uri: imageUri }} style={styles.image} />
            <Pressable onPress={() => setImageUri(null)} style={styles.removeImage} hitSlop={8}>
              <Ionicons name="close" size={18} color="#fff" />
            </Pressable>
          </View>
        )}

        {PHOTO_READY ? (
          <Pressable onPress={choosePhoto} style={styles.photoBtn}>
            <Ionicons name="image-outline" size={20} color={colors.accent} />
            <Text style={styles.photoText}>{imageUri ? t('写真を変える', 'Change photo') : t('写真をのせる', 'Add a photo')}</Text>
          </Pressable>
        ) : (
          <Text style={styles.sub}>{t('写真の投稿は準備中です', 'Photo posts are coming soon')}</Text>
        )}
      </Card>

      <Card title={t('勉強の記録をつける（えらばなくてもOK）', 'Attach a study record (optional)')}>
        {recent.length === 0 && <Text style={styles.sub}>{t('今日・昨日の記録はありません', 'No records from today or yesterday')}</Text>}
        {recent.map((s) => {
          const subject = subjects.find((x) => x.id === s.subjectId);
          const on = s.id === sessionId;
          return (
            <Pressable key={s.id} onPress={() => setSessionId(on ? null : s.id)} style={[styles.sessionRow, on && styles.sessionOn]}>
              <View style={[styles.swatch, { backgroundColor: subject?.color ?? colors.faint }]} />
              <Text style={styles.sessionText} numberOfLines={1}>
                {subject?.name ?? t('その他', 'Other')}　{formatMinutes(s.minutes)}
              </Text>
              <Text style={styles.sub}>{formatClock(new Date(s.at))}</Text>
              <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={on ? colors.accent : colors.faint} />
            </Pressable>
          );
        })}
      </Card>

      <Button label={t('投稿する', 'Post')} icon="paper-plane-outline" onPress={submit} disabled={busy} />
      {busy && <ActivityIndicator style={{ marginTop: 12 }} color={colors.accent} />}
      <Text style={styles.note}>{t('投稿はほかの人に見られます。悪口や個人情報は書かないでください。自分の投稿はあとから消せます。', 'Posts are public. Please don\'t write anything mean or personal. You can delete your posts later.')}</Text>
    </KeyboardAwareScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 },
  centerText: { fontSize: 15, color: colors.sub, textAlign: 'center' },
  name: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 8 },
  input: { minHeight: 110, fontSize: 16, lineHeight: 23 },
  count: { fontSize: 12, color: colors.sub, textAlign: 'right', marginTop: 4 },
  image: { width: '100%', aspectRatio: 4 / 3, borderRadius: 12, marginTop: 10 },
  removeImage: {
    position: 'absolute',
    top: 18,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, alignSelf: 'flex-start' },
  photoText: { fontSize: 14, fontWeight: '700', color: colors.accent },
  sub: { fontSize: 13, color: colors.sub },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  sessionOn: { borderColor: colors.accent, backgroundColor: '#F0F8F3' },
  swatch: { width: 10, height: 10, borderRadius: 5 },
  sessionText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  note: { fontSize: 12, color: colors.sub, marginTop: 14, lineHeight: 18, textAlign: 'center' },
});
