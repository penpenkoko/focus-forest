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
  limitToLast,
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
import { checkPassword, fb, FIREBASE_READY, STORAGE_READY } from './firebase';
import { t } from './i18n';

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
let signingIn = null;
let switching = null; // ゲストから登録ずみのアカウントに切りかえている間の Promise
async function currentUser() {
  const { auth } = fb();
  await withTimeout(waitForAuth());
  // 切りかえの途中（だれでもない一瞬）に、新しいゲストを作ってしまわないように待つ
  if (switching) await switching.catch(() => {});
  if (auth.currentUser) return auth.currentUser;
  // 画面を開いたときに何か所から同時によばれても、ゲストは1人だけ作る
  if (!signingIn) {
    signingIn = signInAnonymously(auth).finally(() => {
      signingIn = null;
    });
  }
  const cred = await withTimeout(signingIn);
  return auth.currentUser ?? cred.user;
}

// 通信が返ってこないときは、15秒でエラーにする（ずっと読みこみ中にならないように）
function withTimeout(promise, ms = 15000) {
  let id;
  const timer = new Promise((_, reject) => {
    id = setTimeout(
      () => reject(new Error(t('サーバーにつながりませんでした。電波のよいところでもう一度ためしてください', 'Could not reach the server. Please try again with a better connection.'))),
      ms
    );
  });
  return Promise.race([promise, timer]).finally(() => clearTimeout(id));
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

// エラーをわかりやすい文にする
export function authErrorText(e) {
  const code = e?.code ?? '';
  const map = {
    'auth/invalid-email': t('メールアドレスの形がちがいます', 'That email address is not valid'),
    'auth/email-already-in-use': t('このメールアドレスはもう登録されています。「ログイン」からどうぞ', 'This email is already registered. Please sign in instead.'),
    'auth/credential-already-in-use': t('このメールアドレスはもう登録されています。「ログイン」からどうぞ', 'This email is already registered. Please sign in instead.'),
    'auth/weak-password': t('パスワードは6文字以上にしてください', 'Password must be at least 6 characters'),
    'auth/invalid-credential': t('メールアドレスかパスワードがちがいます', 'Wrong email or password'),
    'auth/wrong-password': t('メールアドレスかパスワードがちがいます', 'Wrong email or password'),
    'auth/user-not-found': t('このメールアドレスは登録されていません', 'This email is not registered'),
    'auth/too-many-requests': t('何回も失敗したので、少し時間をおいてください', 'Too many attempts. Please wait a while.'),
    'auth/network-request-failed': t('インターネットにつながっていません', 'No internet connection'),
    'auth/operation-not-allowed': t('サーバーでこのログイン方法がオフになっています', 'This sign-in method is turned off on the server'),
    'auth/admin-restricted-operation': t('サーバーで「匿名ログイン」がオフになっています', 'Guest sign-in is turned off on the server'),
    'auth/missing-password': t('パスワードを入れてください', 'Enter your password'),
    'auth/requires-recent-login': t('もう一度ログインしてから、やり直してください', 'Please sign in again and retry'),
  };
  const more = {
    'permission-denied': t('サーバーに断られました。アプリを開き直して、もう一度ためしてください', 'The server refused the request. Please reopen the app and try again.'),
    unavailable: t('サーバーにつながりませんでした。電波のよいところでもう一度ためしてください', 'Could not reach the server. Please try again with a better connection.'),
    'storage/unauthorized': t('写真を保存できませんでした', 'Could not save the photo'),
    'storage/unknown': t('写真を保存できませんでした', 'Could not save the photo'),
    'storage/retry-limit-exceeded': t('写真を保存できませんでした。もう一度ためしてください', 'Could not save the photo. Please try again.'),
  };
  if (map[code] ?? more[code]) return map[code] ?? more[code];
  // 知らないエラーは、原因がわかるようにコードもつけて出す
  const detail = e?.message ?? t('うまくいきませんでした', 'Something went wrong');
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
  throw new Error(t('すでにログインしています', 'You are already signed in'));
}

// 登録ずみのアカウントでログインする（別の端末で使うとき）
export async function signIn(email, password) {
  const { auth } = fb();
  await waitForAuth();
  const guest = auth.currentUser?.isAnonymous ? auth.currentUser : null;
  if (guest) {
    // ゲストのときの投稿・コメント・いいね・公開した森は、ログインしたあとでは消せなくなる（別の人あつかいになる）。
    // だから、パスワードが合っているのを先に確かめてから、ゲストのうちに消しておく
    await checkPassword(email.trim(), password);
    await withTimeout(deleteServerData(guest.uid), 30000).catch(() => {});
  }
  switching = (async () => {
    if (guest) await deleteUser(guest).catch(() => {});
    return signInWithEmailAndPassword(auth, email.trim(), password);
  })();
  try {
    const res = await switching;
    return { email: res.user.email, uid: res.user.uid };
  } finally {
    switching = null;
  }
}

export async function resetPassword(email) {
  await sendPasswordResetEmail(fb().auth, email.trim());
}

// keepForest: 公開した森を消さない（この端末で公開していなかったとき・ログインをやり直すとき）
export async function logout({ keepForest = false } = {}) {
  const { auth, db } = fb();
  // ログアウトすると公開の設定がオフになるので、公開していた森も消しておく
  if (auth.currentUser && !keepForest) await withTimeout(deleteDoc(doc(db, 'forests', auth.currentUser.uid)), 5000).catch(() => {});
  await signOut(auth);
}

// 500件ずつ、なくなるまでくり返す（数が多くても残さない）
async function forEachDoc(makeQuery, fn) {
  for (let round = 0; round < 40; round++) {
    const snap = await getDocs(makeQuery());
    for (const d of snap.docs) await fn(d);
    if (snap.size < 500) return;
  }
}

// ---- アカウントと公開したデータの削除 ----
// サーバーにある自分のデータ（いいね・コメント・投稿と写真・公開した森・バックアップ）をすべて消し、
// 最後にアカウント（ゲストのIDもふくむ）も消す。登録している人は、本人確認のためにパスワードがいる。
export async function deleteMyCommunityData(password) {
  const { auth } = fb();
  await withTimeout(waitForAuth());
  const user = auth.currentUser;
  if (!user) return;
  if (!user.isAnonymous) {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password ?? ''));
  }
  await deleteServerData(user.uid);
  await deleteUser(user);
  authReady = null;
}

// その人（いまログインしている本人）がサーバーに置いたデータをすべて消す
async function deleteServerData(uid) {
  const { db, storage } = fb();

  // いいね（相手の投稿のいいね数も1つ減らす）
  await forEachDoc(
    () => query(collection(db, 'users', uid, 'likes'), limit(500)),
    (l) => unlikePost(l.id).catch(() => deleteDoc(l.ref).catch(() => {}))
  );

  // ほかの人の投稿に書いたコメントもふくめて、自分のコメントをすべて消す
  await forEachDoc(
    () => query(collectionGroup(db, 'comments'), where('uid', '==', uid), limit(500)),
    (c) => {
      const batch = writeBatch(db);
      batch.delete(c.ref);
      batch.update(c.ref.parent.parent, { commentCount: increment(-1), lastCommentId: c.id });
      return batch.commit().catch(() => deleteDoc(c.ref));
    }
  );

  // 投稿と写真
  await forEachDoc(
    () => query(collection(db, 'posts'), where('uid', '==', uid), limit(500)),
    async (p) => {
      if (p.data().imageUrl) await deleteObject(ref(storage, `posts/${uid}/${p.id}.jpg`)).catch(() => {});
      await deleteDoc(p.ref);
    }
  );

  await deleteDoc(doc(db, 'forests', uid));
  await deleteDoc(doc(db, 'users', uid));
}

// ---- 記録のバックアップ（本登録した人だけ） ----

export async function uploadUserData(data) {
  const user = await currentUser();
  if (user.isAnonymous) return;
  await withTimeout(setDoc(doc(fb().db, 'users', user.uid), { json: JSON.stringify(data), updatedAt: serverTimestamp() }), 20000);
}

// サーバーにあるバックアップ { data, updated_at }（なければ null）
export async function downloadUserData() {
  const user = await currentUser();
  if (user.isAnonymous) return null;
  const snap = await withTimeout(getDoc(doc(fb().db, 'users', user.uid)), 20000);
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
  if (!n) return t('ニックネームを入れてください', 'Enter a nickname');
  if (n.length > 12) return t('ニックネームは12文字までです', 'Nicknames can be up to 12 characters');
  if (hasBadText(n)) return t('その言葉は使えません（URL・メールアドレス・電話番号も使えません）', 'That word is not allowed (no URLs, email addresses or phone numbers either)');
  return null;
}

// 投稿・コメントの文のチェック
export function checkPostText(text, max = 300) {
  const body = text.trim();
  if (body.length > max) return t(`${max}文字までです`, `Up to ${max} characters`);
  if (hasBadText(body)) return t('使えない言葉・URL・メールアドレス・電話番号が入っています', 'It contains a word, URL, email address or phone number that is not allowed');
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
    trees: (Array.isArray(f.trees) ? f.trees : []).filter((x) => x && typeof x.type === 'string'),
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
    trees: data.forest.map((f) => ({ id: f.id, type: f.type, ...(f.color && { color: f.color }), ...(f.pos && { pos: f.pos }) })),
    treeCount: data.forest.length,
    totalMinutes,
    current: { type: data.tree.type, water: data.tree.water },
    updatedAt: serverTimestamp(),
  };
}

export async function publishForest(data, nickname) {
  const user = await currentUser();
  await withTimeout(setDoc(doc(fb().db, 'forests', user.uid), { uid: user.uid, ...buildPublicForest(data, nickname) }), 20000);
}

export async function unpublishForest() {
  const user = await currentUser();
  await withTimeout(deleteDoc(doc(fb().db, 'forests', user.uid)), 20000);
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
      // サーバーの決まり（科目30文字・教材60文字まで）に合わせて切る
      subject: (subject?.name ?? t('その他', 'Other')).slice(0, 30),
      subjectColor: subject?.color ?? '#8C918A',
      material: material?.name?.slice(0, 60) ?? null,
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
    xhr.onerror = () => reject(new Error(t('写真を読みこめませんでした', 'Could not read the photo')));
    xhr.responseType = 'blob';
    xhr.open('GET', uri, true);
    xhr.send(null);
  });
  // サーバーに置けるのは3MBまで
  if (blob.size > 3 * 1024 * 1024) {
    blob.close?.();
    throw new Error(t('写真が大きすぎます。別の写真か、小さく切りとった写真でためしてください', 'The photo is too large. Try another photo or crop it smaller.'));
  }
  const r = ref(fb().storage, `posts/${uid}/${postId}.jpg`);
  await uploadBytes(r, blob, { contentType: 'image/jpeg' });
  blob.close?.();
  return getDownloadURL(r);
}

// 新しい投稿のID。投稿の前に決めておくと、通信に失敗してやり直しても同じ投稿が2つできない
export function newPostId() {
  return doc(collection(fb().db, 'posts')).id;
}

// 自分で書いて投稿する。session をつけると、その勉強の記録（科目・時間）がつく
// retry: 前に送ろうとして失敗したあとのやり直し（じつは届いていたら、もう一度は送らない）
export async function createPost({ text, imageUri, session, subjects = [], materials = [], nickname, postId, retry }) {
  const user = await currentUser();
  const postRef = postId ? doc(fb().db, 'posts', postId) : doc(collection(fb().db, 'posts'));
  if (retry && postId) {
    const sent = await withTimeout(getDoc(postRef)).catch(() => null);
    if (sent?.exists()) return postRef.id;
  }
  const subject = session && subjects.find((s) => s.id === session.subjectId);
  const material = session && materials.find((m) => m.id === session.materialId);
  const imageUrl = imageUri && STORAGE_READY ? await uploadImage(user.uid, postRef.id, imageUri) : null;
  await withTimeout(setDoc(postRef, {
    uid: user.uid,
    kind: 'text',
    nickname: nickname.trim(),
    text: text.trim() || null,
    imageUrl,
    subject: subject?.name?.slice(0, 30) ?? null,
    subjectColor: subject?.color ?? '#8C918A',
    material: material?.name?.slice(0, 60) ?? null,
    minutes: session?.minutes ?? null,
    sessionId: session?.id ?? null,
    likeCount: 0,
    commentCount: 0,
    createdAt: serverTimestamp(),
  }), 20000);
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
    try {
      // 新しい順（firebase/firestore.indexes.json の「uid + createdAt」の索引を使う）
      const snap = await getDocs(query(col, where('uid', '==', userId), orderBy('createdAt', 'desc'), limit(max)));
      return snap.docs.map(toPost);
    } catch {
      // 索引がまだできていないときは、前のやり方（端末側で並べかえ）で読む
    }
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
// userId を指定すると、その人の投稿だけ。'me' なら自分の投稿
export function listenTimeline(onChange, onError, max = 60, who = null) {
  let unsub = () => {};
  let stopped = false;
  currentUser()
    .then((user) => {
      if (stopped) return;
      const userId = who === 'me' ? user.uid : who;
      const col = collection(fb().db, 'posts');
      unsub = onSnapshot(
        userId ? query(col, where('uid', '==', userId), orderBy('createdAt', 'desc'), limit(max)) : query(col, orderBy('createdAt', 'desc'), limit(max)),
        (snap) => onChange(snap.docs.map(toPost)),
        (e) => {
          // 索引がまだできていないときは、1回だけふつうに読む
          if (userId && !stopped) listTimeline({ userId, limit: max }).then((rows) => !stopped && onChange(rows), () => onError?.(e));
          else onError?.(e);
        }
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
  // 前のいいねの記録が半分だけ残っていて断られたときは、自分の一覧だけ直す
  await withTimeout(batch.commit(), 20000).catch((e) => {
    if (e?.code !== 'permission-denied') throw e;
    return setDoc(mine, { createdAt: serverTimestamp() });
  });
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
  await withTimeout(batch.commit(), 20000).catch((e) => {
    if (e?.code !== 'permission-denied') throw e;
    return deleteDoc(mine);
  });
}

// ---- コメント ----

export function listenComments(postId, onChange, onError) {
  let unsub = () => {};
  let stopped = false;
  currentUser()
    .then(() => {
      if (stopped) return;
      unsub = onSnapshot(
        query(collection(fb().db, 'posts', postId, 'comments'), orderBy('createdAt', 'asc'), limitToLast(200)),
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
  // lastCommentId: どのコメントの分かを書く（サーバーが、本当にそのコメントが増えたかを確かめる）
  batch.update(doc(db, 'posts', postId), { commentCount: increment(1), lastCommentId: c.id });
  await withTimeout(batch.commit(), 20000);
}

export async function deleteComment(postId, commentId) {
  const { db } = fb();
  const batch = writeBatch(db);
  batch.delete(doc(db, 'posts', postId, 'comments', commentId));
  batch.update(doc(db, 'posts', postId), { commentCount: increment(-1), lastCommentId: commentId });
  // 数がずれていて断られたときは、コメントだけ消す
  await withTimeout(batch.commit(), 20000).catch((e) => {
    if (e?.code !== 'permission-denied') throw e;
    return deleteDoc(doc(db, 'posts', postId, 'comments', commentId));
  });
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
