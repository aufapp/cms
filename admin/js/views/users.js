/**
 * users.js — User Management (hanya Super Admin): tambah, edit username/nama, ganti password,
 *            atur hak akses (Super Admin / Admin / Editor), aktifkan/nonaktifkan, hapus.
 */
(function () {
  'use strict';
  const esc = UI.esc;
  const ROLES = [{ value: 'superadmin', label: 'Super Admin — akses seluruh fitur' }, { value: 'admin', label: 'Admin — kelola halaman, konten, pengaturan' }, { value: 'editor', label: 'Editor — buat & edit konten, artikel' }];

  function draw() {
    const root = document.getElementById('view');
    root.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="rounded-xl bg-white p-3 text-xs leading-relaxed text-slate-500 dark:bg-slate-900 dark:text-slate-400"><p><b class="text-slate-700 dark:text-slate-200">Super Admin</b>: seluruh fitur & manajemen user. <b class="text-slate-700 dark:text-slate-200">Admin</b>: halaman, konten, Page Builder, pengaturan (tanpa manajemen user). <b class="text-slate-700 dark:text-slate-200">Editor</b>: membuat/menyunting konten & artikel.</p></div>
        <button type="button" class="btn btn-primary" data-new><i data-lucide="user-plus" class="h-4 w-4"></i>Tambah User</button>
      </div>
      <div class="card mt-4 table-wrap"><table class="table">
        <thead><tr><th>Pengguna</th><th>Hak Akses</th><th>Status</th><th class="text-right">Aksi</th></tr></thead>
        <tbody>${Store.users.map((u) => `<tr>
            <td><div class="flex items-center gap-3"><span class="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-extrabold text-primary">${esc((u.fullName || u.username).charAt(0).toUpperCase())}</span><div><p class="font-semibold">${esc(u.fullName || u.username)}${u.id === Store.user.id ? ' <span class="badge badge-primary">Anda</span>' : ''}</p><p class="text-xs text-slate-400">@${esc(u.username)}</p></div></div></td>
            <td>${UI.roleBadge(u.role)}</td>
            <td><label class="switch" title="${u.active ? 'Nonaktifkan akun' : 'Aktifkan akun'}"><input type="checkbox" data-toggle="${u.id}" ${u.active ? 'checked' : ''} ${u.id === Store.user.id ? 'disabled' : ''}><span class="track"></span><span class="text-xs ${u.active ? 'text-emerald-600' : 'text-slate-400'}">${u.active ? 'Aktif' : 'Nonaktif'}</span></label></td>
            <td><div class="flex justify-end gap-1"><button type="button" class="btn btn-outline btn-sm" data-edit="${u.id}"><i data-lucide="pencil" class="h-3.5 w-3.5"></i>Edit</button><button type="button" class="btn-icon text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10" data-del="${u.id}" title="Hapus pengguna" ${u.id === Store.user.id ? 'disabled style="opacity:.3"' : ''}><i data-lucide="trash-2" class="h-4 w-4"></i></button></div></td>
          </tr>`).join('')}</tbody>
      </table></div>`;
    const byId = (id) => Store.users.find((u) => u.id === id);
    root.querySelector('[data-new]').addEventListener('click', () => openEdit(null));
    root.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => openEdit(byId(b.dataset.edit))));
    root.querySelectorAll('[data-toggle]').forEach((inp) => inp.addEventListener('change', async () => {
      const u = byId(inp.dataset.toggle);
      try { Object.assign(u, await API.put('/api/users/' + u.id, { active: inp.checked })); UI.toast('Status akun @' + u.username + ' diperbarui.', 'success'); draw(); } catch (e) { inp.checked = !inp.checked; UI.toast(e.message, 'error'); }
    }));
    root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      const u = byId(b.dataset.del);
      if (!(await UI.confirm({ title: 'Hapus Pengguna?', message: `Akun <b>${esc(u.fullName || u.username)}</b> (@${esc(u.username)}) akan dihapus permanen dan tidak dapat login lagi.`, okText: 'Hapus Akun' }))) return;
      try { await API.del('/api/users/' + u.id, { label: u.username }); Store.users = Store.users.filter((x) => x.id !== u.id); UI.toast('Pengguna dihapus.', 'success'); draw(); } catch (e) { UI.toast(e.message, 'error'); }
    }));
    UI.refreshIcons();
  }

  function openEdit(user) {
    const isNew = !user;
    const d = UI.clone(user || { username: '', fullName: '', role: 'editor', active: true });
    const isSelf = user && user.id === Store.user.id;
    const m = UI.modal({
      title: isNew ? 'Tambah User Baru' : 'Edit Pengguna: ' + d.username,
      body: `<div data-scope>${UI.formFields([
        { key: 'username', label: 'Username', type: 'text', placeholder: '3-32 karakter' },
        { key: 'fullName', label: 'Nama lengkap', type: 'text' },
        { key: 'role', label: 'Hak akses', type: 'select', options: ROLES },
        { key: 'password', label: isNew ? 'Password (min. 8 karakter)' : 'Password baru', type: 'text', placeholder: isNew ? '' : 'Kosongkan jika tidak ingin mengganti' },
        { key: 'active', label: 'Status akun', type: 'toggle', inline: 'Aktif (dapat login)' }
      ], d)}<p class="hidden rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300" data-err></p></div>`,
      footer: `<button type="button" class="btn btn-outline" data-close>Batal</button><button type="button" class="btn btn-primary" data-save>${isNew ? 'Tambah User' : 'Simpan Perubahan'}</button>`
    });
    const scope = m.el.querySelector('[data-scope]');
    const fields = [{ key: 'username', type: 'text' }, { key: 'fullName', type: 'text' }, { key: 'role', type: 'select' }, { key: 'password', type: 'text' }, { key: 'active', type: 'toggle' }];
    UI.bindForm(scope, fields, d, {});
    const pw = scope.querySelector('[data-k="password"]');
    pw.type = 'password'; pw.autocomplete = 'new-password';
    const username = scope.querySelector('[data-k="username"]');
    if (isSelf) { username.disabled = true; scope.querySelector('[data-k="role"]').disabled = true; scope.querySelector('[data-k="active"]').disabled = true; }
    m.el.querySelector('[data-save]').addEventListener('click', async (e) => {
      const err = m.el.querySelector('[data-err]');
      err.classList.add('hidden');
      const payload = { username: d.username.trim(), fullName: d.fullName, role: d.role, active: d.active };
      if (d.password) payload.password = d.password;
      if (isNew && !d.password) { err.textContent = 'Password wajib diisi untuk pengguna baru.'; err.classList.remove('hidden'); return; }
      e.currentTarget.disabled = true;
      try {
        const saved = isNew ? await API.post('/api/users', payload) : await API.put('/api/users/' + user.id, payload);
        if (isNew) Store.users.push(saved); else Object.assign(Store.users.find((u) => u.id === user.id), saved);
        if (saved.id === Store.user.id) { Store.user = UI.clone(saved); document.getElementById('user-name').textContent = saved.fullName || saved.username; }
        m.close();
        UI.toast(isNew ? 'Pengguna berhasil ditambahkan.' : 'Data pengguna tersimpan.', 'success');
        draw();
      } catch (ex) { err.textContent = ex.message; err.classList.remove('hidden'); e.currentTarget.disabled = false; }
    });
    setTimeout(() => username.focus(), 40);
  }

  const view = { key: 'users', allow: () => Store.can('users'), render() { draw(); } };
  Router.add('users', view);
})();
