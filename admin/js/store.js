/**
 * store.js — Penyimpanan data sisi klien (cache data dari server) + hak akses per peran.
 */
(function () {
  'use strict';

  const Store = {
    user: null,
    settings: null,
    menus: [],
    pages: [],
    posts: [],
    media: [],
    users: [],
    activity: [],
    stats: null,

    async loadAll() {
      const role = this.user.role;
      const jobs = [API.get('/api/pages'), API.get('/api/posts'), API.get('/api/media'), API.get('/api/menus'), API.get('/api/settings'), API.get('/api/stats')];
      if (role === 'superadmin') jobs.push(API.get('/api/users'));
      const res = await Promise.all(jobs);
      [this.pages, this.posts, this.media, this.menus, this.settings, this.stats] = res;
      this.users = role === 'superadmin' ? res[6] : [];
      UI.applyColors(this.settings);
      return this;
    },

    async reload(which) {
      const map = { pages: '/api/pages', posts: '/api/posts', media: '/api/media', menus: '/api/menus', settings: '/api/settings', users: '/api/users', activity: '/api/activity', stats: '/api/stats' };
      const data = await API.get(map[which]);
      this[which] = data;
      if (which === 'settings') UI.applyColors(data);
      return data;
    },

    // Hak akses di sisi klien (sama dengan aturan pada server.js).
    can(action) {
      const r = this.user ? this.user.role : '';
      const admin = r === 'superadmin' || r === 'admin';
      switch (action) {
        case 'users': case 'backup': case 'messages': return r === 'superadmin';
        case 'settings': case 'menus': case 'structure': case 'html': case 'media': return admin;
        default: return !!r;
      }
    },

    findPage(id) { return this.pages.find((p) => p.id === id) || null; },
    findPost(id) { return this.posts.find((p) => p.id === id) || null; },
    upsertPage(page) { const i = this.pages.findIndex((p) => p.id === page.id); if (i > -1) this.pages[i] = page; else this.pages.unshift(page); },
    upsertPost(post) { const i = this.posts.findIndex((p) => p.id === post.id); if (i > -1) this.posts[i] = post; else this.posts.unshift(post); },
    slugTaken(slug, exceptId) { return this.pages.some((p) => p.id !== exceptId && p.slug === slug); }
  };

  window.Store = Store;
})();
