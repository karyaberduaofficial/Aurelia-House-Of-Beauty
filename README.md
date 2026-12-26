# Aurelia House of Beauty — BeautyFlow PWA

Aplikasi web progresif (Progressive Web App) untuk pengelolaan pengalaman pelanggan, layanan salon kecantikan & relaksasi wellness non-medis, serta operasional internal di Bukit Cimanggu, Kota Bogor.

## Fitur Utama

- **Website & Portal Pelanggan (PWA):** Tata letak editorial modern dengan animasi beauty halus yang mendukung `prefers-reduced-motion`, katalog 16 layanan transparan, profil tim staf beresolusi tinggi, **Virtual Tour 360° 9 area berurutan**, peta lokasi interaktif Leaflet, chat real-time **Tanya Staf Aurelia**, smart booking 3 langkah, **QR Code Booking Unik** dengan sinkronisasi status check-in otomatis, **Invoice Resmi PDF berstempel `PAYMENT VERIFIED` tervalidasi**, **Membership 3 Tingkat (Bronze / Silver / Gold) & Loyalty Point**, **Google Calendar / `.ics`**, serta **Profile Management**.
- **Autentikasi 4 Role & Demo Login Terisolasi:** Jalur login terpisah untuk Customer, Staf (dengan persetujuan Admin/Owner), Admin (MFA), dan Owner (MFA), dilengkapi opsi **Masuk sebagai Demo** menggunakan akun demo terpisah yang terisolasi dari data produksi.
- **Portal Staf Layanan (`/staf`):** Jadwal penugasan pribadi + Google Calendar/ICS, catatan treatment & aftercare, balasan Q&A teralokasi, serta pengelolaan profil & kompetensi staf.
- **Panel Operasional Admin (`/admin`):** Kalender jadwal terpadu (online & walk-in), **Live Camera QR Scanner** (kamera belakang default + pilihan kamera) untuk verifikasi check-in anti-double-check-in, verifikasi pembayaran lunas, penugasan staf internal, POS kasir & Invoice PDF, moderasi Q&A, manajemen staf/katalog/CMS, inventory + BOM, dan ekspor **Excel (`.xlsx`)**.
- **Konsol Eksekutif Owner (`/owner`):** Ringkasan performa bisnis & P&L operasional, ekspor laporan **PDF A4 dilengkapi kolom tanda tangan pengesahan Owner** & **Excel (`.xlsx`) 5-Sheet**, pengelolaan penuh **Membership & Katalog Reward**, integrasi **Ekosistem Google (OAuth 2.0)**, checklist Go-Live, RBAC + MFA, dan audit log immutable.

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
