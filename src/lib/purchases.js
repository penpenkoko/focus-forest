// 課金処理の窓口。
//
// いまは「テスト用」です。開発中 (__DEV__) だけ、お金をかけずに
// プレミアムを試せます。公開版では必ずエラーになるので、
// ストアに出す前に RevenueCat (react-native-purchases) などの
// 本物の課金処理に差し替えてください。

export const PREMIUM_PRODUCT_ID = 'premium_lifetime';

export const IS_TEST_PURCHASE = __DEV__;

// 購入できたら true を返す
export async function purchasePremium() {
  if (!IS_TEST_PURCHASE) {
    throw new Error('課金の設定がまだ完了していません');
  }
  await new Promise((resolve) => setTimeout(resolve, 600));
  return true;
}

// 以前に購入していたら true を返す
export async function restorePurchases() {
  if (!IS_TEST_PURCHASE) {
    throw new Error('課金の設定がまだ完了していません');
  }
  await new Promise((resolve) => setTimeout(resolve, 600));
  return false;
}
