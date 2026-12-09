// 利用規約・プライバシーポリシー・お問い合わせの文面。
// アプリの中（/legal/terms など）と、Web 版の同じ URL の両方で表示する。
// App Store Connect に入れる URL：
//   プライバシーポリシー … https://focus-forest-157r7.web.app/legal/privacy
//   サポート            … https://focus-forest-157r7.web.app/legal/support
import { t } from './i18n';

// ▼ 公開前に、問い合わせを受けるメールアドレスを入れる（空のあいだは「準備中」と表示される）
export const CONTACT_EMAIL = '';

export const LEGAL_UPDATED = '2026-12-09';

const contact = () => CONTACT_EMAIL || t('（準備中）', '(coming soon)');

export function legalDoc(kind) {
  if (kind === 'terms') {
    return {
      title: t('利用規約', 'Terms of Use'),
      sections: [
        {
          h: t('1. このアプリについて', '1. About this app'),
          p: [
            t(
              '「Focus Forest」（以下「本アプリ」）は、勉強時間を記録し、花や木を育てる学習用アプリです。本アプリを使うことで、この規約に同意したものとみなします。',
              'Focus Forest ("the app") is a study app that records your study time and grows flowers and trees. By using the app you agree to these terms.'
            ),
          ],
        },
        {
          h: t('2. 「みんな」の機能のルール', '2. Community rules'),
          p: [
            t(
              '投稿・コメント・ニックネーム・写真・公開した森は、ほかの利用者に表示されます。次の内容は禁止です。',
              'Posts, comments, nicknames, photos and shared forests are visible to other users. The following are not allowed:'
            ),
            t(
              '・悪口、いやがらせ、差別、おどし\n・性的な内容、暴力的な内容\n・自分やほかの人の個人情報（本名、住所、学校名、電話番号、SNS のアカウントなど）、顔がわかる写真\n・ほかの人の権利を侵害するもの（無断で写した教材のページなど）\n・宣伝、勧誘、出会いを目的とするもの\n・法律に違反するもの',
              '- Insults, harassment, discrimination or threats\n- Sexual or violent content\n- Personal information about you or others (real name, address, school, phone number, social accounts) or photos showing faces\n- Content that infringes others\' rights\n- Advertising, solicitation or attempts to meet people\n- Anything illegal'
            ),
            t(
              'ルールに反する内容や迷惑な利用者は、いっさい認めません。運営は通報を受けてから24時間以内に確認し、該当する内容の削除や、その利用者の利用停止を行います。',
              'There is no tolerance for objectionable content or abusive users. We review reports within 24 hours and remove the content and suspend the user where appropriate.'
            ),
          ],
        },
        {
          h: t('3. 通報とブロック', '3. Reporting and blocking'),
          p: [
            t(
              '投稿やコメントの「…」や旗のマークから、通報できます。「この人を表示しない」を選ぶと、その人の投稿・コメント・森が自分の画面に出なくなります。',
              'Use the "…" or flag icon on a post or comment to report it. Choose "Hide this person" to stop seeing their posts, comments and forest.'
            ),
          ],
        },
        {
          h: t('4. 投稿した内容', '4. Your content'),
          p: [
            t(
              '投稿した内容の権利は、投稿した人にあります。運営は、本アプリの中で表示するためにだけ使います。自分の投稿・コメントはいつでも消せます。',
              'You keep the rights to what you post. We only use it to display it inside the app. You can delete your posts and comments at any time.'
            ),
          ],
        },
        {
          h: t('5. アカウント', '5. Accounts'),
          p: [
            t(
              '登録しなくても使えます。メールアドレスで登録した場合、「アカウント」の画面からいつでもアカウントと公開したデータを削除できます。',
              'You can use the app without an account. If you sign up with an email address, you can delete your account and shared data at any time from the Account screen.'
            ),
          ],
        },
        {
          h: t('6. プレミアム（買い切り）', '6. Premium (one-time purchase)'),
          p: [
            t(
              'プレミアムは一度の購入でずっと使える買い切りです。お支払いは Apple を通じて行われ、返金は Apple の定める方法によります。',
              'Premium is a one-time purchase. Payment is handled by Apple, and refunds follow Apple\'s policies.'
            ),
          ],
        },
        {
          h: t('7. 免責', '7. Disclaimer'),
          p: [
            t(
              '本アプリは現状のまま提供されます。記録の消失や、利用者どうしのトラブルについて、運営は法律で認められる範囲で責任を負いません。大切な記録は「バックアップ」で保存してください。',
              'The app is provided as is. To the extent permitted by law, we are not liable for lost records or disputes between users. Please back up important records.'
            ),
          ],
        },
        {
          h: t('8. 変更・お問い合わせ', '8. Changes and contact'),
          p: [
            t('この規約を変更する場合は、このページでお知らせします。', 'Changes to these terms will be posted on this page.'),
            t(`お問い合わせ：${contact()}`, `Contact: ${contact()}`),
          ],
        },
      ],
    };
  }

  if (kind === 'privacy') {
    return {
      title: t('プライバシーポリシー', 'Privacy Policy'),
      sections: [
        {
          h: t('1. 端末の中だけに保存するもの', '1. Data kept only on your device'),
          p: [
            t(
              '勉強の記録、設定、目標、メモ、やることリスト、育てた花や木は、端末の中に保存されます。登録やバックアップをしないかぎり、運営のサーバーには送られません。',
              'Study records, settings, goals, memos, to-dos and your plants are stored on your device. They are not sent to our servers unless you sign up or back them up.'
            ),
          ],
        },
        {
          h: t('2. サーバーに保存するもの（使う人だけ）', '2. Data stored on our servers (only if you use these features)'),
          p: [
            t(
              '・「みんな」の機能：ニックネーム、投稿の文と写真、コメント、いいね、公開した森（育てた花や木、合計の勉強時間）、公開した勉強の記録（科目・時間・教材、選んだ場合はメモ）。これらはほかの利用者に表示されます。\n・通報：通報した人の ID、対象、理由。\n・アカウント（登録した人だけ）：メールアドレスと、記録のバックアップ。メールアドレスはログインとパスワードの再設定にだけ使い、ほかの利用者には表示しません。\n・「みんな」の機能を開くと、登録していなくても、利用者を区別するためのランダムな ID が作られます。',
              '- Community: nickname, post text and photos, comments, likes, your shared forest (plants and total study time) and shared study records (subject, time, material, and memo if you choose). These are visible to other users.\n- Reports: the reporter\'s ID, the target and the reason.\n- Account (only if you sign up): your email address and a backup of your records. Your email is used only for sign-in and password reset and is never shown to others.\n- Opening the community creates a random ID to tell users apart, even without an account.'
            ),
            t(
              '保存先は Google の Firebase（Google LLC）です。',
              'This data is stored with Google Firebase (Google LLC).'
            ),
          ],
        },
        {
          h: t('3. 購入', '3. Purchases'),
          p: [
            t(
              'プレミアムの購入と復元のために、RevenueCat（RevenueCat, Inc.）を使います。名前やメールアドレスをふくまない匿名の ID と購入履歴が送られます。お支払いは Apple が処理し、運営がカード情報を受け取ることはありません。',
              'We use RevenueCat (RevenueCat, Inc.) to process and restore Premium purchases. An anonymous ID and purchase history are sent, without your name or email. Payment is processed by Apple; we never receive card details.'
            ),
          ],
        },
        {
          h: t('4. 使わないもの', '4. What we do not do'),
          p: [
            t(
              '広告、行動の追跡（トラッキング）、アクセス解析は行いません。位置情報、連絡先、マイクは使いません。写真とカメラは、投稿に写真をのせるとき・森の写真を保存するときにだけ使います。',
              'No ads, no tracking and no analytics. We do not use location, contacts or the microphone. Photos and the camera are used only when you attach a photo to a post or save a picture of your forest.'
            ),
          ],
        },
        {
          h: t('5. 通知', '5. Notifications'),
          p: [
            t(
              'タイマー終了やリマインダーの通知は、端末の中で予約される「ローカル通知」です。通知のための情報が外部に送られることはありません。',
              'Timer and reminder notifications are local notifications scheduled on your device. Nothing is sent to external servers for them.'
            ),
          ],
        },
        {
          h: t('6. データの削除', '6. Deleting your data'),
          p: [
            t(
              '・端末の中の記録：「設定」→「すべての記録を消す」、またはアプリの削除。\n・サーバーのデータ：「設定」→「アカウント」→「アカウントを削除」（ゲストの場合は「公開したデータを消す」）で、アカウント、バックアップ、投稿、写真、コメント、いいね、公開した森がすべて削除されます。\n・アプリを使えない場合は、下の連絡先にご連絡ください。',
              '- Records on your device: Settings → "Delete all records", or delete the app.\n- Server data: Settings → Account → "Delete account" (or "Delete shared data" for guests) removes your account, backup, posts, photos, comments, likes and shared forest.\n- If you cannot use the app, contact us at the address below.'
            ),
          ],
        },
        {
          h: t('7. 子どもの利用', '7. Children'),
          p: [
            t(
              '13歳未満の方は、保護者の同意を得てから「みんな」の機能やアカウント登録を使ってください。',
              'If you are under 13, please get a parent or guardian\'s consent before using the community or creating an account.'
            ),
          ],
        },
        {
          h: t('8. 外部サービス', '8. Third-party services'),
          p: [
            'Firebase (Google): https://firebase.google.com/support/privacy\nRevenueCat: https://www.revenuecat.com/privacy\nApple: https://www.apple.com/legal/privacy/',
          ],
        },
        {
          h: t('9. 変更・お問い合わせ', '9. Changes and contact'),
          p: [
            t('このポリシーを変更する場合は、このページでお知らせします。', 'Changes to this policy will be posted on this page.'),
            t(`お問い合わせ：${contact()}`, `Contact: ${contact()}`),
          ],
        },
      ],
    };
  }

  // support
  return {
    title: t('サポート・お問い合わせ', 'Support'),
    sections: [
      {
        h: t('お問い合わせ', 'Contact'),
        p: [
          t(
            `不具合の報告、ご意見、不適切な投稿の連絡、データの削除のご依頼は、こちらまでお願いします。\n${contact()}`,
            `For bug reports, feedback, reports of inappropriate content or data deletion requests, contact:\n${contact()}`
          ),
        ],
      },
      {
        h: t('よくある質問', 'FAQ'),
        p: [
          t(
            '■ 機種変更で記録を引きつぐには？\n「設定」→「アカウント」でメールアドレスを登録すると、記録が自動でバックアップされます。新しい端末で同じメールアドレスでログインしてください。',
            '■ How do I move my records to a new phone?\nSign up with an email in Settings → Account. Your records are backed up automatically; sign in with the same email on the new phone.'
          ),
          t(
            '■ 購入したプレミアムが使えない\n「設定」→「購入を復元」を押してください。',
            '■ My Premium purchase is missing\nTap Settings → "Restore purchase".'
          ),
          t(
            '■ いやな投稿を見つけた\n投稿の「…」から通報できます。「この人を表示しない」で、その人の投稿を見えなくできます。',
            '■ I saw an inappropriate post\nReport it from the "…" on the post. "Hide this person" stops their posts from appearing.'
          ),
          t(
            '■ アカウントを消したい\n「設定」→「アカウント」→「アカウントを削除」から消せます。',
            '■ I want to delete my account\nGo to Settings → Account → "Delete account".'
          ),
        ],
      },
    ],
  };
}
