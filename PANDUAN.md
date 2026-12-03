# Panduan Pemasangan Tebar Link

Semua gratis: backend di Google (Apps Script + Sheets), tampilan di GitHub Pages.
Ada 2 bagian: **A. Backend** (±10 menit) dan **B. Situs di GitHub** (±10 menit).

> **Penting:** berkas `Code.gs` berisi PIN admin. **Jangan unggah `Code.gs` ke GitHub.**
> Hanya isi `tebar-link-situs.zip` yang diunggah ke GitHub.

---

## A. Pasang backend (Google Sheets + Apps Script)

1. Buka <https://sheets.google.com>, buat **spreadsheet baru** (kosong). Beri nama, misalnya `Data Tebar Link`.
2. Menu **Extensions (Ekstensi) → Apps Script**.
3. Hapus isi editor, lalu **tempel seluruh isi `Code.gs`**. Klik ikon simpan.
4. Di bar atas, pilih fungsi **`setup`** lalu klik **Run (Jalankan)**.
   - Google meminta izin: pilih akun Anda → *Advanced* → *Go to … (unsafe)* → **Allow**.
     (Izin Spreadsheet dan Drive dibutuhkan untuk menyimpan data dan membaca video.)
   - Setelah selesai, di spreadsheet muncul sheet `Penyebar`, `Kampanye`, `Laporan`, `Pengaturan`, `Tim` (4 tim awal sudah terisi).
5. Klik **Deploy → New deployment**.
   - Ikon roda gigi → pilih **Web app**.
   - *Execute as*: **Me**.
   - *Who has access*: **Anyone**.
   - Klik **Deploy**, lalu **salin "Web app URL"** (bentuknya `https://script.google.com/macros/s/…/exec`).

**Memperbarui dari versi sebelumnya (tanpa tim):** tempel `Code.gs` baru, jalankan `setup` sekali lagi (kolom tim ditambahkan otomatis, data lama aman; penyebar lama menjadi *Tanpa tim*), lalu buat *New version* seperti di bawah dan unggah ulang isi zip situs.

**Kalau nanti mengubah `Code.gs`:** Deploy → *Manage deployments* → ikon pensil → *Version: New version* → Deploy. URL tetap sama.

**PIN admin** diatur di baris `var PIN_AWAL = '…'` di `Code.gs`. Untuk mengganti: ubah angkanya, simpan, jalankan `setup` lagi.
Salah PIN 5 kali berturut-turut mengunci login admin 10 menit.

---

## B. Pasang situs di GitHub Pages

1. Ekstrak `tebar-link-situs.zip`. Buka `js/config.js`, ganti
   `GANTI_DENGAN_URL_WEB_APP` dengan **Web app URL** dari langkah A5. Simpan.
2. Buka <https://github.com>, buat **repository baru** (Public), misalnya `tebar-link`.
3. Unggah **semua isi folder** (bukan foldernya): `index.html`, `admin.html`, `sw.js`, `manifest*.webmanifest`, folder `css`, `js`, `icons`.
   (Tombol *Add file → Upload files*; tarik semua berkas dan folder, lalu *Commit changes*.)
4. **Settings → Pages**: *Source* = **Deploy from a branch**, *Branch* = `main`, folder `/ (root)` → **Save**.
5. Tunggu 1–2 menit. Alamat situs:
   - Penyebar: `https://NAMAANDA.github.io/tebar-link/` (`index.html`)
   - Admin: `https://NAMAANDA.github.io/tebar-link/admin.html`

Di HP, buka menu browser → **Tambahkan ke layar utama** supaya terbuka seperti aplikasi.

---

## Cara pakai

**Admin** (buka `admin.html`, masuk dengan PIN)
1. Tab **Penyebar** → tempel daftar (`Nama | 08123456789`, satu per baris) atau tekan **Ambil dari kontak HP** (Chrome Android) → **Tambahkan**.
2. Tombol **Kirim lewat WhatsApp** di tab Penyebar: kirim link penyebar **satu kali** ke grup.
3. Tab **Kampanye** → tempel link postingan → **+** → isi judul, caption, link video GDrive (opsional) → **Simpan**. Kampanye langsung muncul di semua penyebar terdaftar.
4. **Progres & ingatkan**: lihat siapa yang belum selesai.
   - **Ingatkan semua di grup**: WhatsApp terbuka dengan pesan siap kirim; pilih grup, tekan kirim.
   - **Ingatkan** per nama: membuka chat pribadi dengan pesan terisi nama.
   - **Edit template**: ubah isi pesan. Isian otomatis: `{nama} {kampanye} {link} {belum}`.
5. Ikon **lonceng**: aktivitas "mulai" dan "selesai" dari penyebar (dimuat setiap dashboard dibuka; angka merah = belum dilihat).
6. Tab **Laporan**: filter tanggal/kampanye/tim → **Ekspor Excel** (sheet *Laporan* per nama: tim, platform, tanggal, jam; sheet *Rekap* per nama; sheet *Rekap Tim* perbandingan antar tim).

**Tim & ketua tim** (hanya admin pusat)
1. Tab **Tim** → **Kelola tim**: ubah nama tim (4 tim awal bisa diganti nama, boleh tambah tim), isi **nama dan nomor WhatsApp ketua**. PIN 6 angka dibuat otomatis dan langsung muncul bersama tombol **Kirim akses via WhatsApp** (berisi link `ketua.html`, nomor, dan PIN).
2. Ganti nomor ketua = PIN baru otomatis. **Buat PIN baru** mencabut PIN lama dan memutus sesi ketua yang sedang masuk.
3. Saat menambah penyebar (tab **Penyebar**), pilih tim tujuan. Satu nomor hanya boleh di satu tim; kalau sudah ada di tim lain, ditolak dengan menyebut nama timnya. Pindah tim: tombol pensil di daftar penyebar.
4. Bagian atas tab **Tim** adalah papan perbandingan performa antar tim (bisa per kampanye).
5. Menghapus tim tidak menghapus anggota; mereka menjadi *Tanpa tim* dan akses ketua dicabut.

**Ketua tim** (buka `ketua.html`, masuk dengan nomor + PIN dari admin pusat)
- Hanya melihat timnya sendiri: ringkasan, progres tiap kampanye, performa tiap anggota, aktivitas tim (lonceng).
- Bisa mengingatkan anggota timnya lewat WhatsApp (grup atau per orang).
- Tidak bisa mengekspor Excel, menambah/menghapus anggota, atau melihat tim lain. Pembatasan ini dijalankan di server, bukan hanya di tampilan.

**Penyebar** (buka link, masuk dengan nomor WhatsApp yang didaftarkan admin)
1. Pilih kampanye → tekan **Sebar** per platform → setelah selesai membagikan, tekan **Sudah saya sebar**.
2. WhatsApp dengan video: **Siapkan video** → video diunduh dan **dipotong otomatis per 60 detik** → **Bagikan** tiap bagian.

---

## Banyak link, preview, dan sampul
- Satu kampanye bisa berisi **sampai 10 link** (tombol **Tambah link** di form; menempel beberapa link sekaligus otomatis dipecah). Jumlah kampanye **tidak dibatasi**; nonaktifkan kampanye lama supaya daftar penyebar tetap ringkas.
- Semua link dibagikan bersama caption. Facebook dan kolom `url` di X hanya menerima satu link, jadi link pertama dipakai di sana dan sisanya ikut di teks/clipboard.
- Penyebar bisa menekan **Lihat preview** per link (YouTube, Instagram, TikTok, Facebook, X). Pemutar tertanam diatur oleh platform: kadang kosong atau minta login. Tombol **Buka** selalu tersedia.
- Setelah **Siapkan video**, tiap bagian video bisa diputar langsung (tombol segitiga).
- **Gambar sampul** (opsional) tampil di kartu kampanye. Kosong = otomatis dari link YouTube bila ada. Link gambar Google Drive biasa boleh dipakai (file harus dibagikan "siapa saja dengan link").

## Ikon platform
Tombol sebar memakai ikon generik berwarna merek. Untuk memakai **logo resmi**: simpan gambar persegi (±128 px) dengan nama `facebook.png`, `whatsapp.png`, `tiktok.png`, `twitter.png`, `threads.png`, `youtube.png` di folder `icons/platform/`, lalu ubah `PLATFORM_LOGOS: true` di `js/config.js`. Jika sebuah file tidak ada, ikon generik dipakai. Logo adalah milik masing-masing merek; pakai sesuai pedoman merek mereka.

## Video Google Drive
- Format **MP4**, ukuran kecil (disarankan di bawah ±50 MB).
- File harus **milik akun Google yang memasang backend** (atau dibagikan ke akun itu). Link biasa `https://drive.google.com/file/d/…/view` sudah cukup.
- Pemotongan memakai keyframe, jadi panjang tiap bagian bisa meleset 1–2 detik dari 60 detik.
- Panjang potongan diubah di `js/config.js` (`PART_SECONDS`).

## Batasan yang perlu diketahui
- Aplikasi **tidak bisa memposting otomatis** ke media sosial. Penyebar tetap menekan kirim sendiri, dan laporan berdasarkan tombol **Sudah saya sebar**.
- TikTok dan YouTube Post tidak punya tombol share web: link dan caption disalin, lalu aplikasinya dibuka (YouTube: Buat > Buat postingan, lalu tempel).
- Threads membuka halaman posting Threads dengan teks terisi (batas panjang posting Threads berlaku).
- Facebook tidak mengisi caption otomatis: caption disalin, tempel manual.
- Pengingat WhatsApp **tidak terkirim otomatis tanpa klik** (WhatsApp melarangnya). Admin menekan kirim di WhatsApp.
- Notifikasi admin hanya muncul **saat dashboard dibuka**.
- Bagikan video langsung ke WhatsApp hanya jalan di HP (Android Chrome / iPhone Safari). Di perangkat lain video diunduh.
- Login penyebar memakai nomor WhatsApp: siapa pun yang tahu nomor terdaftar bisa masuk sebagai orang itu.
- Repo GitHub Pages gratis bersifat publik: jangan taruh PIN atau data pribadi di dalamnya.

## Jika bermasalah
| Gejala | Penyebab / solusi |
|---|---|
| "Aplikasi belum dihubungkan" | `API_URL` di `js/config.js` belum diisi / belum diunggah ulang |
| "Balasan server tidak dikenali" | Deployment belum diatur *Anyone*, atau URL salah |
| "Backend belum disetup" | Jalankan fungsi `setup` di Apps Script |
| Video tidak bisa dibuka | File bukan milik/tidak dibagikan ke akun backend, atau link salah |
| Perubahan `Code.gs` tidak berlaku | Buat **New version** di *Manage deployments* |
| Tampilan lama setelah unggah ulang | Muat ulang halaman 2 kali / hapus data situs di browser |


---

## Satu link untuk semua

Bagikan **satu alamat saja**: `https://NAMAANDA.github.io/NAMA-REPO/`. Halaman awal menampilkan pilihan **Penyebar**, **Ketua Tim**, dan **Admin Pusat**. Pilihan diingat di HP, jadi pembukaan berikutnya langsung masuk ke halaman yang sama. Untuk mengganti, tekan **Ganti peran** di halaman masuk.

Link langsung juga tersedia: `…/index.html?p=penyebar`, `…/index.html?p=ketua`, `…/index.html?p=admin`. Tombol WhatsApp di dashboard sudah memakai link ini.

---

## Kode akses penyebar & tambah anggota oleh ketua (versi terbaru)

- **Penyebar masuk dengan nomor WhatsApp + kode akses 6 angka.** Kode dibuat otomatis saat penyebar didaftarkan. Setelah menambah, muncul daftar dengan tombol **Kirim WA** per orang (pesan berisi link, nomor, dan kode). Kode juga bisa dilihat/dikirim ulang lewat ikon kunci 🔑 di daftar penyebar.
- **Admin pusat dan ketua tim sama-sama bisa menambah penyebar**, dari kontak HP (tombol **Ambil dari kontak HP**, Chrome Android) atau tempel daftar. Penyebar yang ditambah ketua otomatis masuk timnya. Ketua tidak bisa memindahkan orang dari tim lain, mengekspor Excel, atau menghapus anggota.
- **Admin pusat mengisi ketua tim dari kontak:** di Tab Tim → ikon pensil → **Ambil ketua dari kontak HP**.
- Kode bisa dibuat baru kapan saja (kode lama langsung tidak berlaku). Salah kode 5 kali mengunci nomor itu 10 menit.
- **Setelah memperbarui:** tempel `Code.gs` baru, jalankan `setup` sekali (penyebar lama otomatis diberi kode), lalu buat versi baru di Apps Script. Kode penyebar lama bisa dilihat admin di ikon kunci.

## Menghapus laporan (admin pusat)
Tab Laporan > tombol merah "Hapus laporan...". Pilih kampanye dan/atau rentang tanggal, tekan Hapus sekarang, lalu konfirmasi (jumlah catatan ditampilkan dulu). Sebaiknya Ekspor Excel dulu. Hanya admin pusat. Setelah memperbarui, Code.gs HARUS ditempel ulang dan di-Deploy ulang (Manage deployments > Edit > New version).
