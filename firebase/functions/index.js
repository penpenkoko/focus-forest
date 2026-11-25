// Cloud Functions（Google Cloud）：サーバー側で自動チェックする（なくてもアプリは動く）。
// 使うには Firebase の料金プランを「Blaze（従量課金）」にする必要がある。
// 小さなアプリなら、ほとんどの場合は無料枠の中に収まる。

const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onObjectFinalized } = require('firebase-functions/v2/storage');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
const vision = require('@google-cloud/vision');

initializeApp();
const db = getFirestore();
const REGION = 'asia-northeast1'; // 東京

const NG_WORDS = ['死ね', 'しね', '殺す', 'ころす', 'クズ', 'きもい', 'キモい', 'fuck', 'shit', 'ちんこ', 'まんこ'];
const hasBad = (t) => !!t && NG_WORDS.some((w) => String(t).toLowerCase().includes(w));

// ① 投稿に悪い言葉があれば消す（アプリのチェックをすりぬけた場合の保険）
exports.checkPost = onDocumentCreated({ document: 'posts/{postId}', region: REGION }, async (event) => {
  const p = event.data?.data();
  if (p && (hasBad(p.text) || hasBad(p.nickname))) await event.data.ref.delete();
});

exports.checkComment = onDocumentCreated({ document: 'posts/{postId}/comments/{cid}', region: REGION }, async (event) => {
  const c = event.data?.data();
  if (c && (hasBad(c.text) || hasBad(c.nickname))) await event.data.ref.delete();
});

// ② 3人から通報された投稿は自動で消す
exports.onReport = onDocumentCreated({ document: 'reports/{id}', region: REGION }, async (event) => {
  const r = event.data?.data();
  if (!r?.postId) return;
  const same = await db.collection('reports').where('postId', '==', r.postId).get();
  const reporters = new Set(same.docs.map((d) => d.get('reporter')));
  if (reporters.size >= 3) await db.collection('posts').doc(r.postId).delete().catch(() => {});
});

// ③ 写真を Cloud Vision でチェックして、不適切なら写真と投稿を消す
exports.checkImage = onObjectFinalized({ region: REGION }, async (event) => {
  const name = event.data.name ?? '';
  if (!name.startsWith('posts/')) return;
  const client = new vision.ImageAnnotatorClient();
  const [res] = await client.safeSearchDetection(`gs://${event.data.bucket}/${name}`);
  const s = res.safeSearchAnnotation ?? {};
  const bad = ['LIKELY', 'VERY_LIKELY'];
  if (bad.includes(s.adult) || bad.includes(s.violence) || bad.includes(s.racy)) {
    await getStorage().bucket(event.data.bucket).file(name).delete().catch(() => {});
    const [, , file] = name.split('/'); // posts/{uid}/{postId}.jpg
    const postId = file.replace(/\.jpg$/, '');
    await db.collection('posts').doc(postId).delete().catch(() => {});
  }
});
