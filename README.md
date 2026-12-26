# Aurelia House of Beauty — BeautyFlow PWA

Aplikasi web progresif (Progressive Web App) untuk pengelolaan pengalaman pelanggan, operasional salon kecantikan, dan layanan relaksasi wellness pada satu lokasi di Bukit Cimanggu, Kota Bogor.

## Fitur Utama

- **Portal Pelanggan (PWA):** Landing page editorial, katalog layanan & rincian durasi/harga transparan, profil tim staf & status kredensial, galeri ruangan & pratinjau room tour, peta lokasi, tombol WhatsApp, tanya jawab staf (Live Q&A), smart appointment booking, QR check-in, loyalty & voucher, aftercare, serta dukungan install & tampilan offline untuk konten informasional.
- **Panel Operasional Admin:** Kalender jadwal terpadu (booking online & walk-in), manajemen antrean, penugasan staf internal berbasis kompetensi, POS kasir & digital receipt, catatan treatment & persetujuan dokumentasi terpisah, inbox Q&A, manajemen staf/katalog/CMS, serta inventory, supplier, purchase order, dan resep pemakaian bahan (BOM).
- **Panel Eksekutif Owner:** Ringkasan performa bisnis & P&L operasional, analitik layanan/staf/pelanggan/booking, persetujuan operasional, ekspor laporan, pengaturan bisnis, kontrol akses berbasis peran, serta log audit.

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

> **Catatan:** Data salon, jadwal, harga, profil staf, dan ilustrasi yang disertakan bersifat data simulasi untuk lingkungan pengembangan dan pengujian.
