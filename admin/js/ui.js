/**
 * ui.js — Komponen UI dasar Admin Panel
 * Toast, Modal, Confirm, Prompt, Tema, serta pembuat form otomatis (formFields + bindForm)
 * yang dipakai oleh Page Builder, editor artikel, dan pengaturan.
 */
(function () {
  'use strict';

  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function refreshIcons() {
    if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });
  }

  /* ---------- Tema ---------- */
  const theme = {
    get() { try { return localStorage.getItem('cms_admin_theme') || (document.documentElement.classList.contains('dark') ? 'dark' : 'light'); } catch (e) { return 'light'; } },
    set(value) {
      document.documentElement.classList.toggle('dark', value === 'dark');
      try { localStorage.setItem('cms_admin_theme', value); } catch (e) {}
      const btn = document.getElementById('theme-toggle');
      if (btn) { btn.innerHTML = `<i data-lucide="${value === 'dark' ? 'sun' : 'moon'}" class="h-5 w-5"></i>`; }
      refreshIcons();
    },
    toggle() { this.set(this.get() === 'dark' ? 'light' : 'dark'); },
    init() { this.set(this.get()); }
  };

  function hexToRgb(hex) {
    let h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return Number.isNaN(n) ? '79 70 229' : `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
  }
  function applyColors(settings) {
    const root = document.documentElement;
    root.style.setProperty('--color-primary', settings.colors.primary);
    root.style.setProperty('--color-primary-rgb', hexToRgb(settings.colors.primary));
    root.style.setProperty('--color-secondary', settings.colors.secondary);
    root.style.setProperty('--color-secondary-rgb', hexToRgb(settings.colors.secondary));
    document.body.style.fontFamily = `'${settings.general.font}', ui-sans-serif, system-ui, sans-serif`;
    const font = document.getElementById('font-link');
    if (font) font.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(settings.general.font).replace(/%20/g, '+') + ':wght@400;500;600;700;800&display=swap';
  }

  /* ---------- Toast ---------- */
  function toast(message, type) {
    type = type || 'info';
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast toast-' + type;
    el.setAttribute('role', 'status');
    el.innerHTML = `<i data-lucide="${type === 'success' ? 'check-circle' : type === 'error' ? 'x-circle' : 'info'}" class="mt-0.5 h-4 w-4 shrink-0"></i><span>${esc(message)}</span>`;
    root.appendChild(el);
    refreshIcons();
    setTimeout(() => { el.classList.add('is-out'); setTimeout(() => el.remove(), 300); }, 3200);
  }

  /* ---------- Modal ---------- */
  const modals = [];
  function modal(opts) {
    const root = document.getElementById('modal-root');
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    const size = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }[opts.size || 'md'] || 'max-w-lg';
    overlay.innerHTML = `<div class="modal-box ${size}${opts.full ? ' is-full' : ''}" role="dialog" aria-modal="true">
        <div class="modal-head"><h3 class="text-base font-bold">${esc(opts.title || '')}</h3><button type="button" class="btn-icon" data-close aria-label="Tutup"><i data-lucide="x" class="h-5 w-5"></i></button></div>
        <div class="modal-body">${opts.body || ''}</div>
        ${opts.footer === null ? '' : `<div class="modal-foot">${opts.footer || `<button type="button" class="btn btn-outline" data-close>Batal</button>`}</div>`}
      </div>`;
    const api = {
      el: overlay,
      close() { if (!overlay.parentNode) return; overlay.remove(); const i = modals.indexOf(api); if (i > -1) modals.splice(i, 1); document.body.style.overflow = modals.length ? 'hidden' : ''; if (opts.onClose) opts.onClose(); }
    };
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay && opts.dismissable !== false) api.close(); });
    overlay.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) api.close(); });
    root.appendChild(overlay);
    modals.push(api);
    document.body.style.overflow = 'hidden';
    refreshIcons();
    if (opts.onMount) opts.onMount(overlay, api);
    return api;
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modals.length && !e.target.closest('.rich-editor')) modals[modals.length - 1].close(); });

  function confirm(opts) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (val) => { done = true; resolve(val); m.close(); };
      const m = modal({
        title: opts.title || 'Konfirmasi',
        size: 'sm',
        body: `<div class="flex gap-3"><span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${opts.danger === false ? 'bg-primary/10 text-primary' : 'bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400'}"><i data-lucide="${opts.danger === false ? 'help-circle' : 'alert-triangle'}" class="h-5 w-5"></i></span><p class="text-sm leading-relaxed">${opts.html || esc(opts.message || '')}</p></div>`,
        footer: `<button type="button" class="btn btn-outline" data-cancel>Batal</button><button type="button" class="btn ${opts.danger === false ? 'btn-primary' : 'btn-danger'}" data-ok>${esc(opts.okText || 'Ya, Lanjutkan')}</button>`,
        onClose: () => { if (!done) resolve(false); }
      });
      m.el.querySelector('[data-ok]').addEventListener('click', () => finish(true));
      m.el.querySelector('[data-cancel]').addEventListener('click', () => finish(false));
      setTimeout(() => m.el.querySelector('[data-ok]').focus(), 30);
    });
  }

  function prompt(opts) {
    return new Promise((resolve) => {
      let done = false;
      const m = modal({
        title: opts.title || 'Input',
        size: 'sm',
        body: `<label class="block"><span class="field-label">${esc(opts.label || '')}</span>${opts.multiline ? `<textarea class="input" rows="4" data-value>${esc(opts.value || '')}</textarea>` : `<input class="input" data-value value="${esc(opts.value || '')}" placeholder="${esc(opts.placeholder || '')}">`}${opts.hint ? `<p class="field-hint">${esc(opts.hint)}</p>` : ''}</label>`,
        footer: `<button type="button" class="btn btn-outline" data-cancel>Batal</button><button type="button" class="btn btn-primary" data-ok>${esc(opts.okText || 'Simpan')}</button>`,
        onClose: () => { if (!done) resolve(null); }
      });
      const input = m.el.querySelector('[data-value]');
      const finish = (v) => { done = true; resolve(v); m.close(); };
      m.el.querySelector('[data-ok]').addEventListener('click', () => {
        const v = input.value.trim();
        if (opts.required && !v) { input.classList.add('ring-2', 'ring-red-500'); input.focus(); return; }
        finish(v);
      });
      m.el.querySelector('[data-cancel]').addEventListener('click', () => finish(null));
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !opts.multiline) { e.preventDefault(); m.el.querySelector('[data-ok]').click(); } });
      setTimeout(() => input.focus(), 30);
    });
  }

  /* ---------- Util tampilan ---------- */
  const ROLE_LABEL = { superadmin: 'Super Admin', admin: 'Admin', editor: 'Editor' };
  const statusBadge = (s) => `<span class="badge ${s === 'published' ? 'badge-green' : 'badge-amber'}"><span class="h-1.5 w-1.5 rounded-full bg-current"></span>${s === 'published' ? 'Published' : 'Draft'}</span>`;
  const roleBadge = (r) => `<span class="badge ${r === 'superadmin' ? 'badge-primary' : r === 'admin' ? 'badge-gray' : 'badge-amber'}">${ROLE_LABEL[r] || r}</span>`;

  function timeAgo(iso) {
    const d = new Date(iso).getTime();
    if (Number.isNaN(d)) return '-';
    const diff = (Date.now() - d) / 1000;
    if (diff < 60) return 'Baru saja';
    if (diff < 3600) return Math.floor(diff / 60) + ' menit lalu';
    if (diff < 86400) return Math.floor(diff / 3600) + ' jam lalu';
    if (diff < 86400 * 7) return Math.floor(diff / 86400) + ' hari lalu';
    return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-');
  const fmtBytes = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

  /* ---------- Form otomatis ---------- */
  function optionTags(options, value) {
    return (options || []).map((o) => `<option value="${esc(o.value)}"${String(o.value) === String(value) ? ' selected' : ''}>${esc(o.label)}</option>`).join('');
  }

  function control(f, value) {
    const k = f.key;
    switch (f.type) {
      case 'textarea':
        return `<textarea class="input${f.mono ? ' mono' : ''}" rows="${f.rows || 3}" data-k="${k}" placeholder="${esc(f.placeholder || '')}">${esc(value)}</textarea>`;
      case 'html':
        return `<textarea class="input mono" rows="${f.rows || 10}" data-k="${k}" spellcheck="false" placeholder="${esc(f.placeholder || '')}">${esc(value)}</textarea>`;
      case 'rich':
        return `<div class="rich-wrap"><div class="rich-toolbar">${[['bold', 'B'], ['italic', 'I'], ['underline', 'U'], ['strike', 'S'], ['formatBlock', 'H2', 'h2'], ['formatBlock', 'H3', 'h3'], ['formatBlock', 'P', '¶', 'p'], ['insertUnorderedList', '• List', null, 'list'], ['insertOrderedList', '1. List', null, 'list-ordered'], ['link', 'Link', null, 'link'], ['unlink', 'Hapus link', null, 'unlink'], ['removeFormat', 'Bersihkan', null, 'eraser']].map((b) => `<button type="button" tabindex="-1" data-cmd="${b[0]}" data-arg="${b[2] || ''}" data-icon="${b[3] || ''}" title="${b[1]}">${b[3] ? `<i data-lucide="${b[3]}" class="h-4 w-4"></i>` : `<span style="${b[0] === 'bold' ? 'font-weight:800' : b[0] === 'italic' ? 'font-style:italic' : b[0] === 'underline' ? 'text-decoration:underline' : b[0] === 'strike' ? 'text-decoration:line-through' : ''}">${b[1]}</span>`}</button>`).join('')}</div><div class="input rich-editor" contenteditable="true" data-rich="${k}"></div></div>`;
      case 'select':
        return `<select class="input" data-k="${k}">${optionTags(f.options, value)}</select>`;
      case 'icon':
        return `<div class="ui-icon"><span class="ui-icon-preview" data-icon-preview><i data-lucide="${esc(value || 'sparkles')}" class="h-5 w-5"></i></span><select class="input" data-k="${k}">${optionTags(CMSRenderer.ICONS.map((i) => ({ value: i, label: i })), value)}</select></div>`;
      case 'toggle':
        return `<label class="switch"><input type="checkbox" data-k="${k}"${value ? ' checked' : ''}><span class="track"></span><span class="text-sm">${esc(f.inline || '')}</span></label>`;
      case 'color':
        return `<div class="ui-color"><input type="color" data-k="${k}" data-role="color" value="${/^#[0-9a-f]{6}$/i.test(value || '') ? value : '#4f46e5'}"><input type="text" class="input font-mono" data-k="${k}" data-role="text" value="${esc(value)}" maxlength="7" placeholder="Warna default"><button type="button" class="btn btn-outline btn-sm" data-clear="${k}">Default</button></div>`;
      case 'image':
        return `<div class="ui-image"><div class="ui-image-preview" data-preview="${k}">${value ? `<img src="${esc(value)}" alt="">` : `<i data-lucide="image" class="h-6 w-6"></i>`}</div><div class="flex gap-2"><input class="input" data-k="${k}" value="${esc(value)}" placeholder="URL gambar"><button type="button" class="btn btn-secondary btn-sm shrink-0" data-pick="${k}"><i data-lucide="folder-open" class="h-3.5 w-3.5"></i>Media</button><button type="button" class="btn btn-outline btn-sm shrink-0" data-clear="${k}" aria-label="Hapus gambar"><i data-lucide="x" class="h-3.5 w-3.5"></i></button></div></div>`;
      default:
        return `<input type="${f.type === 'number' ? 'number' : 'text'}" class="input" data-k="${k}" value="${esc(value)}" placeholder="${esc(f.placeholder || '')}"${f.step ? ` step="${f.step}"` : ''}${f.min !== undefined ? ` min="${f.min}"` : ''}${f.max !== undefined ? ` max="${f.max}"` : ''}>`;
    }
  }

  // fields: [{ key, label, type, hint, ... }], data: objek sumber nilai
  function formFields(fields, data, compact) {
    return `<div data-scope="${uid()}"${compact ? ' class="form-compact"' : ''}>${(fields || []).map((f) => {
      const v = data[f.key];
      if (f.type === 'toggle') return `<div class="field"><label class="field-label">${esc(f.label)}</label>${control(f, v)}${f.hint ? `<p class="field-hint">${esc(f.hint)}</p>` : ''}</div>`;
      return `<div class="field"><label class="field-label">${esc(f.label)}</label>${control(f, v)}${f.hint ? `<p class="field-hint">${esc(f.hint)}</p>` : ''}</div>`;
    }).join('')}</div>`;
  }

  function readValue(f, el) {
    if (f.type === 'number') return Number(el.value) || 0;
    if (f.type === 'toggle') return el.checked;
    return el.value;
  }

  // Menghubungkan form (hasil formFields) ke objek data.
  function bindForm(scope, fields, data, handlers) {
    handlers = handlers || {};
    let armed = false;
    const fieldOf = (k) => fields.find((f) => f.key === k);
    const own = (el) => el.closest('[data-scope]') === scope;

    const changed = (f, value) => { data[f.key] = value; if (handlers.onChange) handlers.onChange(f.key, value, f); };
    const before = () => { if (handlers.before) handlers.before(); };

    scope.addEventListener('focusin', (e) => { if (own(e.target) && e.target.matches('[data-k],[data-rich]')) armed = true; });
    scope.addEventListener('input', (e) => {
      const el = e.target;
      if (!own(el) || !el.matches('[data-k]')) return;
      const f = fieldOf(el.dataset.k);
      if (!f) return;
      if (armed) { before(); armed = false; }
      if (f.type === 'color') {
        const box = el.closest('.ui-color');
        const color = box.querySelector('[data-role="color"]');
        const text = box.querySelector('[data-role="text"]');
        if (el === color) text.value = color.value;
        else if (/^#[0-9a-f]{3}$/i.test(text.value)) { color.value = '#' + text.value.slice(1).split('').map((c) => c + c).join(''); }
        else if (/^#[0-9a-f]{6}$/i.test(text.value)) color.value = text.value;
        changed(f, /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(text.value.trim()) ? text.value.trim().toLowerCase() : '');
        return;
      }
      if (f.type === 'image') {
        const prev = el.closest('.ui-image').querySelector('[data-preview]');
        prev.innerHTML = el.value.trim() ? `<img src="${esc(el.value.trim())}" alt="">` : `<i data-lucide="image" class="h-6 w-6"></i>`;
        refreshIcons();
      }
      if (f.type === 'icon') {
        const prev = el.closest('.ui-icon').querySelector('[data-icon-preview]');
        prev.innerHTML = `<i data-lucide="${CMSRenderer.ICONS.includes(el.value) ? el.value : 'sparkles'}" class="h-5 w-5"></i>`;
        refreshIcons();
      }
      changed(f, readValue(f, el));
    });

    scope.addEventListener('click', async (e) => {
      const pick = e.target.closest('[data-pick]');
      const clear = e.target.closest('[data-clear]');
      if (!pick && !clear) return;
      const k = pick ? pick.dataset.pick : clear.dataset.clear;
      const f = fieldOf(k);
      if (!f) return;
      if (pick) {
        const url = await UI.pickMedia(f.type === 'image' ? 'image' : 'any');
        if (!url) return;
        before();
        const input = scope.querySelector(`[data-k="${k}"]`);
        if (input) { input.value = url; input.dispatchEvent(new Event('input', { bubbles: true })); }
        else { changed(f, url); }
      } else {
        before();
        if (f.type === 'color') {
          const box = clear.closest('.ui-color');
          box.querySelector('[data-role="text"]').value = '';
          box.querySelector('[data-role="color"]').value = '#4f46e5';
          changed(f, '');
        } else {
          const input = scope.querySelector(`[data-k="${k}"]`);
          if (input) { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); }
          else changed(f, '');
        }
      }
    });

    // Editor teks kaya
    scope.querySelectorAll('[data-rich]').forEach((editor) => {
      if (editor.dataset.bound) return;
      editor.dataset.bound = '1';
      const k = editor.dataset.rich;
      const f = fieldOf(k);
      editor.innerHTML = data[k] || '<p><br></p>';
      const emit = () => { if (armed) { before(); armed = false; } if (f) changed(f, CMSRenderer.sanitizeRich(editor.innerHTML)); };
      editor.addEventListener('input', emit);
      editor.addEventListener('paste', (e) => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });
      editor.addEventListener('drop', (e) => e.preventDefault());
      const toolbar = editor.closest('.rich-wrap').querySelector('.rich-toolbar');
      toolbar.addEventListener('mousedown', (e) => e.preventDefault());
      toolbar.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-cmd]');
        if (!btn) return;
        const cmd = btn.dataset.cmd;
        editor.focus();
        if (cmd === 'link') {
          const url = await UI.prompt({ title: 'Sisipkan Tautan', label: 'Alamat URL', value: 'https://', placeholder: 'https://contoh.com' });
          if (!url) return;
          editor.focus();
          document.execCommand('createLink', false, url);
          editor.querySelectorAll('a').forEach((a) => { a.target = '_blank'; a.rel = 'noopener noreferrer'; });
        } else if (cmd === 'unlink') {
          document.execCommand('unlink');
        } else {
          document.execCommand(cmd, false, btn.dataset.arg || null);
        }
        emit();
      });
    });
  }

  window.UI = { esc, uid, clone, refreshIcons, theme, hexToRgb, applyColors, toast, modal, confirm, prompt, statusBadge, roleBadge, ROLE_LABEL, timeAgo, fmtDate, fmtBytes, formFields, bindForm, optionTags };
})();
