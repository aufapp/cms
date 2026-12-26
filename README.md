# Mini CMS Landing Page

## Pasang
1. Buat repository baru di GitHub (branch `main`).
2. Upload semua isi folder ini, termasuk folder tersembunyi `.github`.
3. Settings → Pages → Source: **GitHub Actions**.
4. Tab Actions → jalankan "Deploy Pages". Situs: `https://USERNAME.github.io/REPO/`, admin: `.../admin/`.

## Publish dari admin
1. GitHub → Settings → Developer settings → Fine-grained token. Pilih hanya repository ini.
   Izin: **Contents: Read and write**, **Actions: Read-only**.
2. Di admin, tab GitHub: isi data, tempel token, klik Muat dari GitHub, edit, lalu Publish.

## Keamanan
- Halaman admin bisa dibuka siapa saja, tetapi publish hanya bisa dengan token. Tidak ada sistem login.
- Token hanya disimpan di memori tab. Jangan pernah menulisnya ke file. Beri masa berlaku pendek.
- Isi `database/site.json` bersifat publik, termasuk halaman draft.
- Draft disimpan otomatis di browser; data permanen baru tersimpan setelah Publish.

## Coba di komputer
`npx serve .` lalu buka alamat yang muncul.
