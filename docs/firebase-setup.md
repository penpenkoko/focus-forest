# 「みんな」の機能とログインの設定（Firebase / Google Cloud）

みんなの森・タイムライン・投稿・コメント・ログイン・バックアップは、
Google の **Firebase** を使います。Firebase のプロジェクトは、そのまま Google Cloud（GCP）のプロジェクトです。

| 使う Firebase / GCP の機能 | アプリでの役わり |
| --- | --- |
| Authentication | ゲスト（匿名）ログイン、メールアドレス＋パスワードの登録・ログイン、パスワード再設定メール |
| Cloud Firestore | 森・投稿・コメント・いいね・通報・記録のバックアップ（リアルタイム更新） |
| Cloud Storage | 投稿の写真 |
| Cloud Functions（任意） | 悪い言葉の自動削除、3人に通報された投稿の自動削除 |
| Cloud Vision API（任意） | 写真が不適切でないかの自動チェック |

ここまでの基本の機能（下の 1〜5）は **無料（Spark プラン）** で使えます。かかる時間は 15 分くらいです。

## 1. プロジェクトを作る

1. https://console.firebase.google.com を開いて Google アカウントでログイン
2. 「プロジェクトを作成」→ 名前：`benkyo-no-ki`（なんでもOK）
3. Google アナリティクスは「オフ」でOK →「プロジェクトを作成」

## 2. ログイン（Authentication）

1. 左のメニュー「構築」→「Authentication」→「始める」
2. 「Sign-in method」タブで、次の2つを「有効」にして保存
   - **匿名**（ゲストで使うため）
   - **メール / パスワード**（「メールリンク」はオフのままでOK）
3. 「Templates」タブ →「パスワードの再設定」→ 鉛筆マーク →「テンプレート言語」を **日本語** に

## 3. データベース（Cloud Firestore）

1. 「構築」→「Firestore Database」→「データベースの作成」
2. ロケーション：**asia-northeast1（東京）** →「本番環境モード」で作成
3. 「ルール」タブを開き、中身をすべて消して、このリポジトリの `firebase/firestore.rules` の中身を貼り付けて「公開」

## 4. 写真（Cloud Storage）

1. 「構築」→「Storage」→「始める」
   - ※ 2024年以降の新しいプロジェクトでは、Storage を使うのに **Blaze プラン** への切りかえを求められることがあります。
     その場合は、写真なしでも投稿はできるので、あとからでも大丈夫です。
2. ロケーション：**asia-northeast1** →「本番環境モード」
3. 「ルール」タブに `firebase/storage.rules` の中身を貼り付けて「公開」

## 5. アプリに設定を入れる

1. プロジェクトの概要の横の歯車 →「プロジェクトの設定」
2. 下の「マイアプリ」→ `</>`（ウェブ）のマーク → ニックネーム `benkyo-no-ki` で登録（Hosting はチェックしない）
3. 表示される `firebaseConfig = { apiKey: ..., ... }` を Claude に渡す
   （または `src/lib/firebase.js` の `firebaseConfig` に自分で貼る）

この設定はアプリの中に入れて大丈夫なものです（上のルールで守られます）。

## 6.（任意）サーバー側の自動チェック：Cloud Functions と Cloud Vision

Blaze（従量課金）プランが必要です。小さなアプリなら、ほとんどの場合無料枠に収まります。
**念のため「予算アラート」を設定してください**（Google Cloud コンソール →「お支払い」→「予算とアラート」で 500 円など）。

```
npm install -g firebase-tools
firebase login
firebase use --add            # 作ったプロジェクトを選ぶ
cd firebase/functions && npm install && cd ../..
firebase deploy --only functions,firestore:rules,storage
```

Cloud Vision を使うには、Google Cloud コンソールで「Cloud Vision API」を有効にします。

## 通報が来たら

- Firebase コンソール →「Firestore Database」→ `reports` に通報がたまります
- 問題のある投稿は `posts` から、その投稿のドキュメントを削除すると消えます
- Cloud Functions を入れている場合、3人から通報された投稿は自動で消えます

App Store では、ほかの人が書いた内容を見せるアプリに「通報」「ブロック」「問題のある内容の削除」が求められます（ガイドライン 1.2）。
アプリには通報・ブロック（表示しない）があり、上の方法で削除できるので、その条件を満たします。
