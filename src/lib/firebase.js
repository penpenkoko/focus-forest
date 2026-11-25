// Firebase（Google Cloud）への接続。
// 設定のしかたは docs/firebase-setup.md を見てください。

import { Platform } from 'react-native';
import { getApps, initializeApp } from 'firebase/app';
import { browserLocalPersistence, getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ▼ Firebase コンソール →「プロジェクトの設定」→「マイアプリ（ウェブアプリ）」の firebaseConfig をここに貼る
const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

export const FIREBASE_READY = firebaseConfig.apiKey !== '' && firebaseConfig.projectId !== '';

let services = null;

// 必要になったときに1回だけ初期化する
export function fb() {
  if (!FIREBASE_READY) throw new Error('サーバーの準備がまだです');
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
