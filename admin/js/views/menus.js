/**
 * menus.js — Menu Navigation: kelola item menu (label, tautan, buka di tab baru), urutkan dengan drag & drop.
 */
(function () {
  'use strict';
  const esc = UI.esc;
  let draft = [];
  let dirty = false;

  function draw() {
    const root = document.getElementById('view');
    const canEdit = Store.can('menus');
    root.innerHTML = `
      <div class="grid gap-5 lg:grid-cols-3">
        <div class="card lg:col-span-2">
          <div class="flex items-center justify-between px-5 py-4"><div><h2 class="text-sm font-bold">Item Menu</h2><p class="text-xs text-slate-400">Seret ⠿ untuk mengubah urutan. Menu tampil di header dan footer website.</p></div>${canEdit ? `<button type="button" class="btn btn-secondary btn-sm" data-add><i data-lucide="plus" class="h-3.5 w-3.5"></i>Tambah Item</button>` : ''}</div>
          <div id="menu-list" class="divide-y divide-slate-100 px-3 pb-3 dark:divide-slate-800">
            ${draft.map((m, i) => `<div class="flex flex-wrap items-center gap-2 py-3" data-item="${i}">
                <span class="rep-handle" title="Seret untuk mengurutkan"><i data-lucide="grip-vertical" class="h-4 w-4"></i></span>
                <input class="input w-44" data-f="label" value="${esc(m.label)}" placeholder="Label" ${canEdit ? '' : 'disabled'}>
                <input class="input flex-1 min-w-[150px]" data-f="url" value="${esc(m.url)}" placeholder="/halaman atau https://..." ${canEdit ? '' : 'disabled'}>
                <select class="input w-auto" data-page title="Sisipkan URL halaman" ${canEdit ? '' : 'disabled'}><option value="">Pilih halaman…</option>${Store.pages.filter((p) => p.status === 'published').map((p) => `<option value="${esc(p.slug)}">${esc(p.title)}</option>`).join('')}</select>
                <label class="switch" title="Buka di tab baru"><input type="checkbox" data-f="target" ${m.target === '_blank' ? 'checked' : ''} ${canEdit ? '' : 'disabled'}><span class="track"></span></label>
                ${canEdit ? `<button type="button" class="btn-icon text-red-600 dark:text-red-400" data-del title="Hapus item"><i data-lucide="trash-2" class="h-4 w-4"></i></button>` : ''}
              </div>`).join('') || '<p class="empty-state">Belum ada item menu.</p>'}
          </div>
        </div>
        <div>
          <div class="card p-5">
            <h2 class="text-sm font-bold">Pratinjau Menu</h2>
            <div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 rounded-xl border border-slate-200 p-3 dark:border-slate-700">${draft.map((m) => `<span class="text-sm font-semibold text-slate-600 dark:text-slate-300">${esc(m.label)}</span>`).join('') || '<span class="text-xs text-slate-400">Kosong</span>'}</div>
            ${canEdit ? `<p class="mt-3 text-xs text-slate-400" data-state></p><button type="button" class="btn btn-primary mt-3 w-full" data-save><i data-lucide="save" class="h-4 w-4"></i>Simpan Menu</button>` : '<p class="mt-3 text-xs text-slate-400">Hanya Admin yang dapat mengubah menu.</p>'}
          </div>
          <div class="card mt-4 p-5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            <p class="mb-1 font-bold text-slate-700 dark:text-slate-200">Tips tautan</p>
            <p>Gunakan <code>/tentang-kami</code> untuk halaman internal, <code>/blog</code> untuk daftar artikel, atau URL lengkap <code>https://...</code> untuk website lain.</p>
          </div>
        </div>
      </div>`;
    const list = root.querySelector('#menu-list');
    const mark = () => { dirty = true; const st = root.querySelector('[data-state]'); if (st) st.innerHTML = '<span class="text-amber-600">Ada perubahan belum disimpan.</span>'; };
    root.querySelectorAll('[data-item]').forEach((row) => {
      const m = draft[Number(row.dataset.item)];
      row.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('input', () => { m[inp.dataset.f] = inp.dataset.f === 'target' ? (inp.checked ? '_blank' : '_self') : inp.value; if (inp.dataset.f !== 'target') mark(); else mark(); }));
      const sel = row.querySelector('[data-page]');
      sel.addEventListener('change', () => { if (!sel.value) return; m.url = sel.value; row.querySelector('[data-f="url"]').value = sel.value; if (!m.label) { m.label = (Store.pages.find((p) => p.slug === sel.value) || {}).title || ''; row.querySelector('[data-f="label"]').value = m.label; } mark(); });
      const del = row.querySelector('[data-del]');
      if (del) del.addEventListener('click', () => { draft.splice(Number(row.dataset.item), 1); mark(); draw(); });
    });
    const add = root.querySelector('[data-add]');
    if (add) add.addEventListener('click', () => { draft.push({ id: 'menu_' + Date.now().toString(36), label: 'Menu Baru', url: '/', target: '_self' }); mark(); draw(); const rows = list.querySelectorAll('[data-item]'); rows[rows.length - 1].querySelector('input').focus(); });
    const save = root.querySelector('[data-save]');
    if (save) save.addEventListener('click', async () => {
      draft = draft.filter((m) => m.label.trim());
      try { Store.menus = await API.put('/api/menus', draft); draft = UI.clone(Store.menus); dirty = false; UI.toast('Menu navigasi tersimpan dan langsung tampil di website.', 'success'); draw(); } catch (e) { UI.toast(e.message, 'error'); }
    });
    if (window.Sortable && canEdit) Sortable.create(list, { handle: '.rep-handle', animation: 150, ghostClass: 'sortable-ghost', onEnd(evt) { if (evt.oldIndex === evt.newIndex) return; const [m] = draft.splice(evt.oldIndex, 1); draft.splice(evt.newIndex, 0, m); mark(); draw(); } });
    UI.refreshIcons();
  }

  const view = {
    key: 'menus',
    allow: () => Store.can('menus') || Store.can('structure') || !!Store.user,
    render() { draft = UI.clone(Store.menus); dirty = false; draw(); },
    async guard() { if (!dirty) return true; return UI.confirm({ title: 'Perubahan Belum Disimpan', message: 'Perubahan menu belum disimpan. Tinggalkan halaman ini?', okText: 'Tinggalkan' }); }
  };
  Router.add('menus', view);
})();
