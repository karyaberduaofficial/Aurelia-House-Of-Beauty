import React, { useEffect, useState } from 'react';
import { Download, Eye, FileSpreadsheet, FileText, Plus } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { formatIdr } from '../../utils/format';
import { downloadCsv } from '../../utils/exportCsv';
import { downloadExcelReport, type ExcelReportKind } from '../../utils/excelExport';
import { buildOwnerReportPdfDoc, downloadOwnerReportPdf } from '../../utils/pdfReport';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ModalDialog } from '../../components/ui/ModalDialog';

const TOP_SERVICES = [
  { name: 'Hydrating Facial', count: 56, revenue: 18200000, pct: 92, color: 'bg-[#B97883]' },
  { name: 'Full Hair Color', count: 18, revenue: 15300000, pct: 78, color: 'bg-[#B97883]' },
  { name: 'Haircut & Styling', count: 64, revenue: 11840000, pct: 62, color: 'bg-[#C9AE83]' },
  { name: 'Gel Polish & Nail Art', count: 52, revenue: 9620000, pct: 50, color: 'bg-[#C9AE83]' },
];

export function OwnerBiDashboardPage() {
  const {
    settings,
    bookings,
    services,
    staff,
    memberDirectory,
    expenses,
    approvals,
    transactions,
    resolveApproval,
    addExpense,
    notify,
  } = useBeautyFlow();

  const [categoryFilter, setCategoryFilter] = useState('Semua Kategori');
  const [paymentFilter, setPaymentFilter] = useState('Semua Pembayaran');
  const [pdfReportTitle, setPdfReportTitle] = useState('Laporan Keuangan & Kinerja Operasional');
  const [excelKind, setExcelKind] = useState<ExcelReportKind>('lengkap');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [expCategory, setExpCategory] = useState('Bahan Treatment');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState(1250000);
  const [expRef, setExpRef] = useState('NOTA-2026-129');

  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    };
  }, [pdfPreviewUrl]);

  const extraTxRevenue = transactions.reduce((sum, t) => sum + t.netPaid, 0);
  const grossSales = 84500000 + extraTxRevenue;
  const discountAndRefund = 4250000;
  const netRevenue = grossSales - discountAndRefund;
  const approvedExpenses = expenses
    .filter((e) => e.status === 'Approved')
    .reduce((sum, e) => sum + e.amount, 0);
  const operatingProfit = netRevenue - approvedExpenses;
  const marginPct = Math.round((operatingProfit / Math.max(1, netRevenue)) * 1000) / 10;

  const pdfPayload = {
    reportTitle: pdfReportTitle,
    brandName: settings.brandName,
    address: settings.address,
    locationArea: settings.locationArea,
    periodLabel: '1–26 Desember 2026',
    categoryFilter,
    paymentFilter,
    grossSales,
    discountAndRefund,
    netRevenue,
    approvedExpenses,
    operatingProfit,
    marginPct,
    topServices: TOP_SERVICES.map((s) => ({ name: s.name, count: s.count, revenue: s.revenue })),
    staff,
    expenses,
  };

  const handleExportCsv = () => {
    downloadCsv(
      'aurelia-owner-laporan-des-2026.csv',
      ['Metrik', 'Periode', 'Nilai (IDR)', 'Catatan'],
      [
        ['Gross Sales', '1-26 Des 2026', grossSales, 'Total penjualan layanan dan produk'],
        ['Diskon & Refund', '1-26 Des 2026', -discountAndRefund, 'Voucher, poin loyalty & pengembalian dana'],
        ['Net Revenue', '1-26 Des 2026', netRevenue, 'Pendapatan bersih operasional'],
        ['Biaya Operasional', '1-26 Des 2026', approvedExpenses, 'Disetujui Owner'],
        ['Laba Operasional', '1-26 Des 2026', operatingProfit, 'Estimasi operasional salon'],
      ]
    );
    notify('success', 'Laporan CSV Owner berhasil diunduh.');
  };

  const handleExportPdf = () => {
    downloadOwnerReportPdf(pdfPayload);
    notify('success', 'Laporan PDF A4 berhasil dibuat dan diunduh dengan tata letak rapi.');
  };

  const handleExportExcel = async () => {
    await downloadExcelReport(excelKind, {
      brandName: settings.brandName,
      address: settings.address,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      bookings,
      transactions,
      staff,
      members: memberDirectory,
      services,
    });
    notify('success', `File Excel (${excelKind.toUpperCase()}) terformat rapi berhasil diunduh.`);
  };

  const handleOpenPdfPreview = () => {
    if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    const doc = buildOwnerReportPdfDoc(pdfPayload);
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    setPdfPreviewUrl(url);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    addExpense(expCategory, expDesc, expAmount, expRef);
    setExpenseOpen(false);
    setExpDesc('');
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DFD7] bg-white px-6 py-4">
        <div>
          <h1 className="text-lg font-bold text-[#463735]">
            Owner Business Intelligence — Keuangan &amp; P&amp;L Operasional
          </h1>
          <p className="text-xs text-[#7C6B68]">
            Bukit Cimanggu, Kota Bogor · Periode Des 2026 · Metrik konsisten antara dashboard dan ekspor PDF/CSV
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Jenis dokumen PDF Owner"
            value={pdfReportTitle}
            onChange={(e) => setPdfReportTitle(e.target.value)}
            className="min-h-[36px] rounded-xl border border-[#E8DFD7] bg-[#FBF9F7] px-3 text-xs"
          >
            <option value="Laporan Keuangan & Kinerja Operasional">PDF: Laporan Keuangan &amp; Operasional</option>
            <option value="Laporan Transaksi & Pengeluaran Salon">PDF: Laporan Transaksi &amp; Pengeluaran</option>
            <option value="Laporan Kinerja Staf & Evaluasi Layanan">PDF: Laporan Kinerja Staf</option>
            <option value="Laporan Bisnis & Persetujuan Administrasi">PDF: Laporan Bisnis &amp; Administrasi</option>
          </select>
          <select
            aria-label="Filter kategori layanan"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[36px] rounded-xl border border-[#E8DFD7] bg-[#FBF9F7] px-3 text-xs"
          >
            <option>Semua Kategori</option>
            <option>Hair &amp; Coloring</option>
            <option>Facial &amp; Wellness</option>
            <option>Nail &amp; Brow</option>
          </select>
          <select
            aria-label="Filter metode pembayaran"
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="min-h-[36px] rounded-xl border border-[#E8DFD7] bg-[#FBF9F7] px-3 text-xs"
          >
            <option>Semua Pembayaran</option>
            <option>QRIS</option>
            <option>Virtual Account</option>
            <option>Tunai / EDC</option>
          </select>
          <button
            type="button"
            onClick={() => setExpenseOpen(true)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#E8DFD7] bg-white px-3 text-xs font-semibold hover:bg-[#FAF7F4]"
          >
            <Plus className="h-3.5 w-3.5" /> Catat Biaya
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#E8DFD7] bg-white px-3 text-xs font-semibold hover:bg-[#FAF7F4]"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={handleOpenPdfPreview}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#E8DFD7] bg-white px-3 text-xs font-semibold hover:bg-[#FAF7F4]"
          >
            <Eye className="h-3.5 w-3.5 text-[#B97883]" /> Preview PDF
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#B97883] px-3.5 text-xs font-semibold text-white hover:bg-[#A46570]"
          >
            <FileText className="h-3.5 w-3.5" /> Unduh PDF
          </button>
        </div>
      </header>

      <div className="space-y-5 p-6">
        {/* Structured Excel (.xlsx) Export Bar with Period Filter */}
        <section className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[#E8DFD7] bg-white p-4 text-xs">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#463735]">
              <FileSpreadsheet className="h-4 w-4 text-[#2F7D57]" />
              Pusat Ekspor Laporan Excel Profesional (.xlsx)
            </h2>
            <p className="mt-0.5 text-[11px] text-[#7C6B68]">
              Berasal dari data aktual sistem dengan filter periode, header beku, autofilter, format Rupiah &amp; rumus total.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label htmlFor="xl-kind" className="block text-[10.5px] font-semibold text-[#7C6B68]">Jenis Laporan</label>
              <select
                id="xl-kind"
                value={excelKind}
                onChange={(e) => setExcelKind(e.target.value as ExcelReportKind)}
                className="mt-1 min-h-[36px] rounded-xl border border-[#E8DFD7] bg-[#FBF9F7] px-2.5 text-xs"
              >
                <option value="lengkap">Workbook Lengkap (5 Sheet)</option>
                <option value="booking">Laporan Booking</option>
                <option value="transaksi">Laporan Transaksi</option>
                <option value="staf">Laporan Staf</option>
                <option value="membership">Laporan Membership</option>
                <option value="layanan">Laporan Layanan</option>
              </select>
            </div>
            <div>
              <label htmlFor="xl-from" className="block text-[10.5px] font-semibold text-[#7C6B68]">Dari Tanggal</label>
              <input
                id="xl-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="mt-1 min-h-[36px] rounded-xl border border-[#E8DFD7] bg-[#FBF9F7] px-2.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor="xl-to" className="block text-[10.5px] font-semibold text-[#7C6B68]">Sampai Tanggal</label>
              <input
                id="xl-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="mt-1 min-h-[36px] rounded-xl border border-[#E8DFD7] bg-[#FBF9F7] px-2.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#2F7D57] px-4 text-xs font-semibold text-white hover:bg-[#266747]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Unduh Excel (.xlsx)
            </button>
          </div>
        </section>

        {/* 5 Financial KPI Cards */}
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <div className="rounded-xl border border-[#E8DFD7] bg-white p-4">
            <div className="flex items-center justify-between text-[11px] text-[#7C6B68]">
              <span>Gross Sales</span>
              <StatusBadge tone="green">+12,4%</StatusBadge>
            </div>
            <p className="mt-1.5 tabular-nums text-xl font-bold text-[#463735]">{formatIdr(grossSales)}</p>
            <p className="mt-0.5 text-[10.5px] text-[#7C6B68]">312+ transaksi terverifikasi</p>
          </div>

          <div className="rounded-xl border border-[#E8DFD7] bg-white p-4">
            <div className="flex items-center justify-between text-[11px] text-[#7C6B68]">
              <span>Diskon &amp; Refund</span>
              <StatusBadge tone="neutral">5,0%</StatusBadge>
            </div>
            <p className="mt-1.5 tabular-nums text-xl font-bold text-[#463735]">-{formatIdr(discountAndRefund)}</p>
            <p className="mt-0.5 text-[10.5px] text-[#7C6B68]">Voucher Rp3,4 jt · Refund Rp850 rb</p>
          </div>

          <div className="rounded-xl border border-[#E8DFD7] bg-white p-4">
            <div className="flex items-center justify-between text-[11px] text-[#7C6B68]">
              <span>Net Revenue</span>
              <StatusBadge tone="green">+11,8%</StatusBadge>
            </div>
            <p className="mt-1.5 tabular-nums text-xl font-bold text-[#463735]">{formatIdr(netRevenue)}</p>
            <p className="mt-0.5 text-[10.5px] text-[#7C6B68]">QRIS 54% · VA 26% · Tunai/EDC 20%</p>
          </div>

          <div className="rounded-xl border border-[#E8DFD7] bg-white p-4">
            <div className="flex items-center justify-between text-[11px] text-[#7C6B68]">
              <span>Biaya Operasional</span>
              <StatusBadge tone="neutral">{Math.round((approvedExpenses / netRevenue) * 100)}%</StatusBadge>
            </div>
            <p className="mt-1.5 tabular-nums text-xl font-bold text-[#463735]">{formatIdr(approvedExpenses)}</p>
            <p className="mt-0.5 text-[10.5px] text-[#7C6B68]">Bahan, utilitas &amp; biaya disetujui</p>
          </div>

          <div className="rounded-xl border border-[#E8C9CE] bg-[#FFFDFC] p-4">
            <div className="flex items-center justify-between text-[11px] text-[#7C6B68]">
              <span>Laba Operasional</span>
              <StatusBadge tone="green">Margin {marginPct}%</StatusBadge>
            </div>
            <p className="mt-1.5 tabular-nums text-xl font-bold text-[#B97883]">{formatIdr(operatingProfit)}</p>
            <p className="mt-0.5 text-[10px] text-[#7C6B68]">
              Estimasi operasional; bukan pengganti laporan akuntansi resmi
            </p>
          </div>
        </section>

        {/* Middle Charts Row */}
        <div className="grid gap-5 xl:grid-cols-12">
          <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#463735]">
                  Tren Net Revenue vs Biaya Operasional (Des 2026)
                </h2>
                <p className="text-[11px] text-[#7C6B68]">
                  Filter aktif: {categoryFilter} · {paymentFilter}
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#7C6B68]">
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-[#B97883]" /> Net Revenue</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-[#C9AE83]" /> Biaya</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-[#463735]" /> Laba</span>
              </div>
            </div>

            <svg viewBox="0 0 650 185" className="mt-3 w-full" role="img" aria-label="Grafik tren pendapatan dan biaya mingguan">
              <g stroke="#EFE8E1" strokeWidth="1">
                <line x1="56" y1="20" x2="635" y2="20" />
                <line x1="56" y1="60" x2="635" y2="60" />
                <line x1="56" y1="100" x2="635" y2="100" />
                <line x1="56" y1="140" x2="635" y2="140" />
              </g>
              <g fill="#8F7F7C" fontSize="10.5" textAnchor="end">
                <text x="48" y="24">Rp25 jt</text>
                <text x="48" y="64">Rp18 jt</text>
                <text x="48" y="104">Rp10 jt</text>
                <text x="48" y="144">Rp0</text>
              </g>
              <rect x="92" y="46" width="28" height="94" rx="5" fill="#B97883" />
              <rect x="124" y="102" width="28" height="38" rx="5" fill="#C9AE83" />
              <rect x="230" y="34" width="28" height="106" rx="5" fill="#B97883" />
              <rect x="262" y="96" width="28" height="44" rx="5" fill="#C9AE83" />
              <rect x="368" y="40" width="28" height="100" rx="5" fill="#B97883" />
              <rect x="400" y="100" width="28" height="40" rx="5" fill="#C9AE83" />
              <rect x="506" y="22" width="28" height="118" rx="5" fill="#B97883" />
              <rect x="538" y="94" width="28" height="46" rx="5" fill="#C9AE83" />
              <polyline points="122,84 260,72 398,78 536,56" fill="none" stroke="#463735" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              {[
                [122, 84],
                [260, 72],
                [398, 78],
                [536, 56],
              ].map(([cx, cy]) => (
                <circle key={cx} cx={cx} cy={cy} r="4.5" fill="#FFFFFF" stroke="#463735" strokeWidth="2.2" />
              ))}
              <g fill="#7C6B68" fontSize="11" textAnchor="middle">
                <text x="122" y="164">Minggu 1</text>
                <text x="260" y="164">Minggu 2</text>
                <text x="398" y="164">Minggu 3</text>
                <text x="536" y="164">Minggu 4</text>
              </g>
            </svg>
          </section>

          <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 xl:col-span-5">
            <h2 className="text-sm font-bold text-[#463735]">Analitik Booking &amp; Pelanggan</h2>
            <p className="text-[11px] text-[#7C6B68]">Retensi, konversi &amp; distribusi jam ramai</p>

            <div className="mt-3 grid grid-cols-4 gap-2">
              {[
                { lbl: 'Repeat Cust.', val: '64%', accent: true },
                { lbl: 'Pelanggan Baru', val: '48' },
                { lbl: 'Conversion', val: '78%' },
                { lbl: 'Cancel/No-show', val: '4,2%' },
              ].map((m) => (
                <div key={m.lbl} className="rounded-xl border border-[#F0E9E2] bg-[#FBF9F7] p-2.5">
                  <p className="text-[10px] text-[#7C6B68]">{m.lbl}</p>
                  <p className={`mt-0.5 text-sm font-bold ${m.accent ? 'text-[#B97883]' : 'text-[#463735]'}`}>
                    {m.val}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-4 text-[11px] font-semibold text-[#7C6B68]">Jam Ramai Salon (WIB)</p>
            <div className="mt-2 grid h-24 grid-cols-9 items-end gap-2">
              {[35, 58, 92, 100, 84, 60, 72, 88, 74].map((h, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div
                    className={`w-full rounded-t-md ${h > 80 ? 'bg-[#B97883]' : h > 65 ? 'bg-[#C9AE83]' : 'bg-[#E8C9C9]'}`}
                    style={{ height: `${Math.round(h * 0.72)}px` }}
                  />
                  <span className="text-[10px] text-[#7C6B68]">{String(9 + i).padStart(2, '0')}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Bottom 3 Cards */}
        <div className="grid gap-5 xl:grid-cols-3">
          <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <h2 className="text-sm font-bold text-[#463735]">Performa Layanan Teratas</h2>
            <p className="text-[11px] text-[#7C6B68]">Kontribusi omzet &amp; jumlah treatment</p>
            <div className="mt-4 space-y-3 text-xs">
              {TOP_SERVICES.map((row) => (
                <div key={row.name}>
                  <div className="flex justify-between">
                    <span>
                      {row.name} ({row.count}x)
                    </span>
                    <strong className="tabular-nums">{formatIdr(row.revenue)}</strong>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#F5EFE9]">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-[#F0E9E2] pt-3 text-[11px] text-[#7C6B68]">
              Valuasi pemakaian bahan treatment (BOM): <strong className="text-[#463735]">Rp9.850.000</strong>
            </p>
          </section>

          <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <h2 className="text-sm font-bold text-[#463735]">Performa Staf (Dinormalisasi Jam Kerja)</h2>
            <p className="text-[11px] text-[#7C6B68]">Mempertimbangkan durasi &amp; jenis layanan</p>
            <div className="table-scroll-region mt-3" tabIndex={0} role="region" aria-label="Tabel performa staf">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8DFD7] text-[10px] text-[#7C6B68] uppercase">
                    <th className="py-2">Staf</th>
                    <th className="py-2">Layanan</th>
                    <th className="py-2">On-Time</th>
                    <th className="py-2 text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E9E2]">
                  {staff.slice(0, 5).map((st) => (
                    <tr key={st.id}>
                      <td className="py-2 font-bold">{st.publicName}</td>
                      <td className="py-2 text-[#6B5A57]">
                        {st.completedThisMonth} ({st.workingHoursThisMonth} jam)
                      </td>
                      <td className="py-2 font-semibold text-[#2F7D57]">{st.onTimeRate}%</td>
                      <td className="py-2 text-right font-semibold">★ {st.rating.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#463735]">Antrean Persetujuan Owner</h2>
                <p className="text-[11px] text-[#7C6B68]">Refund, biaya &amp; penyesuaian stok di atas batas Admin</p>
              </div>
              <StatusBadge tone="amber">
                {approvals.filter((a) => a.status === 'Pending').length} Menunggu
              </StatusBadge>
            </div>
            <div className="mt-3 space-y-2.5">
              {approvals.map((apr) => (
                <div key={apr.id} className="rounded-xl border border-[#F0E9E2] bg-[#FBF9F7] p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#463735]">
                        {apr.title} · {formatIdr(apr.amount)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#7C6B68]">{apr.detail}</p>
                    </div>
                    {apr.status !== 'Pending' && (
                      <StatusBadge tone={apr.status === 'Approved' ? 'green' : 'red'}>{apr.status}</StatusBadge>
                    )}
                  </div>
                  {apr.status === 'Pending' && (
                    <div className="mt-2.5 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => resolveApproval(apr.id, 'Rejected')}
                        className="rounded-lg border border-[#E8DFD7] bg-white px-3 py-1 text-[11px] font-semibold text-[#463735]"
                      >
                        Tolak
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveApproval(apr.id, 'Approved')}
                        className="rounded-lg bg-[#B97883] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#A46570]"
                      >
                        Setujui
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Add Expense Modal */}
      <ModalDialog open={expenseOpen} onClose={() => setExpenseOpen(false)} title="Catat Pengeluaran Operasional" maxWidthClass="max-w-md">
        <form onSubmit={handleAddExpense} className="space-y-3 text-xs">
          <div>
            <label htmlFor="exp-cat" className="block font-semibold">Kategori Biaya</label>
            <select
              id="exp-cat"
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value)}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            >
              <option>Bahan Treatment</option>
              <option>Utilitas &amp; Kebersihan</option>
              <option>Pemasaran &amp; Promosi</option>
              <option>Operasional Tim &amp; Ruang</option>
            </select>
          </div>
          <div>
            <label htmlFor="exp-desc" className="block font-semibold">Keterangan</label>
            <input
              id="exp-desc"
              type="text"
              required
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
              placeholder="Contoh: Pembelian handuk steril baru"
              className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="exp-amt" className="block font-semibold">Nominal (IDR)</label>
              <input
                id="exp-amt"
                type="number"
                min={1000}
                value={expAmount}
                onChange={(e) => setExpAmount(Number(e.target.value))}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="exp-ref" className="block font-semibold">Nomor Bukti / Nota</label>
              <input
                id="exp-ref"
                type="text"
                value={expRef}
                onChange={(e) => setExpRef(e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
              />
            </div>
          </div>
          <button type="submit" className="min-h-[42px] w-full rounded-xl bg-[#B97883] font-semibold text-white">
            Simpan Pengeluaran
          </button>
        </form>
      </ModalDialog>

      {/* PDF Document Preview Modal */}
      <ModalDialog
        open={Boolean(pdfPreviewUrl)}
        onClose={() => setPdfPreviewUrl(null)}
        title="Pratinjau Laporan Operasional PDF (A4)"
        subtitle="Tata letak halaman dengan margin aman, header & footer otomatis, dan tabel bebas tabrakan"
        maxWidthClass="max-w-4xl"
      >
        {pdfPreviewUrl && (
          <div className="space-y-3">
            <iframe
              src={pdfPreviewUrl}
              title="Pratinjau Laporan Operasional A4 PDF"
              className="h-[65vh] w-full rounded-xl border border-[#E8DFD7] bg-[#F5F2EE]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPdfPreviewUrl(null)}
                className="rounded-xl border border-[#E8DFD7] bg-white px-4 py-2 text-xs font-semibold text-[#463735]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#B97883] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A46570]"
              >
                <Download className="h-3.5 w-3.5" /> Unduh File PDF
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </>
  );
}
