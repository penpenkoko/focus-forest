# Focus Forest

勉強するほど花や木が育つ、ポモドーロタイマーの学習アプリです。
1セット集中するたびに水やりができ、育ちきった植物は自分だけの 3D の森に植えられます。

![画面のようす](docs/screenshots/overview.png)

- Web 版デモ: https://focus-forest-157r7.web.app
- 対応: iOS / Android（Expo）・Web

## 主な機能

| 分類 | 内容 |
| --- | --- |
| タイマー | ポモドーロ / ストップウォッチ、科目・教材の選択、集中用の環境音、終了音、+5分延長、途中終了の記録 |
| 育成 | 水やりで花・木が6段階に成長、14種類の植物と色ちがい（図鑑）、種えらび |
| 森 | three.js で描く 3D の森、時間帯・天気・季節、動物、デコレーション、アバター、写真撮影 |
| 記録 | カレンダー、1日 / 1週間の目標と達成見込み、試験日カウントダウン、科目別グラフ、週間レポート、CSV 書き出し |
| やること | 今日の ToDo（毎日くり返し・並べかえ）、デイリーミッション、バッジ |
| みんな | 投稿タイムライン（写真・いいね・コメント）、みんなの森、通報 / ブロック |
| アカウント | ゲスト利用（匿名ログイン）→ メール登録で引きつぎ、クラウドバックアップ |
| その他 | 日本語 / 英語、リマインダー通知、iOS ウィジェット、買い切りプレミアム |

## 使っている技術

- **アプリ**: React Native 0.88 / Expo SDK 58、Expo Router（ファイルベースのルーティング）
- **3D**: three.js + expo-gl（植物・アバターはコードで形を生成）
- **描画**: react-native-svg（植物のイラスト、グラフ、進捗リング）
- **データ**: AsyncStorage（端末内）、React Context で状態管理
- **サーバー**: Firebase（Authentication / Cloud Firestore / Cloud Storage / Hosting）
- **課金**: RevenueCat（react-native-purchases）
- **配信**: EAS Build、Firebase Hosting（Web）

## フォルダ構成

```
src/
  app/          画面（Expo Router）。(tabs)/ が下のタブ、ほかはモーダルや詳細画面
  components/   画面の部品（タイマーの輪、植物の絵、3D の森 など）
  lib/          ロジック（統計、目標、通知、図鑑、Firebase との通信 など）
  lib/three/    3D モデルの生成（森、花、木、アバター）
  state/        アプリ全体の状態（StudyContext）
  widgets/      iOS ウィジェット
firebase/       Firestore / Storage のセキュリティルール、Cloud Functions
docs/           プライバシーポリシー、リリース手順、Firebase の設定手順
```

## 動かし方

```bash
npm install
npx expo start --go      # スマホの Expo Go で QR を読み取る
npx expo start --web     # ブラウザで開く
```

「みんな」の機能は Firebase を使います。自分のプロジェクトで動かす場合は
[docs/firebase-setup.md](docs/firebase-setup.md) の手順で `src/lib/firebase.js` の設定を差しかえてください。

## 設計で工夫したところ

- **サーバーなしでも動く**: 記録はすべて端末に保存し、ログインや通信がなくてもタイマーと育成は使えます。
- **セキュリティルールで守る**: 投稿・森は本人だけが書きかえ可能、文字数の上限やいいね数の増減もルール側で検証しています（[firebase/firestore.rules](firebase/firestore.rules)）。
- **3D を軽く**: 植物のモデルは起動時にまとめて生成し、描画ループは止まっても自動で復帰するようにしています。
- **画面の大きさに合わせる**: タイマー画面はスクロールなしの1画面に収まるよう、輪や文字の大きさを計算しています。横向きにも対応。

## 開発について

AI コーディングツール（Claude Code）を使って、企画・仕様決め・動作確認をしながら開発しています。

## 現在の状態

- Web 版は公開中。iOS は App Store 公開に向けて準備中です。
- ウィジェットとアプリ内課金は、実機での確認がまだです。

## ライセンス

© 2026 penpenkoko. ポートフォリオとして公開しています。コードを読んだり参考にしたりするのは自由ですが、このアプリをそのまま再配布・ストア公開することはご遠慮ください。
