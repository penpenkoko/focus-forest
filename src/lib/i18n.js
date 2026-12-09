// アプリの言語（日本語・英語）。
// t('日本語', 'English') で、いまの言語の文を返す。
// 言語は設定（settings.language）に保存され、StudyContext が setLang で切りかえる。

let lang = 'ja';

export const LANGUAGES = [
  { id: 'ja', label: '日本語', sub: 'Japanese' },
  { id: 'en', label: 'English', sub: '英語' },
];

export function setLang(l) {
  lang = l === 'en' ? 'en' : 'ja';
}

export function getLang() {
  return lang;
}

export function t(ja, en) {
  return lang === 'en' && en != null ? en : ja;
}

// 端末の言語から、最初におすすめする言語
export function guessLang() {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale ?? '';
    return locale.startsWith('ja') ? 'ja' : 'en';
  } catch {
    return 'ja';
  }
}
