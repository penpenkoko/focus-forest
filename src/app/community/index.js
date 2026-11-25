import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { ErrorBox, PostItem, usePostActions } from '../../components/CommunityParts';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Button, Card, Row, Segment } from '../../components/ui';
import { Field, KeyboardAwareScroll } from '../../components/KeyboardAware';
import { colors, fonts } from '../../lib/theme';
import { formatHoursShort } from '../../lib/stats';
import { getTreeType } from '../../lib/treeStages';
import {
  checkNickname,
  COMMUNITY_READY,
  listenTimeline,
  listForests,
  publishForest,
  unpublishForest,
} from '../../lib/community';

export default function CommunityScreen() {
  const study = useStudy();
  const { tab } = useLocalSearchParams();
  const [section, setSection] = useState(tab || (study.settings.nickname ? 'timeline' : 'settings'));

  if (!COMMUNITY_READY) {
    return (
      <View style={styles.center}>
        <Ionicons name="people-outline" size={48} color={colors.faint} />
        <Text style={styles.centerTitle}>みんなの森は準備中です</Text>
        <Text style={styles.centerText}>サーバーの設定が終わると、ほかの人の森や勉強のタイムラインが見られるようになります。</Text>
      </View>
    );
  }

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <Segment
        value={section}
        onChange={setSection}
        options={[
          ['timeline', 'タイムライン'],
          ['forests', 'みんなの森'],
          ['settings', '公開の設定'],
        ]}
      />
      {section === 'timeline' && <Timeline />}
      {section === 'forests' && <Forests />}
      {section === 'settings' && <ShareSettings />}
    </KeyboardAwareScroll>
  );
}

// ---- タイムライン ----

function Timeline() {
  const { settings } = useStudy();
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // 'all' | 'mine'
  const { liked, toggleLike, more, me } = usePostActions(setPosts);
  const blocked = settings.blockedForests ?? [];

  // 新しい投稿はリアルタイムで流れてくる
  useEffect(() => {
    return listenTimeline(
      (rows) => {
        setError(null);
        setPosts(rows);
      },
      (e) => setError(e.message)
    );
  }, []);

  if (error) return <ErrorBox text={error} />;
  if (!posts) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />;
  const shown = posts.filter((p) => !blocked.includes(p.user_id) && (filter === 'all' || p.user_id === me));

  return (
    <View>
      <Pressable
        onPress={() => router.push('/community/new')}
        style={({ pressed }) => [styles.compose, pressed && { opacity: 0.85 }]}
      >
        <Ionicons name="create-outline" size={20} color="#fff" />
        <Text style={styles.composeText}>投稿する</Text>
      </Pressable>

      <View style={styles.filterRow}>
        {[
          ['all', 'みんな'],
          ['mine', '自分の投稿'],
        ].map(([k, label]) => (
          <Pressable key={k} onPress={() => setFilter(k)} style={[styles.filter, filter === k && styles.filterOn]}>
            <Text style={[styles.filterText, filter === k && styles.filterTextOn]}>{label}</Text>
          </Pressable>
        ))}
        <View style={{ flex: 1 }} />
        <View style={styles.live}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>リアルタイム</Text>
        </View>
      </View>

      {!settings.shareStudy && filter === 'all' && (
        <Text style={styles.note}>勉強を記録したときに自動で流すには「公開の設定」で「勉強の記録を公開」をオンにしてください</Text>
      )}
      {shown.length === 0 && (
        <Text style={styles.empty}>{filter === 'mine' ? 'まだ投稿していません' : 'まだ投稿がありません。最初の投稿をしてみよう'}</Text>
      )}
      {shown.map((p) => (
        <PostItem
          key={p.id}
          post={p}
          liked={liked.includes(p.id)}
          onToggleLike={() => toggleLike(p)}
          onMore={() => more(p)}
          onOpen={() => router.push(`/community/post/${p.id}`)}
        />
      ))}
    </View>
  );
}

// ---- みんなの森 ----

function Forests() {
  const { settings } = useStudy();
  const [order, setOrder] = useState('recent');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const blocked = settings.blockedForests ?? [];

  const load = useCallback(async () => {
    try {
      setError(null);
      setRows(null);
      setRows((await listForests(order)) ?? []);
    } catch (e) {
      setError(e.message);
    }
  }, [order]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <View>
      <Segment
        value={order}
        onChange={setOrder}
        style={{ marginBottom: 12 }}
        options={[
          ['recent', '新着'],
          ['trees', '木の数'],
          ['minutes', '勉強時間'],
        ]}
      />
      {error && <ErrorBox text={error} onRetry={load} />}
      {!error && !rows && <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />}
      {rows && rows.filter((r) => !blocked.includes(r.user_id)).length === 0 && (
        <Text style={styles.empty}>まだ公開されている森がありません</Text>
      )}
      {rows
        ?.filter((r) => !blocked.includes(r.user_id))
        .map((r, i) => (
          <Pressable
            key={r.user_id}
            onPress={() => router.push(`/community/${r.user_id}`)}
            style={({ pressed }) => [styles.forestRow, pressed && { opacity: 0.7 }]}
          >
            {order !== 'recent' && <Text style={styles.rank}>{i + 1}</Text>}
            <View style={{ flex: 1 }}>
              <Text style={styles.forestName} numberOfLines={1}>
                {r.nickname}
              </Text>
              <Text style={styles.forestTrees} numberOfLines={1}>
                {(r.trees ?? []).slice(-12).map((t) => getTreeType(t.type).emoji).join('') || '🌱 まだ育て中'}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.forestStat}>
                <Text style={styles.forestNum}>{r.tree_count}</Text> 本
              </Text>
              <Text style={styles.forestSub}>{formatHoursShort(r.total_minutes)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.faint} />
          </Pressable>
        ))}
    </View>
  );
}

// ---- 公開の設定 ----

function ShareSettings() {
  const study = useStudy();
  const { settings, updateSettings } = study;
  const [name, setName] = useState(settings.nickname);
  const [busy, setBusy] = useState(false);

  const saveName = () => {
    const err = checkNickname(name);
    if (err) return Alert.alert(err);
    updateSettings({ nickname: name.trim() });
    Alert.alert('ニックネームを保存しました');
  };

  const toggleForest = async (on) => {
    if (on && !settings.nickname) return Alert.alert('先にニックネームを決めてください');
    updateSettings({ shareForest: on });
    setBusy(true);
    try {
      if (on) await publishForest(study, settings.nickname);
      else await unpublishForest();
    } catch (e) {
      Alert.alert('うまく送れませんでした', e.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleStudy = (on) => {
    if (on && !settings.nickname) return Alert.alert('先にニックネームを決めてください');
    updateSettings({ shareStudy: on });
  };

  return (
    <View>
      {!settings.accountEmail && (
        <Pressable onPress={() => router.push('/account')} style={styles.loginHint}>
          <Ionicons name="person-circle-outline" size={20} color={colors.accent} />
          <Text style={styles.loginHintText}>ログインしなくても公開できます。ログインすると機種変更しても引きつげます</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.faint} />
        </Pressable>
      )}
      <Card title="ニックネーム">
        <Text style={styles.hintText}>ほかの人に表示される名前です（12文字まで）。本名は使わないでください。</Text>
        <View style={styles.nameRow}>
          <Field value={name} onChangeText={setName} placeholder="例：もくもく受験生" style={{ flex: 1 }} maxLength={12} />
          <Button label="保存" size="small" onPress={saveName} disabled={!name.trim() || name.trim() === settings.nickname} />
        </View>
      </Card>

      <Card title="公開するもの">
        <Row
          label="自分の森を公開"
          sub="育てた木・合計の勉強時間"
          right={<Switch value={settings.shareForest} onValueChange={toggleForest} disabled={busy} />}
        />
        <Row
          label="勉強の記録を公開"
          sub="科目・時間・教材がタイムラインに流れます"
          right={<Switch value={settings.shareStudy} onValueChange={toggleStudy} />}
        />
        <Row
          label="メモものせる"
          sub="記録に書いたメモ（140文字まで）"
          right={
            <Switch value={settings.shareMemo} onValueChange={(v) => updateSettings({ shareMemo: v })} disabled={!settings.shareStudy} />
          }
          last
        />
        <Text style={styles.hintText}>
          公開されるのはニックネームと上の内容だけです。いつでもオフにできます（森はオフにするとすぐに消えます）。
        </Text>
      </Card>

      {(settings.blockedForests ?? []).length > 0 && (
        <Card title="表示しない人">
          <Row
            label={`${settings.blockedForests.length}人を表示していません`}
            sub="タップすると、すべて表示に戻します"
            onPress={study.unblockAllForests}
            last
          />
        </Card>
      )}
    </View>
  );
}

// ---- 共通の小さな部品 ----


const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  centerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  centerText: { fontSize: 14, color: colors.sub, textAlign: 'center', lineHeight: 21 },
  note: { fontSize: 13, color: colors.sub, marginBottom: 12, lineHeight: 19 },
  empty: { fontSize: 14, color: colors.sub, textAlign: 'center', marginTop: 30 },
  post: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  postHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  postName: { fontSize: 15, fontWeight: '700', color: colors.text },
  postTime: { fontSize: 12, color: colors.sub },
  postBody: { flexDirection: 'row', gap: 10 },
  postBar: { width: 4, borderRadius: 2 },
  postSubject: { fontSize: 16, fontWeight: '700', color: colors.text },
  postMinutes: { fontSize: 15, fontWeight: '600', color: colors.accent },
  postMaterial: { fontSize: 13, color: colors.sub, marginTop: 2 },
  postMemo: { fontSize: 14, color: colors.text, marginTop: 6, lineHeight: 20 },
  like: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, alignSelf: 'flex-start' },
  likeText: { fontSize: 13, color: colors.sub, fontWeight: '600' },
  forestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  rank: { fontFamily: fonts.number, fontSize: 18, color: colors.sub, width: 24, textAlign: 'center' },
  forestName: { fontSize: 16, fontWeight: '700', color: colors.text },
  forestTrees: { fontSize: 16, marginTop: 4 },
  forestStat: { fontSize: 13, color: colors.sub, fontWeight: '600' },
  forestNum: { fontFamily: fonts.number, fontSize: 20, color: colors.accent },
  forestSub: { fontSize: 12, color: colors.sub },
  loginHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E8F5EE',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  loginHintText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 19 },
  hintText: { fontSize: 13, color: colors.sub, lineHeight: 19, marginTop: 8 },
  nameRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 10 },
  errorBox: { alignItems: 'center', gap: 12, marginTop: 30 },
  errorText: { fontSize: 14, color: colors.sub, textAlign: 'center' },
  compose: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 13,
    marginBottom: 12,
  },
  composeText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  filter: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  filterOn: { backgroundColor: colors.text, borderColor: colors.text },
  filterText: { fontSize: 13, fontWeight: '600', color: colors.sub },
  filterTextOn: { color: '#fff' },
  live: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#E5566F' },
  liveText: { fontSize: 12, color: colors.sub, fontWeight: '600' },
  refresh: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', marginBottom: 12, padding: 6 },
  refreshText: { fontSize: 13, color: colors.sub, fontWeight: '600' },
});
