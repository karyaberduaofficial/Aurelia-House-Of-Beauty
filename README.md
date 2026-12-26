# Aurelia House of Beauty — BeautyFlow PWA

Aplikasi web progresif (Progressive Web App) untuk pengelolaan pengalaman pelanggan, layanan salon kecantikan & relaksasi wellness, serta operasional internal di Bukit Cimanggu, Kota Bogor.

## Fitur Utama

- **Website & Portal Pelanggan (PWA):** Beranda editorial dengan motion halus, katalog 16 layanan dengan rincian durasi/harga transparan, profil tim staf & status kredensial, eksplorasi 7 ruangan 360° interaktif, peta lokasi interaktif Leaflet, fitur chat langsung **Tanya Staf Aurelia**, smart appointment booking, QR Check-in yang dapat dipindai kamera, loyalty & voucher, aftercare, serta bukti transaksi PDF.
- **Portal Staf Layanan (`/staf`):** Jadwal penugasan pribadi, peringatan konsultasi pra-treatment, pembaruan status layanan, catatan treatment & aftercare, serta balasan Q&A teralokasi.
- **Panel Operasional Admin (`/admin`):** Kalender jadwal terpadu (booking online & walk-in), scan/verifikasi QR Check-in, penugasan staf internal berbasis kompetensi, POS kasir & digital receipt PDF, inbox Q&A, manajemen staf/katalog/CMS, serta inventory, supplier, purchase order, dan resep pemakaian bahan (BOM).
- **Konsol Eksekutif Owner (`/owner`):** Ringkasan performa bisnis & P&L operasional, ekspor laporan CSV & PDF A4 multi-halaman dengan pratinjau langsung, persetujuan operasional, checklist verifikasi data Go-Live 6 kategori, kontrol akses 4 role (RBAC + MFA), dan audit log immutable.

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
