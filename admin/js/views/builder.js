/**
 * builder.js — Visual Page Builder (Drag & Drop)
 * Panel kiri  : daftar komponen (drag ke kanvas, atau klik untuk menambah)
 * Tengah     : kanvas berisi halaman yang sedang disusun
 * Panel kanan : form edit konten & gaya elemen yang dipilih
 * Toolbar     : Undo, Redo, Simpan, Preview, Publish
 */
(function () {
  'use strict';

  const esc = UI.esc;
  const R = CMSRenderer;
  const S = { page: null, selectedId: null, tab: 'content', past: [], future: [], dirty: false, dragSnap: null, device: 'desktop', busy: false };
  const DEVICES = { desktop: null, tablet: 768, mobile: 390 };

  /* ---------- Pencarian blok ---------- */
  function find(id) {
    let res = null;
    const walk = (list) => {
      for (const b of list) {
        if (b.id === id) { res = { block: b, list }; return true; }
        if (b.type === 'columns') for (const c of b.content.columns || []) { if (walk(c.children || [])) return true; }
      }
      return false;
    };
    walk(S.page.sections);
    return res;
  }
  // Mengembalikan array anak dari sebuah kolom (atau array utama halaman untuk kanvas)
  function columnOf(el) {
    if (el.id === 'pb-canvas') return S.page.sections;
    let res = null;
    const walk = (list) => { for (const b of list) { if (b.type !== 'columns') continue; for (const c of b.content.columns || []) { if (c.id === el.dataset.columnId) { res = c.children || (c.children = []); return; } } } };
    walk(S.page.sections);
    return res;
  }

  /* ---------- Riwayat (Undo / Redo) ---------- */
  const snap = () => JSON.stringify(S.page);
  function pushHistory() {
    const s = snap();
    if (S.past[S.past.length - 1] === s) return;
    S.past.push(s);
    if (S.past.length > 60) S.past.shift();
    S.future = [];
    updateBar();
  }
  function undo() { if (!S.past.length) return; S.future.push(snap()); S.page = JSON.parse(S.past.pop()); afterHistory(); }
  function redo() { if (!S.future.length) return; S.past.push(snap()); S.page = JSON.parse(S.future.pop()); afterHistory(); }
  function afterHistory() {
    if (S.selectedId && !find(S.selectedId)) S.selectedId = null;
    S.dirty = true;
    renderCanvas();
    renderPanel();
    updateBar();
  }
  function markDirty() { S.dirty = true; updateBar(); }

  /* ---------- Kerangka tampilan ---------- */
  function renderShell(root) {
    root.innerHTML = `<div class="pb-shell">
      <div class="pb-topbar">
        <a href="#/pages" class="btn-icon" title="Kembali ke Page Manager"><i data-lucide="arrow-left" class="h-4 w-4"></i></a>
        <button type="button" class="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800" data-page-settings title="Pengaturan halaman">
          <span class="truncate text-sm font-bold" data-page-title>${esc(S.page.title)}</span>
          <span data-page-status>${UI.statusBadge(S.page.status)}</span>
        </button>
        <span class="hidden text-xs text-slate-400 sm:inline" data-dirty></span>
        <div class="ml-auto flex items-center gap-1">
          <div class="mr-2 hidden rounded-lg bg-slate-100 p-1 dark:bg-slate-800 sm:flex">
            ${[['desktop', 'monitor', 'Desktop'], ['tablet', 'tablet', 'Tablet'], ['mobile', 'smartphone', 'Smartphone']].map(([k, i, l]) => `<button type="button" data-device="${k}" title="${l}" class="flex h-7 w-8 items-center justify-center rounded-md transition ${S.device === k ? 'bg-white shadow dark:bg-slate-700' : 'text-slate-400'}"><i data-lucide="${i}" class="h-4 w-4"></i></button>`).join('')}
          </div>
          <button type="button" class="btn-icon" data-undo title="Undo (Ctrl+Z)"><i data-lucide="undo-2" class="h-4 w-4"></i></button>
          <button type="button" class="btn-icon" data-redo title="Redo (Ctrl+Shift+Z)"><i data-lucide="redo-2" class="h-4 w-4"></i></button>
          <button type="button" class="btn btn-outline" data-preview><i data-lucide="eye" class="h-4 w-4"></i><span class="hidden sm:inline">Preview</span></button>
          <button type="button" class="btn btn-secondary" data-save title="Simpan (Ctrl+S)"><i data-lucide="save" class="h-4 w-4"></i><span class="hidden sm:inline">Save</span></button>
          <button type="button" class="btn btn-primary" data-publish><i data-lucide="upload-cloud" class="h-4 w-4"></i><span class="hidden sm:inline">${S.page.status === 'published' ? 'Update' : 'Publish'}</span></button>
        </div>
      </div>
      <div class="flex min-h-0 flex-1">
        <aside class="pb-palette">
          <p class="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">Komponen</p>
          <div id="pb-palette-list">
            ${['Dasar', 'Bagian Halaman'].map((g) => `<p class="mb-1 mt-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 first:mt-0">${g}</p>` + BLOCKS.LIST.filter((b) => b.group === g && (!b.adminOnly || Store.can('html'))).map((b) => `<div class="pb-palette-item" data-type="${b.type}" title="Seret ke kanvas atau klik untuk menambah"><i data-lucide="${b.icon}" class="h-4 w-4 text-primary"></i>${esc(b.label)}</div>`).join('')).join('')}
          </div>
          <p class="mt-3 text-[11px] leading-relaxed text-slate-400">Seret komponen ke kanvas, atau klik untuk menambahkan di bagian bawah halaman. Gunakan tombol ⠿ pada elemen untuk memindahkannya.</p>
        </aside>
        <div class="pb-canvas-area">
          <div id="pb-canvas-wrap" class="mx-auto transition-all duration-300">
            <div id="pb-canvas" class="pb-canvas-frame"></div>
          </div>
        </div>
        <aside class="pb-panel" id="pb-panel"></aside>
      </div>
    </div>`;

    // Palette: sumber drag (clone)
    if (window.Sortable) {
      Sortable.create(root.querySelector('#pb-palette-list'), { group: { name: 'blocks', pull: 'clone', put: false }, sort: false, animation: 150, ghostClass: 'sortable-ghost' });
    }
    root.querySelectorAll('.pb-palette-item').forEach((el) => el.addEventListener('click', () => addBlock(el.dataset.type)));

    const on = (sel, fn) => root.querySelectorAll(sel).forEach((el) => el.addEventListener('click', fn));
    on('[data-page-settings]', openPageSettings);
    on('[data-undo]', undo);
    on('[data-redo]', redo);
    on('[data-save]', () => save(false));
    on('[data-preview]', openPreview);
    on('[data-publish]', () => save(true));
    on('[data-device]', (e) => {
      S.device = e.currentTarget.dataset.device;
      root.querySelectorAll('[data-device]').forEach((b) => {
        const active = b.dataset.device === S.device;
        b.className = `flex h-7 w-8 items-center justify-center rounded-md transition ${active ? 'bg-white shadow dark:bg-slate-700' : 'text-slate-400'}`;
      });
      applyDevice(root);
    });
    applyDevice(root);

    const canvas = root.querySelector('#pb-canvas');
    canvas.addEventListener('click', onCanvasClick);
    canvas.addEventListener('mousedown', (e) => { const a = e.target.closest('a'); if (a) e.preventDefault(); });

    document.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', onUnload);
    updateBar();
  }

  function applyDevice(root) {
    const w = DEVICES[S.device];
    const wrap = root.querySelector('#pb-canvas-wrap');
    wrap.style.maxWidth = w ? w + 'px' : '100%';
    wrap.style.width = '100%';
  }

  /* ---------- Kanvas ---------- */
  function renderCanvas() {
    const canvas = document.getElementById('pb-canvas');
    if (!canvas) return;
    const empty = !S.page.sections.length;
    canvas.classList.toggle('is-empty', empty);
    canvas.innerHTML = empty
      ? `<div class="pb-drop-hint"><i data-lucide="layout-template" class="h-10 w-10"></i><p class="font-semibold">Halaman masih kosong</p><p class="mt-1 text-xs">Seret komponen dari panel kiri ke sini, atau klik komponen untuk menambahkan.</p></div>`
      : R.renderBlocksAdmin(S.page.sections, { selectedId: S.selectedId });
    hintEmptyColumns(canvas);
    initSortable(canvas);
    canvas.querySelectorAll('[data-column-id]').forEach(initSortable);
    UI.refreshIcons();
  }

  function hintEmptyColumns(canvas) {
    canvas.querySelectorAll('[data-column-id]').forEach((col) => {
      col.querySelectorAll('.pb-empty-col').forEach((e) => e.remove());
      if (!col.querySelector('.pb-block')) col.insertAdjacentHTML('beforeend', '<div class="pb-empty-col">Seret komponen ke dalam kolom ini</div>');
    });
  }

  function initSortable(list) {
    if (!window.Sortable) return;
    const opts = {
      group: 'blocks', handle: '.pb-handle', animation: 150, ghostClass: 'sortable-ghost', fallbackOnBody: true, swapThreshold: 0.4, invertSwap: true,
      onStart() { S.dragSnap = snap(); },
      onAdd(evt) {
        const type = evt.item.dataset.type;
        evt.item.remove();
        if (!type) return; // pemindahan antar list ditangani onEnd
        const block = BLOCKS.create(type);
        const target = columnOf(evt.to);
        if (!block || !target) return;
        if (S.dragSnap) { S.past.push(S.dragSnap); S.future = []; S.dragSnap = null; }
        target.splice(Math.min(evt.newIndex, target.length), 0, block);
        S.selectedId = block.id;
        S.tab = 'content';
        markDirty();
        renderCanvas();
        renderPanel();
      },
      onEnd(evt) {
        S.dragSnap = null;
        if (evt.from === evt.to && evt.oldIndex === evt.newIndex) return;
        const id = evt.item.dataset.blockId;
        const from = columnOf(evt.from);
        const to = columnOf(evt.to);
        if (!id || !from || !to) return;
        const idx = from.findIndex((b) => b.id === id);
        if (idx < 0) return;
        pushHistory();
        const [b] = from.splice(idx, 1);
        let ni = evt.newIndex;
        if (from === to && ni > idx) ni--;
        to.splice(Math.min(ni, to.length), 0, b);
        markDirty();
        renderCanvas();
      }
    };
    Sortable.create(list, opts);
  }

  function renewIds(block) {
    block.id = 'blk_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (block.type === 'columns') (block.content.columns || []).forEach((c) => { c.id = 'col_' + Math.random().toString(36).slice(2, 8); (c.children || []).forEach(renewIds); });
    return block;
  }

  function onCanvasClick(e) {
    const act = e.target.closest('.pb-act');
    const wrap = e.target.closest('.pb-block');
    if (act && wrap) {
      const found = find(wrap.dataset.blockId);
      if (!found) return;
      const b = found.block;
      if (act.dataset.act === 'hide') { pushHistory(); b.style.hidden = !b.style.hidden; markDirty(); renderCanvas(); renderPanel(); }
      else if (act.dataset.act === 'duplicate') {
        pushHistory();
        const copy = renewIds(UI.clone(b));
        found.list.splice(found.list.indexOf(b) + 1, 0, copy);
        S.selectedId = copy.id;
        markDirty(); renderCanvas(); renderPanel();
        UI.toast('Elemen berhasil digandakan.', 'success');
      } else if (act.dataset.act === 'delete') {
        UI.confirm({ title: 'Hapus Elemen?', message: `"${BLOCKS.BY_TYPE[b.type] ? BLOCKS.BY_TYPE[b.type].label : b.type}" akan dihapus dari halaman. Anda dapat membatalkannya dengan Undo.`, okText: 'Hapus' }).then((ok) => {
          if (!ok) return;
          pushHistory();
          found.list.splice(found.list.indexOf(b), 1);
          S.selectedId = null;
          markDirty(); renderCanvas(); renderPanel();
        });
      }
      return;
    }
    if (wrap) { S.selectedId = wrap.dataset.blockId; renderCanvas(); renderPanel(); }
    else { S.selectedId = null; renderCanvas(); renderPanel(); }
  }

  function addBlock(type) {
    const block = BLOCKS.create(type);
    if (!block) return;
    pushHistory();
    S.page.sections.push(block);
    S.selectedId = block.id;
    S.tab = 'content';
    markDirty();
    renderCanvas();
    renderPanel();
    const el = document.querySelector(`[data-block-id="${block.id}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // Perbarui satu blok di kanvas tanpa menggambar ulang seluruh halaman
  function refreshBlock(id) {
    const canvas = document.getElementById('pb-canvas');
    const found = find(id);
    const el = canvas && canvas.querySelector(`[data-block-id="${id}"]`);
    if (!el || !found) { renderCanvas(); return; }
    el.outerHTML = R.renderBlocksAdmin([found.block], { selectedId: S.selectedId });
    hintEmptyColumns(canvas);
    canvas.querySelectorAll('[data-column-id]').forEach(initSortable);
    UI.refreshIcons();
  }

  /* ---------- Panel kanan ---------- */
  function renderPanel() {
    const panel = document.getElementById('pb-panel');
    if (!panel) return;
    const found = S.selectedId ? find(S.selectedId) : null;
    if (!found) {
      panel.innerHTML = `<div class="p-4">
          <div class="rounded-xl border border-dashed border-slate-300 p-4 text-center text-slate-400 dark:border-slate-700">
            <i data-lucide="mouse-pointer-click" class="mx-auto h-8 w-8"></i>
            <p class="mt-2 text-sm font-semibold text-slate-600 dark:text-slate-300">Pilih elemen</p>
            <p class="mt-1 text-xs leading-relaxed">Klik elemen di kanvas untuk mengedit konten dan gayanya. Klik area kosong untuk membatalkan pilihan.</p>
          </div>
          <div class="mt-4 rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            <p class="mb-1 font-bold text-slate-700 dark:text-slate-200">Pintasan keyboard</p>
            <p><kbd>Ctrl</kbd> + <kbd>Z</kbd> : Undo</p><p><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> : Redo</p><p><kbd>Ctrl</kbd> + <kbd>S</kbd> : Simpan</p>
          </div>
          <button type="button" class="btn btn-outline mt-4 w-full" data-page-settings><i data-lucide="settings-2" class="h-4 w-4"></i>Pengaturan Halaman (judul, URL, SEO)</button>
        </div>`;
      panel.querySelector('[data-page-settings]').addEventListener('click', openPageSettings);
      UI.refreshIcons();
      return;
    }
    const b = found.block;
    const def = BLOCKS.BY_TYPE[b.type] || { label: b.type, icon: 'box', fields: [] };
    const isColumns = b.type === 'columns';
    panel.innerHTML = `<div class="sticky top-0 z-10 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div class="flex items-center gap-2"><span class="stat-icon h-8 w-8 rounded-lg" style="background:rgb(var(--color-primary-rgb)/0.1);color:var(--color-primary)"><i data-lucide="${def.icon}" class="h-4 w-4"></i></span><div class="min-w-0 flex-1"><p class="truncate text-sm font-bold">${esc(def.label)}</p><p class="truncate text-[11px] text-slate-400">${esc(b.id)}</p></div>
            <button type="button" class="btn-icon" data-hide title="${b.style.hidden ? 'Tampilkan elemen' : 'Sembunyikan elemen di website'}"><i data-lucide="${b.style.hidden ? 'eye-off' : 'eye'}" class="h-4 w-4"></i></button>
            <button type="button" class="btn-icon text-red-600 dark:text-red-400" data-del title="Hapus elemen"><i data-lucide="trash-2" class="h-4 w-4"></i></button></div>
          <div class="mt-3 flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button type="button" data-tab="content" class="flex-1 rounded-md py-1.5 text-xs font-semibold transition ${S.tab === 'content' ? 'bg-white shadow dark:bg-slate-700' : 'text-slate-500'}">Konten</button>
            <button type="button" data-tab="style" class="flex-1 rounded-md py-1.5 text-xs font-semibold transition ${S.tab === 'style' ? 'bg-white shadow dark:bg-slate-700' : 'text-slate-500'}">Gaya</button>
          </div>
        </div>
        <div class="p-4" id="pb-panel-body"></div>`;
    panel.querySelector('[data-tab="content"]').addEventListener('click', () => { S.tab = 'content'; renderPanel(); });
    panel.querySelector('[data-tab="style"]').addEventListener('click', () => { S.tab = 'style'; renderPanel(); });
    panel.querySelector('[data-hide]').addEventListener('click', () => { pushHistory(); b.style.hidden = !b.style.hidden; markDirty(); renderCanvas(); renderPanel(); });
    panel.querySelector('[data-del]').addEventListener('click', () => {
      UI.confirm({ title: 'Hapus Elemen?', message: `"${esc(def.label)}" akan dihapus dari halaman. Anda dapat membatalkannya dengan Undo.`, okText: 'Hapus' }).then((ok) => {
        if (!ok) return;
        pushHistory();
        found.list.splice(found.list.indexOf(b), 1);
        S.selectedId = null;
        markDirty(); renderCanvas(); renderPanel();
      });
    });

    const body = panel.querySelector('#pb-panel-body');
    const handlers = {
      before: pushHistory,
      onChange(key, value, f) {
        if (isColumns && key === 'ratio') adjustColumns(b);
        markDirty();
        refreshBlock(b.id);
      }
    };
    if (S.tab === 'style') {
      body.innerHTML = UI.formFields(BLOCKS.STYLE_FIELDS.concat([{ key: 'hidden', label: 'Visibilitas', type: 'toggle', inline: 'Sembunyikan elemen ini di website' }]), b.style);
      UI.bindForm(body.querySelector('[data-scope]'), BLOCKS.STYLE_FIELDS.concat([{ key: 'hidden', type: 'toggle' }]), b.style, handlers);
    } else {
      body.innerHTML = (isColumns ? '<p class="mb-3 text-xs leading-relaxed text-slate-400">Tarik komponen dari panel kiri ke dalam kolom. Klik elemen di dalam kolom untuk mengeditnya. Ubah perbandingan lebar kolom di bawah ini.</p>' : '') + UI.formFields(def.fields, b.content);
      if (def.fields.length) UI.bindForm(body.querySelector('[data-scope]'), def.fields, b.content, handlers);
      if (def.repeater) renderRepeater(body, b, def.repeater, handlers);
    }
    UI.refreshIcons();
  }

  function adjustColumns(b) {
    const count = String(b.content.ratio).split(':').length;
    const cols = b.content.columns || (b.content.columns = []);
    while (cols.length < count) cols.push({ id: 'col_' + Math.random().toString(36).slice(2, 8), children: [] });
    while (cols.length > count) {
      const removed = cols.pop();
      cols[cols.length - 1].children = cols[cols.length - 1].children.concat(removed.children || []);
    }
  }

  function renderRepeater(body, b, rep, handlers) {
    const items = Array.isArray(b.content[rep.key]) ? b.content[rep.key] : (b.content[rep.key] = []);
    const summary = (it) => it.text || it.title || it.name || it.question || it.heading || (it.image ? 'Gambar' : '');
    const wrap = document.createElement('div');
    wrap.className = 'mt-2';
    wrap.innerHTML = `<div class="flex items-center justify-between"><p class="field-label">${esc(rep.title)}</p><button type="button" class="btn btn-secondary btn-sm" data-add><i data-lucide="plus" class="h-3.5 w-3.5"></i>Tambah</button></div>
        <div class="rep-list" data-rep-list></div>`;
    const list = wrap.querySelector('[data-rep-list]');
    items.forEach((item, i) => {
      const el = document.createElement('div');
      el.className = 'rep-item';
      el.dataset.index = i;
      el.innerHTML = `<div class="rep-head"><span class="rep-handle" title="Seret untuk mengurutkan"><i data-lucide="grip-vertical" class="h-4 w-4"></i></span><span class="flex-1 truncate">${esc(rep.name)} ${i + 1}${summary(item) ? ' · ' + esc(String(summary(item)).replace(/<[^>]+>/g, '').slice(0, 40)) : ''}</span><button type="button" class="btn-icon h-7 w-7" data-down title="Turun"><i data-lucide="chevron-down" class="h-4 w-4"></i></button><button type="button" class="btn-icon h-7 w-7" data-up title="Naik"><i data-lucide="chevron-up" class="h-4 w-4"></i></button><button type="button" class="btn-icon h-7 w-7 text-red-600 dark:text-red-400" data-remove title="Hapus ${esc(rep.name.toLowerCase())}"><i data-lucide="trash-2" class="h-4 w-4"></i></button></div>
        <div class="rep-body">${UI.formFields(rep.fields, item, true)}</div>`;
      UI.bindForm(el.querySelector('[data-scope]'), rep.fields, item, handlers);
      el.querySelector('[data-remove]').addEventListener('click', () => { pushHistory(); items.splice(i, 1); markDirty(); refreshBlock(b.id); renderPanel(); });
      el.querySelector('[data-up]').addEventListener('click', () => moveItem(items, i, i - 1, b));
      el.querySelector('[data-down]').addEventListener('click', () => moveItem(items, i, i + 1, b));
      list.appendChild(el);
    });
    if (!items.length) list.innerHTML = '<p class="rounded-lg border border-dashed border-slate-300 p-3 text-center text-xs text-slate-400 dark:border-slate-700">Belum ada item. Klik "Tambah" untuk membuat.</p>';
    wrap.querySelector('[data-add]').addEventListener('click', () => {
      pushHistory();
      items.push(rep.blank());
      markDirty();
      refreshBlock(b.id);
      renderPanel();
      const last = document.querySelector('#pb-panel .rep-item:last-child');
      if (last) last.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    body.appendChild(wrap);
    if (window.Sortable && items.length > 1) {
      Sortable.create(list, {
        handle: '.rep-handle', animation: 150, ghostClass: 'sortable-ghost',
        onEnd(evt) {
          if (evt.oldIndex === evt.newIndex) return;
          pushHistory();
          const [it] = items.splice(evt.oldIndex, 1);
          items.splice(evt.newIndex, 0, it);
          markDirty(); refreshBlock(b.id); renderPanel();
        }
      });
    }
  }
  function moveItem(items, from, to, b) {
    if (to < 0 || to >= items.length) return;
    pushHistory();
    const [it] = items.splice(from, 1);
    items.splice(to, 0, it);
    markDirty(); refreshBlock(b.id); renderPanel();
  }

  /* ---------- Toolbar ---------- */
  function updateBar() {
    const root = document.getElementById('view');
    const undoBtn = root.querySelector('[data-undo]');
    if (!undoBtn) return;
    undoBtn.disabled = !S.past.length;
    root.querySelector('[data-redo]').disabled = !S.future.length;
    undoBtn.style.opacity = undoBtn.disabled ? 0.35 : 1;
    root.querySelector('[data-redo]').style.opacity = S.future.length ? 1 : 0.35;
    const st = root.querySelector('[data-page-status]');
    if (st) st.innerHTML = UI.statusBadge(S.page.status);
    const dt = root.querySelector('[data-dirty]');
    if (dt) dt.innerHTML = S.dirty ? '<span class="inline-flex items-center gap-1 text-amber-600"><span class="h-1.5 w-1.5 rounded-full bg-amber-500"></span>Belum disimpan</span>' : '<span class="inline-flex items-center gap-1 text-emerald-600"><i data-lucide="check-circle-2" class="h-3.5 w-3.5"></i>Tersimpan</span>';
    const pub = root.querySelector('[data-publish]');
    if (pub) pub.innerHTML = `<i data-lucide="${S.page.status === 'published' ? 'refresh-cw' : 'upload-cloud'}" class="h-4 w-4"></i><span class="hidden sm:inline">${S.page.status === 'published' ? 'Update' : 'Publish'}</span>`;
    const t = root.querySelector('[data-page-title]');
    if (t) t.textContent = S.page.title;
    UI.refreshIcons();
  }

  async function save(publish) {
    if (S.busy) return;
    if (publish) { pushHistory(); S.page.status = 'published'; }
    S.busy = true;
    const btn = document.getElementById('view').querySelector('[data-publish]');
    try {
      const saved = await API.put('/api/pages/' + S.page.id, S.page);
      Store.upsertPage(saved);
      S.page = saved;
      if (S.selectedId && !find(S.selectedId)) S.selectedId = null;
      S.dirty = false;
      updateBar();
      renderPanel();
      UI.toast(publish ? 'Halaman berhasil dipublikasikan.' : 'Halaman tersimpan.', 'success');
      if (publish && saved.slug) UI.toast('Perubahan sudah tampil di website: ' + saved.slug, 'info');
    } catch (e) {
      UI.toast(e.message, 'error');
    } finally {
      S.busy = false;
      if (btn) btn.disabled = false;
    }
  }

  function openPageSettings() {
    Pages.openSettings(S.page, { title: 'Pengaturan Halaman', okText: 'Terapkan' }).then((meta) => {
      if (!meta) return;
      pushHistory();
      Object.assign(S.page, meta);
      markDirty();
      updateBar();
    });
  }

  function openPreview() {
    const data = { site: { settings: Store.settings, menus: Store.menus, posts: Store.posts.filter((p) => p.status === 'published') }, page: S.page, theme: UI.theme.get() };
    const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    const origin = location.origin;
    const dark = data.theme === 'dark' ? 'dark' : '';
    const srcdoc = `<!DOCTYPE html><html lang="id" class="${dark}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pratinjau</title>
        <script>window.__CMS_PREVIEW__ = ${json};</script>
        <link href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(Store.settings.general.font).replace(/%20/g, '+')}:wght@400;500;600;700;800&display=swap" rel="stylesheet">
        <script src="https://cdn.tailwindcss.com"></script>
        <script>tailwind.config={darkMode:'class',theme:{extend:{colors:{primary:'rgb(var(--color-primary-rgb) / <alpha-value>)',secondary:'rgb(var(--color-secondary-rgb) / <alpha-value>)'},fontFamily:{sans:['${esc(Store.settings.general.font)}','ui-sans-serif','system-ui','sans-serif']}}}};</script>
        <script src="https://unpkg.com/dompurify@3.1.7/dist/purify.min.js"></script>
        <script src="https://unpkg.com/lucide@0.462.0/dist/umd/lucide.min.js"></script>
        <link rel="stylesheet" href="${origin}/assets/css/style.css">
        <script src="${origin}/assets/js/renderer.js"></script>
      </head>
      <body class="min-h-screen bg-white font-sans text-slate-800 antialiased dark:bg-slate-900 dark:text-slate-100"><header id="site-header" class="sticky top-0 z-40 border-b border-transparent bg-white/80 backdrop-blur-md dark:bg-slate-900/80"></header><main id="app" class="min-h-[50vh]"></main><footer id="site-footer"></footer><button type="button" id="theme-toggle" class="hidden"></button><div id="toast-root" class="hidden"></div><div id="preloader" class="hidden"></div>
        <script src="${origin}/assets/js/app.js"></script></body></html>`;
    let device = 'desktop';
    const m = UI.modal({
      title: 'Pratinjau Halaman',
      full: true,
      body: `<div class="flex h-full flex-col bg-slate-200 dark:bg-slate-950">
          <div class="flex items-center justify-center gap-1 py-2">
            ${[['desktop', 'monitor'], ['tablet', 'tablet'], ['mobile', 'smartphone']].map(([k, i]) => `<button type="button" data-pdevice="${k}" class="flex h-8 w-9 items-center justify-center rounded-md transition ${k === 'desktop' ? 'bg-white shadow dark:bg-slate-700' : 'text-slate-500'}" title="${k}"><i data-lucide="${i}" class="h-4 w-4"></i></button>`).join('')}
            ${S.page.status === 'published' ? `<a href="${esc(S.page.slug)}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm ml-2"><i data-lucide="external-link" class="h-3.5 w-3.5"></i>Buka halaman asli</a>` : ''}
          </div>
          <div class="flex flex-1 justify-center px-4 pb-4"><iframe title="Pratinjau halaman" sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" class="h-full w-full rounded-xl bg-white shadow-2xl transition-all duration-300"></iframe></div>
        </div>`,
      footer: `<button type="button" class="btn btn-primary" data-close>Tutup Pratinjau</button>`
    });
    m.el.querySelector('.modal-body').style.padding = '0';
    m.el.querySelector('.modal-body').style.overflow = 'hidden';
    m.el.querySelector('.modal-body').style.display = 'flex';
    m.el.querySelector('.modal-body').firstElementChild.style.flex = '1';
    const frame = m.el.querySelector('iframe');
    frame.srcdoc = srcdoc;
    const widths = { desktop: '100%', tablet: '768px', mobile: '390px' };
    m.el.querySelectorAll('[data-pdevice]').forEach((b) => b.addEventListener('click', () => {
      device = b.dataset.pdevice;
      frame.style.width = widths[device];
      m.el.querySelectorAll('[data-pdevice]').forEach((x) => { x.className = `flex h-8 w-9 items-center justify-center rounded-md transition ${x === b ? 'bg-white shadow dark:bg-slate-700' : 'text-slate-500'}`; });
    }));
    UI.refreshIcons();
  }

  function onKey(e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    const typing = e.target.matches('input, textarea, [contenteditable="true"]');
    if (k === 's') { e.preventDefault(); save(false); }
    else if (k === 'z' && !typing) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (k === 'y' && !typing) { e.preventDefault(); redo(); }
  }
  function onUnload(e) { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } }

  const view = {
    key: 'builder',
    nav: 'pages',
    flush: true,
    title: (p) => 'Page Builder: ' + ((Store.findPage(p.id) || {}).title || ''),
    allow: () => !!Store.user,
    render(root, params) {
      S.page = Store.findPage(params.id);
      if (!S.page) { UI.toast('Halaman tidak ditemukan.', 'error'); return Router.go('#/pages'); }
      S.page = UI.clone(S.page);
      S.selectedId = S.page.sections.length ? S.page.sections[0].id : null;
      S.tab = 'content'; S.past = []; S.future = []; S.dirty = false; S.device = 'desktop'; S.busy = false;
      renderShell(root);
      renderCanvas();
      renderPanel();
    },
    async guard() {
      if (!S.dirty) return true;
      return UI.confirm({ title: 'Perubahan Belum Disimpan', message: 'Anda memiliki perubahan yang belum disimpan pada halaman ini. Pilih <b>Batal</b> untuk kembali dan menyimpan perubahan, atau <b>Tinggalkan</b> untuk membuangnya.', okText: 'Tinggalkan Halaman' });
    },
    unmount() {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeunload', onUnload);
      document.querySelectorAll('.pb-palette-item, #pb-canvas, [data-column-id], .rep-list').forEach((el) => { const st = window.Sortable && Sortable.get(el); if (st) st.destroy(); });
    }
  };
  Router.add('builder/:id', view);
})();
