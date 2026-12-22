# CekIzin & SimulasiPajak UMKM — Kota Bandar Lampung

Aplikasi web layanan publik interaktif yang membantu pelaku UMKM dan masyarakat Kota Bandar Lampung menghitung estimasi pajak daerah (**PBJT**), mengecek syarat perizinan usaha, serta mempelajari transparansi **Pendapatan Asli Daerah (PAD)** — **100% tanpa login**.

**Live Demo (GitHub Pages):** https://razaktrihandoko-tech.github.io/cekizin-simulasipajak-umkm/

## Fitur Utama (12 Halaman / Modul SPA)
1. **Beranda (Hero Bento)** — Pratinjau kalkulator instan dan akses cepat semua layanan.
2. **Kalkulator Pajak PBJT** — Kategori *Kuliner/Kafe*, *Kos-kosan*, *Event/Hiburan*, dan *Retail/Toko*, range slider omzet `Rp 1 Juta – Rp 50 Juta`, perhitungan real-time & grafik alokasi.
3. **Alokasi & Dampak PAD** — Grafik donat interaktif, tabel pos pembangunan, dan ilustrasi dampak tahunan.
4. **Checklist Syarat Izin** — Daftar dokumen dinamis per jenis usaha dengan *SVG progress ring* (`0% → 100%`), tersimpan otomatis di `localStorage`.
5. **Panduan 4 Langkah** — Timeline interaktif dari KTP, NIB gratis via OSS, NPWPD, hingga bayar non-tunai.
6. **Daftar Kilat Tanpa Login** — Formulir ringkas satu halaman yang langsung menghasilkan kode bayar simulasi QRIS.
7. **QRIS & E-Receipt** — Simulasi kode bayar QRIS SVG, bukti setor digital lunas, tombol unduh **E-Receipt (PNG)**, dan cetak PDF.
8. **Edukasi Pajak** — Katalog artikel ringan bergaya majalah dengan filter dan modal pembaca.
9. **FAQ Interaktif** — Pencarian kata kunci instan, filter kategori, dan *accordion*.
10. **Dashboard Transparansi PAD** — Filter tahun (`2025` / `2026`), filter sektor, dan grafik batang bulanan interaktif.
11. **Direktori Tarif & Perda** — Tabel tarif merujuk Perda Kota Bandar Lampung No. 1 Tahun 2024 dengan pencarian, filter, dan pengurutan kolom.
12. **Kontak & Helpdesk Bapenda** — Alamat, jam operasional, salin email/WhatsApp, dan tombol cepat menuju WhatsApp.

## Teknologi
- HTML5, Tailwind CSS (CDN), dan Vanilla JavaScript (SPA tanpa proses build)
- Dual-logo header: `logo-web.png` & `logo-teknokrat.png` (Universitas Teknokrat Indonesia)

## Menjalankan Secara Lokal
Cukup buka file `index.html` langsung di browser atau gunakan ekstensi *Live Server*.

> **Catatan:** Data statistik PAD, nomor helpdesk, kode QRIS, dan bukti setor digital dalam aplikasi ini adalah **simulasi edukasi / prototipe** dan tidak terhubung ke sistem pembayaran atau rekening bank mana pun.
