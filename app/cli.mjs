#!/usr/bin/env node
// Local administration, never exposed over HTTP.
//   node app/cli.mjs create-account <username> [--generate]   password from stdin (one line), or --generate a random one
//   node app/cli.mjs import <username> <video.mp4> --title "..." [--captions file.vtt] [--lang it] [--source "..."] [--burned-subtitles]
//   node app/cli.mjs list <username>
//   node app/cli.mjs set-password <username>                 new password from stdin (admin reset)
// --generate prints nothing secret: it writes the password to APP_DATA/test_credentials.json (mode 0600) for test accounts.
import { promises as fs } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Store } from './lib/store.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), DATA = process.env.APP_DATA || path.join(HERE, 'data');
const store = new Store(DATA); await store.init();
const [cmd, user, ...rest] = process.argv.slice(2);
const opt = k => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : undefined; };
const accId = async u => { const a = (await store.accounts()).find(a => a.username === u); if (!a) throw new Error(`no account ${u}`); return a.id; };
const readLine = async () => { let s = ''; for await (const c of process.stdin) { s += c; if (s.includes('\n')) break; } return s.split('\n')[0]; };

if (cmd === 'create-account') {
  let pw;
  if (rest.includes('--generate')) {
    pw = randomBytes(18).toString('base64url'); const f = path.join(DATA, 'test_credentials.json');
    const cur = await fs.readFile(f, 'utf8').then(JSON.parse).catch(() => ({})); cur[user] = { password: pw, note: 'synthetic test account', created: new Date().toISOString() };
    await fs.writeFile(f, JSON.stringify(cur, null, 1), { mode: 0o600 }); await fs.chmod(f, 0o600);
  } else pw = await readLine();
  const a = await store.createAccount(user, pw); console.log(`account ${a.username} created${rest.includes('--generate') ? ' (password in test_credentials.json)' : ''}`);
} else if (cmd === 'import') {
  const video = rest[0], title = opt('--title'); if (!video || !title) throw new Error('usage: import <username> <video.mp4> --title "..."');
  const m = await store.importMedia(await accId(user), { video: path.resolve(video), captions: opt('--captions') && path.resolve(opt('--captions')), title, lang: opt('--lang') || 'it', source: opt('--source') || null, burnedSubtitles: rest.includes('--burned-subtitles') });
  console.log(`imported ${m.title} for ${user}: ${(m.bytes / 1e6).toFixed(1)} MB, sha256 ${m.sha256.slice(0, 16)}…`);
} else if (cmd === 'set-password') {  // admin reset on the host machine: new password from stdin
  const a = await store.setPassword(user, await readLine()); console.log(`password of ${a.username} reset`);
} else if (cmd === 'list') {
  for (const m of await store.list(await accId(user))) console.log(`${m.id}  ${m.title}  ${(m.bytes / 1e6).toFixed(1)} MB  ${m.added}`);
} else { console.error('commands: create-account | set-password | import | list'); process.exit(2); }
