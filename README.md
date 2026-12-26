# Aurelia House of Beauty — BeautyFlow PWA

Aplikasi web progresif (Progressive Web App) untuk pengelolaan pengalaman pelanggan, layanan salon kecantikan & relaksasi wellness non-medis, serta operasional internal di Bukit Cimanggu, Kota Bogor.

## Fitur Utama

- **Website & Portal Pelanggan (PWA):** Beranda editorial dengan animasi halus otomatis, katalog 16 layanan dengan rincian durasi/harga transparan, profil tim staf beresolusi tinggi, **Virtual Tour 360° 9 area berurutan** (Lahan Parkir hingga Ruang Body & Wellness), peta lokasi interaktif Leaflet, fitur chat real-time **Tanya Staf Aurelia**, smart appointment booking 3 langkah, **Bukti Pemesanan & QR Code Check-In (PDF)**, **Invoice Resmi (PDF, Cetak, Email & WhatsApp)**, **Membership 3 Tingkat (Bronze / Silver / Gold) & Loyalty Point + Katalog Reward**, integrasi **Google Calendar / `.ics`**, serta **Profile Management & Keamanan Akun**.
- **Portal Staf Layanan (`/staf`):** Registrasi staf dengan alur persetujuan Admin/Owner, jadwal penugasan pribadi + ekspor Google Calendar/ICS, peringatan konsultasi pra-treatment, pembaruan status layanan, catatan treatment & dokumentasi internal, balasan Q&A teralokasi, serta pengelolaan profil & kompetensi staf.
- **Panel Operasional Admin (`/admin`):** Kalender jadwal terpadu (booking online & walk-in), scan/verifikasi QR Check-In, penugasan staf internal berbasis kompetensi, POS kasir & cetak/unduh Invoice PDF resmi, inbox moderasi Q&A, manajemen staf/katalog/CMS, inventory + supplier + resep pemakaian bahan (BOM), ekspor **Excel (`.xlsx`) terformat**, persetujuan akun staf, serta profil Admin.
- **Konsol Eksekutif Owner (`/owner`):** Ringkasan performa bisnis & P&L operasional, ekspor laporan **PDF A4** & **Excel (`.xlsx`) 5-Sheet** dengan filter periode, pengelolaan penuh **Membership Bronze/Silver/Gold & Katalog Reward**, panel konfigurasi **Integrasi Ekosistem Google (OAuth 2.0, Calendar, Private Drive, Gmail)**, persetujuan operasional, checklist verifikasi data Go-Live 6 kategori, kontrol akses 4 role (RBAC + MFA), provisioning akun Admin eksklusif Owner, audit log immutable, dan profil Owner.

## Menjalankan Secara Lokal

### Prasyarat
- Node.js 20+
- npm 10+

### Langkah Instalasi

```bash
npm install
npm run dev
```

Aplikasi dapat diakses di `http://localhost:5173`.

### Build Produksi & Pengujian

```bash
npm run typecheck
npm run test
npm run build
```
