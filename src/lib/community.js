// 「みんな」の機能（みんなの森・タイムライン・投稿・コメント・いいね・ログイン・バックアップ）。
// サーバーは Firebase（Google Cloud）を使う：
//   Authentication … ログイン（ゲスト＝匿名 / メールアドレスとパスワード）
//   Firestore      … 森・投稿・コメント・いいね・通報・バックアップ
//   Storage        … 投稿の写真
// 設定のしかたは docs/firebase-setup.md

import {
  deleteUser,
  EmailAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { fb, FIREBASE_READY, STORAGE_READY } from './firebase';

// 写真つきの投稿ができるか（写真の保存先を用意するまではオフ）
export const PHOTO_READY = STORAGE_READY;

export const COMMUNITY_READY = FIREBASE_READY;

// ---- ログイン ----
// ログインしていない人も、裏で「匿名ユーザー（ゲスト）」になって、みんなの機能を使える。
// メールアドレスとパスワードを登録すると、同じゲストのまま本登録になる（記録・投稿はそのまま）。

let authReady = null;

// Firebase がログイン状態を読みこむのを待つ
function waitForAuth() {
  const { auth } = fb();
  if (!authReady) {
    authReady = new Promise((resolve) => {
      const unsub = onAuthStateChanged(auth, (user) => {
        unsub();
        resolve(user);
      });
    });
  }
  return authReady;
}

// いまのユーザー（いなければゲストとして入る）
async function currentUser() {
  const { auth } = fb();
  await withTimeout(waitForAuth());
  if (auth.currentUser) return auth.currentUser;
  const cred = await withTimeout(signInAnonymously(auth));
  return cred.user;
}

// 通信が返ってこないときは、15秒でエラーにする（ずっと読みこみ中にならないように）
function withTimeout(promise, ms = 15000) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('サーバーにつながりませんでした')), ms)),
  ]);
}

export async function myUserId() {
  if (!COMMUNITY_READY) return null;
  try {
    return (await currentUser()).uid;
  } catch {
    return null;
  }
}

// { loggedIn, email }（サーバー未設定なら null）
export async function getAccount() {
  if (!COMMUNITY_READY) return null;
  await waitForAuth();
  const user = fb().auth.currentUser;
  return { loggedIn: !!user && !user.isAnonymous, email: user?.email ?? null };
}

// エラーをわかりやすい日本語にする
export function authErrorText(e) {
  const code = e?.code ?? '';
  const map = {
    'auth/invalid-email': 'メールアドレスの形がちがいます',
    'auth/email-already-in-use': 'このメールアドレスはもう登録されています。「ログイン」からどうぞ',
    'auth/credential-already-in-use': 'このメールアドレスはもう登録されています。「ログイン」からどうぞ',
    'auth/weak-password': 'パスワードは6文字以上にしてください',
    'auth/invalid-credential': 'メールアドレスかパスワードがちがいます',
    'auth/wrong-password': 'メールアドレスかパスワードがちがいます',
    'auth/user-not-found': 'このメールアドレスは登録されていません',
    'auth/too-many-requests': '何回も失敗したので、少し時間をおいてください',
    'auth/network-request-failed': 'インターネットにつながっていません',
    'auth/operation-not-allowed': 'サーバーでこのログイン方法がオフになっています',
    'auth/admin-restricted-operation': 'サーバーで「匿名ログイン」がオフになっています',
    'auth/missing-password': 'パスワードを入れてください',
    'auth/requires-recent-login': 'もう一度ログインしてから、やり直してください',
  };
  const more = {
    'permission-denied': 'サーバーに断られました（ニックネームは12文字まで・文は300文字までです）',
    unavailable: 'サーバーにつながりませんでした。電波のよいところでもう一度ためしてください',
    'storage/unauthorized': '写真を保存できませんでした',
    'storage/unknown': '写真を保存できませんでした（写真の保存先がまだ準備中です）',
    'storage/retry-limit-exceeded': '写真を保存できませんでした。もう一度ためしてください',
  };
  if (map[code] ?? more[code]) return map[code] ?? more[code];
  // 知らないエラーは、原因がわかるようにコードもつけて出す
  const detail = e?.message ?? 'うまくいきませんでした';
  return code && !detail.includes(code) ? `${detail}（${code}）` : detail;
}

// 新しく登録する（いまのゲストをそのまま本登録にする）
export async function createAccount(email, password) {
  const user = await currentUser();
  const cred = EmailAuthProvider.credential(email.trim(), password);
  if (user.isAnonymous) {
    const res = await linkWithCredential(user, cred);
    return { email: res.user.email, uid: res.user.uid, linked: true };
  }
  throw new Error('すでにログインしています');
}

// 登録ずみのアカウントでログインする（別の端末で使うとき）
export async function signIn(email, password) {
  const { auth } = fb();
  await waitForAuth();
  const guest = auth.currentUser?.isAnonymous ? auth.currentUser : null;
  const res = await signInWithEmailAndPassword(auth, email.trim(), password);
  // ゲストのときに公開していた森は消しておく（ログイン後にあらためて公開される）
  if (guest && guest.uid !== res.user.uid) {
    deleteDoc(doc(fb().db, 'forests', guest.uid)).catch(() => {});
  }
  return { email: res.user.email, uid: res.user.uid };
}

export async function resetPassword(email) {
  await sendPasswordResetEmail(fb().auth, email.trim());
}

export async function logout() {
  await signOut(fb().auth);
}

// ---- アカウントと公開したデータの削除 ----
// サーバーにある自分のデータ（いいね・コメント・投稿と写真・公開した森・バックアップ）をすべて消し、
// 最後にアカウント（ゲストのIDもふくむ）も消す。登録している人は、本人確認のためにパスワードがいる。
export async function deleteMyCommunityData(password) {
  const { auth, db, storage } = fb();
  await withTimeout(waitForAuth());
  const user = auth.currentUser;
  if (!user) return;
  if (!user.isAnonymous) {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password ?? ''));
  }
  const uid = user.uid;

  // いいね（相手の投稿のいいね数も1つ減らす）
  const likes = await getDocs(query(collection(db, 'users', uid, 'likes'), limit(500)));
  for (const l of likes.docs) {
    await unlikePost(l.id).catch(() => deleteDoc(l.ref).catch(() => {}));
  }

  // ほかの人の投稿に書いたコメントもふくめて、自分のコメントをすべて消す
  const comments = await getDocs(query(collectionGroup(db, 'comments'), where('uid', '==', uid), limit(500)));
  for (const c of comments.docs) {
    const batch = writeBatch(db);
    batch.delete(c.ref);
    batch.update(c.ref.parent.parent, { commentCount: increment(-1) });
    await batch.commit().catch(() => deleteDoc(c.ref));
  }

  // 投稿と写真
  const posts = await getDocs(query(collection(db, 'posts'), where('uid', '==', uid), limit(500)));
  for (const p of posts.docs) {
    if (p.data().imageUrl) await deleteObject(ref(storage, `posts/${uid}/${p.id}.jpg`)).catch(() => {});
    await deleteDoc(p.ref);
  }

  await deleteDoc(doc(db, 'forests', uid));
  await deleteDoc(doc(db, 'users', uid));
  await deleteUser(user);
  authReady = null;
}

// ---- 記録のバックアップ（本登録した人だけ） ----

export async function uploadUserData(data) {
  const user = await currentUser();
  if (user.isAnonymous) return;
  await setDoc(doc(fb().db, 'users', user.uid), { json: JSON.stringify(data), updatedAt: serverTimestamp() });
}

// サーバーにあるバックアップ { data, updated_at }（なければ null）
export async function downloadUserData() {
  const user = await currentUser();
  if (user.isAnonymous) return null;
  const snap = await getDoc(doc(fb().db, 'users', user.uid));
  if (!snap.exists()) return null;
  const v = snap.data();
  return { data: JSON.parse(v.json), updated_at: v.updatedAt?.toDate?.().toISOString() ?? null };
}

// ---- 言葉のチェック ----

const NG_WORDS = ['死ね', 'しね', '殺す', 'ころす', 'バカ', 'ばか', 'アホ', 'クズ', 'きもい', 'キモい', 'fuck', 'shit', 'sex', 'ちんこ', 'まんこ'];

// 使ってはいけない言葉・URL などが入っていれば true
export function hasBadText(text) {
  const lower = String(text).toLowerCase();
  return NG_WORDS.some((w) => lower.includes(w)) || /https?:|www\.|@|\d{6,}/i.test(text);
}

// ニックネームに問題があればエラーの文を返す（問題なければ null）
export function checkNickname(name) {
  const n = name.trim();
  if (!n) return 'ニックネームを入れてください';
  if (n.length > 12) return 'ニックネームは12文字までです';
  if (hasBadText(n)) return 'その言葉は使えません（URL・メールアドレス・電話番号も使えません）';
  return null;
}

// 投稿・コメントの文のチェック
export function checkPostText(text, max = 300) {
  const t = text.trim();
  if (t.length > max) return `${max}文字までです`;
  if (hasBadText(t)) return '使えない言葉・URL・メールアドレス・電話番号が入っています';
  return null;
}

// ---- 形をそろえる（画面で使う形にする） ----

function toIso(ts) {
  return ts?.toDate ? ts.toDate().toISOString() : new Date().toISOString();
}

function toPost(snap) {
  const p = snap.data();
  return {
    id: snap.id,
    user_id: p.uid,
    nickname: p.nickname,
    kind: p.kind ?? 'study',
    subject: p.subject ?? null,
    subject_color: p.subjectColor ?? '#8C918A',
    material: p.material ?? null,
    minutes: p.minutes ?? null,
    memo: p.text ?? null,
    image_url: p.imageUrl ?? null,
    studied_at: toIso(p.createdAt),
    likes: [{ count: p.likeCount ?? 0 }],
    comment_count: p.commentCount ?? 0,
  };
}

function toForest(snap) {
  const f = snap.data();
  return {
    user_id: snap.id,
    nickname: f.nickname,
    trees: f.trees ?? [],
    tree_count: f.treeCount ?? 0,
    total_minutes: f.totalMinutes ?? 0,
    current: f.current ?? null,
    updated_at: toIso(f.updatedAt),
  };
}

// ---- 森の公開 ----

export function buildPublicForest(data, nickname) {
  const totalMinutes = data.sessions.reduce((sum, s) => sum + s.minutes, 0);
  return {
    nickname: nickname.trim(),
    trees: data.forest.map((t) => ({ id: t.id, type: t.type, ...(t.color && { color: t.color }), ...(t.pos && { pos: t.pos }) })),
    treeCount: data.forest.length,
    totalMinutes,
    current: { type: data.tree.type, water: data.tree.water },
    updatedAt: serverTimestamp(),
  };
}

export async function publishForest(data, nickname) {
  const user = await currentUser();
  await setDoc(doc(fb().db, 'forests', user.uid), { uid: user.uid, ...buildPublicForest(data, nickname) });
}

export async function unpublishForest() {
  const user = await currentUser();
  await deleteDoc(doc(fb().db, 'forests', user.uid));
}

// order: 'recent'（最近更新）| 'trees'（木が多い）| 'minutes'（勉強時間が長い）
export async function listForests(order = 'recent', max = 50) {
  await currentUser();
  const col = { recent: 'updatedAt', trees: 'treeCount', minutes: 'totalMinutes' }[order] ?? 'updatedAt';
  const snap = await getDocs(query(collection(fb().db, 'forests'), orderBy(col, 'desc'), limit(max)));
  return snap.docs.map(toForest);
}

export async function getForest(userId) {
  await currentUser();
  const snap = await getDoc(doc(fb().db, 'forests', userId));
  return snap.exists() ? toForest(snap) : null;
}

// ---- 投稿 ----

// 勉強の記録から自動で投稿する（同じ記録は上書き）
export async function postSession(session, { subjects, materials, nickname, includeMemo }) {
  const user = await currentUser();
  const subject = subjects.find((s) => s.id === session.subjectId);
  const material = materials.find((m) => m.id === session.materialId);
  const text = includeMemo && session.memo && !hasBadText(session.memo) ? session.memo.slice(0, 140) : null;
  await setDoc(
    doc(fb().db, 'posts', `${user.uid}_${session.id}`),
    {
      uid: user.uid,
      kind: 'study',
      sessionId: session.id,
      nickname: nickname.trim(),
      subject: subject?.name ?? 'その他',
      subjectColor: subject?.color ?? '#8C918A',
      material: material?.name ?? null,
      minutes: session.minutes,
      text,
      createdAt: Timestamp.fromMillis(session.at),
    },
    { merge: true }
  );
}

export async function deletePost(sessionId) {
  const user = await currentUser();
  await deleteDoc(doc(fb().db, 'posts', `${user.uid}_${sessionId}`));
}

// 写真を Storage に上げて、表示用のURLを返す
async function uploadImage(uid, postId, uri) {
  // React Native では fetch().blob() が不安定なので、XMLHttpRequest で読みこむ
  const blob = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => resolve(xhr.response);
    xhr.onerror = () => reject(new Error('写真を読みこめませんでした'));
    xhr.responseType = 'blob';
    xhr.open('GET', uri, true);
    xhr.send(null);
  });
  const r = ref(fb().storage, `posts/${uid}/${postId}.jpg`);
  await uploadBytes(r, blob, { contentType: 'image/jpeg' });
  blob.close?.();
  return getDownloadURL(r);
}

// 自分で書いて投稿する。session をつけると、その勉強の記録（科目・時間）がつく
export async function createPost({ text, imageUri, session, subjects = [], materials = [], nickname }) {
  const user = await currentUser();
  const postRef = doc(collection(fb().db, 'posts'));
  const subject = session && subjects.find((s) => s.id === session.subjectId);
  const material = session && materials.find((m) => m.id === session.materialId);
  const imageUrl = imageUri && STORAGE_READY ? await uploadImage(user.uid, postRef.id, imageUri) : null;
  await setDoc(postRef, {
    uid: user.uid,
    kind: 'text',
    nickname: nickname.trim(),
    text: text.trim() || null,
    imageUrl,
    subject: subject?.name ?? null,
    subjectColor: subject?.color ?? '#8C918A',
    material: material?.name ?? null,
    minutes: session?.minutes ?? null,
    sessionId: session?.id ?? null,
    likeCount: 0,
    commentCount: 0,
    createdAt: serverTimestamp(),
  });
  return postRef.id;
}

// 自分の投稿を消す（写真もいっしょに消す）
export async function deleteMyPost(post) {
  await deleteDoc(doc(fb().db, 'posts', post.id));
  if (post.image_url) {
    deleteObject(ref(fb().storage, `posts/${post.user_id}/${post.id}.jpg`)).catch(() => {});
  }
}

export async function getPost(postId) {
  await currentUser();
  const snap = await getDoc(doc(fb().db, 'posts', postId));
  return snap.exists() ? toPost(snap) : null;
}

// 新しい順。userId を指定するとその人の投稿だけ
export async function listTimeline({ limit: max = 50, userId } = {}) {
  await currentUser();
  const col = collection(fb().db, 'posts');
  if (userId) {
    // 並べかえは端末側でする（サーバー側の追加設定がいらないように）
    const snap = await getDocs(query(col, where('uid', '==', userId), limit(100)));
    return snap.docs
      .map(toPost)
      .sort((a, b) => b.studied_at.localeCompare(a.studied_at))
      .slice(0, max);
  }
  const snap = await getDocs(query(col, orderBy('createdAt', 'desc'), limit(max)));
  return snap.docs.map(toPost);
}

// タイムラインをリアルタイムで受けとる。やめるときは返り値の関数をよぶ
export function listenTimeline(onChange, onError, max = 60) {
  let unsub = () => {};
  let stopped = false;
  currentUser()
    .then(() => {
      if (stopped) return;
      unsub = onSnapshot(
        query(collection(fb().db, 'posts'), orderBy('createdAt', 'desc'), limit(max)),
        (snap) => onChange(snap.docs.map(toPost)),
        (e) => onError?.(e)
      );
    })
    .catch((e) => onError?.(e));
  return () => {
    stopped = true;
    unsub();
  };
}

// ---- いいね ----

export async function myLikedPostIds() {
  const user = await currentUser();
  // いいねは users/{uid}/likes/{postId} にも記録して、自分のいいね一覧を1回で読めるようにしている
  const snap = await getDocs(query(collection(fb().db, 'users', user.uid, 'likes'), limit(500)));
  return snap.docs.map((d) => d.id);
}

export async function likePost(postId) {
  const user = await currentUser();
  const { db } = fb();
  const mine = doc(db, 'users', user.uid, 'likes', postId);
  if ((await getDoc(mine)).exists()) return;
  const batch = writeBatch(db);
  batch.set(mine, { createdAt: serverTimestamp() });
  batch.set(doc(db, 'posts', postId, 'likes', user.uid), { createdAt: serverTimestamp() });
  batch.update(doc(db, 'posts', postId), { likeCount: increment(1) });
  await batch.commit();
}

export async function unlikePost(postId) {
  const user = await currentUser();
  const { db } = fb();
  const mine = doc(db, 'users', user.uid, 'likes', postId);
  if (!(await getDoc(mine)).exists()) return;
  const batch = writeBatch(db);
  batch.delete(mine);
  batch.delete(doc(db, 'posts', postId, 'likes', user.uid));
  batch.update(doc(db, 'posts', postId), { likeCount: increment(-1) });
  await batch.commit();
}

// ---- コメント ----

export function listenComments(postId, onChange, onError) {
  let unsub = () => {};
  let stopped = false;
  currentUser()
    .then(() => {
      if (stopped) return;
      unsub = onSnapshot(
        query(collection(fb().db, 'posts', postId, 'comments'), orderBy('createdAt', 'asc'), limit(200)),
        (snap) =>
          onChange(
            snap.docs.map((d) => {
              const c = d.data();
              return { id: d.id, user_id: c.uid, nickname: c.nickname, text: c.text, created_at: toIso(c.createdAt) };
            })
          ),
        (e) => onError?.(e)
      );
    })
    .catch((e) => onError?.(e));
  return () => {
    stopped = true;
    unsub();
  };
}

export async function addComment(postId, text, nickname) {
  const user = await currentUser();
  const { db } = fb();
  const c = doc(collection(db, 'posts', postId, 'comments'));
  const batch = writeBatch(db);
  batch.set(c, { uid: user.uid, nickname: nickname.trim(), text: text.trim(), createdAt: serverTimestamp() });
  batch.update(doc(db, 'posts', postId), { commentCount: increment(1) });
  await batch.commit();
}

export async function deleteComment(postId, commentId) {
  const { db } = fb();
  const batch = writeBatch(db);
  batch.delete(doc(db, 'posts', postId, 'comments', commentId));
  batch.update(doc(db, 'posts', postId), { commentCount: increment(-1) });
  await batch.commit();
}

// ---- 通報 ----

export async function reportForest(userId, reason) {
  const user = await currentUser();
  await addDoc(collection(fb().db, 'reports'), {
    reporter: user.uid,
    targetUid: userId,
    postId: null,
    reason,
    createdAt: serverTimestamp(),
  });
}

export async function reportPost(postId, userId, reason) {
  const user = await currentUser();
  await addDoc(collection(fb().db, 'reports'), {
    reporter: user.uid,
    targetUid: userId,
    postId,
    reason,
    createdAt: serverTimestamp(),
  });
}
