import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import type { BookingRecord, ExpenseRecord, InvoiceRecord, StaffProfile } from '../types/domain';
import { formatIdr } from './format';

export interface OwnerPdfReportInput {
  reportTitle?: string;
  brandName: string;
  address: string;
  locationArea?: string;
  periodLabel: string;
  categoryFilter: string;
  paymentFilter: string;
  grossSales: number;
  discountAndRefund: number;
  netRevenue: number;
  approvedExpenses: number;
  operatingProfit: number;
  marginPct: number;
  topServices: { name: string; count: number; revenue: number }[];
  staff: StaffProfile[];
  expenses: ExpenseRecord[];
  ownerNameHint?: string;
}

function extractOperationalCity(address: string, locationArea?: string): string {
  const source = `${locationArea ?? ''} ${address ?? ''}`;
  const kotaMatch = source.match(/\bKota\s+([A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+)?)/i);
  if (kotaMatch?.[1]) {
    return kotaMatch[1].replace(/,.*$/, '').trim();
  }
  const kabMatch = source.match(/\bKab(?:upaten|\.)\s+([A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+)?)/i);
  if (kabMatch?.[1]) {
    return kabMatch[1].replace(/,.*$/, '').trim();
  }
  const firstSegment = (locationArea ?? '').split(',')[0]?.trim();
  return firstSegment || 'Bogor';
}

function appendOwnerApprovalSignatureBlock(
  doc: JsPdfWithAutoTable,
  currentY: number,
  safeTopY: number,
  pageWidth: number,
  pageHeight: number,
  marginX: number,
  cityName: string,
  ownerFullName = 'Intan Ratu Chettah'
): number {
  const blockHeight = 58;
  const safeFooterY = pageHeight - 22;
  let y = currentY + 14;

  if (y + blockHeight > safeFooterY) {
    doc.addPage();
    y = safeTopY + 8;
  }

  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  // Clean formal right-aligned Indonesian signature column (centered inside right 74mm column)
  const colWidth = 74;
  const colCenterX = pageWidth - marginX - colWidth / 2;

  // Top: Operational City & Dynamic Document Date
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(70, 55, 53);
  doc.text(`${cityName}, ${formattedDate}`, colCenterX, y + 6, { align: 'center' });

  // Middle: Generous 30mm clean blank space dedicated for manual signature & stamp
  const nameY = y + 42;

  // Bottom: Owner Full Name + Title directly underneath
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(70, 55, 53);
  doc.text(ownerFullName, colCenterX, nameY, { align: 'center' });

  const nameWidth = doc.getTextWidth(ownerFullName);
  doc.setDrawColor(185, 120, 131);
  doc.setLineWidth(0.35);
  doc.line(colCenterX - nameWidth / 2 - 4, nameY + 1.8, colCenterX + nameWidth / 2 + 4, nameY + 1.8);
  doc.setLineWidth(0.25);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(124, 107, 104);
  doc.text('Owner Aurelia House of Beauty', colCenterX, nameY + 6.8, { align: 'center' });

  return nameY + 12;
}

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: { finalY: number };
}

/**
 * Generates an executive multi-page A4 vector PDF report with dedicated
 * running header & footer safe margins so tables and text NEVER overlap headers.
 */
export function buildOwnerReportPdfDoc(input: OwnerPdfReportInput): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const safeTopY = 34; // Strictly below running header (header occupies y=0..27mm)
  const safeBottomMargin = 22;

  const printedAt =
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date()) + ' WIB';

  const drawHeaderAndFooter = (pageNum: number, totalPages: number) => {
    // Top Brand Accent Stripe
    doc.setFillColor(185, 120, 131); // Muted Rose #B97883
    doc.rect(0, 0, pageWidth, 4, 'F');

    // Header Background Band
    doc.setFillColor(248, 244, 239); // Ivory #F8F4EF
    doc.rect(0, 4, pageWidth, 22, 'F');

    // Brand & Title
    doc.setTextColor(70, 55, 53); // Deep Cocoa #463735
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(input.brandName, marginX, 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(124, 107, 104);
    doc.text(
      `${input.reportTitle ?? 'Laporan Keuangan & Kinerja Operasional'} · Periode ${input.periodLabel}`,
      marginX,
      19
    );

    // Right metadata
    doc.setFontSize(8);
    doc.text(`Dicetak: ${printedAt}`, pageWidth - marginX, 13, { align: 'right' });
    doc.text(`Filter: ${input.categoryFilter} | ${input.paymentFilter}`, pageWidth - marginX, 19, {
      align: 'right',
    });

    // Header bottom hairline
    doc.setDrawColor(232, 223, 215);
    doc.setLineWidth(0.3);
    doc.line(marginX, 26, pageWidth - marginX, 26);

    // Footer hairline & metadata
    const footerLineY = pageHeight - 15;
    doc.setDrawColor(232, 223, 215);
    doc.line(marginX, footerLineY, pageWidth - marginX, footerLineY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(124, 107, 104);
    const cleanAddress =
      input.address.length > 84
        ? 'Ruko Bukit Cimanggu City, Blok B2 No. 08, Tanah Sareal, Kota Bogor 16168'
        : input.address;
    doc.text(
      `${input.brandName} · ${cleanAddress}`,
      marginX,
      pageHeight - 9.5
    );
    doc.text(`Halaman ${pageNum} dari ${totalPages}`, pageWidth - marginX, pageHeight - 9.5, {
      align: 'right',
    });
  };

  let cursorY = safeTopY;

  const drawSectionHeading = (title: string, subtitle: string) => {
    if (cursorY > pageHeight - 50) {
      doc.addPage();
      cursorY = safeTopY;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(70, 55, 53);
    doc.text(title, marginX, cursorY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(124, 107, 104);
    doc.text(subtitle, marginX, cursorY + 4.5);
    cursorY += 8;
  };

  // SECTION 1: Ringkasan Keuangan & P&L Operasional
  drawSectionHeading(
    '1. Ringkasan Keuangan & Laba/Rugi Operasional',
    'Estimasi operasional salon (bukan pengganti laporan akuntansi resmi).'
  );

  autoTable(doc, {
    startY: cursorY,
    margin: { top: safeTopY, bottom: safeBottomMargin, left: marginX, right: marginX },
    tableWidth: contentWidth,
    head: [['Komponen Keuangan', 'Nominal (IDR)', 'Keterangan']],
    body: [
      ['Gross Sales', formatIdr(input.grossSales), 'Total penjualan layanan & retail sebelum potongan'],
      ['Diskon & Refund', `-${formatIdr(input.discountAndRefund)}`, 'Voucher promo, poin loyalty & pengembalian dana'],
      ['Net Revenue', formatIdr(input.netRevenue), 'Pendapatan bersih operasional'],
      ['Biaya Operasional Disetujui', formatIdr(input.approvedExpenses), 'Bahan treatment, utilitas & operasional rutin'],
      ['Laba Operasional', formatIdr(input.operatingProfit), `Margin operasional ${input.marginPct}%`],
    ],
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3.2,
      textColor: [70, 55, 53],
      lineColor: [232, 223, 215],
      lineWidth: 0.25,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [185, 120, 131],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    alternateRowStyles: { fillColor: [250, 247, 244] },
    columnStyles: {
      0: { cellWidth: 56, fontStyle: 'bold' },
      1: { cellWidth: 42, halign: 'right', fontStyle: 'bold' },
      2: { cellWidth: contentWidth - 98 },
    },
  });

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 10;

  // SECTION 2: Performa Layanan Teratas
  drawSectionHeading(
    '2. Performa Layanan Teratas',
    'Kontribusi pendapatan berdasarkan layanan dengan permintaan tertinggi.'
  );

  autoTable(doc, {
    startY: cursorY,
    margin: { top: safeTopY, bottom: safeBottomMargin, left: marginX, right: marginX },
    tableWidth: contentWidth,
    head: [['No', 'Nama Layanan', 'Jumlah Sesi', 'Total Omzet (IDR)']],
    body: input.topServices.map((s, idx) => [
      String(idx + 1),
      s.name,
      `${s.count} sesi`,
      formatIdr(s.revenue),
    ]),
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3,
      textColor: [70, 55, 53],
      lineColor: [232, 223, 215],
      lineWidth: 0.25,
      overflow: 'linebreak',
    },
    headStyles: { fillColor: [70, 55, 53], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 247, 244] },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: contentWidth - 86 },
      2: { cellWidth: 32, halign: 'right' },
      3: { cellWidth: 40, halign: 'right', fontStyle: 'bold' },
    },
  });

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 10;

  // SECTION 3: Performa Staf (Dinormalisasi Jam Kerja)
  drawSectionHeading(
    '3. Kinerja Tim Staf (Dinormalisasi Jam Kerja)',
    'Perbandingan produktivitas mempertimbangkan total jam kerja efektif & kepatuhan jadwal.'
  );

  autoTable(doc, {
    startY: cursorY,
    margin: { top: safeTopY, bottom: safeBottomMargin, left: marginX, right: marginX },
    tableWidth: contentWidth,
    head: [['Nama Staf', 'Posisi', 'Sesi Selesai', 'Jam Kerja', 'Ketepatan', 'Rating']],
    body: input.staff.map((st) => [
      st.publicName,
      st.roleTitle,
      `${st.completedThisMonth} sesi`,
      `${st.workingHoursThisMonth} jam`,
      `${st.onTimeRate}%`,
      `${st.rating.toFixed(1)} / 5.0`,
    ]),
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.8,
      textColor: [70, 55, 53],
      lineColor: [232, 223, 215],
      lineWidth: 0.25,
      overflow: 'linebreak',
    },
    headStyles: { fillColor: [185, 120, 131], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 247, 244] },
    columnStyles: {
      0: { cellWidth: 34, fontStyle: 'bold' },
      1: { cellWidth: contentWidth - 118 },
      2: { cellWidth: 22, halign: 'right' },
      3: { cellWidth: 22, halign: 'right' },
      4: { cellWidth: 20, halign: 'right' },
      5: { cellWidth: 20, halign: 'right' },
    },
  });

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 10;

  // SECTION 4: Rincian Pengeluaran Operasional
  drawSectionHeading(
    '4. Rincian Pengeluaran Operasional',
    'Seluruh pengeluaran tercatat beserta nomor bukti nota dan status persetujuan.'
  );

  autoTable(doc, {
    startY: cursorY,
    margin: { top: safeTopY, bottom: safeBottomMargin, left: marginX, right: marginX },
    tableWidth: contentWidth,
    head: [['Tanggal', 'Kategori', 'Keterangan', 'No. Bukti', 'Status', 'Nominal (IDR)']],
    body: input.expenses.map((ex) => [
      ex.date,
      ex.category,
      ex.description,
      ex.receiptRef,
      ex.status,
      formatIdr(ex.amount),
    ]),
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    styles: {
      font: 'helvetica',
      fontSize: 8.2,
      cellPadding: 2.6,
      textColor: [70, 55, 53],
      lineColor: [232, 223, 215],
      lineWidth: 0.25,
      overflow: 'linebreak',
    },
    headStyles: { fillColor: [70, 55, 53], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 247, 244] },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 32 },
      2: { cellWidth: contentWidth - 134 },
      3: { cellWidth: 26 },
      4: { cellWidth: 24 },
      5: { cellWidth: 30, halign: 'right', fontStyle: 'bold' },
    },
  });

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 4;

  // SECTION 5: Formal Owner Approval Signature Block (dynamic city + date, generous blank signing space)
  const operationalCity = extractOperationalCity(input.address, input.locationArea);
  appendOwnerApprovalSignatureBlock(
    doc,
    cursorY,
    safeTopY,
    pageWidth,
    pageHeight,
    marginX,
    operationalCity,
    input.ownerNameHint ?? 'Intan Ratu Chettah'
  );

  // Stamp running header & footer cleanly across EVERY generated page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawHeaderAndFooter(p, totalPages);
  }

  return doc;
}

export function downloadOwnerReportPdf(input: OwnerPdfReportInput): void {
  const doc = buildOwnerReportPdfDoc(input);
  doc.save('Aurelia-House-of-Beauty-Laporan-Operasional.pdf');
}

export function downloadBookingReceiptPdf(
  booking: BookingRecord,
  serviceRows: { name: string; duration: number; price: number }[],
  brandName: string,
  address: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 18;
  const contentWidth = pageWidth - marginX * 2;

  doc.setFillColor(185, 120, 131);
  doc.rect(0, 0, pageWidth, 5, 'F');
  doc.setFillColor(248, 244, 239);
  doc.rect(0, 5, pageWidth, 24, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(70, 55, 53);
  doc.text(brandName, marginX, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(124, 107, 104);
  doc.text(address, marginX, 21.5, { maxWidth: contentWidth });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(70, 55, 53);
  doc.text(`Bukti Transaksi & Booking — ${booking.bookingCode}`, marginX, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Pelanggan: ${booking.customerName} (${booking.customerPhone})`, marginX, 47);
  doc.text(`Jadwal: ${booking.date} · ${booking.startTime} WIB · Ruangan: ${booking.roomName}`, marginX, 52.5);
  doc.text(`Metode Pembayaran: ${booking.paymentMethod} · Status: ${booking.paymentStatus}`, marginX, 58);

  autoTable(doc, {
    startY: 64,
    margin: { top: 34, bottom: 20, left: marginX, right: marginX },
    tableWidth: contentWidth,
    head: [['Layanan', 'Durasi', 'Harga (IDR)']],
    body: [
      ...serviceRows.map((s) => [s.name, `${s.duration} menit`, formatIdr(s.price)]),
      ['Diskon / Poin Loyalty', '-', `-${formatIdr(booking.discountAmount)}`],
      ['Total Tagihan', '-', formatIdr(booking.totalAmount)],
      ['Deposit / Terbayar', '-', formatIdr(booking.depositPaid)],
    ],
    theme: 'grid',
    rowPageBreak: 'avoid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [70, 55, 53], lineColor: [232, 223, 215] },
    headStyles: { fillColor: [185, 120, 131], textColor: [255, 255, 255] },
    columnStyles: {
      0: { cellWidth: contentWidth - 68 },
      1: { cellWidth: 28, halign: 'right' },
      2: { cellWidth: 40, halign: 'right', fontStyle: 'bold' },
    },
  });

  doc.save(`Bukti-Transaksi-${booking.bookingCode}.pdf`);
}

/**
 * Generates an official A4 Invoice PDF with brand emblem, unique invoice number,
 * itemized treatment table, assigned staff, discounts, redeemed points, and zero header collisions.
 */
export function buildOfficialInvoicePdfDoc(
  invoice: InvoiceRecord,
  brandName: string,
  address: string,
  contactPhone: string,
  contactEmail: string
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const safeTopY = 38;

  // Brand top stripe + header band
  doc.setFillColor(185, 120, 131);
  doc.rect(0, 0, pageWidth, 4.5, 'F');
  doc.setFillColor(248, 244, 239);
  doc.rect(0, 4.5, pageWidth, 31, 'F');

  // Monogram emblem circle
  doc.setFillColor(247, 236, 238);
  doc.setDrawColor(232, 201, 206);
  doc.roundedRect(marginX, 10, 13, 13, 3, 3, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(185, 120, 131);
  doc.text('A', marginX + 6.5, 18.3, { align: 'center' });

  const leftTextMaxW = contentWidth - 78;
  doc.setTextColor(70, 55, 53);
  doc.setFontSize(13.5);
  doc.text(brandName, marginX + 16, 14.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(124, 107, 104);
  const wrappedAddr = doc.splitTextToSize(address, leftTextMaxW) as string[];
  doc.text(wrappedAddr.slice(0, 2), marginX + 16, 19);
  const contactY = wrappedAddr.length > 1 ? 26.8 : 23.5;
  doc.text(`WhatsApp: ${contactPhone}  |  Email: ${contactEmail}`, marginX + 16, contactY);

  // Right Invoice Meta
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(185, 120, 131);
  doc.text('INVOICE RESMI', pageWidth - marginX, 14.2, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(70, 55, 53);
  doc.text(`No. Invoice: ${invoice.invoiceNo}`, pageWidth - marginX, 20.2, { align: 'right' });
  doc.text(`Diterbitkan: ${invoice.issuedAt}`, pageWidth - marginX, 25.2, { align: 'right' });

  doc.setDrawColor(232, 223, 215);
  doc.line(marginX, 35.5, pageWidth - marginX, 35.5);

  const infoBoxY = safeTopY + 3;
  // Customer & Booking Info Grid
  doc.setFillColor(250, 247, 244);
  doc.roundedRect(marginX, infoBoxY, contentWidth, 30, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(124, 107, 104);
  doc.text('DITAGIHKAN KEPADA', marginX + 4, infoBoxY + 6.5);
  doc.text('DETAIL JADWAL & PENUGASAN', marginX + contentWidth / 2 + 2, infoBoxY + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(70, 55, 53);
  doc.text(invoice.customerName, marginX + 4, infoBoxY + 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Kontak: ${invoice.customerPhone}`, marginX + 4, infoBoxY + 18.5);
  doc.text(`Kode Booking: ${invoice.bookingCode}`, marginX + 4, infoBoxY + 24);

  doc.text(`Tanggal & Jam: ${invoice.date} · ${invoice.startTime} WIB`, marginX + contentWidth / 2 + 2, infoBoxY + 13);
  doc.text(`Durasi & Ruangan: ${invoice.totalDurationMinutes} mnt · ${invoice.roomName}`, marginX + contentWidth / 2 + 2, infoBoxY + 18.5);
  doc.text(`Staf Ditugaskan: ${invoice.assignedStaffName ?? 'Ditetapkan oleh Salon'}`, marginX + contentWidth / 2 + 2, infoBoxY + 24);

  // Itemized Treatments Table
  autoTable(doc, {
    startY: infoBoxY + 36,
    margin: { top: 36, bottom: 24, left: marginX, right: marginX },
    tableWidth: contentWidth,
    head: [['No', 'Rincian Treatment', 'Durasi', 'Harga (IDR)']],
    body: invoice.items.map((item, idx) => [
      String(idx + 1),
      item.name,
      `${item.duration} menit`,
      formatIdr(item.price),
    ]),
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3.2,
      textColor: [70, 55, 53],
      lineColor: [232, 223, 215],
      lineWidth: 0.25,
    },
    headStyles: { fillColor: [185, 120, 131], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 247, 244] },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: contentWidth - 82 },
      2: { cellWidth: 28, halign: 'right' },
      3: { cellWidth: 40, halign: 'right', fontStyle: 'bold' },
    },
  });

  const summaryY = (doc.lastAutoTable?.finalY ?? 110) + 8;

  // Left Payment Verification Stamp / Honest Unverified Status Box (Non-overlapping with right totals!)
  const stampBoxW = contentWidth * 0.39;
  const stampBoxX = marginX;
  const isVerifiedPayment = Boolean(
    invoice.paymentVerified && invoice.paymentVerificationStatus === 'verified'
  );

  if (isVerifiedPayment) {
    // Double-bordered Emerald Official Verification Stamp
    doc.setFillColor(236, 246, 240);
    doc.setDrawColor(47, 125, 87);
    doc.setLineWidth(0.75);
    doc.roundedRect(stampBoxX, summaryY, stampBoxW, 44, 3, 3, 'FD');
    doc.setLineWidth(0.25);
    doc.roundedRect(stampBoxX + 1.5, summaryY + 1.5, stampBoxW - 3, 41, 2, 2, 'S');

    // Circular vector check emblem
    doc.setFillColor(47, 125, 87);
    doc.circle(stampBoxX + 9, summaryY + 9.5, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text('OK', stampBoxX + 9, summaryY + 10.6, { align: 'center' });

    doc.setTextColor(34, 102, 68);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.text('PEMBAYARAN TERVERIFIKASI', stampBoxX + 15, summaryY + 8.8);
    doc.setFontSize(7.2);
    doc.text('PAYMENT VERIFIED', stampBoxX + 15, summaryY + 13);

    doc.setDrawColor(191, 228, 206);
    doc.line(stampBoxX + 4, summaryY + 16.5, stampBoxX + stampBoxW - 4, summaryY + 16.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(55, 82, 68);
    doc.text(`Ref: ${invoice.paymentReferenceNo ?? invoice.invoiceNo}`, stampBoxX + 4, summaryY + 21.5);
    doc.text(`Tgl Bayar: ${invoice.paymentDate ?? invoice.date}`, stampBoxX + 4, summaryY + 26);
    doc.text(`Waktu Verif: ${invoice.paymentVerifiedAt ?? invoice.issuedAt}`, stampBoxX + 4, summaryY + 30.5);
    doc.text(`Metode: ${invoice.paymentMethod} (${formatIdr(invoice.totalAmount)})`, stampBoxX + 4, summaryY + 35);
    const verifierText = (invoice.paymentVerifiedBy ?? 'Sistem Terverifikasi').slice(0, 38);
    doc.text(`Oleh: ${verifierText}`, stampBoxX + 4, summaryY + 39.5);
  } else {
    const statusLabelMap: Record<string, string> = {
      pending_payment: 'MENUNGGU PEMBAYARAN',
      processing: 'PEMBAYARAN DIPROSES',
      unverified: 'BELUM TERVERIFIKASI',
      failed: 'PEMBAYARAN GAGAL',
      cancelled: 'PEMBAYARAN DIBATALKAN',
    };
    const label = statusLabelMap[invoice.paymentVerificationStatus] ?? 'BELUM TERVERIFIKASI';
    const isDanger = invoice.paymentVerificationStatus === 'failed' || invoice.paymentVerificationStatus === 'cancelled';

    doc.setFillColor(isDanger ? 251 : 253, isDanger ? 239 : 245, isDanger ? 239 : 232);
    doc.setDrawColor(isDanger ? 197 : 183, isDanger ? 48 : 121, isDanger ? 48 : 31);
    doc.setLineWidth(0.5);
    doc.roundedRect(stampBoxX, summaryY, stampBoxW, 34, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(isDanger ? 168 : 122, isDanger ? 58 : 84, isDanger ? 74 : 34);
    doc.text(label, stampBoxX + 4.5, summaryY + 9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(107, 90, 87);
    doc.text(
      `Status Transaksi: ${invoice.paymentStatus} (${invoice.paymentMethod}). Stempel PAYMENT VERIFIED hanya diterbitkan setelah pelunasan diverifikasi sistem atau Admin berwenang.`,
      stampBoxX + 4.5,
      summaryY + 15,
      { maxWidth: stampBoxW - 9 }
    );
  }
  doc.setLineWidth(0.25);

  // Financial Summary Table (right aligned)
  autoTable(doc, {
    startY: summaryY,
    margin: { top: 36, bottom: 24, left: marginX + contentWidth * 0.43, right: marginX },
    tableWidth: contentWidth * 0.57,
    body: [
      ['Subtotal', formatIdr(invoice.subtotal)],
      ['Diskon Voucher / Member', `-${formatIdr(invoice.discountAmount)}`],
      ['Penukaran Point', `${invoice.pointsUsed} pt (-${formatIdr(invoice.pointsValueIdr)})`],
      ['Total Pembayaran', formatIdr(invoice.totalAmount)],
      ['Terbayar / Deposit', formatIdr(invoice.depositPaid)],
      ['Sisa Pelunasan', formatIdr(Math.max(0, invoice.totalAmount - invoice.depositPaid))],
      ['Metode & Status', `${invoice.paymentMethod} · ${invoice.paymentStatus}`],
    ],
    theme: 'plain',
    rowPageBreak: 'avoid',
    styles: { fontSize: 8.8, cellPadding: 2.3, textColor: [70, 55, 53] },
    columnStyles: {
      0: { cellWidth: contentWidth * 0.33, textColor: [124, 107, 104] },
      1: { cellWidth: contentWidth * 0.24, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell(data) {
      if (data.row.index === 3) {
        data.cell.styles.fillColor = [247, 236, 238];
        data.cell.styles.textColor = [70, 55, 53];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  const notesY = Math.max((doc.lastAutoTable?.finalY ?? summaryY + 48), summaryY + 46) + 8;
  if (notesY < pageHeight - 32) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(124, 107, 104);
    doc.text(
      invoice.notes ??
        'Catatan: Seluruh layanan bersifat perawatan kosmetik dan relaksasi non-medis. Simpan invoice ini sebagai bukti transaksi resmi.',
      marginX,
      notesY,
      { maxWidth: contentWidth }
    );
  }

  // Footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(232, 223, 215);
    doc.line(marginX, pageHeight - 14, pageWidth - marginX, pageHeight - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(124, 107, 104);
    doc.text(`${brandName} · Bukti Invoice Resmi (${invoice.invoiceNo})`, marginX, pageHeight - 9);
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - marginX, pageHeight - 9, { align: 'right' });
  }

  return doc;
}

export function downloadOfficialInvoicePdf(
  invoice: InvoiceRecord,
  brandName: string,
  address: string,
  contactPhone: string,
  contactEmail: string
): void {
  const doc = buildOfficialInvoicePdfDoc(invoice, brandName, address, contactPhone, contactEmail);
  doc.save(`${invoice.invoiceNo}-${invoice.bookingCode}.pdf`);
}

/**
 * Generates a dedicated Booking Confirmation Pass PDF with an embedded ISO/IEC 18004 QR Code PNG
 * encoding ONLY the opaque check-in verification URL (zero raw sensitive PII in the QR payload).
 */
export async function buildBookingPassPdfDoc(
  booking: BookingRecord,
  serviceSummary: string,
  brandName: string,
  address: string,
  checkinUrl: string
): Promise<jsPDF> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 18;
  const contentWidth = pageWidth - marginX * 2;

  doc.setFillColor(185, 120, 131);
  doc.rect(0, 0, pageWidth, 5, 'F');
  doc.setFillColor(248, 244, 239);
  doc.rect(0, 5, pageWidth, 29, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(70, 55, 53);
  doc.text(brandName, marginX, 14.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(124, 107, 104);
  doc.text('Bukti Pemesanan & Kartu QR Check-in Resmi', marginX, 20.5);
  doc.setFontSize(7.8);
  const passAddrLines = doc.splitTextToSize(address, contentWidth) as string[];
  doc.text(passAddrLines.slice(0, 2), marginX, 25.5);

  // Main Pass Card
  const cardY = 41;
  doc.setDrawColor(232, 223, 215);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(marginX, cardY, contentWidth, 94, 4, 4, 'FD');

  // Generate crisp QR Code PNG (ECC Level H, margin 4)
  const qrDataUrl = await QRCode.toDataURL(checkinUrl, {
    errorCorrectionLevel: 'H',
    margin: 4,
    width: 320,
    color: { dark: '#000000', light: '#FFFFFF' },
  });

  doc.addImage(qrDataUrl, 'PNG', marginX + contentWidth - 56, cardY + 12, 48, 48);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(70, 55, 53);
  doc.text(booking.bookingCode, marginX + contentWidth - 32, cardY + 67, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(124, 107, 104);
  doc.text('Pindai QR saat tiba di resepsionis', marginX + contentWidth - 32, cardY + 72.5, { align: 'center' });

  // Left Pass Details (zero sensitive medical/contact PII inside QR!)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(185, 120, 131);
  doc.text('BUKTI PEMESANAN TREATMENT', marginX + 8, cardY + 13);

  doc.setFontSize(15);
  doc.setTextColor(70, 55, 53);
  doc.text(booking.bookingCode, marginX + 8, cardY + 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Nama Customer: ${booking.customerName}`, marginX + 8, cardY + 34);
  doc.text(`Treatment: ${serviceSummary}`, marginX + 8, cardY + 42, { maxWidth: contentWidth - 72 });
  doc.text(`Tanggal & Waktu: ${booking.date} · ${booking.startTime} WIB`, marginX + 8, cardY + 56);
  doc.text(`Ruangan: ${booking.roomName} (${booking.totalDurationMinutes} menit)`, marginX + 8, cardY + 64);
  doc.text(`Status Pemesanan: ${booking.status}`, marginX + 8, cardY + 72);
  doc.text(`Status Pembayaran: ${booking.paymentStatus}`, marginX + 8, cardY + 80);

  doc.setFontSize(8);
  doc.setTextColor(124, 107, 104);
  doc.text(
    'QR Code hanya memuat tautan verifikasi kode booking tanpa menyimpan data pribadi sensitif secara langsung.',
    marginX,
    cardY + 104
  );

  return doc;
}

export async function downloadBookingPassPdf(
  booking: BookingRecord,
  serviceSummary: string,
  brandName: string,
  address: string,
  checkinUrl: string
): Promise<void> {
  const doc = await buildBookingPassPdfDoc(booking, serviceSummary, brandName, address, checkinUrl);
  doc.save(`Bukti-Pemesanan-${booking.bookingCode}.pdf`);
}
