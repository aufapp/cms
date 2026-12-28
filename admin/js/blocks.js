/**
 * blocks.js — Definisi komponen yang tersedia di Page Builder.
 * Setiap komponen punya: default content, daftar field (untuk panel edit),
 * dan opsional "repeater" (daftar item berulang seperti kartu, slide, gambar).
 * Renderer untuk tiap tipe ada di /public/assets/js/renderer.js (dipakai bersama).
 */
(function () {
  'use strict';

  const ALIGN = [{ value: '', label: 'Kiri' }, { value: 'center', label: 'Tengah' }, { value: 'right', label: 'Kanan' }];
  const PADDING = [{ value: 'none', label: 'Tanpa jarak' }, { value: 'sm', label: 'Kecil' }, { value: 'md', label: 'Sedang' }, { value: 'lg', label: 'Besar' }, { value: 'xl', label: 'Sangat besar' }];
  const WIDTH = [{ value: '', label: 'Standar' }, { value: 'narrow', label: 'Sempit' }, { value: 'wide', label: 'Lebar' }, { value: 'full', label: 'Penuh (tanpa jarak samping)' }];
  const BUTTON_FIELDS = [{ key: 'text', label: 'Teks tombol', type: 'text' }, { key: 'url', label: 'Tautan (URL)', type: 'text', placeholder: '/kontak atau https://...' }, { key: 'variant', label: 'Gaya', type: 'select', options: [{ value: 'solid', label: 'Warna utama' }, { value: 'outline', label: 'Garis tepi' }, { value: 'dark', label: 'Gelap' }, { value: 'white', label: 'Putih' }] }];
  const STYLE_FIELDS = [
    { key: 'bg', label: 'Warna latar', type: 'color', hint: 'Kosongkan untuk menggunakan warna bawaan.' },
    { key: 'textColor', label: 'Warna teks', type: 'color' },
    { key: 'align', label: 'Perataan', type: 'select', options: ALIGN },
    { key: 'padding', label: 'Jarak atas & bawah', type: 'select', options: PADDING },
    { key: 'container', label: 'Lebar konten', type: 'select', options: WIDTH }
  ];

  let n = 0;
  const id = (p) => p + '_' + Date.now().toString(36) + (n++);

  const LIST = [
    // ---------- Dasar ----------
    { type: 'heading', label: 'Heading', icon: 'heading', group: 'Dasar', adminOnly: false,
      defaults: () => ({ text: 'Judul Bagian', level: 'h2' }),
      fields: [{ key: 'text', label: 'Teks judul', type: 'text' }, { key: 'level', label: 'Ukuran', type: 'select', options: [{ value: 'h1', label: 'H1 - Terbesar' }, { value: 'h2', label: 'H2 - Besar' }, { value: 'h3', label: 'H3 - Sedang' }, { value: 'h4', label: 'H4 - Kecil' }] }] },
    { type: 'text', label: 'Teks / Paragraf', icon: 'type', group: 'Dasar',
      defaults: () => ({ text: 'Tulis paragraf Anda di sini. Pisahkan paragraf baru dengan baris kosong.' }),
      fields: [{ key: 'text', label: 'Teks', type: 'textarea', rows: 5 }] },
    { type: 'richtext', label: 'Teks Kaya (Format)', icon: 'bold', group: 'Dasar',
      defaults: () => ({ heading: '', text: '<p>Tulis teks dengan <strong>tebal</strong>, <em>miring</em>, daftar, dan tautan.</p>' }),
      fields: [{ key: 'heading', label: 'Judul (opsional)', type: 'text' }, { key: 'text', label: 'Konten', type: 'rich' }] },
    { type: 'image', label: 'Gambar', icon: 'image', group: 'Dasar',
      defaults: () => ({ image: '', alt: '', caption: '', width: 'full', rounded: true }),
      fields: [{ key: 'image', label: 'Gambar', type: 'image' }, { key: 'alt', label: 'Teks alternatif (alt)', type: 'text' }, { key: 'caption', label: 'Keterangan gambar', type: 'text' }, { key: 'width', label: 'Ukuran', type: 'select', options: [{ value: 'full', label: 'Penuh' }, { value: 'medium', label: 'Sedang' }, { value: 'small', label: 'Kecil' }] }, { key: 'rounded', label: '', type: 'toggle', inline: 'Sudut membulat' }] },
    { type: 'button', label: 'Tombol', icon: 'mouse-pointer-click', group: 'Dasar',
      defaults: () => ({ buttons: [{ id: id('btn'), text: 'Klik Saya', url: '/kontak', variant: 'solid' }] }),
      fields: [],
      repeater: { key: 'buttons', name: 'Tombol', title: 'Daftar Tombol', fields: BUTTON_FIELDS, blank: () => ({ id: id('btn'), text: 'Tombol', url: '#', variant: 'solid' }) } },
    { type: 'video', label: 'Video', icon: 'play-circle', group: 'Dasar',
      defaults: () => ({ url: '', caption: '' }),
      fields: [{ key: 'url', label: 'URL video', type: 'text', placeholder: 'https://www.youtube.com/watch?v=...', hint: 'Mendukung link YouTube, Vimeo, atau file video dari Media Library (MP4/WebM).' }, { key: 'caption', label: 'Keterangan', type: 'text' }] },
    { type: 'divider', label: 'Pemisah (Divider)', icon: 'minus', group: 'Dasar', defaults: () => ({}), fields: [] },
    { type: 'spacer', label: 'Spasi', icon: 'move-vertical', group: 'Dasar',
      defaults: () => ({ height: 48 }), fields: [{ key: 'height', label: 'Tinggi (piksel)', type: 'number', min: 0, max: 400, step: 8 }] },
    { type: 'icon', label: 'Ikon', icon: 'star', group: 'Dasar',
      defaults: () => ({ icon: 'star', title: 'Judul', text: 'Deskripsi singkat.', color: '', position: 'top' }),
      fields: [{ key: 'icon', label: 'Ikon', type: 'icon' }, { key: 'title', label: 'Judul', type: 'text' }, { key: 'text', label: 'Teks', type: 'textarea', rows: 2 }, { key: 'color', label: 'Warna ikon', type: 'color', hint: 'Kosongkan untuk warna utama.' }, { key: 'position', label: 'Posisi', type: 'select', options: [{ value: 'top', label: 'Ikon di atas' }, { value: 'left', label: 'Ikon di kiri' }, { value: 'right', label: 'Ikon di kanan' }] }] },
    { type: 'columns', label: 'Kolom', icon: 'columns-3', group: 'Dasar', hint: 'Tarik komponen ke dalam kolom.',
      defaults: () => ({ ratio: '1:1', columns: [{ id: id('col'), children: [] }, { id: id('col'), children: [] }] }),
      fields: [{ key: 'ratio', label: 'Perbandingan lebar kolom', type: 'select', options: [{ value: '1:1', label: '2 kolom sama lebar' }, { value: '1:2', label: '2 kolom (kiri sempit)' }, { value: '2:1', label: '2 kolom (kiri lebar)' }, { value: '1:1:1', label: '3 kolom sama lebar' }, { value: '1:2:1', label: '3 kolom (tengah lebar)' }] }] },

    // ---------- Bagian / Section ----------
    { type: 'hero', label: 'Hero', icon: 'sparkles', group: 'Bagian Halaman',
      defaults: () => ({ eyebrow: 'Slogan singkat', heading: 'Judul Utama yang Menarik', description: 'Deskripsi singkat tentang penawaran atau nilai utama Anda.', buttons: [{ id: id('btn'), text: 'Mulai Sekarang', url: '/kontak', variant: 'solid' }, { id: id('btn'), text: 'Pelajari', url: '', variant: 'outline' }], image: '', imageAlt: '', layout: 'split-right', overlay: 0.55 }),
      fields: [
        { key: 'eyebrow', label: 'Teks kecil di atas judul', type: 'text' },
        { key: 'heading', label: 'Judul utama', type: 'text' },
        { key: 'description', label: 'Deskripsi', type: 'textarea', rows: 3 },
        { key: 'layout', label: 'Tata letak', type: 'select', options: [{ value: 'split-right', label: 'Teks kiri, gambar kanan' }, { value: 'split-left', label: 'Gambar kiri, teks kanan' }, { value: 'centered', label: 'Teks di tengah' }, { value: 'background', label: 'Gambar sebagai latar' }] },
        { key: 'image', label: 'Gambar', type: 'image' },
        { key: 'imageAlt', label: 'Teks alternatif gambar', type: 'text' },
        { key: 'overlay', label: 'Gelap latar (0 - 1)', type: 'number', min: 0, max: 0.9, step: 0.05, hint: 'Hanya untuk tata letak "Gambar sebagai latar".' }
      ],
      repeater: { key: 'buttons', name: 'Tombol', title: 'Tombol', fields: BUTTON_FIELDS, blank: () => ({ id: id('btn'), text: 'Tombol', url: '#', variant: 'outline' }) } },
    { type: 'slider', label: 'Banner / Slider', icon: 'gallery-horizontal', group: 'Bagian Halaman',
      defaults: () => ({ interval: 6000, items: [{ id: id('slide'), image: '', heading: 'Slide Pertama', text: 'Deskripsi singkat slide.', buttonText: 'Selengkapnya', buttonUrl: '', buttonVariant: 'solid', overlay: 0.55, align: 'left' }, { id: id('slide'), image: '', heading: 'Slide Kedua', text: 'Deskripsi singkat slide.', buttonText: '', buttonUrl: '', buttonVariant: 'solid', overlay: 0.55, align: 'left' }] }),
      fields: [{ key: 'interval', label: 'Durasi tiap slide (milidetik)', type: 'number', min: 2000, max: 60000, step: 500 }],
      repeater: { key: 'items', name: 'Slide', title: 'Slide', fields: [
        { key: 'image', label: 'Gambar latar', type: 'image' }, { key: 'heading', label: 'Judul', type: 'text' }, { key: 'text', label: 'Teks', type: 'textarea', rows: 2 },
        { key: 'buttonText', label: 'Teks tombol', type: 'text', placeholder: 'Kosongkan jika tanpa tombol' }, { key: 'buttonUrl', label: 'Tautan tombol', type: 'text' }, { key: 'buttonVariant', label: 'Gaya tombol', type: 'select', options: [{ value: 'solid', label: 'Warna utama' }, { value: 'outline', label: 'Garis tepi' }, { value: 'white', label: 'Putih' }] },
        { key: 'overlay', label: 'Gelap latar (0 - 1)', type: 'number', min: 0, max: 0.9, step: 0.05 }, { key: 'align', label: 'Perataan', type: 'select', options: [{ value: 'left', label: 'Kiri' }, { value: 'center', label: 'Tengah' }] }
      ], blank: () => ({ id: id('slide'), image: '', heading: 'Slide baru', text: '', buttonText: '', buttonUrl: '', buttonVariant: 'solid', overlay: 0.55, align: 'left' }) } },
    { type: 'cards', label: 'Kartu (Cards)', icon: 'layout-grid', group: 'Bagian Halaman',
      defaults: () => ({ heading: 'Judul Bagian', subheading: 'Deskripsi singkat bagian ini.', eyebrow: '', columns: '3', items: [{ id: id('card'), icon: 'star', title: 'Judul Kartu', text: 'Deskripsi kartu. Jelaskan manfaat atau layanan singkat di sini.', url: '', linkLabel: '', image: '' }] }),
      fields: [{ key: 'eyebrow', label: 'Teks kecil di atas judul', type: 'text' }, { key: 'heading', label: 'Judul', type: 'text' }, { key: 'subheading', label: 'Subjudul', type: 'textarea', rows: 2 }, { key: 'columns', label: 'Jumlah kolom', type: 'select', options: [{ value: '2', label: '2 kolom' }, { value: '3', label: '3 kolom' }, { value: '4', label: '4 kolom' }] }],
      repeater: { key: 'items', name: 'Kartu', title: 'Kartu', fields: [{ key: 'title', label: 'Judul', type: 'text' }, { key: 'text', label: 'Teks', type: 'textarea', rows: 2 }, { key: 'icon', label: 'Ikon', type: 'icon' }, { key: 'image', label: 'Gambar (opsional)', type: 'image' }, { key: 'linkLabel', label: 'Teks tautan', type: 'text', placeholder: 'Selengkapnya' }, { key: 'url', label: 'Tautan (URL)', type: 'text' }], blank: () => ({ id: id('card'), icon: 'star', title: 'Kartu baru', text: '', url: '', linkLabel: '', image: '' }) } },
    { type: 'gallery', label: 'Galeri / Portofolio', icon: 'images', group: 'Bagian Halaman',
      defaults: () => ({ heading: 'Galeri', subheading: '', eyebrow: '', columns: '3', items: [{ id: id('gal'), image: '', title: 'Judul gambar', caption: '' }] }),
      fields: [{ key: 'eyebrow', label: 'Teks kecil di atas judul', type: 'text' }, { key: 'heading', label: 'Judul', type: 'text' }, { key: 'subheading', label: 'Subjudul', type: 'textarea', rows: 2 }, { key: 'columns', label: 'Jumlah kolom', type: 'select', options: [{ value: '2', label: '2 kolom' }, { value: '3', label: '3 kolom' }, { value: '4', label: '4 kolom' }] }],
      repeater: { key: 'items', name: 'Gambar', title: 'Gambar', fields: [{ key: 'image', label: 'Gambar', type: 'image' }, { key: 'title', label: 'Judul', type: 'text' }, { key: 'caption', label: 'Keterangan', type: 'text' }], blank: () => ({ id: id('gal'), image: '', title: '', caption: '' }) } },
    { type: 'testimonials', label: 'Testimoni', icon: 'message-square-quote', group: 'Bagian Halaman',
      defaults: () => ({ heading: 'Apa Kata Mereka', subheading: '', layout: 'slider', columns: '3', items: [{ id: id('ts'), name: 'Nama Klien', role: 'Perusahaan', text: 'Testimoni klien Anda.', avatar: '' }] }),
      fields: [{ key: 'heading', label: 'Judul', type: 'text' }, { key: 'subheading', label: 'Subjudul', type: 'textarea', rows: 2 }, { key: 'layout', label: 'Tampilan', type: 'select', options: [{ value: 'slider', label: 'Slider (satu per satu)' }, { value: 'grid', label: 'Kisi (beberapa sekaligus)' }] }, { key: 'columns', label: 'Jumlah kolom (kisi)', type: 'select', options: [{ value: '2', label: '2 kolom' }, { value: '3', label: '3 kolom' }] }],
      repeater: { key: 'items', name: 'Testimoni', title: 'Testimoni', fields: [{ key: 'name', label: 'Nama', type: 'text' }, { key: 'role', label: 'Jabatan / Perusahaan', type: 'text' }, { key: 'text', label: 'Testimoni', type: 'textarea', rows: 3 }, { key: 'avatar', label: 'Foto (opsional)', type: 'image' }], blank: () => ({ id: id('ts'), name: '', role: '', text: '', avatar: '' }) } },
    { type: 'faq', label: 'FAQ', icon: 'help-circle', group: 'Bagian Halaman',
      defaults: () => ({ heading: 'Pertanyaan yang Sering Diajukan', subheading: '', items: [{ id: id('faq'), question: 'Tulis pertanyaan di sini?', answer: 'Tulis jawaban di sini.' }] }),
      fields: [{ key: 'heading', label: 'Judul', type: 'text' }, { key: 'subheading', label: 'Subjudul', type: 'text' }],
      repeater: { key: 'items', name: 'Pertanyaan', title: 'Pertanyaan', fields: [{ key: 'question', label: 'Pertanyaan', type: 'text' }, { key: 'answer', label: 'Jawaban', type: 'textarea', rows: 3 }], blank: () => ({ id: id('faq'), question: '', answer: '' }) } },
    { type: 'posts', label: 'Artikel / Blog', icon: 'newspaper', group: 'Bagian Halaman',
      defaults: () => ({ heading: 'Artikel Terbaru', subheading: '', eyebrow: '', count: 3, showMore: true }),
      fields: [{ key: 'eyebrow', label: 'Teks kecil di atas judul', type: 'text' }, { key: 'heading', label: 'Judul', type: 'text' }, { key: 'subheading', label: 'Subjudul', type: 'text' }, { key: 'count', label: 'Jumlah artikel ditampilkan', type: 'number', min: 1, max: 12 }, { key: 'showMore', label: '', type: 'toggle', inline: 'Tampilkan tombol "Lihat Semua Artikel"' }] },
    { type: 'contact', label: 'Formulir Kontak', icon: 'mail', group: 'Bagian Halaman',
      defaults: () => ({ heading: 'Hubungi Kami', subheading: 'Kirim pesan melalui formulir di bawah ini.', showInfo: true, buttonText: 'Kirim Pesan', successMessage: 'Terima kasih! Pesan Anda telah terkirim.' }),
      fields: [{ key: 'heading', label: 'Judul', type: 'text' }, { key: 'subheading', label: 'Deskripsi', type: 'textarea', rows: 2 }, { key: 'buttonText', label: 'Teks tombol', type: 'text' }, { key: 'successMessage', label: 'Pesan setelah terkirim', type: 'text' }, { key: 'showInfo', label: '', type: 'toggle', inline: 'Tampilkan kotak informasi kontak (dari Pengaturan Website)' }] },
    { type: 'html', label: 'HTML Kustom', icon: 'code-2', group: 'Bagian Halaman', adminOnly: true,
      defaults: () => ({ html: '<div style="padding:24px;text-align:center;background:#f1f5f9;border-radius:12px">Kode HTML kustom Anda</div>' }),
      fields: [{ key: 'html', label: 'Kode HTML', type: 'html', hint: 'Hanya untuk Admin. Gunakan tombol Preview untuk melihat hasilnya.' }] }
  ];

  const BY_TYPE = {};
  LIST.forEach((b) => { BY_TYPE[b.type] = b; });

  function create(type) {
    const def = BY_TYPE[type];
    if (!def) return null;
    return { id: id('blk'), type, content: def.defaults(), style: { bg: '', textColor: '', align: '', padding: 'md', container: '', hidden: false } };
  }

  window.BLOCKS = { LIST, BY_TYPE, create, STYLE_FIELDS };
})();
