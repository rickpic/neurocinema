// Accounts and per-account media storage. Isolation by construction: every media path is derived from the
// account id of the authenticated session plus a validated opaque media id, never from a client-supplied path.
// Layout (APP_DATA, default app/data):  accounts.json   accounts/<accountId>/media/<mediaId>/{video.mp4,captions.vtt,meta.json}
//                                        accounts/<accountId>/trash/<mediaId>/...
import { scrypt, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { promises as fs, constants as FC } from 'node:fs';
import path from 'node:path';

export const ID_RE = /^[a-f0-9]{32}$/;
const SCRYPT = { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, KEYLEN = 32;
const kdf = (pw, salt, o = SCRYPT) => new Promise((res, rej) => scrypt(pw.normalize('NFC'), salt, KEYLEN, o, (e, k) => e ? rej(e) : res(k)));
export const newId = () => randomBytes(16).toString('hex');

export class Store {
  constructor(root) { this.root = path.resolve(root); this.accFile = path.join(this.root, 'accounts.json'); this.dummySalt = randomBytes(16); }
  async init() { await fs.mkdir(path.join(this.root, 'accounts'), { recursive: true, mode: 0o700 }); try { await fs.access(this.accFile); } catch { await this.#write(this.accFile, []); } }
  async #write(file, obj) { const tmp = `${file}.${process.pid}.${Date.now()}.tmp`; await fs.writeFile(tmp, JSON.stringify(obj, null, 1), { mode: 0o600 }); await fs.rename(tmp, file); } // atomic replace
  async accounts() { return JSON.parse(await fs.readFile(this.accFile, 'utf8')); }

  async createAccount(username, password) {
    if (!/^[a-z0-9_.-]{3,32}$/.test(username)) throw new Error('username: 3-32 chars [a-z0-9_.-]');
    if (typeof password !== 'string' || password.length < 12) throw new Error('password: at least 12 characters');
    const list = await this.accounts(); if (list.some(a => a.username === username)) throw new Error('username already exists');
    const salt = randomBytes(16), hash = await kdf(password, salt);
    const acc = { id: newId(), username, kdf: { alg: 'scrypt', ...SCRYPT, keylen: KEYLEN }, salt: salt.toString('base64'), hash: hash.toString('base64'), created: new Date().toISOString() };
    list.push(acc); await this.#write(this.accFile, list);
    await fs.mkdir(path.join(this.accDir(acc.id), 'media'), { recursive: true, mode: 0o700 }); await fs.mkdir(path.join(this.accDir(acc.id), 'trash'), { recursive: true, mode: 0o700 });
    return { id: acc.id, username };
  }
  async setPassword(username, password) {  // admin reset (CLI) and the end of a verified change
    if (typeof password !== 'string' || password.length < 12) throw new Error('password: at least 12 characters');
    const list = await this.accounts(); const acc = list.find(a => a.username === username); if (!acc) throw new Error('no such account');
    const salt = randomBytes(16); acc.salt = salt.toString('base64'); acc.hash = (await kdf(password, salt)).toString('base64'); acc.kdf = { alg: 'scrypt', ...SCRYPT, keylen: KEYLEN }; acc.passwordChanged = new Date().toISOString();
    await this.#write(this.accFile, list); return { id: acc.id, username };
  }
  // constant work whether or not the user exists (no username enumeration by timing)
  async verify(username, password) {
    const acc = (await this.accounts()).find(a => a.username === username);
    const salt = acc ? Buffer.from(acc.salt, 'base64') : this.dummySalt; const k = await kdf(String(password ?? ''), salt);
    if (!acc) return null; const h = Buffer.from(acc.hash, 'base64');
    return h.length === k.length && timingSafeEqual(h, k) ? { id: acc.id, username: acc.username } : null;
  }

  accDir(accountId) { if (!ID_RE.test(accountId)) throw new Error('bad account id'); return path.join(this.root, 'accounts', accountId); }
  mediaDir(accountId, mediaId, where = 'media') { if (!ID_RE.test(mediaId)) return null; return path.join(this.accDir(accountId), where, mediaId); }

  async list(accountId) {
    const dir = path.join(this.accDir(accountId), 'media'); const out = [];
    for (const id of await fs.readdir(dir).catch(() => [])) { if (!ID_RE.test(id)) continue; const m = await this.meta(accountId, id); if (m) out.push(m); }
    return out.sort((a, b) => a.added < b.added ? 1 : -1);
  }
  async meta(accountId, mediaId) { const d = this.mediaDir(accountId, mediaId); if (!d) return null; try { return JSON.parse(await fs.readFile(path.join(d, 'meta.json'), 'utf8')); } catch { return null; } }
  // only fixed file names are ever served
  async file(accountId, mediaId, name) {
    if (!['video.mp4', 'captions.vtt'].includes(name)) return null; const d = this.mediaDir(accountId, mediaId); if (!d) return null;
    const f = path.join(d, name); try { const st = await fs.stat(f); return st.isFile() ? { path: f, size: st.size } : null; } catch { return null; }
  }
  async trash(accountId, mediaId) { const d = this.mediaDir(accountId, mediaId); if (!d || !(await this.meta(accountId, mediaId))) return false; await fs.rename(d, this.mediaDir(accountId, mediaId, 'trash')); return true; }

  // import a local file into one account (CLI only, never over HTTP); media are immutable once imported
  async importMedia(accountId, { video, captions, title, lang = 'it', source = null, provenance = {}, burnedSubtitles = false }) {
    const id = newId(), d = this.mediaDir(accountId, id); await fs.mkdir(d, { recursive: true, mode: 0o700 });
    // APFS clone (copy-on-write): no extra disk, yet an independent file; a hard link would change if the source were re-encoded in place
    const put = async (src, name) => fs.copyFile(src, path.join(d, name), FC.COPYFILE_EXCL | FC.COPYFILE_FICLONE);
    await put(video, 'video.mp4'); if (captions) await put(captions, 'captions.vtt');
    const sha = createHash('sha256'); for await (const c of (await fs.open(path.join(d, 'video.mp4'))).createReadStream()) sha.update(c);
    const st = await fs.stat(path.join(d, 'video.mp4'));
    const meta = { id, title, lang, bytes: st.size, sha256: sha.digest('hex'), captions: !!captions, burnedSubtitles: !!burnedSubtitles, source, provenance, added: new Date().toISOString() };
    await fs.writeFile(path.join(d, 'meta.json'), JSON.stringify(meta, null, 1), { mode: 0o600 }); return meta;
  }
}
export const sha256 = s => createHash('sha256').update(s).digest('hex');
