/**
 * Mini CMS + Landing Page Builder
 * --------------------------------
 * Backend API berbasis Node.js + Express.
 * Database disimpan sebagai file JSON di folder /database (tidak dapat diakses publik).
 *
 * Menjalankan:  npm install  ->  npm start  ->  buka http://localhost:3000
 * Admin Panel:  http://localhost:3000/admin
 */
'use strict';

let express;
try {
  express = require('express');
} catch (e) {
  console.error('\n[!] Modul "express" belum terpasang.');
  console.error('    Jalankan perintah berikut di folder project, lalu coba lagi:\n');
  console.error('      npm install\n');
  process.exit(1);
}

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const seed = require('./seed');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DB_DIR = path.join(ROOT, 'database');
const UPLOAD_DIR = path.join(ROOT, 'public', 'assets', 'uploads');
const SESSION_COOKIE = 'cms_session';
const SESSION_HOURS = 12;
const REMEMBER_DAYS = 30;
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);

/* ============================================================
 * 1. PENYIMPANAN JSON (JSON Store)
 * ============================================================ */
const COLLECTIONS = ['users', 'pages', 'settings', 'menus', 'posts', 'media', 'activity', 'messages', 'sessions'];
const DEFAULT_DATA = {
  users: () => seed.users(),
  pages: () => seed.pages(new Date().toISOString()),
  settings: () => seed.settings(),
  menus: () => seed.menus(),
  posts: () => seed.posts(new Date().toISOString()),
  media: () => [],
  activity: () => [],
  messages: () => [],
  sessions: () => []
};

const cache = {};

function dbPath(name) {
  return path.join(DB_DIR, name + '.json');
}

function load(name) {
  if (cache[name]) return cache[name];
  const file = dbPath(name);
  let data = null;
  if (fs.existsSync(file)) {
    try {
      data = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (err) {
      // File rusak: simpan salinannya agar tidak hilang, lalu pakai data default.
      fs.copyFileSync(file, file + '.corrupted-' + Date.now());
      console.error(`[!] ${name}.json rusak dan tidak dapat dibaca. File lama disalin sebagai cadangan.`);
    }
  }
  if (data === null) data = DEFAULT_DATA[name]();
  cache[name] = data;
  persist(name);
  return data;
}

function persist(name) {
  const tmp = dbPath(name) + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(cache[name], null, 2));
  fs.renameSync(tmp, dbPath(name));
}

function save(name) {
  persist(name);
}

function uid(prefix) {
  return prefix + '_' + crypto.randomBytes(5).toString('hex');
}

function initDatabase() {
  fs.mkdirSync(DB_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const fresh = COLLECTIONS.filter((c) => !fs.existsSync(dbPath(c)));
  COLLECTIONS.forEach(load);
  if (fresh.length) {
    console.log('[i] Database awal dibuat: ' + fresh.join(', '));
    console.log('    Login Super Admin pertama ->  username: admin   password: admin123');
  }
}

/* ============================================================
 * 2. UTIL & VALIDASI
 * ============================================================ */
const str = (v, max = 500) => (v === undefined || v === null ? '' : String(v)).slice(0, max);
const bad = (res, message, status = 400) => res.status(status).json({ error: message });

function normalizeSlug(raw) {
  let s = str(raw, 120).trim().toLowerCase().replace(/\\/g, '/');
  if (!s || s === 'home' || s === 'index') return '/';
  s = '/' + s.replace(/^\/+/, '').replace(/\/+$/, '');
  s = s.replace(/[^a-z0-9\-\/\u00C0-\u024F]/g, '-').replace(/-+/g, '-').replace(/\/+/g, '/');
  if (s === '//') s = '/';
  return s || '/';
}

function validHex(v) {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(v || ''));
}

const BLOCK_TYPES = ['hero', 'slider', 'heading', 'text', 'richtext', 'image', 'button', 'video', 'columns', 'cards', 'gallery', 'testimonials', 'faq', 'posts', 'contact', 'html', 'divider', 'spacer', 'icon'];
const STYLE_PAD = ['none', 'sm', 'md', 'lg', 'xl'];
const STYLE_ALIGN = ['', 'left', 'center', 'right'];
const STYLE_CONTAINER = ['', 'narrow', 'wide', 'full'];
const FONTS = ['Plus Jakarta Sans', 'Inter', 'Poppins', 'Manrope', 'DM Sans', 'Nunito', 'Rubik', 'Roboto', 'Lora', 'Playfair Display'];
const RATIOS = ['1:1', '1:2', '2:1', '1:1:1', '1:2:1'];

function safeId(v, prefix) {
  return /^[A-Za-z0-9_-]{1,64}$/.test(String(v || '')) ? String(v) : uid(prefix);
}

function cleanStyle(s) {
  s = s && typeof s === 'object' ? s : {};
  return {
    bg: validHex(s.bg) ? s.bg : '',
    textColor: validHex(s.textColor) ? s.textColor : '',
    align: STYLE_ALIGN.includes(s.align) ? s.align : '',
    padding: STYLE_PAD.includes(s.padding) ? s.padding : 'md',
    container: STYLE_CONTAINER.includes(s.container) ? s.container : '',
    hidden: !!s.hidden
  };
}

// Membersihkan nilai konten secara rekursif (hanya tipe data sederhana yang diizinkan).
function cleanValue(v, depth) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean') return !!v;
  if (typeof v === 'string') return v.slice(0, 50000);
  if (Array.isArray(v)) {
    if (depth > 4) return [];
    return v.slice(0, 100).map((x) => cleanValue(x, depth + 1));
  }
  if (typeof v === 'object') {
    if (depth > 4) return {};
    const out = {};
    let count = 0;
    for (const k of Object.keys(v)) {
      if (count++ > 60) break;
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(k)) continue;
      out[k] = cleanValue(v[k], depth + 1);
    }
    return out;
  }
  return '';
}

const seenIds = new Set();
function cleanBlock(b, depth) {
  if (!b || typeof b !== 'object' || !BLOCK_TYPES.includes(b.type)) return null;
  let id = safeId(b.id, 'blk');
  while (seenIds.has(id)) id = uid('blk');
  seenIds.add(id);
  const block = { id, type: b.type, content: {}, style: cleanStyle(b.style) };
  const c = b.content && typeof b.content === 'object' ? b.content : {};
  for (const k of Object.keys(c)) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(k)) continue;
    if (b.type === 'html' && k === 'html') { block.content[k] = str(c[k], 60000); continue; }
    block.content[k] = cleanValue(c[k], 0);
  }
  if (b.type === 'columns') {
    const ratio = RATIOS.includes(c.ratio) ? c.ratio : '1:1';
    const count = ratio.split(':').length;
    const cols = Array.isArray(c.columns) ? c.columns.slice(0, count) : [];
    while (cols.length < count) cols.push({});
    block.content.ratio = ratio;
    block.content.columns = cols.map((col) => {
      col = col && typeof col === 'object' ? col : {};
      let cid = safeId(col.id, 'col');
      while (seenIds.has(cid)) cid = uid('col');
      seenIds.add(cid);
      const children = depth < 2 && Array.isArray(col.children) ? col.children : [];
      return { id: cid, children: children.slice(0, 40).map((x) => cleanBlock(x, depth + 1)).filter(Boolean) };
    });
  }
  return block;
}

function cleanSections(list) {
  seenIds.clear();
  if (!Array.isArray(list)) return [];
  return list.slice(0, 200).map((b) => cleanBlock(b, 0)).filter(Boolean);
}

function walkBlocks(blocks, fn, depth) {
  (blocks || []).forEach((b) => {
    fn(b, depth || 0);
    if (b.type === 'columns') (b.content.columns || []).forEach((c) => walkBlocks(c.children, fn, (depth || 0) + 1));
  });
}

function htmlSignatures(sections) {
  const out = [];
  walkBlocks(sections, (b) => { if (b.type === 'html') out.push(String(b.content.html || '')); });
  return out.sort();
}

function cleanPage(input, existing, user) {
  if (!input || typeof input !== 'object') return null;
  const title = str(input.title, 120).trim();
  if (!title) return { error: 'Judul halaman wajib diisi.' };
  const seo = input.seo && typeof input.seo === 'object' ? input.seo : {};
  return {
    value: {
      id: existing ? existing.id : uid('page'),
      title,
      slug: normalizeSlug(input.slug === undefined ? title : input.slug),
      status: input.status === 'published' ? 'published' : 'draft',
      seo: {
        title: str(seo.title, 120).trim() || title,
        description: str(seo.description, 320),
        featuredImage: str(seo.featuredImage, 500)
      },
      sections: cleanSections(input.sections),
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: user ? user.username : (existing ? existing.updatedBy : 'admin')
    }
  };
}

let currentUserForPosts = null; // diisi middleware sesi untuk setiap request

function cleanPost(input, existing, user) {
  if (!input || typeof input !== 'object') return { error: 'Data artikel tidak valid.' };
  const title = str(input.title, 160).trim();
  if (!title) return { error: 'Judul artikel wajib diisi.' };
  const status = input.status === 'published' ? 'published' : 'draft';
  const now = new Date().toISOString();
  const wasPublished = !!(existing && existing.status === 'published' && existing.publishedAt);
  return {
    value: {
      id: existing ? existing.id : uid('post'),
      title,
      slug: normalizeSlug(input.slug === undefined ? title : input.slug).replace(/^\//, ''),
      status,
      author: existing ? existing.author : (currentUserForPosts ? currentUserForPosts.username : 'admin'),
      featuredImage: str(input.featuredImage, 500),
      excerpt: str(input.excerpt, 500),
      content: str(input.content, 300000),
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      publishedAt: status === 'published' ? (wasPublished ? existing.publishedAt : now) : null
    }
  };
}

function cleanMenus(list) {
  if (!Array.isArray(list)) return { error: 'Format menu tidak valid.' };
  const value = list.slice(0, 60).map((m) => ({
    id: safeId(m && m.id, 'menu'),
    label: str(m && m.label, 80).trim() || 'Menu',
    url: str(m && m.url, 500).trim() || '/',
    target: m && m.target === '_blank' ? '_blank' : '_self'
  }));
  return { value };
}

function cleanSettings(input) {
  const base = seed.settings();
  const out = {};
  const walk = (defaults, src, dst) => {
    Object.keys(defaults).forEach((k) => {
      const d = defaults[k];
      if (d && typeof d === 'object') {
        dst[k] = {};
        walk(d, src && typeof src[k] === 'object' ? src[k] : {}, dst[k]);
      } else if (typeof d === 'boolean') {
        dst[k] = src ? !!src[k] : d;
      } else {
        const max = ['about', 'description', 'copyright'].includes(k) ? 600 : 300;
        dst[k] = src && src[k] !== undefined ? str(src[k], max) : d;
      }
    });
  };
  walk(base, input && typeof input === 'object' ? input : {}, out);
  if (!FONTS.includes(out.general.font)) out.general.font = 'Plus Jakarta Sans';
  if (!['light', 'dark'].includes(out.general.defaultTheme)) out.general.defaultTheme = 'light';
  if (!['0rem', '0.375rem', '0.75rem', '1rem', '1.5rem'].includes(out.general.radius)) out.general.radius = '0.75rem';
  if (!['boxed', 'full'].includes(out.general.layout)) out.general.layout = 'boxed';
  if (!validHex(out.colors.primary)) out.colors.primary = '#4f46e5';
  if (!validHex(out.colors.secondary)) out.colors.secondary = '#0ea5e9';
  return out;
}

/* ============================================================
 * 3. KEAMANAN: PASSWORD, SESI, HAK AKSES
 * ============================================================ */
function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), s, 64).toString('hex');
  return { salt: s, hash };
}

function verifyPassword(password, user) {
  try {
    const h = crypto.scryptSync(String(password), user.salt, 64);
    const stored = Buffer.from(user.hash, 'hex');
    return stored.length === h.length && crypto.timingSafeEqual(h, stored);
  } catch (e) {
    return false;
  }
}
const tokenHash = (t) => crypto.createHash('sha256').update(t).digest('hex');

function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > -1) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

function createSession(res, userId, remember) {
  const token = crypto.randomBytes(32).toString('hex');
  const ttl = remember ? REMEMBER_DAYS * 24 * 3600e3 : SESSION_HOURS * 3600e3;
  const sessions = load('sessions');
  sessions.push({ tokenHash: tokenHash(token), userId, expiresAt: Date.now() + ttl });
  save('sessions');
  const parts = [`${SESSION_COOKIE}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${Math.floor(ttl / 1000)}`];
  if (IS_PROD) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function destroySession(req, res) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (token) {
    cache.sessions = load('sessions').filter((s) => s.tokenHash !== tokenHash(token));
    save('sessions');
  }
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function pruneSessions() {
  const sessions = load('sessions');
  const next = sessions.filter((s) => s.expiresAt > Date.now());
  if (next.length !== sessions.length) { cache.sessions = next; save('sessions'); }
}

const RULES = [
  { m: ['GET'], re: /^\/site$/, access: 'public' },
  { m: ['POST'], re: /^\/contact$/, access: 'public' },
  { m: ['POST'], re: /^\/auth\/login$/, access: 'public' },
  { m: ['GET', 'POST'], re: /^\/auth\//, access: 'auth' },
  { m: ['GET'], re: /^\/(stats|activity|pages|posts|media|menus|settings)$/, access: 'auth' },
  { m: ['GET'], re: /^\/messages$/, roles: ['superadmin', 'admin'] },
  { m: ['GET', 'POST', 'PUT', 'DELETE'], re: /^\/(users|backup)/, roles: ['superadmin'] },
  { m: ['POST', 'PUT', 'DELETE'], re: /^\/media/, roles: ['superadmin', 'admin'] },
  { m: ['POST', 'DELETE'], re: /^\/(pages|posts|menus|settings)/, roles: ['superadmin', 'admin'] },
  { m: ['PUT'], re: /^\/(menus|settings)/, roles: ['superadmin', 'admin'] },
  { m: ['POST', 'PUT', 'DELETE'], re: /^\/(pages|posts)/, roles: ['superadmin', 'admin', 'editor'] }
];

function ruleFor(method, p) {
  return RULES.find((r) => r.m.includes(method) && r.re.test(p)) || null;
}

// Batasi percobaan login & pengiriman formulir kontak per alamat IP.
const attempts = { login: new Map(), contact: new Map() };
function rateLimit(kind, ip, max, windowMs) {
  const now = Date.now();
  const arr = (attempts[kind].get(ip) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) return false;
  arr.push(now);
  attempts[kind].set(ip, arr);
  return true;
}

/* ============================================================
 * 4. MIDDLEWARE
 * ============================================================ */
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use('/api', express.json({ limit: '40mb' }));

app.use('/api', (req, res, next) => {
  const p = req.path.replace(/\/+$/, '') || '/';
  const rule = ruleFor(req.method, p);

  if (!rule) return bad(res, 'Endpoint tidak ditemukan.', 404);

  // Proteksi CSRF ringan: permintaan non-GET harus same-origin dan berupa JSON.
  if (req.method !== 'GET' && !/^\/media\/upload$/.test(p)) {
    const origin = req.headers.origin;
    if (origin) {
      try {
        if (new URL(origin).host !== req.headers.host) return bad(res, 'Permintaan lintas situs ditolak.', 403);
      } catch (e) { return bad(res, 'Origin tidak valid.', 403); }
    }
    if (!/^application\/json/i.test(String(req.headers['content-type'] || ''))) {
      return bad(res, 'Permintaan harus menggunakan JSON.', 415);
    }
  }

  // Sesi aktif
  const token = parseCookies(req)[SESSION_COOKIE];
  req.user = null;
  if (token) {
    const s = load('sessions').find((x) => x.tokenHash === tokenHash(token) && x.expiresAt > Date.now());
    if (s) {
      const u = load('users').find((x) => x.id === s.userId && x.active);
      if (u) req.user = { id: u.id, username: u.username, fullName: u.fullName, role: u.role };
    }
  }
  currentUserForPosts = req.user;

  if (rule.access !== 'public') {
    if (!req.user) return bad(res, 'Sesi berakhir. Silakan login kembali.', 401);
    if (rule.roles && !rule.roles.includes(req.user.role)) return bad(res, 'Anda tidak memiliki hak akses untuk fitur ini.', 403);
  }
  next();
});

// Catat aktivitas otomatis setelah permintaan berhasil.
app.use('/api', (req, res, next) => {
  const p = req.path.replace(/\/+$/, '') || '/'; // dicatat sekarang: req.path berubah setelah middleware selesai
  res.on('finish', () => {
    if (req.method === 'GET' || res.statusCode >= 400 || !req.user) return;
    if (p === '/auth/login' || p === '/contact') return;
    logActivity(req.user, describe(req, p));
  });
  next();
});

function describe(req, p) {
  const b = req.body || {};
  const label = b.label || b.title || b.name || b.username || req.params.id || '';
  if (p === '/auth/logout') return ['logout', 'Keluar dari sistem', ''];
  if (p === '/auth/change-password') return ['user', 'Mengubah password', req.user.username];
  if (p === '/settings') return ['settings', 'Mengubah pengaturan website', ''];
  if (p === '/menus') return ['menu', 'Menyimpan menu navigasi', ''];
  if (p === '/backup/import') return ['backup', 'Memulihkan (restore) database', ''];
  if (p === '/backup/export') return ['backup', 'Mengekspor database', ''];
  if (p === '/media/upload') return ['media', 'Mengunggah media', String(req.headers['x-file-name'] || '')];
  if (p.startsWith('/pages')) return ['page', (req.method === 'POST' ? 'Membuat halaman' : req.method === 'DELETE' ? 'Menghapus halaman' : 'Menyimpan halaman'), label];
  if (p.startsWith('/posts')) return ['post', (req.method === 'POST' ? 'Membuat artikel' : req.method === 'DELETE' ? 'Menghapus artikel' : 'Menyimpan artikel'), label];
  if (p.startsWith('/users')) return ['user', (req.method === 'POST' ? 'Menambah pengguna' : req.method === 'DELETE' ? 'Menghapus pengguna' : 'Menyimpan pengguna'), label];
  if (p.startsWith('/media')) return ['media', req.method === 'DELETE' ? 'Menghapus media' : 'Menyunting media', label];
  return ['settings', 'Perubahan data', label];
}

function logActivity(user, [type, action, detail]) {
  const list = load('activity');
  list.unshift({ id: uid('act'), time: new Date().toISOString(), user: user.username, role: user.role, type, action, detail: String(detail).slice(0, 120) });
  cache.activity = list.slice(0, 300);
  save('activity');
}

const publicUser = (u) => ({ id: u.id, username: u.username, fullName: u.fullName, role: u.role, active: u.active, createdAt: u.createdAt });

/* ============================================================
 * 5. API PUBLIK (dipakai frontend website)
 * ============================================================ */
app.get('/api/site', (req, res) => {
  const pages = load('pages').filter((p) => p.status === 'published').map((p) => ({ ...p, sections: p.sections }));
  const posts = load('posts').filter((p) => p.status === 'published')
    .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));
  res.json({ settings: load('settings'), menus: load('menus'), pages, posts });
});

app.get('/api/contact', (req, res) => res.json({ ok: true }));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
app.post('/api/contact', (req, res) => {
  const ip = req.ip || 'local';
  if (!rateLimit('contact', ip, 5, 10 * 60e3)) return bad(res, 'Terlalu banyak pesan terkirim. Coba lagi dalam beberapa menit.', 429);
  const b = req.body || {};
  const name = str(b.name, 100).trim();
  const email = str(b.email, 150).trim();
  const message = str(b.message, 5000).trim();
  if (name.length < 2) return bad(res, 'Nama minimal 2 karakter.');
  if (!EMAIL_RE.test(email)) return bad(res, 'Alamat email tidak valid.');
  if (message.length < 10) return bad(res, 'Pesan minimal 10 karakter.');
  const list = load('messages');
  list.unshift({ id: uid('msg'), time: new Date().toISOString(), name, email, subject: str(b.subject, 150).trim(), message, page: str(b.page, 120) });
  cache.messages = list.slice(0, 500);
  save('messages');
  res.json({ ok: true, message: 'Pesan berhasil dikirim.' });
});

/* ============================================================
 * 6. AUTENTIKASI
 * ============================================================ */
app.post('/api/auth/login', (req, res) => {
  const ip = req.ip || 'local';
  if (!rateLimit('login', ip, 10, 15 * 60e3)) return bad(res, 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.', 429);
  const username = str((req.body || {}).username, 60).trim().toLowerCase();
  const password = String((req.body || {}).password || '').slice(0, 200);
  if (!username || !password) return bad(res, 'Username dan password wajib diisi.');
  const user = load('users').find((u) => u.username.toLowerCase() === username);
  // Waktu respons dibuat seragam agar username yang ada tidak bisa ditebak.
  const fallback = hashPassword(password, '00000000000000000000000000000000');
  const ok = user ? verifyPassword(password, user) : (fallback, false);
  if (!user || !ok) return bad(res, 'Username atau password salah.', 401);
  if (!user.active) return bad(res, 'Akun ini dinonaktifkan. Hubungi Super Admin.', 403);
  createSession(res, user.id, !!(req.body || {}).remember);
  logActivity(publicUser(user), ['login', 'Login ke sistem', '']);
  res.json({ user: publicUser(user) });
});

app.get('/api/auth/me', (req, res) => res.json({ user: req.user }));

app.post('/api/auth/logout', (req, res) => {
  const u = req.user;
  destroySession(req, res);
  if (u) logActivity(u, ['logout', 'Keluar dari sistem', '']);
  res.json({ ok: true });
});

app.post('/api/auth/change-password', (req, res) => {
  const b = req.body || {};
  const users = load('users');
  const user = users.find((u) => u.id === req.user.id);
  if (!user || !verifyPassword(String(b.current || '').slice(0, 200), user)) return bad(res, 'Password lama salah.');
  const next = String(b.next || '');
  if (next.length < 8) return bad(res, 'Password baru minimal 8 karakter.');
  if (next === b.current) return bad(res, 'Password baru harus berbeda dari password lama.');
  Object.assign(user, hashPassword(next));
  save('users');
  // Akhiri sesi lain milik pengguna ini.
  cache.sessions = load('sessions').filter((s) => {
    if (s.userId !== user.id) return true;
    return s.tokenHash === tokenHash(parseCookies(req)[SESSION_COOKIE] || '');
  });
  save('sessions');
  res.json({ ok: true });
});

/* ============================================================
 * 7. STATISTIK, AKTIVITAS, PESAN
 * ============================================================ */
app.get('/api/stats', (req, res) => {
  const pages = load('pages');
  const posts = load('posts');
  res.json({
    pages: { total: pages.length, published: pages.filter((p) => p.status === 'published').length },
    posts: { total: posts.length, published: posts.filter((p) => p.status === 'published').length },
    users: load('users').length,
    media: load('media').length,
    messages: load('messages').length
  });
});

app.get('/api/activity', (req, res) => {
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
  res.json(load('activity').slice(0, limit));
});

app.get('/api/messages', (req, res) => res.json(load('messages').slice(0, 50)));

/* ============================================================
 * 8. HALAMAN (CRUD)
 * ============================================================ */
app.get('/api/pages', (req, res) => res.json(load('pages')));

app.post('/api/pages', (req, res) => {
  const pages = load('pages');
  const r = cleanPage(req.body, null, req.user);
  if (r.error) return bad(res, r.error);
  if (pages.some((p) => p.slug === r.value.slug)) r.value.slug = uniqueSlug(pages.map((p) => p.slug), r.value.slug);
  pages.unshift(r.value);
  save('pages');
  res.status(201).json(r.value);
});

function uniqueSlug(existing, slug) {
  if (!existing.includes(slug)) return slug;
  const base = slug === '/' ? '/halaman' : slug.replace(/-\d+$/, '');
  let i = 2;
  const candidate = () => (base === '/' ? `/halaman-${i}` : `${base}-${i}`);
  while (existing.includes(candidate())) i++;
  return candidate();
}

app.put('/api/pages/:id', (req, res) => {
  const pages = load('pages');
  const existing = pages.find((p) => p.id === req.params.id);
  if (!existing) return bad(res, 'Halaman tidak ditemukan.', 404);

  // Editor hanya boleh menyunting konten, bukan struktur halaman atau blok HTML kustom.
  if (req.user.role === 'editor') {
    if (req.body && req.body.slug !== undefined && normalizeSlug(req.body.slug) !== existing.slug) return bad(res, 'Editor tidak diizinkan mengubah URL/slug halaman.', 403);
    const before = htmlSignatures(existing.sections);
    const after = htmlSignatures(req.body && req.body.sections);
    if (before.length !== after.length || before.some((h, i) => h !== after[i])) return bad(res, 'Editor tidak diizinkan mengubah blok HTML kustom.', 403);
  }

  const r = cleanPage(req.body, existing, req.user);
  if (r.error) return bad(res, r.error);
  if (pages.some((p) => p.id !== existing.id && p.slug === r.value.slug)) return bad(res, 'Slug/URL sudah digunakan halaman lain. Gunakan URL yang berbeda.');
  Object.assign(existing, r.value);
  save('pages');
  res.json(existing);
});

app.delete('/api/pages/:id', (req, res) => {
  const pages = load('pages');
  const idx = pages.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return bad(res, 'Halaman tidak ditemukan.', 404);
  pages.splice(idx, 1);
  save('pages');
  res.json({ ok: true });
});

/* ============================================================
 * 9. ARTIKEL / BLOG
 * ============================================================ */
app.get('/api/posts', (req, res) => {
  res.json(load('posts').slice().sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)));
});

app.post('/api/posts', (req, res) => {
  const posts = load('posts');
  const r = cleanPost(req.body, null, req.user);
  if (r.error) return bad(res, r.error);
  if (posts.some((p) => p.slug === r.value.slug)) r.value.slug = uniqueSlug(posts.map((p) => p.slug), r.value.slug);
  posts.unshift(r.value);
  save('posts');
  res.status(201).json(r.value);
});

app.put('/api/posts/:id', (req, res) => {
  const posts = load('posts');
  const existing = posts.find((p) => p.id === req.params.id);
  if (!existing) return bad(res, 'Artikel tidak ditemukan.', 404);
  const r = cleanPost(req.body, existing, req.user);
  if (r.error) return bad(res, r.error);
  if (posts.some((p) => p.id !== existing.id && p.slug === r.value.slug)) return bad(res, 'Slug artikel sudah digunakan.');
  Object.assign(existing, r.value);
  save('posts');
  res.json(existing);
});

app.delete('/api/posts/:id', (req, res) => {
  const posts = load('posts');
  const idx = posts.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return bad(res, 'Artikel tidak ditemukan.', 404);
  posts.splice(idx, 1);
  save('posts');
  res.json({ ok: true });
});

/* ============================================================
 * 10. MENU NAVIGASI
 * ============================================================ */
app.get('/api/menus', (req, res) => res.json(load('menus')));

app.put('/api/menus', (req, res) => {
  const r = cleanMenus(req.body);
  if (r.error) return bad(res, r.error);
  cache.menus = r.value;
  save('menus');
  res.json(r.value);
});

/* ============================================================
 * 11. PENGATURAN WEBSITE
 * ============================================================ */
app.get('/api/settings', (req, res) => res.json(load('settings')));

app.put('/api/settings', (req, res) => {
  cache.settings = cleanSettings(req.body);
  save('settings');
  res.json(cache.settings);
});

/* ============================================================
 * 12. MEDIA LIBRARY
 * ============================================================ */
const EXT_BY_MIME = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/avif': 'avif',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/ogg': 'ogg', 'video/quicktime': 'mov'
};
const KIND = { png: 'image', jpg: 'image', gif: 'image', webp: 'image', avif: 'image', mp4: 'video', webm: 'video', ogg: 'video', mov: 'video' };
const MAX_SIZE = { image: 20 * 1024 * 1024, video: 80 * 1024 * 1024 };

app.get('/api/media', (req, res) => res.json(load('media')));

app.post('/api/media/upload', express.raw({ type: () => true, limit: '85mb' }), (req, res) => {
  const mime = String(req.headers['x-file-type'] || '').split(';')[0].trim().toLowerCase();
  const ext = EXT_BY_MIME[mime];
  if (!ext) return bad(res, 'Tipe file tidak diizinkan. Hanya gambar (PNG, JPG, GIF, WebP, AVIF) dan video (MP4, WebM, OGG, MOV).');
  if (!req.body || !req.body.length) return bad(res, 'File kosong.');
  if (req.body.length > MAX_SIZE[KIND[ext]]) return bad(res, `Ukuran file melebihi batas (${KIND[ext] === 'image' ? '20 MB' : '80 MB'}).`);

  // Pastikan isi file sesuai tipenya (magic number) agar file berbahaya tidak sempat terkirim.
  const magic = req.body.slice(0, 16);
  const signatures = {
    png: magic.slice(0, 8).toString('hex') === '89504e470d0a1a0a',
    jpg: magic[0] === 0xff && magic[1] === 0xd8,
    gif: magic.slice(0, 3).toString() === 'GIF',
    webp: magic.slice(0, 4).toString() === 'RIFF' && magic.slice(8, 12).toString() === 'WEBP',
    avif: magic.slice(4, 12).toString() === 'ftypavif',
    mp4: magic.slice(4, 8).toString() === 'ftyp',
    webm: magic.slice(0, 4).toString('hex') === '1a45dfa3',
    ogg: magic.slice(0, 4).toString() === 'OggS',
    mov: magic.slice(4, 8).toString() === 'ftyp'
  };
  if (!signatures[ext]) return bad(res, 'Isi file tidak sesuai dengan tipe yang diklaim.');

  const original = path.basename(String(req.headers['x-file-name'] || 'file')).replace(/[^\w.\- \u00C0-\u024F]/g, '').slice(0, 120) || 'file';
  const file = Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex') + '.' + ext;
  fs.writeFileSync(path.join(UPLOAD_DIR, file), req.body);
  const item = {
    id: uid('med'), name: original, file, url: '/uploads/' + file, mime, ext,
    size: req.body.length, type: KIND[ext], group: 'Umum',
    createdAt: new Date().toISOString(), uploadedBy: req.user.username
  };
  const media = load('media');
  media.unshift(item);
  save('media');
  res.status(201).json(item);
});

app.put('/api/media/:id', (req, res) => {
  const item = load('media').find((m) => m.id === req.params.id);
  if (!item) return bad(res, 'Media tidak ditemukan.', 404);
  const b = req.body || {};
  if (b.name !== undefined) item.name = str(b.name, 120).trim() || item.name;
  if (b.group !== undefined) item.group = str(b.group, 60).trim() || 'Umum';
  save('media');
  res.json(item);
});

app.delete('/api/media/:id', (req, res) => {
  const media = load('media');
  const idx = media.findIndex((m) => m.id === req.params.id);
  if (idx === -1) return bad(res, 'Media tidak ditemukan.', 404);
  const [item] = media.splice(idx, 1);
  try { fs.unlinkSync(path.join(UPLOAD_DIR, item.file)); } catch (e) { /* file sudah tidak ada */ }
  save('media');
  res.json({ ok: true });
});

/* ============================================================
 * 13. MANAJEMEN PENGGUNA
 * ============================================================ */
const ROLES = ['superadmin', 'admin', 'editor'];
const activeSuperAdmins = (exceptId) => load('users').filter((u) => u.role === 'superadmin' && u.active && u.id !== exceptId).length;

app.get('/api/users', (req, res) => res.json(load('users').map(publicUser)));

app.post('/api/users', (req, res) => {
  const b = req.body || {};
  const username = str(b.username, 32).trim();
  const password = String(b.password || '');
  if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) return bad(res, 'Username harus 3-32 karakter (huruf, angka, titik, garis bawah, garis).');
  if (load('users').some((u) => u.username.toLowerCase() === username.toLowerCase())) return bad(res, 'Username sudah digunakan.');
  if (password.length < 8) return bad(res, 'Password minimal 8 karakter.');
  if (!ROLES.includes(b.role)) return bad(res, 'Hak akses tidak valid.');
  const user = Object.assign({ id: uid('usr'), username, fullName: str(b.fullName, 80).trim(), role: b.role, active: b.active !== false, createdAt: new Date().toISOString() }, hashPassword(password));
  load('users').push(user);
  save('users');
  res.status(201).json(publicUser(user));
});

app.put('/api/users/:id', (req, res) => {
  const b = req.body || {};
  const users = load('users');
  const user = users.find((u) => u.id === req.params.id);
  if (!user) return bad(res, 'Pengguna tidak ditemukan.', 404);
  const isSelf = user.id === req.user.id;

  const role = b.role === undefined ? user.role : b.role;
  const active = b.active === undefined ? user.active : !!b.active;
  if (!ROLES.includes(role)) return bad(res, 'Hak akses tidak valid.');
  if (isSelf && (role !== 'superadmin' || !active)) return bad(res, 'Anda tidak dapat mengubah hak akses atau menonaktifkan akun yang sedang digunakan.');
  if (user.role === 'superadmin' && (role !== 'superadmin' || !active) && activeSuperAdmins(user.id) === 0) {
    return bad(res, 'Tidak dapat mengubah Super Admin terakhir yang aktif.');
  }
  if (b.username !== undefined) {
    const username = str(b.username, 32).trim();
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) return bad(res, 'Username harus 3-32 karakter (huruf, angka, titik, garis bawah, garis).');
    if (users.some((u) => u.id !== user.id && u.username.toLowerCase() === username.toLowerCase())) return bad(res, 'Username sudah digunakan.');
    user.username = username;
  }
  if (b.fullName !== undefined) user.fullName = str(b.fullName, 80).trim();
  if (b.password) {
    if (String(b.password).length < 8) return bad(res, 'Password minimal 8 karakter.');
    Object.assign(user, hashPassword(String(b.password)));
  }
  user.role = role;
  user.active = active;
  save('users');
  res.json(publicUser(user));
});

app.delete('/api/users/:id', (req, res) => {
  const users = load('users');
  const idx = users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return bad(res, 'Pengguna tidak ditemukan.', 404);
  const user = users[idx];
  if (user.id === req.user.id) return bad(res, 'Anda tidak dapat menghapus akun yang sedang digunakan.');
  if (user.role === 'superadmin' && activeSuperAdmins(user.id) === 0) return bad(res, 'Tidak dapat menghapus Super Admin terakhir.');
  users.splice(idx, 1);
  cache.sessions = load('sessions').filter((s) => s.userId !== user.id);
  save('users');
  save('sessions');
  res.json({ ok: true });
});

/* ============================================================
 * 14. BACKUP & RESTORE
 * ============================================================ */
app.post('/api/backup/export', (req, res) => {
  const data = {};
  ['users', 'pages', 'settings', 'menus', 'posts', 'media', 'activity', 'messages'].forEach((c) => { data[c] = load(c); });
  res.setHeader('Content-Disposition', `attachment; filename="mini-cms-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json({ app: 'mini-cms', version: 1, exportedAt: new Date().toISOString(), data });
});

function validateBackup(payload) {
  const data = payload && typeof payload === 'object' ? (payload.data && typeof payload.data === 'object' ? payload.data : payload) : null;
  if (!data) return { error: 'Struktur backup tidak valid. File harus berupa hasil export dari menu Backup & Restore.' };
  ['pages', 'posts', 'menus', 'users', 'media', 'activity', 'messages'].forEach((k) => {
    if (!Array.isArray(data[k])) return { error: `Data "${k}" tidak valid (harus berupa daftar).` };
  });
  if (!data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings)) return { error: 'Data "settings" tidak valid.' };
  if (!data.users.length || !data.users.some((u) => u.role === 'superadmin' && typeof u.hash === 'string' && typeof u.salt === 'string')) {
    return { error: 'Backup harus memuat minimal satu pengguna Super Admin yang valid.' };
  }
  for (const u of data.users) {
    if (typeof u.hash !== 'string' || typeof u.salt !== 'string' || !ROLES.includes(u.role)) return { error: 'Data pengguna pada backup tidak valid.' };
  }
  for (const p of data.pages) if (typeof p.title !== 'string' || !Array.isArray(p.sections)) return { error: 'Data halaman pada backup tidak valid.' };

  const pages = [];
  const slugs = [];
  data.pages.slice(0, 500).forEach((p) => {
    const r = cleanPage(p, null);
    if (r.error) return;
    r.value.id = safeId(p.id, 'page');
    r.value.createdAt = str(p.createdAt, 40) || r.value.createdAt;
    r.value.updatedBy = str(p.updatedBy, 60);
    if (slugs.includes(r.value.slug)) r.value.slug = uniqueSlug(slugs, r.value.slug);
    slugs.push(r.value.slug);
    pages.push(r.value);
  });
  const posts = [];
  const postSlugs = [];
  data.posts.slice(0, 2000).forEach((p) => {
    const r = cleanPost(p, null, null);
    if (r.error) return;
    r.value.id = safeId(p.id, 'post');
    r.value.author = str(p.author, 60) || 'admin';
    r.value.createdAt = str(p.createdAt, 40) || r.value.createdAt;
    if (postSlugs.includes(r.value.slug)) r.value.slug = uniqueSlug(postSlugs, r.value.slug);
    postSlugs.push(r.value.slug);
    posts.push(r.value);
  });
  const menus = cleanMenus(data.menus);
  if (menus.error) return { error: menus.error };
  const users = data.users.map((u) => ({
    id: safeId(u.id, 'usr'), username: str(u.username, 32).trim(), fullName: str(u.fullName, 80), role: u.role,
    active: u.active !== false, salt: u.salt, hash: u.hash, createdAt: str(u.createdAt, 40)
  })).filter((u) => u.username);
  const media = data.media.slice(0, 5000).map((m) => ({
    id: safeId(m.id, 'med'), name: str(m.name, 120) || 'file', file: path.basename(str(m.file, 200)), url: '/uploads/' + path.basename(str(m.file, 200)),
    mime: str(m.mime, 100), ext: str(m.ext, 10), size: Number(m.size) || 0, type: m.type === 'video' ? 'video' : 'image',
    group: str(m.group, 60) || 'Umum', createdAt: str(m.createdAt, 40), uploadedBy: str(m.uploadedBy, 60)
  }));
  const trim = (arr, n) => arr.slice(0, n).map((x) => cleanValue(x, 0));
  return {
    value: {
      pages, posts, menus: menus.value, users, media,
      settings: cleanSettings(data.settings),
      activity: trim(data.activity, 300), messages: trim(data.messages, 500)
    }
  };
}

app.post('/api/backup/import', (req, res) => {
  const r = validateBackup(req.body);
  if (r.error) return bad(res, 'Import ditolak: ' + r.error);
  const backupBefore = {};
  ['users', 'pages', 'settings', 'menus', 'posts', 'media', 'activity', 'messages'].forEach((c) => { backupBefore[c] = load(c); });
  const safety = path.join(DB_DIR, 'backup-before-restore-' + Date.now() + '.json');
  fs.writeFileSync(safety, JSON.stringify(backupBefore, null, 2));
  Object.keys(r.value).forEach((c) => { cache[c] = r.value[c]; save(c); });
  cache.sessions = [];
  save('sessions');
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
  res.json({ ok: true, message: 'Database berhasil dipulihkan. Silakan login kembali dengan akun dari file backup.', safetyFile: path.basename(safety) });
});

/* ============================================================
 * 15. FILE STATIS (Frontend & Admin Panel)
 * ============================================================ */
const staticOpts = { maxAge: IS_PROD ? '1h' : 0, setHeaders: (res, p) => { if (/\.html$/.test(p)) res.setHeader('Cache-Control', 'no-cache'); } };
app.use('/admin', express.static(path.join(ROOT, 'admin'), staticOpts));
app.use(express.static(path.join(ROOT, 'public'), staticOpts));

app.get(/.*/, (req, res, next) => {
  if (req.method !== 'GET') return next();
  if (req.path.startsWith('/api/')) return bad(res, 'Endpoint tidak ditemukan.', 404);
  if (/\.[a-z0-9]{2,5}$/i.test(req.path)) return res.status(404).send('File tidak ditemukan.'); // file statis yang tidak ada, bukan halaman
  res.sendFile(path.join(ROOT, 'public', 'index.html'));
});

// Penanganan error (mis. body terlalu besar / JSON tidak valid)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const msg = err && err.type === 'entity.too.large' ? 'Ukuran data terlalu besar.' : err && err.type === 'entity.parse.failed' ? 'Format JSON tidak valid.' : 'Terjadi kesalahan pada server.';
  console.error('[x]', req.method, req.originalUrl, err && err.message);
  res.status(err && err.status === 413 ? 413 : 400).json({ error: msg });
});

initDatabase();
pruneSessions();
setInterval(pruneSessions, 60 * 60e3).unref();

app.listen(PORT, () => {
  console.log('\n  Mini CMS + Landing Page Builder');
  console.log('  ---------------------------------');
  console.log(`  Website     : http://localhost:${PORT}`);
  console.log(`  Admin Panel : http://localhost:${PORT}/admin\n`);
});
