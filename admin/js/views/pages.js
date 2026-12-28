/**
 * pages.js — Page Manager: daftar halaman, pencarian, filter status,
 * tambah/edit/duplikasi/hapus, pengaturan halaman (judul, slug, status, SEO), atur homepage.
 */
(function () {
  'use strict';
  const esc = UI.esc;
  const state = { q: '', filter: 'all' };

  function slugPreview(slug) {
    const origin = location.origin;
    return esc(origin + (slug === '/' ? '' : slug));
  }

  /** Modal pengaturan halaman. Mengembalikan salinan {title, slug, status, seo} atau null jika dibatalkan. */
  function openSettings(page, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      let done = false;
      const draft = UI.clone({ title: page.title, slug: page.slug, status: page.status, seo: page.seo });
      const isHome = Store.settings.general.homepageId === page.id;
      const m = UI.modal({
        title: opts.title || 'Pengaturan Halaman',
        size: 'lg',
        body: `<div data-scope>
            <div class="grid gap-4 sm:grid-cols-2">
              <label class="field sm:col-span-2"><span class="field-label">Judul halaman</span><input class="input" data-f="title" value="${esc(draft.title)}" maxlength="120"></label>
              <label class="field"><span class="field-label">Slug / URL</span><div class="flex items-center gap-2"><span class="text-sm text-slate-400">${esc(location.host)}</span><input class="input" data-f="slug" value="${esc(draft.slug)}" ${isHome || !Store.can('structure') ? 'disabled' : ''}></div><p class="field-hint">Contoh: /tentang-kami. Slug harus unik.${isHome ? ' Halaman utama (homepage) selalu menggunakan "/".' : !Store.can('structure') ? ' Hanya Admin yang dapat mengubah slug.' : ''}</p></label>
              <div class="field"><span class="field-label">Status</span><select class="input" data-f="status"><option value="published"${draft.status === 'published' ? ' selected' : ''}>Published (tampil di website)</option><option value="draft"${draft.status === 'draft' ? ' selected' : ''}>Draft (belum tayang)</option></select></div>
              <label class="field sm:col-span-2"><span class="field-label">SEO Title</span><input class="input" data-f="seo.title" value="${esc(draft.seo.title)}" maxlength="120"><p class="field-hint">Judul pada tab browser dan hasil mesin pencari.</p></label>
              <label class="field sm:col-span-2"><span class="field-label">Meta Description</span><textarea class="input" rows="2" data-f="seo.description" maxlength="320">${esc(draft.seo.description)}</textarea><p class="field-hint"><span data-count>${draft.seo.description.length}</span>/320 karakter.</p></label>
              <div class="field sm:col-span-2"><span class="field-label">Featured Image</span>
                <div class="ui-image"><div class="ui-image-preview" data-preview>${draft.seo.featuredImage ? `<img src="${esc(draft.seo.featuredImage)}" alt="">` : `<i data-lucide="image" class="h-6 w-6"></i>`}</div>
                  <div class="flex gap-2"><input class="input" data-f="seo.featuredImage" value="${esc(draft.seo.featuredImage)}" placeholder="URL gambar"><button type="button" class="btn btn-secondary btn-sm shrink-0" data-pick><i data-lucide="folder-open" class="h-3.5 w-3.5"></i>Media</button><button type="button" class="btn btn-outline btn-sm shrink-0" data-clear aria-label="Hapus"><i data-lucide="x" class="h-3.5 w-3.5"></i></button></div></div>
                <p class="field-hint">Gambar yang tampil saat halaman dibagikan di media sosial.</p></div>
            </div>
            <p class="hidden rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300" data-err></p>
          </div>`,
        footer: `<button type="button" class="btn btn-outline" data-close>Batal</button><button type="button" class="btn btn-primary" data-save><i data-lucide="check" class="h-4 w-4"></i>${esc(opts.okText || 'Simpan')}</button>`,
        onClose: () => { if (!done) resolve(null); }
      });
      const q = (s) => m.el.querySelector(s);
      const set = (path, v) => { const ks = path.split('.'); let o = draft; while (ks.length > 1) o = o[ks.shift()]; o[ks[0]] = v; };
      m.el.querySelectorAll('[data-f]').forEach((input) => {
        input.addEventListener('input', () => {
          set(input.dataset.f, input.value);
          if (input.dataset.f === 'seo.description') q('[data-count]').textContent = input.value.length;
          if (input.dataset.f === 'seo.featuredImage') q('[data-preview]').innerHTML = input.value.trim() ? `<img src="${esc(input.value.trim())}" alt="">` : `<i data-lucide="image" class="h-6 w-6"></i>`;
        });
      });
      q('[data-pick]').addEventListener('click', async () => {
        const url = await UI.pickMedia('image');
        if (!url) return;
        const input = q('[data-f="seo.featuredImage"]');
        input.value = url;
        input.dispatchEvent(new Event('input'));
      });
      q('[data-clear]').addEventListener('click', () => { const input = q('[data-f="seo.featuredImage"]'); input.value = ''; input.dispatchEvent(new Event('input')); });
      q('[data-save]').addEventListener('click', () => {
        const err = q('[data-err]');
        draft.title = draft.title.trim();
        if (!draft.title) { err.textContent = 'Judul halaman wajib diisi.'; err.classList.remove('hidden'); return; }
        draft.slug = draft.slug.trim().toLowerCase().replace(/\\/g, '/').replace(/\/+$/, '');
        if (draft.slug && draft.slug !== '/' && !/^\/[a-z0-9\-]+(\/[a-z0-9\-]+)*$/.test(draft.slug)) { err.textContent = 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung. Contoh: /tentang-kami'; err.classList.remove('hidden'); return; }
        if (!draft.slug) draft.slug = '/' + draft.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        if (isHome) draft.slug = '/';
        if (Store.slugTaken(draft.slug, page.id)) { err.textContent = 'Slug ini sudah digunakan halaman lain. Gunakan slug yang berbeda.'; err.classList.remove('hidden'); return; }
        draft.seo.title = draft.seo.title.trim() || draft.title;
        done = true;
        m.close();
        resolve(draft);
      });
      setTimeout(() => q('[data-f="title"]').focus(), 40);
    });
  }

  async function persist(page, meta) {
    Object.assign(page, meta);
    const saved = await API.put('/api/pages/' + page.id, page);
    Store.upsertPage(saved);
    return saved;
  }

  async function createPage() {
    let title = await UI.prompt({ title: 'Buat Halaman Baru', label: 'Judul halaman', value: '', placeholder: 'Contoh: Profil Perusahaan', required: true, okText: 'Buat Halaman' });
    if (!title) return;
    title = title.trim();
    let slug = '/' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    let i = 2;
    const base = slug;
    while (Store.slugTaken(slug)) slug = base + '-' + i++;
    const page = await API.post('/api/pages', { title, slug, status: 'draft', seo: { title, description: '', featuredImage: '' }, sections: [] });
    Store.pages.unshift(page);
    UI.toast('Halaman "' + title + '" berhasil dibuat.', 'success');
    Router.go('#/builder/' + page.id);
  }

  async function duplicate(page) {
    const copy = UI.clone(page);
    delete copy.id;
    copy.title = page.title + ' (Salinan)';
    let slug = (page.slug === '/' ? '/beranda-salinan' : page.slug + '-salinan');
    let i = 2;
    const base = slug;
    while (Store.slugTaken(slug)) slug = base + '-' + i++;
    copy.slug = slug;
    copy.status = 'draft';
    const created = await API.post('/api/pages', copy);
    Store.pages.unshift(created);
    UI.toast('Halaman berhasil digandakan.', 'success');
    render();
  }

  async function remove(page) {
    const ok = await UI.confirm({ title: 'Hapus Halaman?', message: `Halaman "${page.title}" dan seluruh isinya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`, okText: 'Hapus Halaman' });
    if (!ok) return;
    await API.del('/api/pages/' + page.id, { label: page.title });
    Store.pages = Store.pages.filter((p) => p.id !== page.id);
    UI.toast('Halaman dihapus.', 'success');
    render();
  }

  async function setHomepage(page) {
    const ok = await UI.confirm({ title: 'Jadikan Halaman Utama?', message: `"${page.title}" akan menjadi halaman yang tampil ketika pengunjung membuka beranda website. Halaman ini akan dipublikasikan dengan slug "/", dan halaman utama sebelumnya akan mendapat slug baru.`, danger: false, okText: 'Ya, Jadikan Homepage' });
    if (!ok) return;
    const slugify = (t) => '/' + t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const prev = Store.pages.find((p) => p.id === Store.settings.general.homepageId && p.id !== page.id);
    // 1. Beri slug baru pada homepage lama agar "/" tersedia
    if (prev) {
      let slug = slugify(prev.title);
      let i = 2;
      while (Store.slugTaken(slug, prev.id)) slug = slugify(prev.title) + '-' + i++;
      await persist(prev, { slug });
    }
    // 2. Jadikan halaman ini sebagai beranda
    await persist(page, { slug: '/', status: 'published' });
    // 3. Simpan pengaturan
    const settings = UI.clone(Store.settings);
    settings.general.homepageId = page.id;
    Store.settings = await API.put('/api/settings', settings);
    UI.toast('Homepage berhasil diubah.', 'success');
    render();
  }

  function render() {
    const root = document.getElementById('view');
    const canStructure = Store.can('structure');
    const homeId = Store.settings.general.homepageId;
    const list = Store.pages.filter((p) => {
      const matchQ = !state.q || p.title.toLowerCase().includes(state.q) || p.slug.toLowerCase().includes(state.q);
      const matchF = state.filter === 'all' || p.status === state.filter;
      return matchQ && matchF;
    });
    const search = root.querySelector('#page-search');
    if (search) state.q = search.value.trim().toLowerCase();

    root.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-1 flex-wrap items-center gap-2">
          <div class="relative w-full sm:w-64"><i data-lucide="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"></i><input id="page-search" class="input pl-9" placeholder="Cari halaman..." value="${esc(state.q)}"></div>
          <div class="flex rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800" role="tablist">
            ${[['all', 'Semua'], ['published', 'Published'], ['draft', 'Draft']].map(([v, l]) => `<button type="button" data-filter="${v}" class="rounded-md px-3 py-1.5 text-xs font-semibold transition ${state.filter === v ? 'bg-white shadow dark:bg-slate-700' : 'text-slate-500 dark:text-slate-400'}">${l}</button>`).join('')}
          </div>
        </div>
        ${canStructure ? `<button type="button" class="btn btn-primary" data-new><i data-lucide="plus" class="h-4 w-4"></i>Tambah Halaman</button>` : ''}
      </div>

      <div class="card mt-4 table-wrap">
        <table class="table">
          <thead><tr><th>Halaman</th><th>URL</th><th>Status</th><th>Diperbarui</th><th class="text-right">Aksi</th></tr></thead>
          <tbody>
            ${list.map((p) => `<tr>
                <td><div class="flex items-center gap-3">
                    <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-extrabold text-primary">${p.status === 'published' ? '<i data-lucide="globe" class="h-4 w-4"></i>' : '<i data-lucide="file-edit" class="h-4 w-4"></i>'}</span>
                    <div class="min-w-0"><p class="truncate font-semibold">${esc(p.title)} ${homeId === p.id ? '<span class="badge badge-primary">Homepage</span>' : ''}</p><p class="text-xs text-slate-400">${p.sections.length} section</p></div>
                  </div></td>
                <td><a href="${esc(p.slug === '/' ? '/' : p.slug)}" target="_blank" rel="noopener" class="text-xs text-primary hover:underline">${slugPreview(p.slug)}</a></td>
                <td>${UI.statusBadge(p.status)}</td>
                <td class="text-xs text-slate-400">${UI.timeAgo(p.updatedAt)}<br><span class="text-[11px]">${esc(p.updatedBy || '')}</span></td>
                <td><div class="flex justify-end gap-1">
                    <a href="#/builder/${p.id}" class="btn btn-outline btn-sm" title="Edit dengan Page Builder"><i data-lucide="pencil" class="h-3.5 w-3.5"></i><span class="hidden xl:inline">Edit</span></a>
                    <button type="button" class="btn-icon" data-settings="${p.id}" title="Pengaturan halaman"><i data-lucide="settings-2" class="h-4 w-4"></i></button>
                    ${canStructure ? `<button type="button" class="btn-icon" data-dup="${p.id}" title="Duplikasi halaman"><i data-lucide="copy" class="h-4 w-4"></i></button>
                    <button type="button" class="btn-icon" data-home="${p.id}" title="Jadikan halaman utama (homepage)"${homeId === p.id ? ' disabled style="opacity:.35"' : ''}><i data-lucide="home" class="h-4 w-4"></i></button>
                    <button type="button" class="btn-icon text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10" data-del="${p.id}" title="Hapus halaman"><i data-lucide="trash-2" class="h-4 w-4"></i></button>` : ''}
                  </div></td>
              </tr>`).join('') || `<tr><td colspan="6" class="empty-state"><i data-lucide="file-search" class="mx-auto mb-2 h-8 w-8"></i>Tidak ada halaman yang cocok.</td></tr>`}
          </tbody>
        </table>
      </div>`;

    const byId = (id) => Store.pages.find((p) => p.id === id);
    root.querySelector('#page-search').addEventListener('input', (e) => { state.q = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; render(); const s = document.getElementById('page-search'); s.focus(); s.setSelectionRange(pos, pos); });
    root.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => { state.filter = b.dataset.filter; render(); }));
    const on = (sel, fn) => root.querySelectorAll(sel).forEach((el) => el.addEventListener('click', () => fn(byId(el.dataset.dup || el.dataset.del || el.dataset.home || el.dataset.settings))));
    const btn = root.querySelector('[data-new]');
    if (btn) btn.addEventListener('click', () => createPage().catch((e) => UI.toast(e.message, 'error')));
    on('[data-settings]', async (p) => {
      const meta = await openSettings(p, { title: 'Pengaturan Halaman' });
      if (!meta) return;
      try { await persist(p, meta); UI.toast('Pengaturan halaman tersimpan.', 'success'); render(); } catch (e) { UI.toast(e.message, 'error'); }
    });
    on('[data-dup]', (p) => duplicate(p).catch((e) => UI.toast(e.message, 'error')));
    on('[data-home]', (p) => setHomepage(p).catch((e) => UI.toast(e.message, 'error')));
    on('[data-del]', (p) => remove(p).catch((e) => UI.toast(e.message, 'error')));
    UI.refreshIcons();
  }

  const view = {
    key: 'pages',
    render(root) { render(); }
  };
  Router.add('pages', view);
  window.Pages = { openSettings, persist };
})();
