// Firebase の準備を自動で行うスクリプト。
// 先に `firebase login` で Google アカウントにログインしておくこと。
//   node scripts/setup-firebase.mjs [プロジェクトID]
// やること：プロジェクト作成 → ウェブアプリ登録 → 設定を src/lib/firebase.js に書きこむ
//          → Firestore（東京）作成 → ルール公開 → 匿名・メール/パスワードのログインを有効化

import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const log = (m) => console.log(`\n▶ ${m}`);

function fb(args, { json = true, allowFail = false } = {}) {
  try {
    const out = execSync(`firebase ${args}${json ? ' --json' : ''} --non-interactive`, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: true,
    });
    return json ? JSON.parse(out) : out;
  } catch (e) {
    const text = String(e.stdout || '') + String(e.stderr || '');
    if (allowFail) return { status: 'error', error: text };
    throw new Error(text.slice(0, 800));
  }
}

function cliApi() {
  const globalRoot = execSync('npm root -g', { encoding: 'utf8', shell: true }).trim();
  return createRequire(import.meta.url)(join(globalRoot, 'firebase-tools', 'lib', 'api.js'));
}

// firebase login の情報から、Google の API を呼ぶための一時的な鍵を作る
async function accessToken() {
  const cfgPath = join(homedir(), '.config', 'configstore', 'firebase-tools.json');
  const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
  const refresh = cfg.tokens?.refresh_token;
  if (!refresh) throw new Error('firebase login がまだです');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refresh,
      // Firebase CLI と同じアプリとして鍵をもらう（値はインストールされた CLI から読む）
      client_id: cliApi().clientId(),
      client_secret: cliApi().clientSecret(),
    }),
  });
  const json = await res.json();
  if (!json.access_token) throw new Error('鍵を作れませんでした: ' + JSON.stringify(json));
  return json.access_token;
}

async function api(token, method, url, body, project) {
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(project && { 'x-goog-user-project': project }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { ok: res.ok, status: res.status, body: text ? JSON.parse(text) : {} };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const suffix = Math.random().toString(36).slice(2, 6);
  let projectId = process.argv[2] || `benkyo-no-ki-${suffix}`;

  // 1. プロジェクト
  log(`プロジェクトを用意します（${projectId}）`);
  const list = fb('projects:list');
  const existing = (list.result ?? []).find((p) => p.projectId === projectId || p.displayName === 'Focus Forest');
  if (existing) {
    projectId = existing.projectId;
    console.log(`  すでにあるプロジェクトを使います：${projectId}`);
  } else {
    fb(`projects:create ${projectId} --display-name "Focus Forest"`);
    console.log('  作成しました');
  }
  writeFileSync(join(root, '.firebaserc'), JSON.stringify({ projects: { default: projectId } }, null, 2) + '\n');

  // 2. ウェブアプリと設定
  log('アプリを登録して、設定を書きこみます');
  const apps = fb(`apps:list WEB --project ${projectId}`).result ?? [];
  let appId = apps[0]?.appId;
  if (!appId) appId = fb(`apps:create WEB benkyo-no-ki --project ${projectId}`).result.appId;
  const sdk = fb(`apps:sdkconfig WEB ${appId} --project ${projectId}`).result;
  const conf = sdk.sdkConfig ?? sdk;
  const file = join(root, 'src', 'lib', 'firebase.js');
  let src = readFileSync(file, 'utf8');
  for (const key of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']) {
    src = src.replace(new RegExp(`(  ${key}: )'[^']*',`), `$1'${conf[key] ?? ''}',`);
  }
  writeFileSync(file, src);
  console.log('  src/lib/firebase.js に書きこみました');

  const token = await accessToken();

  // 3. 必要な API を有効にする
  log('Google Cloud の API を有効にします');
  for (const svc of ['firestore.googleapis.com', 'identitytoolkit.googleapis.com']) {
    const r = await api(token, 'POST', `https://serviceusage.googleapis.com/v1/projects/${projectId}/services/${svc}:enable`, {}, projectId);
    console.log(`  ${svc}: ${r.ok ? 'OK' : r.status}`);
  }
  await sleep(15000);

  // 4. Firestore（東京）
  log('データベース（Firestore・東京）を作ります');
  const db = fb(`firestore:databases:create "(default)" --location asia-northeast1 --project ${projectId}`, { allowFail: true });
  console.log(db.status === 'error' && !/already exists/i.test(db.error) ? '  ' + db.error.slice(0, 300) : '  OK');
  await sleep(5000);

  // 5. ルールを公開
  log('Firestore のルールを公開します');
  const rules = fb(`deploy --only firestore:rules --project ${projectId}`, { json: false, allowFail: true });
  console.log(typeof rules === 'string' ? '  OK' : '  ' + rules.error.slice(0, 400));

  // 6. ログイン方法（匿名・メール/パスワード）を有効にする
  log('ログイン方法（ゲスト・メールとパスワード）を有効にします');
  const cfgUrl = `https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config`;
  let r = await api(token, 'GET', cfgUrl, null, projectId);
  if (!r.ok) {
    // Authentication の「始める」と同じ初期化
    await api(token, 'POST', `https://identitytoolkit.googleapis.com/v2/projects/${projectId}/identityPlatform:initializeAuth`, {}, projectId);
    await sleep(3000);
  }
  r = await api(
    token,
    'PATCH',
    `${cfgUrl}?updateMask=signIn.anonymous.enabled,signIn.email.enabled,signIn.email.passwordRequired`,
    { signIn: { anonymous: { enabled: true }, email: { enabled: true, passwordRequired: true } } },
    projectId
  );
  console.log(r.ok ? '  OK' : `  うまくいきませんでした（${r.status}）: ${JSON.stringify(r.body).slice(0, 300)}`);

  log('完了しました');
  console.log(`  コンソール： https://console.firebase.google.com/project/${projectId}/overview`);
  console.log('  写真（Storage）は Blaze プランが必要なため、ここでは作っていません');
}

main().catch((e) => {
  console.error('\n✖ 止まりました：', e.message);
  if (!existsSync(join(homedir(), '.config', 'configstore', 'firebase-tools.json'))) {
    console.error('  先に firebase login をしてください');
  }
  process.exit(1);
});
