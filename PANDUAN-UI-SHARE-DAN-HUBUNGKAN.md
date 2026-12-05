# Sistem Perpustakaan 1.0 — UI tampil data saja + share image + hubungkan laptop 1 dan 2

[DI LUAR MODUL] — dibuat 3 Des 2026 dari zip `sistem-perpustakaan-1.0-terhubung.zip`.
Yang diubah dari zip itu hanya `server.js` (tampilan/UI). `Dockerfile`, `docker-compose.yml`,
`package.json`, `package-lock.json`, dan `init.sql` TIDAK diubah. Data awal tetap 5 buku.

## 1. UI-nya: tampil data saja

- Judul: Sistem Perpustakaan. Tiga kotak ringkasan di atas: Total buku, Tersedia, Dipinjam.
- Tabel hanya berisi Judul, Penulis, Status (lencana warna: Tersedia hijau, Dipinjam kuning,
  status lain abu-abu).
- TIDAK ada tombol Tambah, TIDAK ada tombol Hapus, TIDAK ada form, TIDAK ada kolom cari.
  Halaman ini hanya menampilkan data. Endpoint `/tambah` dan `/hapus` juga sudah dihapus
  dari `server.js`; yang tersisa hanya `GET /` dan `GET /health`.
- Data diubah lewat Live Share coding di VSCode, bukan lewat browser — lihat bagian 5.

## 2. Pasang UI baru di laptop 1

Lakukan di folder `sistem-perpustakaan` yang lama (yang sudah jalan 1.0 terhubung).

1. Timpa hanya `server.js` dengan file dari zip baru ini. Jangan timpa file lain.
2. Kalau mau data awal kembali ke 5 buku persis seperti `init.sql`, hapus database lama dulu.
   Peringatan: ini menghapus buku yang pernah ditambah sebelumnya.
   ```
   docker compose down -v
   ```
   Kalau mau menyimpan isi database yang sekarang, lewati langkah ini — UI baru tetap
   tampil dengan isi database yang sekarang.
3. Build ulang dengan tag yang sama:
   ```
   docker build -t modul-web:1.0 .
   ```
   Perhatikan spasi sebelum titik di akhir.
4. Jalankan:
   ```
   docker compose up -d
   docker compose ps
   ```
   Web harus `Up`, db `Up (healthy)`.
5. Buka di laptop 1:
   ```
   http://localhost:8080
   ```
   Harus muncul UI baru, 5 buku, dan kotak ringkasan Total 5, Tersedia 3, Dipinjam 1.
   (Baris ke-5 `awdasd` berstatus `awdasdw`, jadi tidak masuk Tersedia maupun Dipinjam.)
   Tidak ada tombol apa pun di halaman ini — itu memang disengaja.

## 3. Share image lewat push and pull (GHCR)

Ini yang membagikan IMAGE (kode + UI), bukan isi database.
Database tetap hanya ada di laptop 1. Jangan tertukar.

### Di laptop 1 — push

```
docker tag modul-web:1.0 ghcr.io/ullz19/sistem-perpustakaan:1.0
docker login ghcr.io -u ullz19
docker push ghcr.io/ullz19/sistem-perpustakaan:1.0
```

- Saat `docker login` meminta password, tempel Personal Access Token (PAT) GitHub, bukan
  password GitHub. Token itu butuh izin `write:packages`. Jangan tulis token di modul
  atau di file ini.
- Kalau muncul `denied` saat push, hampir pasti login belum berhasil atau token tidak
  punya izin `write:packages`. Ulangi `docker login ghcr.io` dulu.

### Di laptop 2 — pull (untuk memeriksa image sudah sampai)

```
docker login ghcr.io -u ullz19
docker pull ghcr.io/ullz19/sistem-perpustakaan:1.0
docker images
```

Harus ada baris `ghcr.io/ullz19/sistem-perpustakaan` tag `1.0`.
Pull ini hanya membuktikan image bisa diunduh. Untuk demo saling lihat, laptop 2
TIDAK perlu menjalankan image itu sendiri — lihat bagian 4.

Alternatif tanpa login GitHub (kalau mau cepat, tapi harus pindah file manual):
di laptop 1 `docker save modul-web:1.0 -o modul-web-1.0.tar`, pindah file `.tar` itu
ke laptop 2 (flashdisk / kirim file), di laptop 2 `docker load -i modul-web-1.0.tar`.

## 4. Hubungkan laptop 1 dan laptop 2 — dan uji saling lihat

Arsitekturnya: SATU database, di laptop 1. Laptop 2 hanya membuka browser ke laptop 1.

1. Kedua laptop tersambung ke WiFi yang sama.
2. Di laptop 1, catat IP-nya:
   ```
   ipconfig
   ```
   Pakai alamat IPv4 WiFi-nya, mis. `192.168.x.x` atau `10.33.x.x`.
3. Di laptop 2, buka browser:
   ```
   http://IP-laptop-1:8080
   ```
   Harus muncul UI dan buku yang SAMA dengan laptop 1.
   Jangan ketik `localhost:8080` di laptop 2 — itu artinya laptop 2 sendiri.
   Jangan jalankan `docker compose up` di laptop 2 — kalau dijalankan, laptop 2
   membuat database sendiri yang terpisah, dan perubahannya tidak akan muncul
   di laptop 1.
4. Uji saling lihat: setelah ada perubahan data lewat Live Share (bagian 5),
   refresh browser di kedua laptop. Keduanya harus menampilkan data baru yang sama.
5. Kalau laptop 2 tidak bisa membuka IP laptop 1:
   - Cek `ping IP-laptop-1` dari laptop 2. Kalau `Request timed out` semua,
     WiFi-nya sudah tidak sama atau laptop 1 tidur.
   - Cek di laptop 1: `docker compose ps` — web `Up`, db `Up (healthy)`.
   - Cek di laptop 1: `http://localhost:8080` masih bisa dibuka atau tidak.
   - Kalau localhost bisa tapi IP tidak bisa, biasanya firewall Windows laptop 1
     memblokir port 8080.

## 5. Edit data lewat VSCode Live Share (satu-satunya cara edit)

Live Share hanya berbagi EDIT FILE, bukan database yang sedang jalan.
Di halaman browser tidak ada tombol edit, jadi semua perubahan lewat file:

- Edit `server.js` (tampilan / logika): simpan di Live Share, lalu di laptop 1 jalankan
  ```
  docker compose restart web
  ```
  lalu refresh browser di kedua laptop. Tidak perlu build ulang, karena
  `docker-compose.yml` sudah punya bind mount `.:/app`.
- Edit `init.sql` (data awal — tambah / ubah / hapus baris buku): simpan di Live Share,
  lalu di laptop 1 jalankan
  ```
  docker compose down -v
  docker compose up -d
  ```
  `init.sql` hanya dijalankan sekali saat database dibuat, jadi tanpa langkah ini
  perubahan di `init.sql` tidak akan tampil. Peringatan: `down -v` menghapus semua
  isi tabel `buku` yang lama, lalu dibuat ulang dari `init.sql` yang baru.
  Setelah itu refresh browser di kedua laptop — data baru harus sama di keduanya.

## 6. Yang sudah diperiksa asisten

- `node --check server.js` lolos. Halaman `/` dites dengan data 5 buku dari `init.sql`
  (stub database di komputer asisten, karena Docker tidak ada di sini): tampil 200,
  ringkasan 5 / 3 / 1, kelima judul ada, dan TIDAK ada lagi kata/form/endpoint
  Tambah atau Hapus di halaman maupun di server (`POST /tambah` dan `POST /hapus`
  sekarang 404). `/health` menjawab `{"status":"ok","app":"modul-web","version":"1.0.0"}`.
- BELUM diperiksa di sini: `docker build`, `docker compose up -d`, push/pull GHCR,
  dan tampil bersama di dua laptop. Uji di laptop Aulia dan laporkan hasilnya apa adanya.
