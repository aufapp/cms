/**
 * media.js — Media Library: upload, pratinjau, cari, filter, kelompok, ganti nama, salin URL, hapus.
 *              juga menyediakan UI.pickMedia() (pemilih gambar/video untuk form lain).
 */
(function () {
  'use strict';
  const esc = UI.esc;
  const state = { q: '', type: 'all', group: 'all', uploads: [] };
  const MAX = { image: 20 * 1048576, video: 80 * 1048576 };

  const kindOf = (file) => (/^image\//.test(file.type) && !/svg/.test(file.type) ? 'image' : /^video\//.test(file.type) ? 'video' : null);

  async function upload(file, onProgress) {
    const kind = kindOf(file);
    if (!kind) throw new Error('Tipe file tidak diizinkan: ' + (file.name || 'file') + '. Hanya gambar (PNG, JPG, GIF, WebP) dan video (MP4, WebM, MOV).');
    if (file.size > MAX[kind]) throw new Error('Ukuran ' + file.name + ' melebihi batas ' + (kind === 'image' ? '20 MB' : '80 MB') + '.');
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/media/upload');
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name || 'file'));
      xhr.setRequestHeader('X-File-Type', file.type);
      xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100)); };
      xhr.onerror = () => reject(new Error('Gagal terhubung ke server saat mengunggah.'));
      xhr.onload = () => {
        let data = {};
        try { data = JSON.parse(xhr.responseText); } catch (e) {}
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(data.error || 'Unggah gagal (' + xhr.status + ').'));
      };
      xhr.send(file);
    });
  }

  async function uploadMany(files, refresh) {
    const list = Array.from(files);
    if (!list.length) return;
    for (const f of list) {
      const item = { name: f.name, progress: 0, error: '' };
      state.uploads.push(item);
      refresh();
      try {
        const created = await upload(f, (p) => { item.progress = p; refresh(); });
        Store.media.unshift(created);
        UI.toast('"' + created.name + '" berhasil diunggah.', 'success');
      } catch (e) {
        item.error = e.message;
        UI.toast(e.message, 'error');
      }
      item.done = true;
      refresh();
    }
    setTimeout(() => { state.uploads = []; refresh(); }, 1200);
  }

  function groups() {
    return Array.from(new Set(Store.media.map((m) => m.group || 'Umum'))).sort();
  }

  function render() {
    const root = document.getElementById('view');
    const canEdit = Store.can('media');
    const list = Store.media.filter((m) => (state.type === 'all' || m.type === state.type) && (state.group === 'all' || m.group === state.group) && (!state.q || m.name.toLowerCase().includes(state.q)));
    const search = root.querySelector('#media-search');
    const pos = search ? search.selectionStart : null;
    if (search) state.q = search.value.trim().toLowerCase();

    root.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-1 flex-wrap items-center gap-2">
          <div class="relative w-full sm:w-60"><i data-lucide="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"></i><input id="media-search" class="input pl-9" placeholder="Cari media..." value="${esc(state.q)}"></div>
          <div class="flex rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
            ${[['all', 'Semua'], ['image', 'Gambar'], ['video', 'Video']].map(([v, l]) => `<button type="button" data-type="${v}" class="rounded-md px-3 py-1.5 text-xs font-semibold transition ${state.type === v ? 'bg-white shadow dark:bg-slate-700' : 'text-slate-500 dark:text-slate-400'}">${l}</button>`).join('')}
          </div>
          <select class="input w-auto" data-group>
            <option value="all">Semua kelompok</option>
            ${groups().map((g) => `<option value="${esc(g)}"${state.group === g ? ' selected' : ''}>${esc(g)}</option>`).join('')}
          </select>
        </div>
        ${canEdit ? `<button type="button" class="btn btn-primary" data-upload><i data-lucide="upload" class="h-4 w-4"></i>Upload Media</button>` : ''}
        <input type="file" id="media-file" class="hidden" multiple accept="image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm,video/quicktime,video/ogg">
      </div>

      ${canEdit ? `<div class="dropzone mt-4 cursor-pointer" data-drop><i data-lucide="upload-cloud" class="mx-auto h-8 w-8"></i><p class="mt-2 text-sm font-semibold">Tarik & letakkan file di sini, atau klik untuk memilih</p><p class="mt-1 text-xs">Gambar (PNG, JPG, GIF, WebP) maks. 20 MB · Video (MP4, WebM, MOV) maks. 80 MB</p></div>` : ''}

      ${state.uploads.length ? `<div class="mt-3 space-y-2">${state.uploads.map((u) => `<div class="card flex items-center gap-3 px-4 py-2 text-sm"><i data-lucide="${u.error ? 'x-circle' : u.done ? 'check-circle' : 'loader-2'}" class="h-4 w-4 ${u.done ? '' : 'spin'} ${u.error ? 'text-red-500' : 'text-emerald-500'}"></i><span class="flex-1 truncate">${esc(u.name)}</span>${u.error ? `<span class="text-xs text-red-500">${esc(u.error)}</span>` : `<span class="text-xs text-slate-400">${u.progress}%</span>`}<div class="h-1.5 w-32 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div class="h-full rounded-full bg-primary transition-all" style="width:${u.progress}%"></div></div></div>`).join('')}</div>` : ''}

      <div class="mt-4 flex items-center justify-between text-xs text-slate-400"><span>${list.length} dari ${Store.media.length} file</span><span>Total ${UI.fmtBytes(Store.media.reduce((a, m) => a + (m.size || 0), 0))}</span></div>
      <div class="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        ${list.map((m) => `<div class="media-card card overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-soft" data-id="${m.id}">
            <div class="media-thumb">
              ${m.type === 'video' ? `<video src="${esc(m.url)}" muted preload="metadata" title="${esc(m.name)}"></video>` : `<img src="${esc(m.url)}" alt="${esc(m.name)}" loading="lazy">`}
              <div class="media-actions">
                <button type="button" data-act="preview" title="Pratinjau"><i data-lucide="eye" class="h-4 w-4"></i></button>
                <button type="button" data-act="copy" title="Salin URL"><i data-lucide="link" class="h-4 w-4"></i></button>
                ${canEdit ? `<button type="button" data-act="rename" title="Ganti nama"><i data-lucide="pencil" class="h-4 w-4"></i></button>
                <button type="button" data-act="group" title="Kelompok"><i data-lucide="folder" class="h-4 w-4"></i></button>
                <button type="button" class="is-danger" data-act="delete" title="Hapus"><i data-lucide="trash-2" class="h-4 w-4"></i></button>` : ''}
              </div>
            </div>
            <div class="px-3 py-2"><p class="truncate text-xs font-semibold" title="${esc(m.name)}">${esc(m.name)}</p><p class="mt-0.5 text-[11px] text-slate-400">${m.type === 'video' ? 'Video' : m.ext.toUpperCase()} · ${UI.fmtBytes(m.size)} · <span class="badge badge-gray">${esc(m.group || 'Umum')}</span></p></div>
          </div>`).join('') || `<div class="empty-state col-span-full"><i data-lucide="image-off" class="mx-auto mb-2 h-8 w-8"></i>Tidak ada media yang cocok.</div>`}
      </div>`;

    if (search && pos !== null) { const s = document.getElementById('media-search'); s.focus(); s.setSelectionRange(pos, pos); }
    const byId = (el) => Store.media.find((m) => m.id === el.closest('[data-id]').dataset.id);
    const on = (sel, fn) => root.querySelectorAll(sel).forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); fn(byId(el), el); }));

    root.querySelector('#media-search').addEventListener('input', () => render());
    root.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => { state.type = b.dataset.type; render(); }));
    root.querySelector('[data-group]').addEventListener('change', (e) => { state.group = e.target.value; render(); });
    const fileInput = root.querySelector('#media-file');
    const pickFiles = () => fileInput.click();
    if (canEdit) {
      root.querySelector('[data-upload]').addEventListener('click', pickFiles);
      const dz = root.querySelector('[data-drop]');
      dz.addEventListener('click', pickFiles);
      dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('is-over'); });
      dz.addEventListener('dragleave', () => dz.classList.remove('is-over'));
      dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('is-over'); uploadMany(e.dataTransfer.files, render); });
      fileInput.addEventListener('change', () => { uploadMany(fileInput.files, render); fileInput.value = ''; });
    }
    root.querySelectorAll('.media-card').forEach((c) => c.addEventListener('click', () => openPreview(byId(c))));
    on('[data-act="preview"]', (m) => openPreview(m));
    on('[data-act="copy"]', async (m) => {
      const url = location.origin + m.url;
      try { await navigator.clipboard.writeText(url); UI.toast('URL disalin: ' + url, 'success'); }
      catch (e) { UI.prompt({ title: 'URL Media', label: 'Salin URL berikut', value: url, okText: 'Tutup' }); }
    });
    if (!canEdit) { UI.refreshIcons(); return; }
    on('[data-act="rename"]', async (m) => {
      const name = await UI.prompt({ title: 'Ganti Nama File', label: 'Nama tampilan', value: m.name, required: true, okText: 'Simpan' });
      if (!name || name === m.name) return;
      try { Object.assign(m, await API.put('/api/media/' + m.id, { name })); UI.toast('Nama diubah.', 'success'); render(); } catch (e) { UI.toast(e.message, 'error'); }
    });
    on('[data-act="group"]', async (m) => {
      const cur = groups();
      const result = await new Promise((resolve) => {
        const md = UI.modal({
          title: 'Kelompok Media', size: 'sm', body: `<label class="block"><span class="field-label">Pilih kelompok yang ada</span><select class="input" data-existing>${['', ...cur].map((g) => `<option value="${esc(g)}"${g === m.group ? ' selected' : ''}>${esc(g || '— buat kelompok baru —')}</option>`).join('')}</select></label><label class="block mt-3"><span class="field-label">Atau nama kelompok baru</span><input class="input" data-new placeholder="Contoh: Banner Homepage"></label>`,
          footer: `<button type="button" class="btn btn-outline" data-cancel>Batal</button><button type="button" class="btn btn-primary" data-ok>Simpan</button>`,
          onClose: () => resolve(null)
        });
        md.el.querySelector('[data-cancel]').addEventListener('click', () => md.close());
        md.el.querySelector('[data-ok]').addEventListener('click', () => resolve(md.el.querySelector('[data-new]').value.trim() || md.el.querySelector('[data-existing]').value || 'Umum'));
        md.el.querySelector('[data-existing]').addEventListener('change', (e) => { if (e.target.value) md.el.querySelector('[data-new]').value = ''; });
      });
      if (!result) return;
      try { Object.assign(m, await API.put('/api/media/' + m.id, { group: result })); UI.toast('Kelompok diubah.', 'success'); render(); } catch (e) { UI.toast(e.message, 'error'); }
    });
    on('[data-act="delete"]', async (m) => {
      const ok = await UI.confirm({ title: 'Hapus Media?', message: `File <b>${esc(m.name)}</b> akan dihapus permanen dari server. Halaman atau artikel yang masih menggunakan file ini akan menampilkan gambar kosong.`, okText: 'Hapus File' });
      if (!ok) return;
      try { await API.del('/api/media/' + m.id, { label: m.name }); Store.media = Store.media.filter((x) => x.id !== m.id); UI.toast('Media dihapus.', 'success'); render(); } catch (e) { UI.toast(e.message, 'error'); }
    });
    UI.refreshIcons();
  }

  function openPreview(m) {
    UI.modal({
      title: m.name, size: 'xl', footer: `<button type="button" class="btn btn-secondary" data-copy><i data-lucide="link" class="h-4 w-4"></i>Salin URL</button><button type="button" class="btn btn-outline" data-close>Tutup</button>`,
      body: `<div class="flex items-center justify-center rounded-xl bg-slate-100 p-2 dark:bg-slate-950">${m.type === 'video' ? `<video src="${esc(m.url)}" controls class="max-h-[60vh] w-full rounded-lg"></video>` : `<img src="${esc(m.url)}" alt="${esc(m.name)}" class="max-h-[60vh] w-auto rounded-lg">`}</div>
          <dl class="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4"><div><dt class="text-xs text-slate-400">Tipe</dt><dd>${esc(m.mime)}</dd></div><div><dt class="text-xs text-slate-400">Ukuran</dt><dd>${UI.fmtBytes(m.size)}</dd></div><div><dt class="text-xs text-slate-400">Kelompok</dt><dd>${esc(m.group || 'Umum')}</dd></div><div><dt class="text-xs text-slate-400">Diunggah</dt><dd>${UI.fmtDate(m.createdAt)}</dd></div></dl>`,
      onMount(el, api) {
        el.querySelector('[data-copy]').addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.origin + m.url); UI.toast('URL disalin.', 'success'); } catch (e) { UI.toast(m.url, 'info'); } });
      }
    });
  }

  /* ---------- Pemilih media (dipakai form lain) ---------- */
  function pickMedia(type) {
    return new Promise((resolve) => {
      let done = false;
      const canEdit = Store.can('media');
      const md = UI.modal({
        title: type === 'image' ? 'Pilih Gambar' : type === 'video' ? 'Pilih Video' : 'Pilih Media', size: 'xl',
        body: `<div class="flex flex-wrap items-center gap-2">
            <div class="relative flex-1 min-w-[180px]"><i data-lucide="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"></i><input class="input pl-9" data-q placeholder="Cari media..."></div>
            ${canEdit ? `<button type="button" class="btn btn-primary btn-sm" data-upload><i data-lucide="upload" class="h-3.5 w-3.5"></i>Upload</button><input type="file" class="hidden" data-file accept="${type === 'video' ? 'video/mp4,video/webm,video/quicktime' : 'image/png,image/jpeg,image/gif,image/webp'}">` : ''}
          </div>
          <div class="mt-3 h-[50vh] overflow-y-auto pr-1"><div class="grid grid-cols-3 gap-2 sm:grid-cols-4" data-grid></div><p class="empty-state hidden" data-empty>Tidak ada media.</p></div>`,
        footer: `<button type="button" class="btn btn-outline" data-cancel>Batal</button>`,
        onClose: () => { if (!done) resolve(null); }
      });
      const grid = md.el.querySelector('[data-grid]');
      const q = { value: '' };
      const draw = () => {
        const list = Store.media.filter((m) => (type === 'any' || m.type === type) && (!q.value || m.name.toLowerCase().includes(q.value)));
        grid.innerHTML = list.map((m) => `<button type="button" class="group overflow-hidden rounded-xl border-2 border-slate-200 text-left transition hover:border-primary dark:border-slate-700" data-pick="${esc(m.url)}" title="${esc(m.name)}">
            <div class="aspect-[4/3] bg-slate-100 dark:bg-slate-800">${m.type === 'video' ? `<div class="flex h-full items-center justify-center text-slate-400"><i data-lucide="play-circle" class="h-8 w-8"></i></div>` : `<img src="${esc(m.url)}" alt="" class="h-full w-full object-cover" loading="lazy">`}</div><p class="truncate px-2 py-1 text-[11px]">${esc(m.name)}</p></button>`).join('');
        md.el.querySelector('[data-empty]').classList.toggle('hidden', !!list.length);
        UI.refreshIcons();
      };
      grid.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (!b) return; done = true; resolve(b.dataset.pick); md.close(); });
      md.el.querySelector('[data-q]').addEventListener('input', (e) => { q.value = e.target.value.trim().toLowerCase(); draw(); });
      md.el.querySelector('[data-cancel]').addEventListener('click', () => md.close());
      if (canEdit) {
        const file = md.el.querySelector('[data-file]');
        md.el.querySelector('[data-upload]').addEventListener('click', () => file.click());
        file.addEventListener('change', async () => {
          for (const f of Array.from(file.files)) {
            try { const created = await upload(f); Store.media.unshift(created); UI.toast('"' + created.name + '" diunggah.', 'success'); } catch (err) { UI.toast(err.message, 'error'); }
          }
          file.value = '';
          draw();
        });
      }
      draw();
    });
  }
  UI.pickMedia = pickMedia;

  const view = { key: 'media', render() { render(); } };
  Router.add('media', view);
})();
