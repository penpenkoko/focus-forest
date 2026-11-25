# 「みんなの森・タイムライン」のサーバー設定（Supabase）

ほかの人の森や勉強を見るには、データを集めて置いておくサーバーが必要です。
無料の Supabase を使います。かかる時間は 10 分くらいです。

## 1. Supabase のプロジェクトを作る

1. https://supabase.com を開き、「Start your project」→ GitHub か Google でサインアップ
2. 「New project」
   - Name：`benkyo-no-ki`（なんでもOK）
   - Database Password：「Generate a password」で作って、どこかに控える
   - Region：`Northeast Asia (Tokyo)`
3. 作成が終わるまで 1〜2 分待つ

## 2. 匿名ログインをオンにする

名前やメールなしで使えるようにするための設定です。

- 左のメニュー「Authentication」→「Sign In / Providers」（または「Settings」）
- 「Allow anonymous sign-ins」をオンにして保存

## 3. テーブルを作る

左のメニュー「SQL Editor」→「New query」に、下の SQL をすべて貼り付けて「Run」。

```sql
-- 公開された森（1人1行）
create table public.forests (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  nickname text not null check (char_length(nickname) between 1 and 12),
  trees jsonb not null default '[]',
  tree_count int not null default 0 check (tree_count >= 0 and tree_count < 100000),
  total_minutes int not null default 0 check (total_minutes >= 0),
  current jsonb,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 勉強のタイムライン
create table public.posts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  session_id text not null,
  nickname text not null check (char_length(nickname) between 1 and 12),
  subject text not null check (char_length(subject) <= 30),
  subject_color text,
  material text check (char_length(material) <= 60),
  minutes int not null check (minutes between 1 and 1440),
  memo text check (char_length(memo) <= 140),
  studied_at timestamptz not null default now(),
  hidden boolean not null default false,
  unique (user_id, session_id)
);
create index posts_studied_at on public.posts (studied_at desc);

-- いいね
create table public.post_likes (
  post_id bigint not null references public.posts on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 通報
create table public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null references auth.users on delete cascade default auth.uid(),
  forest_user_id uuid,
  post_id bigint,
  reason text check (char_length(reason) <= 200),
  created_at timestamptz not null default now()
);

-- だれでも見られるのは「非表示にされていないもの」だけ。書きかえは本人だけ
alter table public.forests enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.reports enable row level security;

create policy "forests read" on public.forests for select using (not hidden or user_id = auth.uid());
create policy "forests insert own" on public.forests for insert with check (user_id = auth.uid());
create policy "forests update own" on public.forests for update using (user_id = auth.uid()) with check (user_id = auth.uid() and hidden = false);
create policy "forests delete own" on public.forests for delete using (user_id = auth.uid());

create policy "posts read" on public.posts for select using (not hidden or user_id = auth.uid());
create policy "posts insert own" on public.posts for insert with check (user_id = auth.uid());
create policy "posts update own" on public.posts for update using (user_id = auth.uid()) with check (user_id = auth.uid() and hidden = false);
create policy "posts delete own" on public.posts for delete using (user_id = auth.uid());

create policy "likes read" on public.post_likes for select using (true);
create policy "likes insert own" on public.post_likes for insert with check (user_id = auth.uid());
create policy "likes delete own" on public.post_likes for delete using (user_id = auth.uid());

create policy "reports insert" on public.reports for insert with check (reporter = auth.uid());
-- 通報の中身は、管理画面（Table Editor）からだけ見られる
```

## 3-2. ログイン（バックアップ）用のテーブルを作る

もう一度「SQL Editor」→「New query」で、これを実行します。

```sql
-- ログインした人の記録のバックアップ（本人しか読めない・書けない）
create table public.user_data (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
create policy "user_data own" on public.user_data for all using (user_id = auth.uid()) with check (user_id = auth.uid());
```

## 3-3. ログインのメールを「6けたのコード」にする

アプリは、メールに届く6けたのコードでログインします。

1. 左のメニュー「Authentication」→「Emails」（または「Email Templates」）→「Magic Link」
2. 本文を次のように書きかえて保存

```
<h2>勉強の木 ログインコード</h2>
<p>アプリに次のコードを入力してください（1時間有効）</p>
<p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
```

3. 「Authentication」→「Sign In / Providers」→「Email」がオンになっていることを確認

※ 無料プランのメール送信は1時間に数通までです。たくさんの人が使うようになったら、
「Authentication」→「Emails」→「SMTP Settings」で、Resend などのメール送信サービスをつないでください。

## 4. アプリにキーを入れる

1. 左のメニュー「Project Settings」→「API」（または「Data API」と「API Keys」）
2. 次の2つをコピー
   - **Project URL**（`https://xxxx.supabase.co`）
   - **anon public** のキー（`eyJ...` で始まる長い文字列）
3. `src/lib/community.js` の上のほうにある `SUPABASE_URL` と `SUPABASE_ANON_KEY` に貼る

anon キーはアプリの中に入れても大丈夫なキーです（上の「本人だけ書きかえられる」ルールで守られます）。
**「service_role」のキーは絶対にアプリに入れないでください。**

## 5. 通報が来たら

- 「Table Editor」→ `reports` で通報を確認
- 問題のある森・投稿は、`forests` / `posts` の `hidden` を `true` にすると、本人以外から見えなくなります

App Store では、ほかの人が書いた内容を見せるアプリには
「通報できる」「ブロックできる」「問題のある内容を消せる」ことが求められます（ガイドライン 1.2）。
アプリには通報とブロック（表示しない）があり、上の `hidden` で消せるので、その条件を満たします。
あわせて、App Store の説明やプライバシーポリシーに「ニックネームと公開を選んだ内容がほかの人に表示される」ことを書いてください。
