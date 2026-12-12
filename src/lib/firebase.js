// Firebase（Google Cloud）への接続。
// 設定のしかたは docs/firebase-setup.md を見てください。

import { t } from './i18n';
import { Platform } from 'react-native';
import { deleteApp, getApps, initializeApp } from 'firebase/app';
import { browserLocalPersistence, getAuth, getReactNativePersistence, initializeAuth, inMemoryPersistence, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ▼ Firebase コンソール →「プロジェクトの設定」→「マイアプリ（ウェブアプリ）」の firebaseConfig をここに貼る
const firebaseConfig = {
  apiKey: 'AIzaSyBrd6S80-OHD1N7uiJNYyWDPaEB7qwrFa4',
  authDomain: 'focus-forest-157r7.firebaseapp.com',
  projectId: 'focus-forest-157r7',
  storageBucket: 'focus-forest-157r7.firebasestorage.app',
  messagingSenderId: '263535745781',
  appId: '1:263535745781:web:2c54c32186e29bd94ac3bc',
};

export const FIREBASE_READY = firebaseConfig.apiKey !== '' && firebaseConfig.projectId !== '';

// 写真の保存先（Cloud Storage）が使えるか。false にすると、写真なしの投稿だけになる
export const STORAGE_READY = true;

let services = null;

// 必要になったときに1回だけ初期化する
export function fb() {
  if (!FIREBASE_READY) throw new Error(t('サーバーの準備がまだです', 'The server is not ready yet'));
  if (services) return services;
  const existing = getApps()[0];
  const app = existing ?? initializeApp(firebaseConfig);
  let auth;
  if (existing) {
    auth = getAuth(app);
  } else {
    // ログイン状態を端末に保存して、アプリを閉じてもログインしたままにする
    auth = initializeAuth(app, {
      persistence: Platform.OS === 'web' ? browserLocalPersistence : getReactNativePersistence(AsyncStorage),
    });
  }
  services = { app, auth, db: getFirestore(app), storage: getStorage(app) };
  return services;
}

// メールアドレスとパスワードが合っているかだけを確かめる（いまのログイン状態は変えない）。
// ちがっていればエラーになる。別のアプリとして一時的につないで、すぐ閉じる
export async function checkPassword(email, password) {
  if (!FIREBASE_READY) throw new Error(t('サーバーの準備がまだです', 'The server is not ready yet'));
  const app = initializeApp(firebaseConfig, `check-${Date.now()}`);
  try {
    const auth = initializeAuth(app, { persistence: inMemoryPersistence });
    await signInWithEmailAndPassword(auth, email, password);
    await signOut(auth).catch(() => {});
  } finally {
    deleteApp(app).catch(() => {});
  }
}
