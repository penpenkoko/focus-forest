import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Button, Card } from '../../components/ui';
import { Field, KeyboardAwareScroll } from '../../components/KeyboardAware';
import { colors } from '../../lib/theme';
import { formatMinutes } from '../../lib/stats';
import { formatClock } from '../../lib/goals';
import { authErrorText, checkPostText, createPost } from '../../lib/community';

const MAX = 300;

// 投稿を書く画面。ひとこと・今日の勉強の記録・写真（ノートなど）をのせられる
export default function NewPostScreen() {
  const study = useStudy();
  const { settings, subjects, materials } = study;
  const [text, setText] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [busy, setBusy] = useState(false);

  // 今日と昨日の記録から選べる
  const recent = [...study.sessions].sort((a, b) => b.at - a.at).filter((s) => Date.now() - s.at < 2 * 86400000).slice(0, 6);
  const session = recent.find((s) => s.id === sessionId);

  if (!settings.nickname) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerText}>投稿するには、先にニックネームを決めてください</Text>
        <Button label="公開の設定へ" size="small" onPress={() => router.replace('/community?tab=settings')} />
      </View>
    );
  }

  const pick = async (fromCamera) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert('写真を使うには、設定アプリで許可してください');
    const opts = { mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.6 };
    const res = fromCamera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets?.[0]) setImageUri(res.assets[0].uri);
  };

  const choosePhoto = () => {
    Alert.alert('写真をのせる', 'ノートや問題集など。顔や名前・住所が写らないように気をつけてください', [
      { text: 'カメラで撮る', onPress: () => pick(true) },
      { text: 'アルバムから選ぶ', onPress: () => pick(false) },
      { text: 'キャンセル', style: 'cancel' },
    ]);
  };

  const submit = async () => {
    if (!text.trim() && !imageUri && !session) return Alert.alert('ひとこと・記録・写真のどれかを入れてください');
    const err = checkPostText(text, MAX);
    if (err) return Alert.alert(err);
    setBusy(true);
    try {
      await createPost({ text, imageUri, session, subjects, materials, nickname: settings.nickname });
      router.back();
    } catch (e) {
      Alert.alert('投稿できませんでした', authErrorText(e));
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
          placeholder="今日の勉強はどうだった？（例：英単語100個おわった！明日は長文）"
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

        <Pressable onPress={choosePhoto} style={styles.photoBtn}>
          <Ionicons name="image-outline" size={20} color={colors.accent} />
          <Text style={styles.photoText}>{imageUri ? '写真を変える' : '写真をのせる'}</Text>
        </Pressable>
      </Card>

      <Card title="勉強の記録をつける（えらばなくてもOK）">
        {recent.length === 0 && <Text style={styles.sub}>今日・昨日の記録はありません</Text>}
        {recent.map((s) => {
          const subject = subjects.find((x) => x.id === s.subjectId);
          const on = s.id === sessionId;
          return (
            <Pressable key={s.id} onPress={() => setSessionId(on ? null : s.id)} style={[styles.sessionRow, on && styles.sessionOn]}>
              <View style={[styles.swatch, { backgroundColor: subject?.color ?? colors.faint }]} />
              <Text style={styles.sessionText} numberOfLines={1}>
                {subject?.name ?? 'その他'}　{formatMinutes(s.minutes)}
              </Text>
              <Text style={styles.sub}>{formatClock(new Date(s.at))}</Text>
              <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={on ? colors.accent : colors.faint} />
            </Pressable>
          );
        })}
      </Card>

      <Button label="投稿する" icon="paper-plane-outline" onPress={submit} disabled={busy} />
      {busy && <ActivityIndicator style={{ marginTop: 12 }} color={colors.accent} />}
      <Text style={styles.note}>投稿はほかの人に見られます。悪口や個人情報は書かないでください。自分の投稿はあとから消せます。</Text>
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
