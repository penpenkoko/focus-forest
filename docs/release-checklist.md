# App Store 公開までのチェックリスト

## ✅ 済み（2026-11-25）
- アプリ名「Focus Forest」、アイコン・起動画面（スプラッシュ）
- 暗号化の申告（ITSAppUsesNonExemptEncryption: false）
- 課金処理を RevenueCat に対応（キー未設定の間は開発中だけテストモード）
- プライバシーポリシーの文面（docs/privacy-policy.md）

## 🔜 Apple Developer Program 加入後（年額 12,980円ほど）
1. App Store Connect でアプリを登録（バンドルID com.minmin1192.studyapp）
2. アプリ内課金「非消耗型」を作る：製品ID `premium_lifetime`、価格 ¥480
3. RevenueCat に登録 → App Store のアプリを追加 → エンタイトルメント `premium` に製品をひもづけ → Offering にパッケージを追加
4. RevenueCat の Apple 用 公開APIキー（appl_…）を `src/lib/purchases.js` の `REVENUECAT_IOS_API_KEY` に入れる
5. `npx eas-cli@latest build -p ios --profile development` で実機テスト（ウィジェット・課金・起動画面）
6. Sandbox アカウントで購入・復元をテスト
7. `npx eas-cli@latest build -p ios --profile production` → `npx eas-cli@latest submit -p ios`

## 📝 App Store Connect に入力するもの
- プライバシーポリシーの URL（docs/privacy-policy.md をどこかに公開する。例：GitHub Pages、Notion の公開ページ）
- サポート URL（お問い合わせ先がわかるページ）
- スクリーンショット（6.9インチ iPhone 用）
- App のプライバシー（データの収集）：「購入」→「購入履歴」をアプリ機能のため・ユーザーに紐づけない・トラッキングなし
- 年齢制限：4+
- カテゴリ：教育（サブ：仕事効率化）

## 📝 ストア用の文章（案）
**サブタイトル（30文字以内）**：集中するたび木が育つ勉強タイマー

**説明文**：
勉強に集中するたびに、木が少しずつ育つポモドーロタイマーです。

🌱 集中タイムが終わったら木に水やり。5回で花が咲き、木は大樹に育ち、あなたの森に植えられます。
⏱️ 集中・休憩・長い休憩を自動でくり返すポモドーロタイマー
📚 科目ごとの記録と、1日・1週間の目標
📅 イラスト付きのカレンダーで、がんばった日がひと目でわかる
🎯 試験日までのカウントダウン
🏅 バッジ、やることリスト、メモ
📱 ホーム画面のウィジェット

【プレミアム（買い切り ¥480）】
・さくら・もみじ・もみの木・ヤシの木を育てられる
・タイマーの時間を自由に設定
・科目を何個でも追加
・30日間のグラフ

記録はすべて端末の中に保存され、広告もありません。

**キーワード（100文字以内）**：勉強,タイマー,ポモドーロ,集中,勉強記録,学習,受験,資格,試験,習慣,木,森,スタディ
