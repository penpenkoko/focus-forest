import { Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import { t } from './i18n';

// 森の写真（ファイル）を、ほかのアプリでシェアしたり、写真アプリに保存したりする

// ファイルの場所を「file://...」の形にそろえる（シェアや保存はこの形でないと受けつけない）
export function fileUri(uri) {
  if (!uri) return uri;
  if (uri.startsWith('/')) return `file://${uri}`;
  return uri;
}

// Web：写真をダウンロードする
function download(uri, name) {
  if (typeof document === 'undefined') return false;
  const a = document.createElement('a');
  a.href = uri;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}

// ほかのアプリでシェア（LINE・Instagram・メッセージ・メールなど）
// 結果：'shared' | 'downloaded' | 'unavailable'
export async function sharePhoto(uri) {
  const file = fileUri(uri);
  if (Platform.OS === 'web') {
    // Web はシェアできるブラウザならシェア、だめならダウンロード
    try {
      if (navigator.canShare && navigator.share) {
        const blob = await (await fetch(file)).blob();
        const f = new File([blob], 'my-forest.jpg', { type: 'image/jpeg' });
        if (navigator.canShare({ files: [f] })) {
          await navigator.share({ files: [f], title: t('わたしの森', 'My forest') });
          return 'shared';
        }
      }
    } catch {
      // ダウンロードにする
    }
    return download(file, 'my-forest.jpg') ? 'downloaded' : 'unavailable';
  }
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  await Sharing.shareAsync(file, { mimeType: 'image/jpeg', UTI: 'public.jpeg', dialogTitle: t('わたしの森', 'My forest') });
  return 'shared';
}

// 写真アプリ（カメラロール）に保存。結果：'saved' | 'denied' | 'downloaded' | 'failed'
export async function savePhoto(uri) {
  const file = fileUri(uri);
  if (Platform.OS === 'web') return download(file, 'my-forest.jpg') ? 'downloaded' : 'failed';
  const perm = await MediaLibrary.requestPermissionsAsync(true); // 保存だけ（写真を読むことはしない）
  if (!perm.granted) return 'denied';
  try {
    await MediaLibrary.Asset.create(file);
    return 'saved';
  } catch {
    return 'failed';
  }
}
