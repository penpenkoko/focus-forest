// 課金処理の窓口（RevenueCat を使います）。
//
// ■ 本番で動かすために必要なこと（Apple Developer Program 加入後）
//   1. App Store Connect で「非消耗型」のアプリ内課金を作る（製品ID: premium_lifetime）
//   2. RevenueCat でプロジェクトを作り、エンタイトルメント「premium」に
//      その製品をひもづけ、Offering（current）にパッケージとして入れる
//   3. RevenueCat の Apple 用 公開APIキー（appl_ で始まる）を
//      下の REVENUECAT_IOS_API_KEY に入れる
//
// ■ テストモード
//   キーが未設定のとき・Expo Go・Web では、開発中 (__DEV__) に限り
//   お金をかけずにプレミアムを試せます。公開版でキーが無いとエラーになります。

import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { t } from './i18n';

export const PREMIUM_PRODUCT_ID = 'premium_lifetime';
export const PREMIUM_ENTITLEMENT_ID = 'premium';
const REVENUECAT_IOS_API_KEY = '';

const IS_EXPO_GO = Constants.executionEnvironment === 'storeClient';
const CAN_USE_STORE = Platform.OS === 'ios' && !IS_EXPO_GO && REVENUECAT_IOS_API_KEY !== '';

export const IS_TEST_PURCHASE = __DEV__ && !CAN_USE_STORE;

// 購入ボタンを出してよいか（ストアにつながる、または開発中のテストモード）。
// Web 版や、キーを入れていない公開版では false になり、「アプリ版で購入できます」と表示する
export const PURCHASE_AVAILABLE = CAN_USE_STORE || IS_TEST_PURCHASE;

const notReady = () => t('課金の設定がまだ完了していません', 'Purchases are not set up yet');

let Purchases = null;
let configured = false;

// ストアにつながる準備（アプリ起動時に1回）
function getPurchases() {
  if (!CAN_USE_STORE) return null;
  if (!Purchases) {
    // Expo Go や Web では読み込まないよう、ここで読み込む
    Purchases = require('react-native-purchases').default;
  }
  if (!configured) {
    Purchases.configure({ apiKey: REVENUECAT_IOS_API_KEY });
    configured = true;
  }
  return Purchases;
}

function hasPremium(customerInfo) {
  return customerInfo?.entitlements?.active?.[PREMIUM_ENTITLEMENT_ID] !== undefined;
}

async function findPremiumPackage(P) {
  const offerings = await P.getOfferings();
  const packages = offerings.current?.availablePackages ?? [];
  return (
    packages.find((p) => p.product?.identifier === PREMIUM_PRODUCT_ID) ?? packages[0] ?? null
  );
}

// 起動時に呼ぶ。購入済みなら true（オフラインなどで確認できなければ null）
export async function checkPremium() {
  const P = getPurchases();
  if (!P) return null;
  try {
    return hasPremium(await P.getCustomerInfo());
  } catch {
    return null;
  }
}

// ストアに表示されている値段（例: ¥480）。わからなければ null
export async function getPremiumPrice() {
  const P = getPurchases();
  if (!P) return null;
  try {
    return (await findPremiumPackage(P))?.product?.priceString ?? null;
  } catch {
    return null;
  }
}

// 購入できたら true、キャンセルしたら false を返す
export async function purchasePremium() {
  const P = getPurchases();
  if (!P) {
    if (!IS_TEST_PURCHASE) throw new Error(notReady());
    await new Promise((resolve) => setTimeout(resolve, 600));
    return true;
  }
  const pkg = await findPremiumPackage(P);
  if (!pkg) throw new Error(t('商品の情報を読み込めませんでした。通信状況を確認してください', 'Could not load the product. Please check your connection.'));
  try {
    const { customerInfo } = await P.purchasePackage(pkg);
    return hasPremium(customerInfo);
  } catch (e) {
    if (e?.userCancelled) return false;
    throw e;
  }
}

// 以前に購入していたら true を返す
export async function restorePurchases() {
  const P = getPurchases();
  if (!P) {
    if (!IS_TEST_PURCHASE) throw new Error(notReady());
    await new Promise((resolve) => setTimeout(resolve, 600));
    return false;
  }
  return hasPremium(await P.restorePurchases());
}
