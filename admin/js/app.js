/**
 * app.js — Shell Admin Panel: login/logout, sidebar, topbar, tema, dan mulai aplikasi.
 */
(function () {
  'use strict';

  const esc = UI.esc;

  /* ---------- Login ---------- */
  const Auth = {
    async login(username, password, remember) {
      const data = await API.post('/api/auth/login', { username, password, remember });
      Store.user = data.user;
      return data.user;
    },
    async logout() {
      try { await API.post('/api/auth/logout'); } catch (e) {}
      Store.user = null;
      Router.ready = false;
      showLogin();
      location.hash = '';
    },
    expire() {
      if (!Store.user) return;
      Store.user = null;
      showLogin();
      UI.toast('Sesi Anda telah berakhir. Silakan login kembali.', 'error');
    },
    async changePassword() {
      const m = UI.modal({
        title: 'Ubah Password',
        size: 'sm',
        body: `<div class="space-y-3"><p class="text-sm text-slate-500 dark:text-slate-400">Untuk keamanan, Anda akan diminta login kembali di perangkat lain setelah password diubah.</p>
            <label class="block"><span class="field-label">Password lama</span><input type="password" class="input" data-current autocomplete="current-password"></label>
            <label class="block"><span class="field-label">Password baru (min. 8 karakter)</span><input type="password" class="input" data-next autocomplete="new-password"></label>
            <label class="block"><span class="field-label">Ulangi password baru</span><input type="password" class="input" data-confirm autocomplete="new-password"></label>
            <p class="hidden text-sm text-red-600" data-err></p></div>`,
        footer: `<button type="button" class="btn btn-outline" data-close>Batal</button><button type="button" class="btn btn-primary" data-save>Simpan Password</button>`
      });
      m.el.querySelector('[data-save]').addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        const cur = m.el.querySelector('[data-current]').value;
        const next = m.el.querySelector('[data-next]').value;
        const err = m.el.querySelector('[data-err]');
        if (next.length < 8) { err.textContent = 'Password baru minimal 8 karakter.'; err.classList.remove('hidden'); return; }
        if (next !== m.el.querySelector('[data-confirm]').value) { err.textContent = 'Konfirmasi password tidak sama.'; err.classList.remove('hidden'); return; }
        btn.disabled = true;
        try {
          await API.post('/api/auth/change-password', { current: cur, next });
          m.close();
          UI.toast('Password berhasil diubah.', 'success');
        } catch (ex) { err.textContent = ex.message; err.classList.remove('hidden'); } finally { btn.disabled = false; }
      });
    }
  };
  window.Auth = Auth;

  function showLogin() {
    document.getElementById('app').classList.add('hidden');
    document.getElementById('login-view').classList.remove('hidden');
    document.getElementById('page-title').textContent = 'Login';
    const pw = document.getElementById('login-password');
    pw.type = 'password';
    document.getElementById('login-username').value = '';
    pw.value = '';
    setTimeout(() => document.getElementById('login-username').focus(), 50);
  }

  function initLogin() {
    const form = document.getElementById('login-form');
    const pw = document.getElementById('login-password');
    const toggle = document.getElementById('login-toggle-password');
    toggle.addEventListener('click', () => {
      const show = pw.type === 'password';
      pw.type = show ? 'text' : 'password';
      toggle.innerHTML = `<i data-lucide="${show ? 'eye-off' : 'eye'}" class="h-4 w-4"></i>`;
      toggle.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
      UI.refreshIcons();
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('login-error');
      const btn = document.getElementById('login-submit');
      const username = document.getElementById('login-username').value.trim();
      const password = pw.value;
      errEl.classList.add('hidden');
      if (!username || !password) { errEl.textContent = 'Username dan password wajib diisi.'; errEl.classList.remove('hidden'); return; }
      btn.disabled = true;
      btn.innerHTML = '<i data-lucide="loader-2" class="h-4 w-4 spin"></i>Memeriksa...';
      UI.refreshIcons();
      try {
        await Auth.login(username, password, document.getElementById('login-remember').checked);
        if (!location.hash || location.hash === '#') location.hash = '#/dashboard';
        await startApp();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
        pw.value = '';
        pw.focus();
      } finally {
        btn.disabled = false;
        btn.textContent = 'Masuk';
      }
    });
  }

  /* ---------- Shell ---------- */
  const NAV = [
    { group: 'Utama', items: [['dashboard', 'Dashboard', 'layout-dashboard'], ['pages', 'Page Manager', 'files'], ['media', 'Media Library', 'image']] },
    { group: 'Konten', items: [['menus', 'Menu Navigation', 'list'], ['posts', 'Blog / Artikel', 'newspaper']] },
    { group: 'Sistem', items: [['settings', 'Pengaturan Website', 'settings'], ['users', 'User Management', 'users'], ['backup', 'Backup & Restore', 'database-backup']] }
  ];
  const TITLE = { dashboard: ['Dashboard', 'Ringkasan aktivitas website Anda'], pages: ['Page Manager', 'Kelola seluruh halaman website'], builder: ['Visual Page Builder', 'Susun halaman dengan drag & drop'], media: ['Media Library', 'Kelola gambar dan video'], menus: ['Menu Navigation', 'Atur menu navigasi website'], posts: ['Blog / Artikel', 'Tulis dan kelola artikel'], settings: ['Pengaturan Website', 'Identitas, warna, tata letak, dan SEO'], users: ['User Management', 'Kelola akun dan hak akses'], backup: ['Backup & Restore', 'Ekspor dan pulihkan database'] };

  function renderSidebar() {
    const s = Store.settings;
    const u = Store.user;
    const nav = NAV.map((g) => {
      const items = g.items.filter(([key]) => { const v = Router.routes[key]; return v && (!v.allow || v.allow()); });
      if (!items.length) return '';
      return `<p class="nav-group">${g.group}</p>` + items.map(([key, label, icon]) => `<a href="#/${key}" class="nav-item" data-nav="${key}"><i data-lucide="${icon}" class="h-4 w-4"></i>${label}</a>`).join('');
    }).join('');
    document.getElementById('sidebar').innerHTML = `
      <div class="flex h-16 items-center gap-3 border-b border-slate-200/80 px-4 dark:border-slate-800">
        ${s.general.logo ? `<img src="${esc(s.general.logo)}" alt="" class="h-9 w-9 rounded-xl object-cover">` : `<span class="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-extrabold text-white">${esc((s.general.siteName || 'A').charAt(0).toUpperCase())}</span>`}
        <div class="min-w-0"><p class="truncate text-sm font-extrabold">${esc(s.general.siteName)}</p><p class="text-[11px] font-medium text-slate-400">Admin Panel</p></div>
      </div>
      <nav class="flex-1 overflow-y-auto py-3">${nav}</nav>
      <div class="border-t border-slate-200/80 p-3 dark:border-slate-800">
        <a href="/" target="_blank" rel="noopener" class="nav-item"><i data-lucide="globe" class="h-4 w-4"></i>Lihat Website<i data-lucide="arrow-up-right" class="ml-auto h-3.5 w-3.5 opacity-60"></i></a>
      </div>`;
  }

  function renderUser() {
    const u = Store.user;
    document.getElementById('user-avatar').textContent = (u.fullName || u.username).charAt(0).toUpperCase();
    document.getElementById('user-name').textContent = u.fullName || u.username;
    document.getElementById('user-role').textContent = (u.fullName ? u.username + ' · ' : '') + (UI.ROLE_LABEL[u.role] || u.role);
  }

  function closeSidebar() {
    document.getElementById('sidebar').classList.add('-translate-x-full');
    document.getElementById('sidebar-backdrop').classList.add('hidden');
  }

  function initShell() {
    document.getElementById('menu-open').addEventListener('click', () => {
      const sb = document.getElementById('sidebar');
      sb.classList.toggle('-translate-x-full');
      document.getElementById('sidebar-backdrop').classList.toggle('hidden', sb.classList.contains('-translate-x-full'));
    });
    document.getElementById('sidebar-backdrop').addEventListener('click', closeSidebar);
    document.getElementById('sidebar').addEventListener('click', (e) => { if (e.target.closest('a')) closeSidebar(); });
    document.getElementById('theme-toggle').addEventListener('click', () => UI.theme.toggle());
    const menu = document.getElementById('user-menu');
    document.getElementById('user-menu-btn').addEventListener('click', (e) => { e.stopPropagation(); menu.classList.toggle('hidden'); });
    document.addEventListener('click', (e) => { if (!e.target.closest('#user-menu') && !e.target.closest('#user-menu-btn')) menu.classList.add('hidden'); });
    menu.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-user-action]');
      if (!btn) return;
      menu.classList.add('hidden');
      if (btn.dataset.userAction === 'logout') Auth.logout();
      else Auth.changePassword();
    });
    window.addEventListener('hashchange', () => Router.handle());
  }

  const App = {
    setChrome(view, params) {
      const t = TITLE[view.key] || ['Admin Panel', ''];
      document.title = t[0] + ' | Admin Panel';
      document.getElementById('page-title').textContent = view.title ? view.title(params) : t[0];
      document.getElementById('page-subtitle').textContent = t[1];
      document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === (view.nav || view.key)));
    }
  };
  window.App = App;

  async function startApp() {
    await Store.loadAll();
    renderSidebar();
    renderUser();
    document.getElementById('login-view').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    UI.refreshIcons();
    Router.ready = true;
    Router.handle();
  }

  async function boot() {
    UI.theme.init();
    initLogin();
    // Nama & logo website pada halaman login
    try {
      const site = await API.get('/api/site');
      document.getElementById('login-title').textContent = site.settings.general.siteName;
      document.title = 'Login | ' + site.settings.general.siteName;
      const logo = document.getElementById('login-logo');
      if (site.settings.general.logo) logo.innerHTML = `<img src="${esc(site.settings.general.logo)}" alt="" class="h-14 w-14 rounded-2xl object-cover">`;
      else logo.textContent = (site.settings.general.siteName || 'A').charAt(0).toUpperCase();
    } catch (e) {}
    UI.refreshIcons();
    try {
      const me = await API.get('/api/auth/me');
      Store.user = me.user;
      initShell();
      await startApp();
    } catch (e) {
      showLogin();
      initShell();
    }
  }

  boot();
})();
