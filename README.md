# GYM FORGE — Sistem Manajemen Keanggotaan Gym

Proyek **Ujian Akhir Semester (UAS)** mata kuliah **Pemrograman Web (4 SKS)**, Semester Ganjil 2026/2027, Program Studi S1 Teknologi Informasi, Fakultas Teknik dan Informatika, Universitas Pendidikan Nasional.

Aplikasi web berbasis **Node.js, Express, EJS (SSR), dan MySQL (`db_gym`)** yang telah melewati dua tahap pengembangan:
- **Milestone 1:** Modernisasi frontend dengan Vanilla JavaScript (ES6+), manipulasi DOM, Custom Modal, Event Delegation (`closest()`), validasi Regex real-time, dan anti-XSS (`textContent`).
- **Milestone 2 (`v2.0-milestone2`):** Penambahan **RESTful JSON API** di Express dengan *prepared statements*, konsumsi data **Fetch API (`async/await`) zero-reload**, **5 UI State** (`Idle`, `Loading`, `Success`, `Empty`, `Error + Retry`), serta integrasi **Public REST API Eksternal (Open-Meteo)**.

## Identitas Kelompok

- **Nama Aplikasi:** GYM FORGE
- **Nomor Kelompok:** Kelompok 02
- **Repositori:** https://github.com/YogaKarang/pemweb-uas-kelompok-02
- **Git Tag Rilis:** `v2.0-milestone2`
- **Database:** `db_gym`

### Anggota Tim

| No | Nama Lengkap | NIM | Akun GitHub | Modul | Branch Milestone 2 |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | I Wayan Yoga Karang Saputra | 42530013 | `@YogaKarang` | Booking Latihan & Widget Cuaca | `feature/api-booking-yoga` |
| 2 | I Komang Dika Gus Septa | 42530015 | `@I-Komang-Dika-Gus-Septa` | Transaksi | `feature/api-transaksi-dika` |
| 3 | Gede Bagus Indra Tanaya | 42530034 | `@gusinpng` | Member | `feature/api-member-gusin` |
| 4 | Matthew Friarel Panjaitan | 42530042 | `@Matthslayer` | Paket Membership | `feature/api-paket-mathew` |

## Standar Respons JSON & Keamanan API

Seluruh endpoint internal `/api/*` menggunakan format *envelope* JSON yang konsisten dan kode status HTTP yang sesuai (`200`, `201`, `400`, `404`, `409`, `500`):

- **Respons Sukses:**
  ```json
  {
    "sukses": true,
    "pesan": "Data berhasil diambil.",
    "total": 3,
    "data": []
  }
  ```
- **Respons Gagal:**
  ```json
  {
    "sukses": false,
    "pesan": "Pesan kesalahan yang ramah pengguna."
  }
  ```

Keamanan yang diterapkan:
- Seluruh query database menggunakan **Prepared Statements (`?`)** untuk mencegah SQL Injection.
- Detail error internal (`err.sqlMessage` / *stack trace*) hanya dicatat di server (`console.error`) dan tidak pernah dikirim ke client.
- Seluruh rendering DOM dinamis di sisi klien menggunakan `DocumentFragment`, `textContent`, dan `replaceChildren()` (tanpa `innerHTML`) untuk mencegah XSS.
- Tombol submit/hapus dinonaktifkan sementara (`disabled = true`) selama request berlangsung untuk mencegah *double-submit*.

## Kontrak REST API Internal

### 1. Booking Latihan — `/api/booking`
**PIC:** I Wayan Yoga Karang Saputra (`42530013`)

| Method | Endpoint | Deskripsi | Status HTTP |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/booking?q=` | Mengambil daftar booking (mendukung pencarian `?q=` via SQL `LIKE ?`) | `200`, `500` |
| `GET` | `/api/booking/:id` | Mengambil detail 1 booking berdasarkan ID | `200`, `400`, `404`, `500` |
| `POST` | `/api/booking` | Menambahkan jadwal booking baru | `201`, `400`, `500` |
| `PUT` | `/api/booking/:id` | Memperbarui data jadwal booking | `200`, `400`, `404`, `500` |
| `DELETE` | `/api/booking/:id` | Menghapus jadwal booking | `200`, `400`, `404`, `500` |

Contoh request body (`POST` / `PUT`):
```json
{
  "id_member": 1,
  "jenis_latihan": "Kelas Yoga",
  "tanggal_booking": "2026-12-28",
  "jam_mulai": "19:00",
  "status": "Dipesan",
  "catatan": "Membawa matras sendiri"
}
```
Nilai valid: `jenis_latihan` (`Gym Bebas`, `Kelas Yoga`, `Zumba`, `Personal Trainer`), `status` (`Dipesan`, `Selesai`, `Dibatalkan`).

---

### 2. Transaksi — `/api/transaksi`
**PIC:** I Komang Dika Gus Septa (`42530015`)

| Method | Endpoint | Deskripsi | Status HTTP |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/transaksi?q=` | Mengambil daftar transaksi (mendukung filter pencarian `?q=`) | `200`, `500` |
| `GET` | `/api/transaksi/:id` | Mengambil detail 1 transaksi berdasarkan ID | `200`, `400`, `404`, `500` |
| `POST` | `/api/transaksi` | Menambahkan transaksi pembayaran baru | `201`, `400`, `500` |
| `PUT` | `/api/transaksi/:id` | Memperbarui data transaksi | `200`, `400`, `404`, `500` |
| `DELETE` | `/api/transaksi/:id` | Menghapus data transaksi | `200`, `400`, `404`, `500` |

---

### 3. Member — `/api/member`
**PIC:** Gede Bagus Indra Tanaya (`42530034`)

| Method | Endpoint | Deskripsi | Status HTTP |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/member?q=` | Mengambil daftar member (pencarian `nama`, `no_hp`, `email` via SQL `LIKE ?`) | `200`, `500` |
| `GET` | `/api/member/:id` | Mengambil detail 1 member berdasarkan ID | `200`, `400`, `404`, `500` |
| `POST` | `/api/member` | Menambahkan data member baru | `201`, `400`, `500` |
| `PUT` | `/api/member/:id` | Memperbarui data member | `200`, `400`, `404`, `500` |
| `DELETE` | `/api/member/:id` | Menghapus data member | `200`, `400`, `404`, `500` |

Contoh request body (`POST` / `PUT`):
```json
{
  "nama": "I Made Surya",
  "no_hp": "081234567890",
  "email": "surya@example.com",
  "jenis_kelamin": "L",
  "tanggal_lahir": "2000-05-10",
  "status": "Aktif"
}
```

---

### 4. Paket Membership — `/api/paket`
**PIC:** Matthew Friarel Panjaitan (`42530042`)

| Method | Endpoint | Deskripsi | Status HTTP |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/paket?q=` | Mengambil daftar paket (pencarian via SQL `LIKE ?`) | `200`, `500` |
| `GET` | `/api/paket/:id` | Mengambil detail 1 paket berdasarkan ID | `200`, `400`, `404`, `500` |
| `POST` | `/api/paket` | Menambahkan paket membership baru | `201`, `400`, `500` |
| `PUT` | `/api/paket/:id` | Memperbarui data paket membership | `200`, `400`, `404`, `500` |
| `DELETE` | `/api/paket/:id` | Menghapus paket membership (mengembalikan `409` jika masih dipakai transaksi) | `200`, `400`, `404`, `409`, `500` |

Contoh request body (`POST` / `PUT`):
```json
{
  "nama_paket": "Paket Bulanan Reguler",
  "durasi_hari": 30,
  "harga": 250000,
  "deskripsi": "Akses penuh gym bebas selama 30 hari.",
  "status": "Aktif"
}
```

## Integrasi Public REST API Eksternal

- **API yang Digunakan:** **Open-Meteo API** (gratis, tanpa API key)
- **Endpoint:**
  ```text
  [https://api.open-meteo.com/v1/forecast?latitude=-8.65&longitude=115.22&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=Asia%2FMakassar](https://api.open-meteo.com/v1/forecast?latitude=-8.65&longitude=115.22&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=Asia%2FMakassar)
  ```
- **Lokasi Tampilan:** Halaman Beranda (`views/pages/home.ejs`, dikelola oleh `public/js/weather.js` & `public/css/weather.css`).
- **Relevansi Tema Gym:** Memberikan informasi cuaca terkini area Denpasar (suhu, kelembaban, kecepatan angin, dan rekomendasi latihan *indoor/outdoor*) untuk membantu member merencanakan sesi latihan.
- **Ketahanan & Keamanan:** Menggunakan `loading` state, *rendering* aman via `textContent`, `AbortController` *timeout*, serta *error boundary* yang tetap menjaga halaman Beranda berjalan normal dan menyediakan tombol **Coba Lagi** saat layanan cuaca tidak dapat diakses.

## Tema Visual

Seluruh halaman menggunakan tema global bersama (`public/css/style.css` — **Soft Linen & Sage** dengan font **Barlow Condensed** dan **Inter**) serta memisahkan aset CSS & JavaScript per modul agar mudah dirawat dan bebas konflik.

## Panduan Instalasi & Pengujian Lokal

1. **Clone repositori:**
   ```bash
   git clone [https://github.com/YogaKarang/pemweb-uas-kelompok-02.git](https://github.com/YogaKarang/pemweb-uas-kelompok-02.git)
   cd pemweb-uas-kelompok-02
   ```

2. **Install dependensi:**
   ```bash
   npm install
   ```

3. **Konfigurasi environment:**
   Salin `.env.example` menjadi `.env`, lalu sesuaikan kredensial MySQL lokal Anda. *(File `.env` dan `node_modules/` tidak disertakan di repositori.)*

4. **Import database:**
   Buat database `db_gym` di MySQL/phpMyAdmin, kemudian import file `database.sql`.

5. **Jalankan server:**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser.

6. **Pengujian error boundary Open-Meteo (opsional):**
   Buka DevTools (`F12`) → tab **Network** → filter `open-meteo` → klik kanan request → pilih **Block request domain** → refresh Beranda. Pastikan pesan error ramah pengguna dan tombol **Coba Lagi** muncul tanpa merusak halaman utama.

## Riwayat Milestone

- **Milestone 1 (`development` → `main`, PR #1–#5):** Modernisasi frontend Vanilla JS, Custom Modal, Event Delegation, Validasi Regex, dan tema Soft Linen & Sage.
- **Milestone 2 (`v2.0-milestone2`, PR #6–#10):** RESTful JSON API seluruh modul, Fetch API zero-reload, 5 UI State, serta integrasi Open-Meteo API.