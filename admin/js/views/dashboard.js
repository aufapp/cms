/**
 * dashboard.js — Statistik, grafik aktivitas 7 hari, aktivitas terakhir, pesan masuk.
 */
(function () {
  'use strict';
  const esc = UI.esc;
  let chart;

  const TYPE_ICON = { page: 'file-text', post: 'newspaper', user: 'users', login: 'log-in', logout: 'log-out', settings: 'settings', menu: 'list', media: 'image', backup: 'database-backup' };

  function statCard(label, value, icon, color, sub) {
    return `<div class="card p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-soft">
        <div class="flex items-start justify-between gap-3">
          <div><p class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">${esc(label)}</p><p class="mt-2 text-3xl font-extrabold tracking-tight">${esc(value)}</p><p class="mt-1 text-xs text-slate-400">${esc(sub || '')}</p></div>
          <span class="stat-icon" style="background:${color}1a;color:${color}"><i data-lucide="${icon}" class="h-5 w-5"></i></span>
        </div>
      </div>`;
  }

  const view = {
    key: 'dashboard',
    async render(root) {
      const stats = await Store.reload('stats');
      const activity = await Store.reload('activity');
      let messages = [];
      if (Store.can('messages')) { try { messages = await API.get('/api/messages'); } catch (e) {} }
      Store.activity = activity;

      // Data grafik: jumlah aktivitas per hari (7 hari terakhir)
      const days = [];
      const counts = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        const next = new Date(d.getTime() + 864e5);
        days.push(d.toLocaleDateString('id-ID', { weekday: 'short' }));
        counts.push(activity.filter((a) => { const t = new Date(a.time).getTime(); return t >= d.getTime() && t < next.getTime(); }).length);
      }

      const canPages = true;
      const quick = [
        ['#/pages', 'file-plus-2', 'Buat Halaman', canPages && Store.can('structure'), 'bg-indigo-500'],
        ['#/posts/new/edit', 'pen-line', 'Tulis Artikel', true, 'bg-sky-500'],
        ['#/media', 'upload', 'Upload Media', Store.can('media'), 'bg-emerald-500'],
        ['#/settings', 'sliders-horizontal', 'Pengaturan', Store.can('settings'), 'bg-amber-500']
      ].filter((q) => q[3]);

      const primary = getComputedStyle(document.documentElement).getPropertyValue('--color-primary-rgb').trim() || '79 70 229';

      root.innerHTML = `
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          ${statCard('Total Halaman', stats.pages.total, 'files', '#6366f1', 'Seluruh halaman website')}
          ${statCard('Halaman Published', stats.pages.published, 'globe', '#10b981', 'Tampil di website')}
          ${statCard('Halaman Draft', stats.pages.total - stats.pages.published, 'file-edit', '#f59e0b', 'Belum dipublikasikan')}
          ${statCard('Total Artikel', stats.posts.total, 'newspaper', '#0ea5e9', stats.posts.published + ' published')}
          ${statCard('Total User', stats.users, 'users', '#8b5cf6', Store.can('users') ? 'Akun terdaftar' : 'Akun terdaftar')}
        </div>

        <div class="mt-5 grid gap-5 lg:grid-cols-3">
          <div class="card p-5 lg:col-span-2">
            <div class="flex items-center justify-between gap-3">
              <div><h2 class="text-sm font-bold">Aktivitas 7 Hari Terakhir</h2><p class="text-xs text-slate-400">Jumlah perubahan data per hari</p></div>
              <span class="badge badge-gray">${activity.length} aktivitas</span>
            </div>
            <div class="mt-4 h-56"><canvas id="activity-chart"></canvas></div>
          </div>
          <div class="card p-5">
            <h2 class="text-sm font-bold">Aksi Cepat</h2>
            <div class="mt-4 grid grid-cols-2 gap-3">
              ${quick.map((q) => `<a href="${q[0]}" class="group flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-4 text-center text-xs font-semibold transition hover:border-primary hover:text-primary dark:border-slate-700"><span class="stat-icon ${q[4]} text-white"><i data-lucide="${q[1]}" class="h-5 w-5"></i></span>${q[2]}</a>`).join('')}
            </div>
            ${Store.can('messages') ? `<h2 class="mt-6 text-sm font-bold">Pesan Masuk</h2>
              <p class="mt-3 text-3xl font-extrabold">${messages.length}</p><p class="text-xs text-slate-400">Total pesan dari formulir kontak</p>` : ''}
          </div>
        </div>

        <div class="mt-5 grid gap-5 ${Store.can('messages') && messages.length ? 'lg:grid-cols-2' : ''}">
          <div class="card">
            <div class="flex items-center justify-between px-5 pt-5"><h2 class="text-sm font-bold">Aktivitas Terakhir</h2><span class="text-xs text-slate-400">${UI.timeAgo(activity[0] && activity[0].time)}</span></div>
            <ul class="mt-2 divide-y divide-slate-100 px-5 pb-3 dark:divide-slate-800">
              ${activity.slice(0, 8).map((a) => `<li class="flex items-start gap-3 py-3">
                  <span class="stat-icon h-8 w-8 rounded-lg" style="background:rgb(var(--color-primary-rgb)/0.1);color:var(--color-primary)"><i data-lucide="${TYPE_ICON[a.type] || 'activity'}" class="h-4 w-4"></i></span>
                  <div class="min-w-0 flex-1"><p class="truncate text-sm">${esc(a.action)}${a.detail ? ` <span class="font-semibold text-primary">"${esc(a.detail)}"</span>` : ''}</p><p class="text-xs text-slate-400">${esc(a.user)} · ${UI.timeAgo(a.time)}</p></div>
                </li>`).join('') || '<li class="py-6 text-center text-sm text-slate-400">Belum ada aktivitas.</li>'}
            </ul>
          </div>
          ${Store.can('messages') && messages.length ? `<div class="card">
            <div class="px-5 pt-5"><h2 class="text-sm font-bold">Pesan Terbaru</h2></div>
            <ul class="mt-2 divide-y divide-slate-100 px-5 pb-3 dark:divide-slate-800">
              ${messages.slice(0, 5).map((m) => `<li class="py-3"><div class="flex items-center justify-between gap-3"><p class="truncate text-sm font-semibold">${esc(m.name)}</p><span class="shrink-0 text-xs text-slate-400">${UI.timeAgo(m.time)}</span></div><p class="truncate text-xs text-slate-400">${esc(m.email)}${m.subject ? ' · ' + esc(m.subject) : ''}</p><p class="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">${esc(m.message)}</p></li>`).join('')}
            </ul></div>` : ''}
        </div>`;

      UI.refreshIcons();
      if (window.Chart) {
        const ctx = root.querySelector('#activity-chart').getContext('2d');
        const rgb = primary.split(/\s+/).join(',');
        chart = new Chart(ctx, {
          type: 'bar',
          data: { labels: days, datasets: [{ label: 'Aktivitas', data: counts, backgroundColor: `rgba(${rgb},0.55)`, hoverBackgroundColor: `rgb(${rgb})`, borderRadius: 6, maxBarThickness: 34 }] },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { backgroundColor: '#0f172a', padding: 10, cornerRadius: 8 } },
            scales: {
              x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
              y: { beginAtZero: true, ticks: { precision: 0, color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.15)' } }
            }
          }
        });
      }
    },
    unmount() { if (chart) { chart.destroy(); chart = null; } }
  };

  Router.add('dashboard', view);
})();
