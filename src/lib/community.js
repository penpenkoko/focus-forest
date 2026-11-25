// 「みんなの森」：自分の森を公開して、ほかの人の森を見る。
// サーバーは Supabase を使う（設定のしかたは docs/community-setup.md）。
// ライブラリを増やさないよう、Supabase の API を fetch で直接よんでいる。

import AsyncStorage from '@react-native-async-storage/async-storage';

// ▼ Supabase の「Project URL」と「anon public key」をここに入れる
const SUPABASE_URL = '';
const SUPABASE_ANON_KEY = '';

export const COMMUNITY_READY = SUPABASE_URL !== '' && SUPABASE_ANON_KEY !== '';

const SESSION_KEY = 'community/session';

// ---- ログイン（名前もメールもいらない「匿名ログイン」） ----

let sessionCache = null;

async function saveSession(json) {
  sessionCache = {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
    userId: json.user?.id,
  };
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(sessionCache));
  return sessionCache;
}

async function authRequest(path, body) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.msg || json.error_description || '接続できませんでした');
  return json;
}

// ログイン状態を返す（なければ匿名ユーザーを作る。期限切れなら更新する）
async function getSession() {
  if (!COMMUNITY_READY) throw new Error('みんなの森はまだ準備中です');
  if (!sessionCache) {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (raw) sessionCache = JSON.parse(raw);
  }
  if (!sessionCache) return saveSession(await authRequest('signup', { data: {} }));
  if (Date.now() > sessionCache.expiresAt - 60_000) {
    try {
      return saveSession(await authRequest('token?grant_type=refresh_token', { refresh_token: sessionCache.refreshToken }));
    } catch {
      // 更新できなければ、新しい匿名ユーザーを作り直す
      return saveSession(await authRequest('signup', { data: {} }));
    }
  }
  return sessionCache;
}

export async function myUserId() {
  if (!COMMUNITY_READY) return null;
  try {
    return (await getSession()).userId;
  } catch {
    return null;
  }
}

async function rest(path, { method = 'GET', body, prefer } = {}) {
  const session = await getSession();
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json',
      ...(prefer && { Prefer: prefer }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let msg = '通信に失敗しました';
    try {
      msg = (await res.json()).message || msg;
    } catch {
      // そのまま
    }
    throw new Error(msg);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// ---- ニックネームのチェック ----

const NG_WORDS = ['死ね', 'しね', '殺す', 'ころす', 'バカ', 'ばか', 'アホ', 'クズ', 'きもい', 'キモい', 'fuck', 'shit', 'sex', 'ちんこ', 'まんこ'];

// 使ってはいけない言葉・URL などが入っていれば true
export function hasBadText(text) {
  const lower = text.toLowerCase();
  return NG_WORDS.some((w) => lower.includes(w)) || /https?:|www\.|@|\d{6,}/i.test(text);
}

// 問題があればエラーの文を返す（問題なければ null）
export function checkNickname(name) {
  const n = name.trim();
  if (!n) return 'ニックネームを入れてください';
  if (n.length > 12) return 'ニックネームは12文字までです';
  const lower = n.toLowerCase();
  if (NG_WORDS.some((w) => lower.includes(w))) return 'その言葉は使えません';
  if (/https?:|www\.|@|\d{6,}/i.test(n)) return 'URL・メールアドレス・電話番号は使えません';
  return null;
}

// ---- 森の公開 ----

// 公開する中身（勉強の記録の細かい内容やメモは送らない）
export function buildPublicForest(data, nickname) {
  const totalMinutes = data.sessions.reduce((sum, s) => sum + s.minutes, 0);
  return {
    nickname: nickname.trim(),
    trees: data.forest.map((t) => ({ id: t.id, type: t.type, ...(t.pos && { pos: t.pos }) })),
    tree_count: data.forest.length,
    total_minutes: totalMinutes,
    current: { type: data.tree.type, water: data.tree.water },
    updated_at: new Date().toISOString(),
  };
}

export async function publishForest(data, nickname) {
  const session = await getSession();
  await rest('forests?on_conflict=user_id', {
    method: 'POST',
    body: { user_id: session.userId, ...buildPublicForest(data, nickname) },
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
}

export async function unpublishForest() {
  const session = await getSession();
  await rest(`forests?user_id=eq.${session.userId}`, { method: 'DELETE', prefer: 'return=minimal' });
}

// order: 'recent'（最近更新）| 'trees'（木が多い）| 'minutes'（勉強時間が長い）
export async function listForests(order = 'recent', limit = 50) {
  const col = { recent: 'updated_at', trees: 'tree_count', minutes: 'total_minutes' }[order] ?? 'updated_at';
  return rest(
    `forests?select=user_id,nickname,tree_count,total_minutes,current,updated_at,trees&order=${col}.desc&limit=${limit}`
  );
}

export async function getForest(userId) {
  const rows = await rest(`forests?select=*&user_id=eq.${encodeURIComponent(userId)}&limit=1`);
  return rows?.[0] ?? null;
}

export async function reportForest(userId, reason) {
  await rest('reports', {
    method: 'POST',
    body: { forest_user_id: userId, reason },
    prefer: 'return=minimal',
  });
}

// ---- 勉強タイムライン ----

// 1回分の勉強を公開する（同じ記録をもう一度送ると上書き）
export async function postSession(session, { subjects, materials, nickname, includeMemo }) {
  const me = await getSession();
  const subject = subjects.find((s) => s.id === session.subjectId);
  const material = materials.find((m) => m.id === session.materialId);
  const memo = includeMemo && session.memo && !hasBadText(session.memo) ? session.memo.slice(0, 140) : null;
  await rest('posts?on_conflict=user_id,session_id', {
    method: 'POST',
    body: {
      user_id: me.userId,
      session_id: session.id,
      nickname: nickname.trim(),
      subject: subject?.name ?? 'その他',
      subject_color: subject?.color ?? '#8C918A',
      material: material?.name ?? null,
      minutes: session.minutes,
      memo,
      studied_at: new Date(session.at).toISOString(),
    },
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
}

export async function deletePost(sessionId) {
  const me = await getSession();
  await rest(`posts?user_id=eq.${me.userId}&session_id=eq.${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    prefer: 'return=minimal',
  });
}

// 新しい順。userId を指定するとその人の投稿だけ
export async function listTimeline({ limit = 50, userId } = {}) {
  const filter = userId ? `&user_id=eq.${encodeURIComponent(userId)}` : '';
  return rest(
    `posts?select=id,user_id,nickname,subject,subject_color,material,minutes,memo,studied_at,likes:post_likes(count)${filter}&order=studied_at.desc&limit=${limit}`
  );
}

// 自分が「いいね」した投稿のID一覧
export async function myLikedPostIds() {
  const me = await getSession();
  const rows = await rest(`post_likes?select=post_id&user_id=eq.${me.userId}&limit=500`);
  return (rows ?? []).map((r) => r.post_id);
}

export async function likePost(postId) {
  const me = await getSession();
  await rest('post_likes?on_conflict=post_id,user_id', {
    method: 'POST',
    body: { post_id: postId, user_id: me.userId },
    prefer: 'resolution=ignore-duplicates,return=minimal',
  });
}

export async function unlikePost(postId) {
  const me = await getSession();
  await rest(`post_likes?post_id=eq.${postId}&user_id=eq.${me.userId}`, { method: 'DELETE', prefer: 'return=minimal' });
}

export async function reportPost(postId, userId, reason) {
  await rest('reports', {
    method: 'POST',
    body: { forest_user_id: userId, post_id: postId, reason },
    prefer: 'return=minimal',
  });
}
