/**
 * api.js — Klien HTTP kecil untuk berkomunikasi dengan backend (/api/...).
 * Selalu mengirim cookie sesi (credentials) dan melempar ApiError saat gagal.
 */
(function () {
  'use strict';

  class ApiError extends Error {
    constructor(message, status) {
      super(message);
      this.status = status;
    }
  }

  async function request(method, url, body, extraHeaders) {
    const headers = Object.assign({}, extraHeaders || {});
    if (body !== undefined && !(body instanceof ArrayBuffer) && !ArrayBuffer.isView(body)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(url, { method, headers, body, credentials: 'same-origin' });
    } catch (e) {
      throw new ApiError('Tidak dapat terhubung ke server.', 0);
    }
    let data = null;
    const text = await res.text();
    if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
    if (!res.ok) {
      const err = new ApiError((data && data.error) || 'Terjadi kesalahan pada server (' + res.status + ').', res.status);
      if (res.status === 401 && window.Auth && window.Auth.expire) window.Auth.expire();
      throw err;
    }
    return data;
  }

  const get = (url) => request('GET', url);
  const post = (url, body) => request('POST', url, body === undefined ? {} : body);
  const put = (url, body) => request('PUT', url, body);
  const del = (url, body) => request('DELETE', url, body || {});

  // Mengunduh respons sebagai file (dipakai export backup)
  async function download(url) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', credentials: 'same-origin' });
    if (!res.ok) throw new ApiError('Gagal mengunduh file.', res.status);
    return res.blob();
  }

  window.API = { request, get, post, put, del, download, ApiError };
})();
