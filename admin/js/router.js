/**
 * router.js — Router berbasis hash untuk Admin Panel (contoh: /admin#/pages)
 */
(function () {
  'use strict';

  const Router = {
    routes: {},
    current: null,
    currentHash: '',
    restoring: false,

    add(pattern, view) {
      // pola: 'pages', 'builder/:id', 'posts/:id/edit'
      const keys = [];
      const re = new RegExp('^' + pattern.split('/').map((seg) => (seg.startsWith(':') ? (keys.push(seg.slice(1)), '([^/]+)') : seg)).join('/') + '$');
      this.routes[pattern] = { re, keys, view };
    },

    parse(hash) {
      const clean = (hash || location.hash || '').replace(/^#\/?/, '').replace(/\/+$/, '');
      const parts = clean ? clean.split('/') : [];
      for (const p of Object.keys(this.routes)) {
        const r = this.routes[p];
        const m = parts.join('/').match(r.re);
        if (!m) continue;
        const params = {};
        r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        return { view: r.view, params, path: clean || (p || '') };
      }
      return null;
    },

    go(hash) { location.hash = hash; },

    async handle() {
      if (this.restoring) { this.restoring = false; return; }
      if (!this.ready) return;
      const hash = location.hash || '#/dashboard';
      const found = this.parse(hash) || { view: this.routes.dashboard.view, params: {}, path: 'dashboard' };
      const view = found.view;

      // Cek hak akses halaman
      if (view.allow && !view.allow()) {
        UI.toast('Anda tidak memiliki hak akses ke halaman tersebut.', 'error');
        return this.go('#/dashboard');
      }
      // Konfirmasi saat meninggalkan Page Builder dengan perubahan belum disimpan
      if (this.current && this.current.view.guard && this.current.view !== view) {
        const ok = await this.current.view.guard();
        if (!ok) { this.restoring = true; location.hash = this.currentHash; return; }
      }
      if (this.current && this.current.view.unmount) this.current.view.unmount();
      this.current = { view, params: found.params };
      this.currentHash = hash;
      window.App.setChrome(view, found.params);
      const container = document.getElementById('view');
      container.className = view.flush ? 'p-0' : 'p-4 sm:p-6';
      container.innerHTML = '';
      container.classList.add('view-enter');
      try {
        await view.render(container, found.params);
      } catch (err) {
        console.error(err);
        container.innerHTML = `<div class="card p-6 text-center"><p class="font-bold">Gagal memuat halaman</p><p class="mt-1 text-sm text-slate-500">${UI.esc(err.message)}</p><button class="btn btn-primary mt-4" onclick="location.reload()">Muat Ulang</button></div>`;
      }
      UI.refreshIcons();
      setTimeout(() => container.classList.remove('view-enter'), 400);
    }
  };

  window.Router = Router;
})();
