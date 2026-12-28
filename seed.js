/**
 * seed.js
 * Data awal (seed) yang dibuat otomatis saat database belum ada.
 * Jalankan sekali oleh server.js: users, pages, posts, settings, menus, media, activity, messages.
 */
'use strict';

const crypto = require('crypto');

function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), s, 64).toString('hex');
  return { salt: s, hash };
}

const IMG = (seed, w, h) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

const style = (extra) => Object.assign({ bg: '', textColor: '', align: '', padding: 'md', container: '', hidden: false }, extra || {});

function blk(type, content, st) {
  return {
    id: 'blk_' + crypto.randomBytes(4).toString('hex'),
    type,
    content,
    style: style(st)
  };
}

function users() {
  const admin = hashPassword('admin123');
  const editor = hashPassword('editor123');
  return [
    { id: 'usr_admin', username: 'admin', fullName: 'Super Admin', role: 'superadmin', active: true, salt: admin.salt, hash: admin.hash, createdAt: new Date().toISOString() },
    { id: 'usr_editor', username: 'editor', fullName: 'Editor Demo', role: 'editor', active: true, salt: editor.salt, hash: editor.hash, createdAt: new Date().toISOString() }
  ];
}

function settings() {
  return {
    general: {
      siteName: 'Nexa Studio',
      tagline: 'Studio Digital Kreatif',
      description: 'Nexa Studio membantu bisnis Anda tumbuh melalui website, branding, dan strategi digital yang modern.',
      logo: '',
      favicon: '',
      defaultTheme: 'light',
      font: 'Plus Jakarta Sans',
      radius: '0.75rem',
      layout: 'boxed',
      homepageId: 'page_home'
    },
    colors: { primary: '#4f46e5', secondary: '#0ea5e9' },
    header: { sticky: true, ctaText: 'Hubungi Kami', ctaUrl: '/kontak' },
    footer: { about: 'Nexa Studio adalah studio digital yang berfokus pada desain website, branding, dan pengembangan produk digital.', copyright: 'Nexa Studio. Seluruh hak cipta dilindungi.' },
    social: { facebook: '', instagram: '', twitter: '', youtube: '', tiktok: '', linkedin: '', email: 'halo@nexastudio.id' },
    contact: { address: 'Jl. Jend. Sudirman No. 88, Jakarta', phone: '+62 812 3456 7890', email: 'halo@nexastudio.id', hours: 'Senin - Jumat, 09.00 - 18.00 WIB' },
    seo: { title: 'Nexa Studio - Studio Digital Kreatif', description: 'Jasa pembuatan website, branding, dan strategi digital untuk bisnis Anda.', keywords: 'website, branding, digital agency, jasa web', ogImage: '' }
  };
}

function menus() {
  return [
    { id: 'menu_1', label: 'Beranda', url: '/', target: '_self' },
    { id: 'menu_2', label: 'Tentang Kami', url: '/tentang-kami', target: '_self' },
    { id: 'menu_3', label: 'Layanan', url: '/layanan', target: '_self' },
    { id: 'menu_4', label: 'Blog', url: '/blog', target: '_self' },
    { id: 'menu_5', label: 'Kontak', url: '/kontak', target: '_self' }
  ];
}

function pages(now) {
  const meta = (id, title, slug, status) => ({
    id, title, slug, status,
    seo: { title: `${title} | Nexa Studio`, description: '', featuredImage: '' },
    sections: [],
    createdAt: now,
    updatedAt: now,
    updatedBy: 'admin'
  });

  const home = meta('page_home', 'Beranda', '/', 'published');
  home.sections = [
    blk('hero', {
      eyebrow: 'Selamat datang di Nexa Studio',
      heading: 'Bangun Pengalaman Digital yang Berkesan',
      description: 'Kami merancang website, brand, dan produk digital yang modern, cepat, dan mudah dikelola. Semua konten halaman ini bisa Anda ubah melalui Admin Panel.',
      buttons: [
        { id: 'btn_1', text: 'Mulai Sekarang', url: '/layanan', variant: 'solid' },
        { id: 'btn_2', text: 'Lihat Karya Kami', url: '/layanan', variant: 'outline' }
      ],
      image: IMG('nexahero', 900, 700),
      imageAlt: 'Tim Nexa Studio',
      layout: 'split-right',
      overlay: 0.55
    }, { bg: '#eef2ff' }),
    blk('cards', {
      heading: 'Layanan Kami',
      subheading: 'Solusi digital lengkap untuk kebutuhan bisnis Anda.',
      columns: '3',
      items: [
        { id: 'card_1', icon: 'layout-template', title: 'Desain Website', text: 'Website modern, responsif, dan cepat yang mencerminkan identitas brand Anda.', url: '', linkLabel: 'Selengkapnya' },
        { id: 'card_2', icon: 'palette', title: 'Branding & Identitas', text: 'Membangun identitas visual yang kuat dan konsisten di semua kanal.', url: '', linkLabel: 'Selengkapnya' },
        { id: 'card_3', icon: 'rocket', title: 'Optimasi & Pertumbuhan', text: 'Meningkatkan visibilitas dan performa website Anda di mesin pencari.', url: '', linkLabel: 'Selengkapnya' }
      ]
    }, { padding: 'lg' }),
    blk('richtext', {
      heading: 'Mengapa Memilih Kami',
      text: '<p>Tim kami menggabungkan <strong>desain</strong>, <em>teknologi</em>, dan strategi untuk menghasilkan produk digital yang benar-benar membantu bisnis Anda berkembang.</p><ul><li>Proses kerja transparan dan terjadwal</li><li>Desain disesuaikan dengan target audiens</li><li>Support dan pemeliharaan jangka panjang</li></ul>'
    }, { padding: 'md' }),
    blk('gallery', {
      heading: 'Portofolio Kami',
      subheading: 'Beberapa karya terbaik yang telah kami kerjakan.',
      columns: '3',
      items: [
        { id: 'gal_1', image: IMG('nexa1', 800, 600), title: 'Aplikasi Kasir UMKM', caption: 'Desain UI & pengembangan web app' },
        { id: 'gal_2', image: IMG('nexa2', 800, 600), title: 'Brand Kopi Lokal', caption: 'Identitas visual & kemasan' },
        { id: 'gal_3', image: IMG('nexa3', 800, 600), title: 'Website Travel', caption: 'Landing page & booking online' },
        { id: 'gal_4', image: IMG('nexa4', 800, 600), title: 'Dashboard Analitik', caption: 'Desain dashboard SaaS' },
        { id: 'gal_5', image: IMG('nexa5', 800, 600), title: 'Toko Fashion', caption: 'E-commerce & katalog produk' },
        { id: 'gal_6', image: IMG('nexa6', 800, 600), title: 'Kampanye Digital', caption: 'Landing page kampanye' }
      ]
    }, { bg: '#f8fafc', padding: 'lg' }),
    blk('testimonials', {
      heading: 'Apa Kata Mereka',
      subheading: 'Ratusan klien telah mempercayai kami.',
      layout: 'slider',
      items: [
        { id: 'ts_1', name: 'Andi Pratama', role: 'CEO, Kopi Senja', text: 'Tim Nexa sangat profesional. Website kami selesai lebih cepat dari jadwal dan hasilnya melebihi ekspektasi.', avatar: IMG('nexat1', 120, 120) },
        { id: 'ts_2', name: 'Sinta Maharani', role: 'Founder, TravelKita', text: 'Booking online meningkat drastis setelah website baru diluncurkan. Terima kasih Nexa!', avatar: IMG('nexat2', 120, 120) },
        { id: 'ts_3', name: 'Budi Santoso', role: 'Owner, Toko Fashionku', text: 'Sekarang kami bisa mengatur konten sendiri tanpa perlu bantuan programmer. Sangat mudah.', avatar: IMG('nexat3', 120, 120) }
      ]
    }, { padding: 'lg' }),
    blk('posts', { heading: 'Artikel Terbaru', subheading: 'Tips dan wawasan seputar dunia digital.', count: '3' }, { padding: 'md' }),
    blk('faq', {
      heading: 'Pertanyaan yang Sering Diajukan',
      subheading: 'Tidak menemukan jawaban? Hubungi kami.',
      items: [
        { id: 'faq_1', question: 'Berapa lama pengerjaan sebuah website?', answer: 'Umumnya 2 sampai 6 minggu, tergantung kompleksitas dan kesiapan konten Anda.' },
        { id: 'faq_2', question: 'Apakah saya bisa mengubah konten sendiri?', answer: 'Bisa. Anda mendapatkan akses Admin Panel untuk mengelola halaman, artikel, dan media tanpa perlu coding.' },
        { id: 'faq_3', question: 'Apakah harga sudah termasuk hosting?', answer: 'Paket dasar belum termasuk hosting. Kami juga menyediakan paket lengkap dengan domain dan hosting.' }
      ]
    }, { padding: 'md' }),
    blk('contact', {
      heading: 'Hubungi Kami',
      description: 'Isi formulir di bawah ini dan tim kami akan menghubungi Anda dalam 1x24 jam.',
      buttonText: 'Kirim Pesan',
      successMessage: 'Terima kasih! Pesan Anda telah terkirim.',
      showInfo: true
    }, { bg: '#eef2ff', padding: 'lg' })
  ];

  const about = meta('page_about', 'Tentang Kami', '/tentang-kami', 'published');
  about.seo.description = 'Kenali Nexa Studio, tim di balik karya-karya digital terbaik.';
  about.sections = [
    blk('hero', {
      eyebrow: 'Tentang Kami',
      heading: 'Studio Digital dengan Semangat Kolaborasi',
      description: 'Sejak 2018 kami telah membantu lebih dari 200 bisnis membangun kehadiran digital yang kuat.',
      buttons: [],
      image: IMG('nexaabout', 1200, 600),
      imageAlt: 'Suasana kantor Nexa Studio',
      layout: 'background',
      overlay: 0.6
    }, { textColor: '#ffffff', padding: 'xl' }),
    blk('columns', { ratio: '1:2', columns: [
      { id: 'col_1', children: [
        blk('image', { image: IMG('nexateam', 700, 800), alt: 'Tim kami', caption: 'Tim Nexa Studio' }, {})
      ] },
      { id: 'col_2', children: [
        blk('heading', { text: 'Cerita Kami', level: '2' }, { padding: 'sm' }),
        blk('richtext', { heading: '', text: '<p>Nexa Studio berawal dari sebuah tim kecil yang percaya bahwa setiap bisnis layak mendapatkan website yang berkualitas.</p><p>Kami percaya pada kolaborasi. Setiap proyek dimulai dengan mendengarkan kebutuhan Anda, lalu kami rancang solusi yang paling sesuai.</p>' }, { padding: 'sm' }),
        blk('button', { buttons: [{ id: 'btn_about', text: 'Lihat Layanan', url: '/layanan', variant: 'solid' }] }, { padding: 'sm' })
      ] }
    ] }, { padding: 'lg' }),
    blk('video', { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', caption: 'Cuplikan proses kerja kami di studio.' }, { padding: 'md' })
  ];

  const services = meta('page_services', 'Layanan', '/layanan', 'published');
  services.seo.description = 'Layanan desain website, branding, dan optimasi digital dari Nexa Studio.';
  services.sections = [
    blk('hero', {
      eyebrow: 'Layanan',
      heading: 'Semua yang Anda Butuhkan untuk Go Digital',
      description: 'Dari desain hingga peluncuran, kami mendampingi setiap tahap proyek Anda.',
      buttons: [{ id: 'btn_s', text: 'Konsultasi Gratis', url: '/kontak', variant: 'solid' }],
      image: '',
      imageAlt: '',
      layout: 'centered',
      overlay: 0.55
    }, { bg: '#eef2ff' }),
    blk('cards', {
      heading: 'Paket & Layanan',
      subheading: '',
      columns: '3',
      items: [
        { id: 'sc_1', icon: 'globe', title: 'Pembuatan Website', text: 'Company profile, landing page, hingga toko online yang cepat dan responsif.', url: '/kontak', linkLabel: 'Minta Penawaran' },
        { id: 'sc_2', icon: 'pen-tool', title: 'Desain UI/UX', text: 'Rancangan antarmuka yang intuitif, indah, dan ramah pengguna.', url: '/kontak', linkLabel: 'Minta Penawaran' },
        { id: 'sc_3', icon: 'search', title: 'SEO & Konten', text: 'Optimasi mesin pencari agar bisnis Anda lebih mudah ditemukan.', url: '/kontak', linkLabel: 'Minta Penawaran' },
        { id: 'sc_4', icon: 'smartphone', title: 'Aplikasi Mobile', text: 'Aplikasi Android dan iOS yang ringan dengan pengalaman pengguna terbaik.', url: '/kontak', linkLabel: 'Minta Penawaran' },
        { id: 'sc_5', icon: 'megaphone', title: 'Digital Marketing', text: 'Kampanye iklan yang terukur dan menyasar audiens yang tepat.', url: '/kontak', linkLabel: 'Minta Penawaran' },
        { id: 'sc_6', icon: 'shield-check', title: 'Maintenance', text: 'Pemeliharaan rutin, cadangan data, dan pembaruan keamanan.', url: '/kontak', linkLabel: 'Minta Penawaran' }
      ]
    }, { padding: 'lg' }),
    blk('faq', {
      heading: 'Pertanyaan Umum',
      subheading: '',
      items: [
        { id: 'faq_s1', question: 'Apakah ada biaya tahunan?', answer: 'Tidak ada biaya wajib. Biaya tahunan hanya berlaku jika Anda menggunakan paket hosting dan maintenance.' },
        { id: 'faq_s2', question: 'Apakah website bisa dimodifikasi sendiri?', answer: 'Bisa. Anda akan mendapatkan Admin Panel dan panduan penggunaan.' }
      ]
    }, { padding: 'md' })
  ];

  const contact = meta('page_contact', 'Kontak', '/kontak', 'published');
  contact.seo.description = 'Hubungi Nexa Studio untuk konsultasi dan penawaran.';
  contact.sections = [
    blk('contact', {
      heading: 'Mari Bicara',
      description: 'Ceritakan kebutuhan proyek Anda. Konsultasi awal gratis, tanpa komitmen.',
      buttonText: 'Kirim Pesan',
      successMessage: 'Pesan berhasil terkirim. Kami akan segera menghubungi Anda.',
      showInfo: true
    }, { padding: 'lg' })
  ];

  const promo = meta('page_promo', 'Promo Akhir Tahun', '/promo-akhir-tahun', 'draft');
  promo.sections = [
    blk('hero', {
      eyebrow: 'Promo Terbatas',
      heading: 'Diskon 30% untuk Website Baru',
      description: 'Contoh halaman draft. Publikasikan melalui Page Manager atau Page Builder.',
      buttons: [{ id: 'btn_p', text: 'Klaim Promo', url: '/kontak', variant: 'solid' }],
      image: IMG('nexapromo', 900, 700),
      imageAlt: 'Promo',
      layout: 'split-right',
      overlay: 0.55
    }, { padding: 'xl' })
  ];

  return [home, about, services, contact, promo];
}

function posts(now) {
  const make = (id, title, slug, excerpt, body, status, daysAgo) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    const iso = d.toISOString();
    return {
      id, title, slug, status, author: 'admin',
      featuredImage: IMG('post' + id, 1200, 630),
      excerpt, content: body,
      createdAt: iso, updatedAt: iso, publishedAt: status === 'published' ? iso : null
    };
  };
  return [
    make('post_1', '7 Tips Memilih Desain Website untuk Bisnis', 'tips-memilih-desain-website',
      'Desain website yang tepat dapat meningkatkan kepercayaan pelanggan dan konversi penjualan.',
      '<h2>1. Kenali Target Audiens</h2><p>Sebelum mendesain, pahami siapa pengunjung website Anda. Bahasa, warna, dan struktur halaman harus disesuaikan dengan mereka.</p><h2>2. Prioritaskan Kecepatan</h2><p>Pengunjung akan meninggalkan website yang lambat. Optimalkan gambar dan gunakan hosting yang andal.</p><h2>3. Pastikan Responsif</h2><p>Lebih dari separuh pengunjung datang dari perangkat mobile. Uji tampilan di berbagai ukuran layar.</p><h2>4. Gunakan Hierarki Visual</h2><p>Judul, subjudul, dan isi harus mudah dibedakan agar pengunjung cepat menemukan informasi.</p><h2>5. Sederhanakan Navigasi</h2><p>Maksimalkan menu tidak lebih dari tujuh item utama dengan label yang jelas.</p><h2>6. Tambahkan Ajakan Bertindak</h2><p>Setiap halaman harus memiliki tombol yang jelas seperti "Hubungi Kami" atau "Beli Sekarang".</p><h2>7. Uji dan Perbaiki</h2><p>Minta masukan dari pengguna nyata dan terus lakukan perbaikan berdasarkan data.</p>',
      'published', 3),
    make('post_2', 'Mengelola Konten Website Tanpa Coding', 'mengelola-konten-tanpa-coding',
      'Dengan CMS yang tepat, siapa pun dapat mengubah tampilan website tanpa pengetahuan pemrograman.',
      '<h2>Apa itu CMS?</h2><p>Content Management System memungkinkan Anda mengelola halaman, artikel, dan gambar melalui panel admin yang mudah digunakan.</p><h2>Fitur yang Perlu Dicari</h2><ul><li>Editor visual drag &amp; drop</li><li>Manajemen media</li><li>Hak akses pengguna</li><li>Pencadangan dan pemulihan data</li></ul><h2>Tips Memulai</h2><p>Mulailah dengan struktur halaman yang sederhana, lalu tambahkan konten secara bertahap.</p>',
      'published', 8),
    make('post_3', 'Pentingnya SEO untuk UMKM', 'pentingnya-seo-untuk-umkm',
      'SEO membantu usaha kecil bersaing di mesin pencari tanpa biaya iklan yang besar.',
      '<h2>Mengapa SEO Penting?</h2><p>Sebagian besar konsumen melakukan pencarian online sebelum membeli. Muncul di halaman pertama meningkatkan peluang Anda mendapat pelanggan baru.</p><h2>Langkah Awal</h2><p>Mulailah dengan judul halaman, deskripsi meta, dan konten yang relevan dengan kata kunci target Anda.</p>',
      'published', 15),
    make('post_4', 'Tren Desain Digital Tahun Ini', 'tren-desain-digital',
      'Contoh artikel berstatus draft. Artikel draft tidak ditampilkan di website.',
      '<h2>Tren yang Berkembang</h2><p>Mode gelap, animasi halus, dan tipografi besar menjadi tren utama tahun ini.</p>',
      'draft', 1)
  ];
}

module.exports = { users, settings, menus, pages, posts, hashPassword };
