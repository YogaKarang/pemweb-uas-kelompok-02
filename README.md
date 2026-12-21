# GYM FORGE — Sistem Manajemen Keanggotaan Gym

Proyek **Milestone 1 Ujian Akhir Semester (UAS)** mata kuliah **Pemrograman Web (4 SKS)**, Semester Ganjil 2026/2027, Program Studi S1 Teknologi Informasi, Fakultas Teknik dan Informatika, Universitas Pendidikan Nasional.

Aplikasi web berbasis **Node.js, Express, EJS (SSR), dan MySQL** yang dikembangkan dari proyek UTS dengan modernisasi lapisan frontend menggunakan **Vanilla JavaScript (ES6+)** dan manipulasi **DOM** sisi klien (tanpa REST API / Fetch API pada tahap Milestone 1).

## Identitas Kelompok

- **Nama Aplikasi:** GYM FORGE
- **Nomor Kelompok:** Kelompok 02
- **Repositori:** https://github.com/YogaKarang/pemweb-uas-kelompok-02
- **Database:** `db_gym`

### Anggota Tim

| No | Nama Lengkap | NIM | Akun GitHub | Modul |
| :-: | :--- | :--- | :--- | :--- |
| 1 | [I Wayan Yoga Karang Saputra] | [42530013] | `@YogaKarang` | Booking Latihan |
| 2 | [I Komang Dika Gus Septa] | [42530015] | `@I-Komang-Dika-Gus-Septa` | Transaksi |
| 3 | [Gede Bagus Indra Tanaya] | [42530034] | `@gusinpng` | Member |
| 4 | [Matthew Friarel Panjaitan] | [42530042] | `@Matthslayer` | Paket Membership |

## Pembagian Modul Frontend

Seluruh anggota menggunakan tema global bersama (`public/css/style.css` — **Soft Linen & Sage** dengan font **Barlow Condensed** dan **Inter**) serta memisahkan aset CSS & JavaScript masing-masing agar tidak terjadi konflik.

| Anggota | Branch Fitur | Berkas JS & CSS | Fitur Interaktivitas DOM & Validasi Regex |
| :--- | :--- | :--- | :--- |
| **Yoga** | `feature/frontend-booking-yoga` | `public/js/booking.js`<br>`public/css/booking.css` | Custom Modal Hapus & Detail (`classList`, tombol Batal, klik luar, `Escape`), Toast notification, Event Delegation (`closest()`), validasi Regex real-time (`input`/`change` & `submit`, `textContent` anti-XSS), *live search*, filter status, penghitung data tampil, *live preview* jadwal, dan penghitung karakter catatan. |
| **Dika** | `feature/frontend-transaksi-dika` | `public/js/transaksi.js`<br>`public/css/transaksi.css` | Custom Modal berbasis `classList`, Event Delegation (`closest()`), validasi formulir berbasis Regex (`textContent`), serta filter/pratinjau dinamis tanpa reload halaman. |
| **Gus Indra** | `feature/frontend-member-gusin` | `public/js/member.js`<br>`public/css/member.css` | Custom Modal berbasis `classList`, Event Delegation (`closest()`), validasi formulir berbasis Regex (`textContent`), serta interaksi DOM dinamis pada modul Member. |
| **Mathew** | `feature/frontend-paket-mathew` | `public/js/paket.js`<br>`public/css/paket.css` | Custom Modal Hapus & Detail (`classList`, tombol Batal, klik luar, `Escape`), Toast notification, Event Delegation (`closest()`), validasi Regex real-time (`input`/`change` & `submit`, `textContent` anti-XSS), *live search*, filter status, penghitung data tampil, *live preview* paket (`Rp`), dan penghitung karakter deskripsi. |

## Panduan Instalasi Lokal

1. **Clone repositori:**
   ```bash
   git clone [https://github.com/YogaKarang/pemweb-uas-kelompok-02.git](https://github.com/YogaKarang/pemweb-uas-kelompok-02.git)
   cd pemweb-uas-kelompok-02