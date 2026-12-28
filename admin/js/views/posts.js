/**
 * posts.js — Blog / Artikel: daftar artikel + editor (judul, slug, gambar, ringkasan, isi teks kaya, status).
 */
(function () {
  'use strict';
  const esc = UI.esc;
  const S = { post: null, isNew: false, dirty: false };

  function drawList() {
    const root = document.getElementById('view');
    const q = (root.querySelector('#post-search') || {}).value || '';
    const list = Store.posts.filter((p) => !q || p.title.toLowerCase().includes(q.toLowerCase()));
    root.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="relative w-full sm:w-64"><i data-lucide="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"></i><input id="post-search" class="input pl-9" placeholder="Cari artikel..." value="${esc(q)}"></div>
        <a href="#/posts/new/edit" class="btn btn-primary"><i data-lucide="plus" class="h-4 w-4"></i>Tulis Artikel</a>
      </div>
      <div class="card mt-4 table-wrap"><table class="table">
        <thead><tr><th>Artikel</th><th>Status</th><th>Penulis</th><th>Tanggal</th><th class="text-right">Aksi</th></tr></thead>
        <tbody>${list.map((p) => `<tr>
            <td><div class="flex items-center gap-3">${p.featuredImage ? `<img src="${esc(p.featuredImage)}" alt="" class="h-10 w-14 rounded-lg object-cover">` : `<span class="flex h-10 w-14 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800"><i data-lucide="newspaper" class="h-4 w-4"></i></span>`}<div class="min-w-0"><p class="truncate font-semibold">${esc(p.title)}</p><p class="text-xs text-slate-400">/blog/${esc(p.slug)}</p></div></div></td>
            <td>${UI.statusBadge(p.status)}</td><td class="text-xs">${esc(p.author)}</td><td class="text-xs text-slate-400">${UI.fmtDate(p.publishedAt || p.updatedAt)}</td>
            <td><div class="flex justify-end gap-1">
              ${p.status === 'published' ? `<a href="/blog/${esc(p.slug)}" target="_blank" rel="noopener" class="btn-icon" title="Lihat di website"><i data-lucide="external-link" class="h-4 w-4"></i></a>` : ''}
              <a href="#/posts/${p.id}/edit" class="btn btn-outline btn-sm"><i data-lucide="pencil" class="h-3.5 w-3.5"></i>Edit</a>
              ${Store.can('structure') ? `<button type="button" class="btn-icon text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10" data-del="${p.id}" title="Hapus artikel"><i data-lucide="trash-2" class="h-4 w-4"></i></button>` : ''}
            </div></td></tr>`).join('') || '<tr><td colspan="5" class="empty-state">Belum ada artikel.</td></tr>'}</tbody>
      </table></div>`;
    root.querySelector('#post-search').addEventListener('input', (e) => { const pos = e.target.selectionStart; drawList(); const s = document.getElementById('post-search'); s.focus(); s.setSelectionRange(pos, pos); });
    root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      const p = Store.findPost(b.dataset.del);
      if (!(await UI.confirm({ title: 'Hapus Artikel?', message: `Artikel <b>${esc(p.title)}</b> akan dihapus permanen.`, okText: 'Hapus' }))) return;
      try { await API.del('/api/posts/' + p.id, { label: p.title }); Store.posts = Store.posts.filter((x) => x.id !== p.id); UI.toast('Artikel dihapus.', 'success'); drawList(); } catch (e) { UI.toast(e.message, 'error'); }
    }));
    UI.refreshIcons();
  }

  const FIELDS = [
    { key: 'title', label: 'Judul artikel', type: 'text', placeholder: 'Judul yang menarik' },
    { key: 'content', label: 'Isi artikel', type: 'rich' }
  ];
  const META = [
    { key: 'status', label: 'Status', type: 'select', options: [{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }] },
    { key: 'slug', label: 'Slug (URL artikel)', type: 'text', hint: 'URL artikel: /blog/slug-anda' },
    { key: 'featuredImage', label: 'Featured image', type: 'image' },
    { key: 'excerpt', label: 'Ringkasan (excerpt)', type: 'textarea', rows: 3, hint: 'Ditampilkan pada daftar artikel dan meta description.' }
  ];

  function drawEditor() {
    const root = document.getElementById('view');
    const p = S.post;
    root.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3">
        <a href="#/posts" class="btn btn-ghost -ml-2"><i data-lucide="arrow-left" class="h-4 w-4"></i>Blog / Artikel</a>
        <div class="flex items-center gap-2">
          ${p.status === 'published' ? `<a href="/blog/${esc(p.slug)}" target="_blank" rel="noopener" class="btn btn-outline"><i data-lucide="eye" class="h-4 w-4"></i>Lihat</a>` : ''}
          ${Store.can('structure') && !S.isNew ? `<button type="button" class="btn btn-outline text-red-600 dark:text-red-400" data-del><i data-lucide="trash-2" class="h-4 w-4"></i></button>` : ''}
          <button type="button" class="btn btn-primary" data-save><i data-lucide="save" class="h-4 w-4"></i>${p.status === 'draft' ? 'Simpan Draft' : 'Simpan'}</button>
        </div>
      </div>
      <div class="mt-4 grid gap-5 lg:grid-cols-3">
        <div class="space-y-5 lg:col-span-2">
          <div class="card p-5" data-main>${UI.formFields(FIELDS, p)}</div>
        </div>
        <div class="space-y-5">
          <div class="card p-5" data-meta>${UI.formFields(META, p)}</div>
          <div class="card p-5 text-xs text-slate-500 dark:text-slate-400">
            <p class="mb-1 font-bold text-slate-700 dark:text-slate-200">Informasi</p>
            <p>Dibuat: ${UI.fmtDate(p.createdAt)}</p><p>Penulis: ${esc(p.author || Store.user.username)}</p><p>Publikasi: ${p.publishedAt ? UI.fmtDate(p.publishedAt) : 'Belum dipublikasikan'}</p>
            <p class="mt-2 text-slate-400">Tip: gunakan tombol Ctrl+S untuk menyimpan.</p>
          </div>
        </div>
      </div>`;
    const main = root.querySelector('[data-main] [data-scope]');
    const meta = root.querySelector('[data-meta] [data-scope]');
    const handlers = { before() {}, onChange(key) {
      S.dirty = true;
      if (key === 'title' && (S.isNew || !S.slugTouched)) { p.slug = p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); meta.querySelector('[data-k="slug"]').value = p.slug; }
      if (key === 'slug') S.slugTouched = true;
      // Ringkasan dibuat otomatis selama admin belum menulis ringkasan sendiri
      if (key === 'content' && (!p.excerpt || p.excerpt === S.autoExcerpt)) { const text = p.content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160); p.excerpt = S.autoExcerpt = text; const ex = meta.querySelector('[data-k="excerpt"]'); if (ex) ex.value = text; }
    } };
    UI.bindForm(main, FIELDS, p, handlers);
    UI.bindForm(meta, META, p, handlers);
    root.querySelector('[data-save]').addEventListener('click', () => save(false));
    const del = root.querySelector('[data-del]');
    if (del) del.addEventListener('click', async () => {
      if (!(await UI.confirm({ title: 'Hapus Artikel?', message: `Artikel <b>${esc(p.title)}</b> akan dihapus permanen.`, okText: 'Hapus' }))) return;
      try { await API.del('/api/posts/' + p.id, { label: p.title }); Store.posts = Store.posts.filter((x) => x.id !== p.id); S.dirty = false; UI.toast('Artikel dihapus.', 'success'); Router.go('#/posts'); } catch (e) { UI.toast(e.message, 'error'); }
    });
    const title = main.querySelector('[data-k="title"]');
    title.addEventListener('input', () => { App.setChrome({ key: 'posts', title: () => 'Edit: ' + (title.value || 'Artikel Baru') }, {}); });
    UI.refreshIcons();
    setTimeout(() => title.focus(), 60);
  }

  async function save(publish) {
    const p = S.post;
    if (!p.title.trim()) { UI.toast('Judul artikel wajib diisi.', 'error'); return; }
    if (!p.content.replace(/<[^>]+>/g, '').trim()) { UI.toast('Isi artikel masih kosong.', 'error'); return; }
    if (publish) p.status = 'published';
    try {
      const saved = S.isNew ? await API.post('/api/posts', p) : await API.put('/api/posts/' + p.id, p);
      Store.upsertPost(saved);
      S.dirty = false;
      UI.toast(saved.status === 'published' ? 'Artikel dipublikasikan dan tampil di website.' : 'Draft tersimpan.', 'success');
      if (S.isNew) { location.hash = '#/posts/' + saved.id + '/edit'; S.post = saved; S.isNew = false; } else S.post = UI.clone(saved);
    } catch (e) { UI.toast(e.message, 'error'); }
  }

  const listView = { key: 'posts', render() { drawList(); } };
  const editorView = {
    key: 'posts',
    title: (pr) => (pr.id === 'new' ? 'Artikel Baru' : 'Edit Artikel'),
    render(root, params) {
      if (params.id === 'new') { S.post = { id: '', title: '', slug: '', status: 'draft', author: Store.user.username, featuredImage: '', excerpt: '', content: '<p><br></p>', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), publishedAt: null }; S.isNew = true; S.slugTouched = false; }
      else { const found = Store.findPost(params.id); if (!found) { UI.toast('Artikel tidak ditemukan.', 'error'); return Router.go('#/posts'); } S.post = UI.clone(found); S.isNew = false; S.slugTouched = true; }
      S.dirty = false;
      drawEditor();
    },
    async guard() { if (!S.dirty) return true; return UI.confirm({ title: 'Perubahan Belum Disimpan', message: 'Perubahan artikel belum disimpan. Tinggalkan halaman ini?', okText: 'Tinggalkan' }); }
  };
  const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && document.querySelector('[data-main] [data-rich]')) { e.preventDefault(); save(false); } };
  document.addEventListener('keydown', onKey);

  Router.add('posts', listView);
  Router.add('posts/:id/edit', editorView);
})();
