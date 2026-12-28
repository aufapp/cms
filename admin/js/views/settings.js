/**
 * settings.js — Pengaturan Website: identitas, warna, font, header, footer, media sosial, kontak, SEO.
 * Perubahan warna & font langsung terlihat di panel admin sebagai pratinjau.
 */
(function () {
  'use strict';
  const esc = UI.esc;
  let draft = null;
  let tab = 'general';
  let dirty = false;

  const FONTS = ['Plus Jakarta Sans', 'Inter', 'Poppins', 'Manrope', 'DM Sans', 'Nunito', 'Rubik', 'Roboto', 'Lora', 'Playfair Display'];
  const TABS = [
    ['general', 'Umum', 'settings-2', () => [
      { key: 'siteName', label: 'Nama website', type: 'text' },
      { key: 'tagline', label: 'Tagline', type: 'text' },
      { key: 'description', label: 'Deskripsi website', type: 'textarea', rows: 3 },
      { key: 'logo', label: 'Logo', type: 'image', hint: 'Disarankan PNG transparan, tinggi sekitar 64px.' },
      { key: 'favicon', label: 'Favicon', type: 'image', hint: 'Ikon pada tab browser, ukuran 32x32 atau 64x64 px.' },
      { key: 'defaultTheme', label: 'Tema bawaan website', type: 'select', options: [{ value: 'light', label: 'Light Mode' }, { value: 'dark', label: 'Dark Mode' }] },
      { key: 'font', label: 'Font', type: 'select', options: FONTS.map((f) => ({ value: f, label: f })) },
      { key: 'radius', label: 'Bentuk sudut (rounded)', type: 'select', options: [{ value: '0rem', label: 'Siku' }, { value: '0.375rem', label: 'Sedikit membulat' }, { value: '0.75rem', label: 'Membulat' }, { value: '1rem', label: 'Sangat membulat' }, { value: '1.5rem', label: 'Pil' }] },
      { key: 'layout', label: 'Layout konten', type: 'select', options: [{ value: 'boxed', label: 'Boxed (batas kiri-kanan)' }, { value: 'full', label: 'Full width' }] },
      { key: 'homepageId', label: 'Halaman utama (homepage)', type: 'select', options: [{ value: '', label: 'Pilih halaman' }] }
    ]],
    ['colors', 'Warna', 'palette', () => [
      { key: 'primary', label: 'Warna utama', type: 'color', hint: 'Dipakai untuk tombol, tautan, dan aksen.' },
      { key: 'secondary', label: 'Warna sekunder', type: 'color', hint: 'Dipakai untuk gradien aksen.' }
    ]],
    ['header', 'Header', 'panel-top', () => [
      { key: 'sticky', label: 'Header menempel saat digulir (sticky)', type: 'toggle', inline: 'Aktifkan' },
      { key: 'ctaText', label: 'Teks tombol CTA di header', type: 'text', placeholder: 'Contoh: Hubungi Kami (kosongkan untuk menyembunyikan)' },
      { key: 'ctaUrl', label: 'Tautan tombol CTA', type: 'text', placeholder: '/kontak' }
    ]],
    ['footer', 'Footer', 'panel-bottom', () => [
      { key: 'about', label: 'Teks tentang di footer', type: 'textarea', rows: 3 },
      { key: 'copyright', label: 'Teks hak cipta', type: 'text', hint: 'Tahun ditambahkan otomatis.' }
    ]],
    ['social', 'Media Sosial', 'share-2', () => ['facebook', 'instagram', 'twitter', 'youtube', 'tiktok', 'linkedin', 'email'].map((k) => ({ key: k, label: k.charAt(0).toUpperCase() + k.slice(1), type: 'text', placeholder: k === 'email' ? 'nama@email.com' : 'https://' }))],
    ['contact', 'Informasi Kontak', 'map-pin', () => [
      { key: 'address', label: 'Alamat', type: 'textarea', rows: 2 },
      { key: 'phone', label: 'Telepon / WhatsApp', type: 'text' },
      { key: 'email', label: 'Email', type: 'text' },
      { key: 'hours', label: 'Jam operasional', type: 'text' }
    ]],
    ['seo', 'SEO Global', 'search', () => [
      { key: 'title', label: 'Judul default (title tag)', type: 'text' },
      { key: 'description', label: 'Meta description', type: 'textarea', rows: 2 },
      { key: 'keywords', label: 'Keywords', type: 'text', hint: 'Pisahkan dengan koma.' },
      { key: 'ogImage', label: 'Gambar saat dibagikan (Open Graph)', type: 'image' }
    ]]
  ];

  function draw() {
    const root = document.getElementById('view');
    const canEdit = Store.can('settings');
    const current = TABS.find((t) => t[0] === tab);
    if (tab === 'general') {
      const sel = current[3]().find((f) => f.key === 'homepageId');
      sel.options = Store.pages.map((p) => ({ value: p.id, label: p.title + (p.status === 'draft' ? ' (draft)' : '') }));
    }
    const fields = current[3]();
    const data = tab === 'colors' ? draft.colors : draft[tab];
    root.innerHTML = `
      <div class="grid gap-5 lg:grid-cols-4">
        <div class="card h-fit p-2 lg:col-span-1">
          ${TABS.map((t) => `<button type="button" data-tab="${t[0]}" class="nav-item w-full ${tab === t[0] ? 'is-active' : ''}"><i data-lucide="${t[2]}" class="h-4 w-4"></i>${t[1]}</button>`).join('')}
        </div>
        <div class="lg:col-span-3">
          <div class="card p-5" data-form>
            <div class="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 class="text-sm font-bold">${current[1]}</h2><p class="text-xs text-slate-400">Perubahan langsung diterapkan ke website setelah disimpan.</p></div><span data-state></span></div>
            ${UI.formFields(fields, data)}
            ${canEdit ? `<div class="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800"><button type="button" class="btn btn-outline" data-reset>Kembalikan</button><button type="button" class="btn btn-primary" data-save><i data-lucide="save" class="h-4 w-4"></i>Simpan Pengaturan</button></div>` : '<p class="text-xs text-slate-400">Hanya Admin yang dapat mengubah pengaturan.</p>'}
          </div>
          ${tab === 'colors' ? `<div class="card mt-4 p-5"><p class="text-sm font-bold">Pratinjau</p><div class="mt-3 flex flex-wrap items-center gap-3"><button type="button" class="btn btn-primary">Tombol Utama</button><button type="button" class="btn btn-outline" style="border-color:var(--color-secondary);color:var(--color-secondary)">Sekunder</button><span class="inline-flex h-8 w-8 rounded-lg" style="background:${esc(draft.colors.primary)}"></span><span class="inline-flex h-8 w-8 rounded-lg" style="background:${esc(draft.colors.secondary)}"></span><span class="text-sm" style="color:${esc(draft.colors.primary)}">Teks warna utama</span></div></div>` : ''}
        </div>
      </div>`;
    root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; draw(); }));
    const scope = root.querySelector('[data-form] [data-scope]');
    UI.bindForm(scope, fields, data, {
      before() {},
      onChange(key, value, f) {
        dirty = true;
        const st = root.querySelector('[data-state]');
        if (st) st.innerHTML = '<span class="badge badge-amber">Belum disimpan</span>';
        // Pratinjau langsung di panel admin
        if (key === 'primary' || key === 'secondary') { UI.applyColors(draft); const sec = root.querySelector('.btn.btn-outline[style]'); if (sec) sec.setAttribute('style', 'border-color:var(--color-secondary);color:var(--color-secondary)'); }
        if (key === 'font') UI.applyColors(draft);
        if (key === 'radius') document.documentElement.style.setProperty('--radius', value);
        if (f && f.type === 'image' && (key === 'logo' || key === 'favicon')) UI.refreshIcons();
      }
    });
    if (!canEdit) { scope.querySelectorAll('input, select, textarea, button').forEach((el) => { el.disabled = true; }); UI.refreshIcons(); return; }
    root.querySelector('[data-reset]').addEventListener('click', () => { draft = UI.clone(Store.settings); UI.applyColors(Store.settings); dirty = false; draw(); });
    root.querySelector('[data-save]').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        Store.settings = await API.put('/api/settings', draft);
        draft = UI.clone(Store.settings);
        UI.applyColors(draft);
        dirty = false;
        UI.toast('Pengaturan website tersimpan dan sudah diterapkan ke website.', 'success');
        draw();
      } catch (err) { UI.toast(err.message, 'error'); } finally { btn.disabled = false; }
    });
    UI.refreshIcons();
  }

  const view = {
    key: 'settings',
    allow: () => !!Store.user,
    render() { draft = UI.clone(Store.settings); dirty = false; draw(); },
    unmount() { if (dirty) UI.applyColors(Store.settings); },
    async guard() { if (!dirty) return true; return UI.confirm({ title: 'Perubahan Belum Disimpan', message: 'Perubahan pengaturan belum disimpan. Tinggalkan halaman ini?', okText: 'Tinggalkan' }); }
  };
  Router.add('settings', view);
})();
