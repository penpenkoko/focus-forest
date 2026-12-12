import { Alert as NativeAlert, Platform } from 'react-native';

// 確認や「できませんでした」などのお知らせを出す。
// iPhone では OS のアラート。Web 版では react-native の Alert が何も表示しないので、
// アプリ内のダイアログ（components/AlertHost.js）で出す。
let presenter = null;

export function setAlertPresenter(fn) {
  presenter = fn;
}

export const Alert = {
  alert(title, message, buttons, options) {
    if (Platform.OS !== 'web') return NativeAlert.alert(title, message, buttons, options);
    const item = { title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] };
    if (presenter) presenter(item);
    else if (typeof window !== 'undefined') window.alert([title, message].filter(Boolean).join('\n\n'));
  },
};
