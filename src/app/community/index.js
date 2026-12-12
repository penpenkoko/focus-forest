import { useEffect, useState } from 'react';
import { t } from '../../lib/i18n';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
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
  return <CommunityBody />;
}

// 「みんな」タブ（(tabs)/everyone.js）からも同じ中身を使う。header はタブ用の大きな見出し
export function CommunityBody({ header }) {
  const { tab } = useLocalSearchParams();
  // 見るだけならニックネームはいらないので、最初はいつもタイムライン（みんなの投稿）を開く
  const [section, setSection] = useState(tab || 'timeline');

  if (!COMMUNITY_READY) {
    return (
      <View style={styles.center}>
        <Ionicons name="people-outline" size={48} color={colors.faint} />
        <Text style={styles.centerTitle}>{t('みんなの森は準備中です', 'Community forests are coming soon')}</Text>
        <Text style={styles.centerText}>{t('サーバーの設定が終わると、ほかの人の森や勉強のタイムラインが見られるようになります。', 'Once the server is set up, you\'ll be able to see other people\'s forests and study timeline.')}</Text>
      </View>
    );
  }

  return (
    <KeyboardAwareScroll contentContainerStyle={[styles.content, header && { paddingTop: 0 }]}>
      {header}
      <Segment
        value={section}
        onChange={setSection}
        options={[
          ['timeline', t('タイムライン', 'Timeline')],
          ['forests', t('みんなの森', 'Forests')],
          ['settings', t('公開の設定', 'Sharing')],
        ]}
      />
      {section === 'timeline' && <Timeline />}
      {section === 'forests' && <Forests />}
      {section === 'settings' && <ShareSettings />}
    </KeyboardAwareScroll>
  );
}

// ---- タイムライン ----

const PAGE = 60;

function Timeline() {
  const { settings } = useStudy();
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // 'all' | 'mine'
  const [max, setMax] = useState(PAGE); // 読みこむ数（「もっと見る」で増やす）
  const [attempt, setAttempt] = useState(0); // 「もう一度」を押した回数
  const { liked, toggleLike, more, me } = usePostActions(setPosts);
  const blocked = settings.blockedForests ?? [];

  // 新しい投稿はリアルタイムで流れてくる
  // 「自分の投稿」は、自分の投稿だけをサーバーから読む（ほかの人の投稿が多くても出てくるように）
  const mineId = filter === 'mine' ? me : null;
  useEffect(() => {
    if (filter === 'mine' && !mineId) return;
    return listenTimeline(
      (rows) => {
        setError(null);
        setPosts(rows);
      },
      (e) => setError(e.message),
      max,
      mineId
    );
  }, [max, filter, mineId, attempt]);

  if (error) {
    return (
      <ErrorBox
        text={error}
        onRetry={() => {
          setError(null);
          setAttempt((a) => a + 1);
        }}
      />
    );
  }
  if (!posts) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />;
  const hidden = settings.hiddenPosts ?? [];
  const shown = posts.filter((p) => !blocked.includes(p.user_id) && !hidden.includes(p.id) && (filter === 'all' || p.user_id === me));

  return (
    <View>
      <Pressable
        onPress={() => router.push('/community/new')}
        style={({ pressed }) => [styles.compose, pressed && { opacity: 0.85 }]}
      >
        <Ionicons name="create-outline" size={20} color="#fff" />
        <Text style={styles.composeText}>{t('投稿する', 'Post')}</Text>
      </Pressable>

      <View style={styles.filterRow}>
        {[
          ['all', t('みんな', 'Everyone')],
          ['mine', t('自分の投稿', 'My post')],
        ].map(([k, label]) => (
          <Pressable
            key={k}
            onPress={() => {
              if (k === filter) return;
              setPosts(null);
              setMax(PAGE);
              setFilter(k);
            }}
            style={[styles.filter, filter === k && styles.filterOn]}
          >
            <Text style={[styles.filterText, filter === k && styles.filterTextOn]}>{label}</Text>
          </Pressable>
        ))}
        <View style={{ flex: 1 }} />
        <View style={styles.live}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>{t('リアルタイム', 'Live')}</Text>
        </View>
      </View>

      {shown.length === 0 && (
        <Text style={styles.empty}>{filter === 'mine' ? t('まだ投稿していません', "You haven't posted yet") : t('まだ投稿がありません。最初の投稿をしてみよう', 'No posts yet. Be the first!')}</Text>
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
      {posts.length >= max && (
        <Pressable onPress={() => setMax((m) => m + PAGE)} style={({ pressed }) => [styles.moreBtn, pressed && { opacity: 0.6 }]}>
          <Text style={styles.moreText}>{t('もっと見る', 'Show more')}</Text>
        </Pressable>
      )}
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

  const [attempt, setAttempt] = useState(0); // 「もう一度」を押した回数

  useEffect(() => {
    let alive = true;
    listForests(order).then(
      (list) => {
        if (!alive) return;
        setRows(list ?? []);
        setError(null);
      },
      (e) => alive && setError(e.message)
    );
    return () => {
      alive = false;
    };
  }, [order, attempt]);

  // 並び順を変えたとき・やり直すときは、いったん読みこみ中にもどす
  const reset = () => {
    setError(null);
    setRows(null);
  };

  return (
    <View>
      <Segment
        value={order}
        onChange={(o) => {
          if (o === order) return;
          reset();
          setOrder(o);
        }}
        style={{ marginBottom: 12 }}
        options={[
          ['recent', t('新着', 'New')],
          ['trees', t('花の数', 'Plants')],
          ['minutes', t('勉強時間', 'Study time')],
        ]}
      />
      {error && (
        <ErrorBox
          text={error}
          onRetry={() => {
            reset();
            setAttempt((a) => a + 1);
          }}
        />
      )}
      {!error && !rows && <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />}
      {rows && rows.filter((r) => !blocked.includes(r.user_id)).length === 0 && (
        <Text style={styles.empty}>{t('まだ公開されている森がありません', 'No shared forests yet')}</Text>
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
                {(r.trees ?? []).slice(-12).map((t) => getTreeType(t.type).emoji).join('') || t('🌱 まだ育て中', '🌱 Still growing')}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.forestStat}>
                <Text style={styles.forestNum}>{r.tree_count}</Text> {t('本', '')}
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

  // 名前を出したり公開したりする前に、ルール（利用規約）に同意してもらう
  const needAgree = () => {
    if (settings.agreedTermsAt) return false;
    router.push('/legal/terms?agree=1');
    return true;
  };

  const saveName = () => {
    if (needAgree()) return;
    const err = checkNickname(name);
    if (err) return Alert.alert(err);
    updateSettings({ nickname: name.trim() });
    Alert.alert(t('ニックネームを保存しました', 'Nickname saved'));
  };

  const toggleForest = async (on) => {
    if (on && needAgree()) return;
    if (on && !settings.nickname) return Alert.alert(t('先にニックネームを決めてください', 'Set a nickname first'));
    updateSettings({ shareForest: on });
    setBusy(true);
    try {
      if (on) await publishForest(study, settings.nickname);
      else await unpublishForest();
    } catch (e) {
      Alert.alert(t('うまく送れませんでした', 'Could not send'), e.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleStudy = (on) => {
    if (on && needAgree()) return;
    if (on && !settings.nickname) return Alert.alert(t('先にニックネームを決めてください', 'Set a nickname first'));
    updateSettings({ shareStudy: on });
  };

  return (
    <View>
      {!settings.accountEmail && (
        <Pressable onPress={() => router.push('/account')} style={styles.loginHint}>
          <Ionicons name="person-circle-outline" size={20} color={colors.accent} />
          <Text style={styles.loginHintText}>{t('ログインしなくても公開できます。ログインすると機種変更しても引きつげます', 'You can share without signing in. Sign in to keep it on a new phone.')}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.faint} />
        </Pressable>
      )}
      <Card title={t('ニックネーム', 'Nickname')}>
        <Text style={styles.hintText}>{t('ほかの人に表示される名前です（12文字まで）。本名は使わないでください。', 'The name others see (up to 12 characters). Please don\'t use your real name.')}</Text>
        <View style={styles.nameRow}>
          <Field value={name} onChangeText={setName} placeholder={t('例：もくもく受験生', 'e.g. quiet studier')} style={{ flex: 1 }} maxLength={12} />
          <Button label={t('保存', 'Save')} size="small" onPress={saveName} disabled={!name.trim() || name.trim() === settings.nickname} />
        </View>
      </Card>

      <Card title={t('公開するもの', 'What to share')}>
        <Row
          label={t('自分の森を公開', 'Share my forest')}
          sub={t('育てた花・合計の勉強時間', 'Your plants and total study time')}
          right={<Switch value={settings.shareForest} onValueChange={toggleForest} disabled={busy} />}
        />
        <Row
          label={t('勉強の記録を公開', 'Share study records')}
          sub={t('科目・時間・教材がタイムラインに流れます', 'Subject, time and material appear on the timeline')}
          right={<Switch value={settings.shareStudy} onValueChange={toggleStudy} />}
        />
        <Row
          label={t('メモものせる', 'Include memos')}
          sub={t('記録に書いたメモ（140文字まで）', 'Memos you wrote (up to 140 characters)')}
          right={
            <Switch value={settings.shareMemo} onValueChange={(v) => updateSettings({ shareMemo: v })} disabled={!settings.shareStudy} />
          }
          last
        />
        <Text style={styles.hintText}>
          {t('公開されるのはニックネームと上の内容だけです。いつでもオフにできます（森はオフにするとすぐに消えます）。', 'Only your nickname and the items above are shared. You can turn them off anytime (your forest disappears right away).')}
        </Text>
      </Card>

      <Card>
        <Row
          label={t('みんなのルール（利用規約）', 'Community rules (Terms of Use)')}
          sub={settings.agreedTermsAt ? t('同意ずみ', 'Agreed') : t('投稿や公開の前に同意が必要です', 'Agreement is required before posting or sharing')}
          onPress={() => router.push('/legal/terms?agree=1')}
          right={<Ionicons name="chevron-forward" size={18} color={colors.faint} />}
          last
        />
      </Card>

      {(settings.blockedForests ?? []).length > 0 && (
        <Card title={t('表示しない人', 'Hidden people')}>
          <Row
            label={t(`${settings.blockedForests.length}人を表示していません`, `${settings.blockedForests.length} hidden`)}
            sub={t('タップすると、すべて表示に戻します', 'Tap to show everyone again')}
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
  moreBtn: { alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 24, marginTop: 4, marginBottom: 12 },
  moreText: { color: colors.accent, fontSize: 15, fontWeight: '700' },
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
