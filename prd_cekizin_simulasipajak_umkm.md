# Product Requirements Document (PRD)
## CekIzin & SimulasiPajak UMKM — Kota Bandar Lampung

| Informasi Dokumen | Detail |
| :--- | :--- |
| **Nama Produk** | CekIzin & SimulasiPajak UMKM |
| **Versi Dokumen** | 1.0 (Final Draft - Tugas Kuis 1) |
| **Platform** | Web Application (*Responsive, Mobile-First*) |
| **Target Wilayah** | Kota Bandar Lampung |
| **Institusi Pendukung** | Universitas Teknokrat Indonesia (Dual-Logo Header) |
| **Status** | Siap untuk Desain UI/UX & Pengembangan Prototipe |

---

## 1. Ringkasan Eksekutif (Executive Summary)
**CekIzin & SimulasiPajak UMKM** adalah aplikasi web layanan publik interaktif yang dirancang untuk membantu pelaku UMKM, pengusaha muda, dan masyarakat di Kota Bandar Lampung dalam menghitung estimasi pajak daerah (PBJT), mengecek persyaratan perizinan usaha, serta mempelajari manfaat pajak daerah terhadap Pendapatan Asli Daerah (PAD).

Berbeda dari portal layanan pemerintah tradisional yang kaku dan mewajibkan pembuatan akun, platform ini mengusung prinsip **"Tanpa Login, Akses Instan"** dengan tampilan visual modern bergaya *Bento Grid* agar mudah diakses, gampang dipahami, dan menyenangkan digunakan oleh semua kalangan.

---

## 2. Latar Belakang & Masalah yang Dipecahkan
1. **Kebingungan Perhitungan Pajak:** Banyak pelaku UMKM baru (kafe, warung makan, kos-kosan, *event organizer*) belum memahami jenis pajak daerah dan tarifnya.
2. **Ketakutan akan Birokrasi & Denda:** Kurangnya informasi transparan membuat warga ragu mendaftarkan usahanya karena takut salah hitung atau terkena biaya tersembunyi.
3. **Proses yang Bertele-tele:** Keharusan membuat akun/login dan mengisi formulir panjang menghambat niat warga yang ingin taat pajak secara cepat.
4. **Potensi PAD Belum Optimal:** Minimnya edukasi dan alat bantu interaktif menyebabkan basis wajib pajak daerah baru tumbuh lambat.

---

## 3. Tujuan & Metrik Keberhasilan (KPI)
| Tujuan Bisnis / Produk | Key Performance Indicator (KPI) | Target |
| :--- | :--- | :--- |
| Memperluas basis wajib pajak UMKM | Kenaikan pendaftaran wajib pajak daerah baru melalui fitur Daftar Kilat | +25% dalam 6 bulan |
| Kemudahan & kecepatan akses | Rata-rata waktu pengguna menyelesaikan simulasi pajak hingga cek syarat izin | < 2 menit |
| Pengalaman pengguna (UX) | Tingkat kepuasan pengguna terhadap kejelasan informasi & tampilan antarmuka | ≥ 80% puas |
| Transparansi & edukasi publik | Jumlah interaksi bulanan pada kalkulator pajak & halaman Edukasi/FAQ | ≥ 1.000 kunjungan/bulan |

---

## 4. Target Pengguna (User Personas)
1. **Pelaku UMKM & Pengusaha Muda (Pengguna Utama):** Pemilik kafe, warung makan, *retail*, kos-kosan, atau *event organizer* yang membutuhkan simulasi pajak cepat tanpa login.
2. **Masyarakat Umum / Calon Pengusaha:** Warga yang berencana membuka usaha dan ingin mengetahui estimasi biaya pajak serta alur perizinan resmi.
3. **Admin / Petugas Bapenda (Pengelola Data):** Memantau statistik publik, jumlah simulasi, pendaftar baru, dan estimasi potensi PAD.

---

## 5. Arsitektur Halaman (Maksimal 12 Halaman)
Aplikasi ini terdiri dari **12 halaman/layar utama** yang saling terhubung melalui *floating glass navbar*:

1. **Home / Hero Bento Page:** Halaman utama dengan *hero section* modern, pratinjau kalkulator mini, dan *Bento Grid* akses cepat ke semua fitur.
2. **Interactive Tax Simulator (Kalkulator Pajak):** Kalkulator interaktif dengan pilihan kategori usaha (*Kuliner, Kos-kosan, Event, Retail*) dan *range slider* omzet bulanan (`Rp 1 Juta – Rp 50 Juta`) beserta hasil estimasi real-time.
3. **Tax Breakdown & Impact Visualizer:** Visualisasi grafik/infografis alokasi pajak daerah (jalan, taman kota, lampu jalan, fasilitas publik).
4. **Permit Checklist (Checklist Izin):** Daftar centang dokumen syarat izin dinamis dengan indikator progres melingkar (*SVG progress ring* `0% – 100%`).
5. **4-Step Visual Journey (Panduan Kilat):** Timeline interaktif 4 langkah pengurusan izin (dari NIB/OSS hingga NPWPD) lengkap dengan estimasi waktu dan status biaya (*Gratis/Resmi*).
6. **Quick Online Registration (Daftar Kilat tanpa Login):** Formulir ringkas satu halaman untuk mendaftarkan usaha (Nama Usaha, Kategori, Alamat, No. WhatsApp) tanpa pembuatan akun.
7. **QRIS Payment & Stylish E-Receipt:** Simulasi pembayaran QRIS modern dan kartu bukti setor digital (*e-receipt*) yang dapat diunduh.
8. **Knowledge Hub / Edukasi Pajak:** Katalog artikel dan infografis ringan bergaya majalah mengenai pajak daerah (PBJT, perbedaan pajak pusat & daerah, dll.).
9. **Interactive FAQ:** Daftar tanya-jawab interaktif dengan kolom pencarian dan *accordion* per kategori.
10. **Public PAD Transparency Dashboard:** Dasbor statistik terbuka yang menampilkan pertumbuhan PAD bulanan, sektor penyumbang terbesar, dan total UMKM terdaftar.
11. **Tariff & Regulation Directory:** Tabel direktori tarif resmi dan regulasi perda yang dapat dicari dan difilter.
12. **Contact & Helpdesk:** Informasi kontak Bapenda Kota Bandar Lampung, tombol chat WhatsApp cepat, jam operasional, dan pratinjau peta lokasi.

---

## 6. Kebutuhan Fungsional (Functional Requirements)
* **FR-01 (Akses Tanpa Autentikasi):** Seluruh fitur utama wajib dapat diakses langsung oleh publik tanpa halaman login, registrasi akun, atau *password*.
* **FR-02 (Dual-Logo Navigation Bar):** Header *floating glass* di setiap halaman wajib menyediakan dua slot logo berdampingan di sisi kiri: `[logo-web.png]` (logo aplikasi) dan `[logo-teknokrat.png]` (logo Universitas Teknokrat Indonesia).
* **FR-03 (Kalkulasi Pajak Real-Time):** Perubahan kategori usaha dan pergeseran *slider* omzet harus langsung memperbarui nominal estimasi pajak dan persentase secara instan tanpa *reload* halaman.
* **FR-04 (Checklist Dinamis):** Pengguna dapat mencentang dokumen syarat izin, dan indikator progres (persentase) harus otomatis terhitung ulang.
* **FR-05 (Simulasi QRIS & Bukti Digital):** Setelah mengisi form Daftar Kilat, sistem menghasilkan tampilan simulasi kode QRIS dan ringkasan bukti setor digital.
* **FR-06 (Pencarian & Filter):** Halaman FAQ dan Direktori Tarif harus mendukung pencarian kata kunci secara instan.

---

## 7. Kebutuhan Non-Fungsional (Non-Functional Requirements)
* **Estetika & UI/UX:** Mengusung gaya *Bento Grid* modern dengan warna dasar *soft off-white* (`#F7F8F5`), kontras kartu *Forest Midnight* (`#0B1F1C`), aksen *Mint Emerald* (`#10B981`) & *Fresh Lime* (`#BEF264`), sudut membulat (`rounded-3xl`), dan tipografi *Plus Jakarta Sans / Inter*.
* **Responsivitas:** Tampilan harus optimal di perangkat *mobile* (smartphone) maupun *desktop/laptop*.
* **Performa:** Waktu muat halaman awal < 3 detik; seluruh interaksi UI (*slider, accordion, tab*) berjalan mulus (< 100 ms).
* **Keamanan & Privasi:** Transmisi data menggunakan HTTPS dan formulir Daftar Kilat hanya meminta data esensial tanpa menyimpan kredensial sensitif.

---

## 8. User Stories Utama
* *Sebagai Pemilik Kafe/UMKM,* saya ingin menghitung estimasi pajak bulanan hanya dengan menggeser omzet tanpa harus login, agar saya tahu anggaran pajak saya dalam hitungan detik.
* *Sebagai Calon Pengusaha,* saya ingin mencentang daftar syarat izin secara interaktif agar saya tahu dokumen apa saja yang masih kurang sebelum mengurus perizinan.
* *Sebagai Warga Kota Bandar Lampung,* saya ingin melihat ke mana uang pajak daerah dialokasikan melalui grafik transparan agar saya lebih percaya dan sadar pajak.

---

## 9. Rencana Pengembangan (Roadmap MVP)
| Fase | Fokus Utama | Deliverable |
| :--- | :--- | :--- |
| **Fase 1** | Perencanaan & Dokumen | Brainstorming, Prompt AI, & PRD (`.md`) |
| **Fase 2** | Desain UI/UX | Desain 12 halaman modern (*Bento Grid*) di Stitch AI |
| **Fase 3** | Prototipe Interaktif | Kode Web-App (HTML/Tailwind/JS) + Integrasi Dual-Logo (`logo-web.png` & `logo-teknokrat.png`) |
| **Fase 4** | Pengujian & Pengumpulan | Uji coba tampilan *mobile/desktop* & publikasi link prototipe |