/**
 * backup.js — Backup & Restore (hanya Super Admin): export seluruh database JSON, import dengan validasi.
 */
(function () {
  'use strict';
  const esc = UI.esc;

  function draw(pending) {
    const root = document.getElementById('view');
    const s = Store.settings;
    root.innerHTML = `
      <div class="grid gap-5 md:grid-cols-2">
        <div class="card p-6">
          <span class="stat-icon bg-emerald-500 text-white"><i data-lucide="download" class="h-5 w-5"></i></span>
          <h2 class="mt-4 text-base font-bold">Export / Backup Database</h2>
          <p class="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">Unduh seluruh data (pengguna, halaman, artikel, menu, pengaturan, media, aktivitas, pesan) sebagai satu file JSON. Simpan file ini di tempat aman.</p>
          <button type="button" class="btn btn-primary mt-4" data-export><i data-lucide="download" class="h-4 w-4"></i>Export Database JSON</button>
        </div>
        <div class="card p-6">
          <span class="stat-icon bg-amber-500 text-white"><i data-lucide="upload" class="h-5 w-5"></i></span>
          <h2 class="mt-4 text-base font-bold">Import / Restore Database</h2>
          <p class="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">Pilih file backup JSON hasil export. Isi file akan divalidasi terlebih dahulu. <b class="text-slate-700 dark:text-slate-200">Restore akan mengganti seluruh data saat ini</b> dan Anda akan diminta login kembali.</p>
          <div class="dropzone mt-4 cursor-pointer" data-drop><i data-lucide="file-json" class="mx-auto h-8 w-8"></i><p class="mt-2 text-sm font-semibold">Klik untuk memilih file backup</p><p class="mt-1 text-xs">Format: .json (maks. 40 MB)</p></div>
          <input type="file" accept=".json,application/json" class="hidden" data-file>
        </div>
      </div>
      <div id="backup-review"></div>
      <div class="card mt-5 p-6 text-sm">
        <h2 class="text-base font-bold">Isi Database Saat Ini</h2>
        <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          ${[['Halaman', Store.pages.length], ['Artikel', Store.posts.length], ['Menu', Store.menus.length], ['Media', Store.media.length], ['Pengguna', Store.users.length], ['Aktivitas (tersimpan)', Store.activity.length || '—']].map(([l, v]) => `<div class="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><p class="text-2xl font-extrabold">${v}</p><p class="text-xs text-slate-400">${l}</p></div>`).join('')}
        </div>
        <p class="mt-4 text-xs leading-relaxed text-slate-400">Catatan: file backup berisi data JSON saja. File gambar/video yang diunggah tersimpan di folder <code>public/assets/uploads</code> — cadangkan folder tersebut secara terpisah (misalnya dengan zip) agar media ikut terbackup. Sebelum restore, server otomatis menyimpan salinan data lama di folder <code>database/</code> dengan nama <code>backup-before-restore-*.json</code>.</p>
      </div>`;
    if (pending) review(pending);
    root.querySelector('[data-export]').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const blob = await API.download('/api/backup/export');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'mini-cms-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        UI.toast('Backup berhasil diunduh.', 'success');
      } catch (err) { UI.toast(err.message, 'error'); } finally { btn.disabled = false; }
    });
    const file = root.querySelector('[data-file]');
    const dz = root.querySelector('[data-drop]');
    dz.addEventListener('click', () => file.click());
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('is-over'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('is-over'));
    dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('is-over'); if (e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]); });
    file.addEventListener('change', () => { if (file.files[0]) readFile(file.files[0]); });
    UI.refreshIcons();
  }

  async function readFile(f) {
    if (f.size > 40 * 1048576) return UI.toast('Ukuran file melebihi 40 MB.', 'error');
    let text;
    try { text = await f.text(); } catch (e) { return UI.toast('File tidak dapat dibaca.', 'error'); }
    let json;
    try { json = JSON.parse(text); } catch (e) { return UI.toast('File bukan JSON yang valid: ' + e.message, 'error'); }
    const data = json && json.data && typeof json.data === 'object' ? json.data : json;
    const problems = [];
    if (!data || typeof data !== 'object') problems.push('Struktur file tidak dikenali.');
    else {
      ['pages', 'posts', 'menus', 'users', 'media'].forEach((k) => { if (!Array.isArray(data[k])) problems.push('Data "' + k + '" tidak ditemukan/bukan daftar.'); });
      if (!data.settings || typeof data.settings !== 'object') problems.push('Data "settings" tidak ditemukan.');
      if (Array.isArray(data.users) && !data.users.some((u) => u.role === 'superadmin' && u.hash && u.salt)) problems.push('Tidak ada pengguna Super Admin yang valid di dalam backup.');
    }
    if (problems.length) {
      UI.modal({ title: 'Backup Tidak Valid', size: 'md', body: `<p class="text-sm">File tidak dapat diimport karena:</p><ul class="mt-2 list-disc space-y-1 pl-5 text-sm text-red-600 dark:text-red-400">${problems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`, footer: `<button type="button" class="btn btn-primary" data-close>Tutup</button>` });
      return;
    }
    review({ json, data, name: f.name });
  }

  function review(pending) {
    const box = document.getElementById('backup-review');
    const d = pending.data;
    const sites = Array.isArray(d.pages) ? d.pages.length : 0;
    box.innerHTML = `<div class="card mt-5 border-amber-300 p-6 dark:border-amber-500/40">
        <div class="flex items-start gap-3"><span class="stat-icon bg-amber-500 text-white"><i data-lucide="file-check-2" class="h-5 w-5"></i></span><div class="flex-1"><h2 class="text-base font-bold">Backup siap dipulihkan: ${esc(pending.name)}</h2>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">File valid${pending.json.exportedAt ? ' · dibuat ' + UI.fmtDate(pending.json.exportedAt) : ''}. Isi backup:</p>
          <div class="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">${[['Halaman', sites], ['Artikel', d.posts.length], ['Pengguna', d.users.length], ['Media', d.media.length], ['Menu', d.menus.length], ['Nama website', (d.settings.general || {}).siteName || '-']].map(([l, v]) => `<div class="rounded-lg bg-amber-50 px-3 py-2 dark:bg-amber-500/10"><p class="truncate font-bold">${esc(String(v))}</p><p class="text-xs opacity-70">${l}</p></div>`).join('')}</div>
          <div class="mt-4 flex flex-wrap gap-2"><button type="button" class="btn btn-danger" data-restore><i data-lucide="history" class="h-4 w-4"></i>Restore Database Ini</button><button type="button" class="btn btn-outline" data-cancel>Batal</button></div></div></div></div>`;
    box.querySelector('[data-cancel]').addEventListener('click', () => (box.innerHTML = ''));
    box.querySelector('[data-restore]').addEventListener('click', async (e) => {
      if (!(await UI.confirm({ title: 'Restore Database?', message: 'Seluruh data saat ini akan <b>diganti</b> dengan isi file backup. Anda akan keluar otomatis dan harus login menggunakan akun dari file backup tersebut. Lanjutkan?', okText: 'Ya, Restore Sekarang' }))) return;
      e.currentTarget.disabled = true;
      try {
        const res = await API.post('/api/backup/import', pending.json);
        Store.user = null;
        Router.ready = false;
        box.innerHTML = '';
        UI.modal({ title: 'Restore Berhasil', size: 'sm', body: `<p class="text-sm">${esc(res.message)}</p><p class="mt-2 text-xs text-slate-400">Salinan data lama: ${esc(res.safetyFile || '')}</p>`, footer: `<button type="button" class="btn btn-primary" data-close>Ke Halaman Login</button>`, onClose: () => { location.hash = ''; location.reload(); } });
      } catch (err) { UI.toast(err.message, 'error'); e.currentTarget.disabled = false; }
    });
    UI.refreshIcons();
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const view = { key: 'backup', allow: () => Store.can('backup'), render() { draw(); } };
  Router.add('backup', view);
})();
