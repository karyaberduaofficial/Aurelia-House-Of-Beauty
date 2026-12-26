import ExcelJS from 'exceljs';
import type {
  BookingRecord,
  LoyaltyAccount,
  ServiceItem,
  StaffProfile,
  TransactionRecord,
} from '../types/domain';

export type ExcelReportKind = 'booking' | 'transaksi' | 'staf' | 'membership' | 'layanan' | 'lengkap';

export interface ExcelExportDataset {
  brandName: string;
  address: string;
  dateFrom?: string;
  dateTo?: string;
  bookings: BookingRecord[];
  transactions: TransactionRecord[];
  staff: StaffProfile[];
  members: LoyaltyAccount[];
  services: ServiceItem[];
}

const ROSE_HEADER_FILL: ExcelJS.FillPattern = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFB97883' },
};

const IVORY_ALT_FILL: ExcelJS.FillPattern = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFAF7F4' },
};

const TOTAL_FILL: ExcelJS.FillPattern = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF7ECEE' },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFE8DFD7' } },
  left: { style: 'thin', color: { argb: 'FFE8DFD7' } },
  bottom: { style: 'thin', color: { argb: 'FFE8DFD7' } },
  right: { style: 'thin', color: { argb: 'FFE8DFD7' } },
};

const IDR_FMT = '"Rp"#,##0;-"Rp"#,##0;"Rp"0';

function filterBookingsByDate(bookings: BookingRecord[], dateFrom?: string, dateTo?: string): BookingRecord[] {
  return bookings.filter((b) => {
    if (dateFrom && b.date < dateFrom) return false;
    if (dateTo && b.date > dateTo) return false;
    return true;
  });
}

function addBannerAndHeader(
  ws: ExcelJS.Worksheet,
  brandName: string,
  reportTitle: string,
  address: string,
  periodLabel: string,
  headers: { header: string; width: number; numFmt?: string; align?: 'left' | 'right' | 'center' }[]
) {
  const colCount = headers.length;
  const exportedAt =
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date()) + ' WIB';

  // Set column widths upfront
  ws.columns = headers.map((h) => ({ width: h.width }));

  // Row 1: Brand Title
  ws.mergeCells(1, 1, 1, colCount);
  const r1 = ws.getCell(1, 1);
  r1.value = `${brandName.toUpperCase()} — ${reportTitle.toUpperCase()}`;
  r1.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF463735' } };
  r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F4EF' } };
  ws.getRow(1).height = 26;

  // Row 2: Address
  ws.mergeCells(2, 1, 2, colCount);
  const r2 = ws.getCell(2, 1);
  r2.value = address;
  r2.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF7C6B68' } };
  r2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F4EF' } };
  ws.getRow(2).height = 18;

  // Row 3: Export timestamp & active period filter
  ws.mergeCells(3, 1, 3, colCount);
  const r3 = ws.getCell(3, 1);
  r3.value = `Periode Filter: ${periodLabel}   |   Diekspor pada: ${exportedAt}`;
  r3.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF6B5A57' } };
  ws.getRow(3).height = 18;

  // Row 4: Blank spacer
  ws.getRow(4).height = 8;

  // Row 5: Styled Table Header
  const headerRow = ws.getRow(5);
  headerRow.height = 24;
  headers.forEach((h, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = h.header;
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = ROSE_HEADER_FILL;
    cell.alignment = { vertical: 'middle', horizontal: h.align ?? 'left', wrapText: true };
    cell.border = THIN_BORDER;
  });

  // Freeze header rows (Rows 1..5) and enable AutoFilter on Row 5
  ws.views = [{ state: 'frozen', ySplit: 5 }];
  ws.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: 5, column: colCount },
  };
}

function styleDataRow(
  row: ExcelJS.Row,
  index: number,
  headers: { numFmt?: string; align?: 'left' | 'right' | 'center' }[]
) {
  row.height = 20;
  headers.forEach((h, idx) => {
    const cell = row.getCell(idx + 1);
    cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF463735' } };
    if (index % 2 === 1) cell.fill = IVORY_ALT_FILL;
    cell.border = THIN_BORDER;
    cell.alignment = { vertical: 'middle', horizontal: h.align ?? 'left', wrapText: true };
    if (h.numFmt) cell.numFmt = h.numFmt;
  });
}

function addBookingSheet(wb: ExcelJS.Workbook, ds: ExcelExportDataset, periodLabel: string) {
  const ws = wb.addWorksheet('Laporan Booking');
  const headers = [
    { header: 'Kode Booking', width: 17 },
    { header: 'Nama Customer', width: 22 },
    { header: 'Kontak Customer', width: 18 },
    { header: 'Layanan Treatment', width: 32 },
    { header: 'Staf Ditugaskan', width: 20 },
    { header: 'Tanggal Booking', width: 15, align: 'center' as const },
    { header: 'Jam', width: 10, align: 'center' as const },
    { header: 'Durasi (mnt)', width: 14, numFmt: '0" mnt"', align: 'right' as const },
    { header: 'Harga Layanan', width: 18, numFmt: IDR_FMT, align: 'right' as const },
    { header: 'Diskon', width: 16, numFmt: IDR_FMT, align: 'right' as const },
    { header: 'Point Digunakan', width: 16, numFmt: '#,##0" pt"', align: 'right' as const },
    { header: 'Total Pembayaran', width: 18, numFmt: IDR_FMT, align: 'right' as const },
    { header: 'Metode Bayar', width: 16 },
    { header: 'Status Bayar', width: 15 },
    { header: 'Status Booking', width: 16 },
  ];

  addBannerAndHeader(ws, ds.brandName, 'Laporan Booking Aktual', ds.address, periodLabel, headers);
  const rows = filterBookingsByDate(ds.bookings, ds.dateFrom, ds.dateTo);
  rows.forEach((bk, idx) => {
    const svcNames = bk.serviceIds.map((id) => ds.services.find((s) => s.id === id)?.name ?? id).join(' + ');
    const row = ws.addRow([
      bk.bookingCode,
      bk.customerName,
      bk.customerPhone,
      svcNames,
      bk.assignedStaffName ?? 'Belum Ditugaskan',
      bk.date,
      bk.startTime,
      bk.totalDurationMinutes,
      bk.subtotal,
      bk.discountAmount,
      bk.pointsUsed,
      bk.totalAmount,
      bk.paymentMethod,
      bk.paymentStatus,
      bk.status,
    ]);
    styleDataRow(row, idx, headers);
  });

  if (rows.length > 0) {
    const lastDataRow = 5 + rows.length;
    const totalRow = ws.addRow([
      'TOTAL',
      `${rows.length} Booking`,
      '',
      '',
      '',
      '',
      '',
      { formula: `SUM(H6:H${lastDataRow})` },
      { formula: `SUM(I6:I${lastDataRow})` },
      { formula: `SUM(J6:J${lastDataRow})` },
      { formula: `SUM(K6:K${lastDataRow})` },
      { formula: `SUM(L6:L${lastDataRow})` },
      '',
      '',
      '',
    ]);
    totalRow.height = 22;
    headers.forEach((h, i) => {
      const c = totalRow.getCell(i + 1);
      c.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF463735' } };
      c.fill = TOTAL_FILL;
      c.border = THIN_BORDER;
      if (h.numFmt) c.numFmt = h.numFmt;
      if (h.align) c.alignment = { horizontal: h.align, vertical: 'middle' };
    });
  }
}

function addTransactionSheet(wb: ExcelJS.Workbook, ds: ExcelExportDataset, periodLabel: string) {
  const ws = wb.addWorksheet('Laporan Transaksi');
  const headers = [
    { header: 'ID Transaksi', width: 22 },
    { header: 'Kode Booking', width: 17 },
    { header: 'Nama Customer', width: 22 },
    { header: 'Rincian Layanan / Item', width: 38 },
    { header: 'Subtotal', width: 18, numFmt: IDR_FMT, align: 'right' as const },
    { header: 'Diskon', width: 16, numFmt: IDR_FMT, align: 'right' as const },
    { header: 'Deposit / Point', width: 18, numFmt: IDR_FMT, align: 'right' as const },
    { header: 'Total Pembayaran', width: 18, numFmt: IDR_FMT, align: 'right' as const },
    { header: 'Metode Bayar', width: 16 },
    { header: 'Status Transaksi', width: 16 },
    { header: 'Tanggal Transaksi', width: 24 },
  ];

  addBannerAndHeader(ws, ds.brandName, 'Laporan Transaksi Aktual', ds.address, periodLabel, headers);
  ds.transactions.forEach((tx, idx) => {
    const itemList = tx.items.map((i) => `${i.name} (x${i.qty})`).join('; ');
    const row = ws.addRow([
      tx.receiptNo,
      tx.bookingCode ?? '-',
      tx.customerName,
      itemList,
      tx.subtotal,
      tx.discountAmount,
      tx.depositApplied,
      tx.netPaid + tx.depositApplied,
      tx.paymentMethod,
      tx.status,
      tx.createdAt,
    ]);
    styleDataRow(row, idx, headers);
  });

  if (ds.transactions.length > 0) {
    const lastRow = 5 + ds.transactions.length;
    const tr = ws.addRow([
      'TOTAL',
      `${ds.transactions.length} Transaksi`,
      '',
      '',
      { formula: `SUM(E6:E${lastRow})` },
      { formula: `SUM(F6:F${lastRow})` },
      { formula: `SUM(G6:G${lastRow})` },
      { formula: `SUM(H6:H${lastRow})` },
      '',
      '',
      '',
    ]);
    tr.height = 22;
    headers.forEach((h, i) => {
      const c = tr.getCell(i + 1);
      c.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF463735' } };
      c.fill = TOTAL_FILL;
      c.border = THIN_BORDER;
      if (h.numFmt) c.numFmt = h.numFmt;
      if (h.align) c.alignment = { horizontal: h.align, vertical: 'middle' };
    });
  }
}

function addStaffSheet(wb: ExcelJS.Workbook, ds: ExcelExportDataset, periodLabel: string) {
  const ws = wb.addWorksheet('Laporan Staf');
  const headers = [
    { header: 'Nama Staf', width: 22 },
    { header: 'Posisi', width: 22 },
    { header: 'Spesialisasi', width: 34 },
    { header: 'Jumlah Treatment', width: 18, numFmt: '#,##0" sesi"', align: 'right' as const },
    { header: 'Jadwal Kerja', width: 22 },
    { header: 'Status Ketersediaan', width: 18 },
    { header: 'Ketepatan Waktu', width: 18, numFmt: '0.0%', align: 'right' as const },
    { header: 'Rating Evaluasi', width: 16, numFmt: '0.0', align: 'right' as const },
  ];

  addBannerAndHeader(ws, ds.brandName, 'Laporan Kinerja & Jadwal Staf', ds.address, periodLabel, headers);
  ds.staff.forEach((st, idx) => {
    const actualAssignedCount = ds.bookings.filter((b) => b.assignedStaffId === st.id).length;
    const row = ws.addRow([
      st.publicName,
      st.roleTitle,
      st.skills.join(', '),
      st.completedThisMonth + actualAssignedCount,
      st.shiftLabel,
      st.dailyHoursUsed < st.maxDailyHours ? 'Tersedia' : 'Penuh',
      st.onTimeRate / 100,
      st.rating,
    ]);
    styleDataRow(row, idx, headers);
  });
}

function addMembershipSheet(wb: ExcelJS.Workbook, ds: ExcelExportDataset, periodLabel: string) {
  const ws = wb.addWorksheet('Laporan Membership');
  const headers = [
    { header: 'Nama Customer', width: 22 },
    { header: 'ID Member', width: 16 },
    { header: 'Tingkatan Membership', width: 20 },
    { header: 'Total Akumulasi Transaksi', width: 24, numFmt: IDR_FMT, align: 'right' as const },
    { header: 'Saldo Point', width: 15, numFmt: '#,##0" pt"', align: 'right' as const },
    { header: 'Total Point Diperoleh', width: 20, numFmt: '#,##0" pt"', align: 'right' as const },
    { header: 'Total Point Digunakan', width: 20, numFmt: '#,##0" pt"', align: 'right' as const },
    { header: 'Tanggal Bergabung', width: 18, align: 'center' as const },
    { header: 'Status Membership', width: 18 },
  ];

  addBannerAndHeader(ws, ds.brandName, 'Laporan Membership & Loyalty Point', ds.address, periodLabel, headers);
  ds.members.forEach((m, idx) => {
    const row = ws.addRow([
      m.customerName,
      m.memberId,
      m.tier,
      m.totalSpendIdr,
      m.points,
      m.totalPointsEarned,
      m.totalPointsUsed,
      m.joinedAt,
      m.status,
    ]);
    styleDataRow(row, idx, headers);
  });
}

function addServicesSheet(wb: ExcelJS.Workbook, ds: ExcelExportDataset, periodLabel: string) {
  const ws = wb.addWorksheet('Laporan Layanan');
  const headers = [
    { header: 'Nama Treatment', width: 28 },
    { header: 'Kategori', width: 18 },
    { header: 'Durasi', width: 14, numFmt: '0" mnt"', align: 'right' as const },
    { header: 'Harga (IDR)', width: 18, numFmt: IDR_FMT, align: 'right' as const },
    { header: 'Keterangan Tarif', width: 18 },
    { header: 'Jumlah Pemesanan', width: 18, numFmt: '#,##0', align: 'right' as const },
    { header: 'Status Layanan', width: 16 },
  ];

  addBannerAndHeader(ws, ds.brandName, 'Laporan Katalog & Pemesanan Layanan', ds.address, periodLabel, headers);
  const filteredBookings = filterBookingsByDate(ds.bookings, ds.dateFrom, ds.dateTo);
  ds.services.forEach((svc, idx) => {
    const orderCount = filteredBookings.filter((b) => b.serviceIds.includes(svc.id)).length;
    const row = ws.addRow([
      svc.name,
      svc.category,
      svc.durationMinutes,
      svc.price,
      svc.isStartingPrice ? 'Mulai Dari' : 'Harga Tetap',
      orderCount,
      svc.active ? 'Aktif' : 'Nonaktif',
    ]);
    styleDataRow(row, idx, headers);
  });
}

export async function buildExcelWorkbookBuffer(
  kind: ExcelReportKind,
  ds: ExcelExportDataset
): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = ds.brandName;
  wb.created = new Date();
  const periodLabel =
    ds.dateFrom || ds.dateTo
      ? `${ds.dateFrom || 'Awal'} s/d ${ds.dateTo || 'Sekarang'}`
      : 'Seluruh Data Aktual';

  if (kind === 'booking' || kind === 'lengkap') addBookingSheet(wb, ds, periodLabel);
  if (kind === 'transaksi' || kind === 'lengkap') addTransactionSheet(wb, ds, periodLabel);
  if (kind === 'staf' || kind === 'lengkap') addStaffSheet(wb, ds, periodLabel);
  if (kind === 'membership' || kind === 'lengkap') addMembershipSheet(wb, ds, periodLabel);
  if (kind === 'layanan' || kind === 'lengkap') addServicesSheet(wb, ds, periodLabel);

  return wb.xlsx.writeBuffer();
}

export async function downloadExcelReport(kind: ExcelReportKind, ds: ExcelExportDataset): Promise<void> {
  const buffer = await buildExcelWorkbookBuffer(kind, ds);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const doc = (globalThis as unknown as {
    document?: {
      createElement: (tag: string) => { href: string; download: string; click: () => void; remove: () => void };
      body: { appendChild: (el: unknown) => void };
    };
  }).document;
  if (!doc) {
    URL.revokeObjectURL(url);
    return;
  }
  const a = doc.createElement('a');
  const nameMap: Record<ExcelReportKind, string> = {
    booking: 'Aurelia-Laporan-Booking.xlsx',
    transaksi: 'Aurelia-Laporan-Transaksi.xlsx',
    staf: 'Aurelia-Laporan-Staf.xlsx',
    membership: 'Aurelia-Laporan-Membership.xlsx',
    layanan: 'Aurelia-Laporan-Layanan.xlsx',
    lengkap: 'Aurelia-Laporan-Lengkap-5-Sheet.xlsx',
  };
  a.href = url;
  a.download = nameMap[kind];
  doc.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
