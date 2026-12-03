# Belajar Nahwu — Web Al-Ajrumiyyah

Buka `index.html` dengan klik dua kali. Tidak perlu server (data materi ada di `data/lessons.js`).
Untuk memasang aplikasi web, jalankan melalui HTTPS atau `localhost` (service worker tidak aktif saat halaman dibuka langsung dari file). Di browser yang mendukung, aplikasi dapat dipasang di desktop maupun ponsel; browser lain menyediakan petunjuk instalasi dari menu Profil.
Untuk uji lewat HP di jaringan yang sama: `python3 -m http.server 8000` lalu buka `http://IP-KOMPUTER:8000`.

## Struktur
- `index.html` kerangka | `styles.css` tampilan | `app.js` logika
- `data/lessons.js` 40 materi, 5 soal pilihan ganda per materi (edit di sini)
- `assets/avatar.png` maskot | `assets/lucide.min.js` ikon (lokal, jalan offline)

## Menu
Beranda | Belajar (materi + latihan digabung: lanjutkan, cari, filter, daftar per unit) | Kamus istilah | Profil.

## Kuis ala Duolingo
5 hati per sesi, bar progres, 5 soal pilihan ganda, panel benar/salah dengan komentar maskot.
Di layar hasil ada tombol "Ulangi N soal yang salah". Soal salah juga tercatat di Belajar ("Ulangi soal salah", maks. 10 soal sekali main).
XP hanya bertambah bila skor lebih tinggi dari sebelumnya, jadi tidak bisa dikuras dengan mengulang.
Soal 4 dan 5 tiap materi dibuat otomatis dari 2 esai lama (jawaban benar = jawaban esai, pengecoh = jawaban esai materi lain). Perlu ditinjau ustadz.

## Beranda dan Belajar
- Beranda: sapaan sesuai waktu, target belajar (7 hari minggu ini, target 5 hari) dan streak. Panel ini berfungsi sebagai pengingat setiap kali aplikasi dibuka.
- Belajar: kotak materi kuning = selesai dan benar semua, merah = selesai tapi masih ada yang salah (kembali kuning setelah soal salahnya diulang dan dijawab benar). Tag "dilewati" untuk materi yang dilompati.
- Membuka materi yang melompati materi belum selesai memunculkan dialog "Ente yakin, bre?".

## Akun
Banyak akun per perangkat. Kata sandi (PBKDF2) hanya diminta saat reset progres, hapus akun, atau ubah kata sandi (di Profil, wajib memasukkan kata sandi lama dulu).
Data hanya di browser (localStorage), tanpa sinkronisasi. Kata sandi tidak bisa dipulihkan.
