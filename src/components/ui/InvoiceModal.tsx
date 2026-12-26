import { useState } from 'react';
import { Download, Mail, Printer, QrCode, Share2 } from 'lucide-react';
import type { BookingRecord, InvoiceRecord } from '../../types/domain';
import { formatIdr, buildWhatsAppUrl } from '../../utils/format';
import { downloadBookingPassPdf, downloadOfficialInvoicePdf } from '../../utils/pdfReport';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { ModalDialog } from './ModalDialog';
import { StatusBadge } from './StatusBadge';

interface InvoiceModalProps {
  open: boolean;
  onClose: () => void;
  booking: BookingRecord | null;
  invoice: InvoiceRecord | null;
}

export function InvoiceModal({ open, onClose, booking, invoice }: InvoiceModalProps) {
  const { settings, sendInvoiceByEmail, notify } = useBeautyFlow();
  const [emailInput, setEmailInput] = useState(invoice?.customerEmail ?? '');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<string | null>(null);

  if (!booking || !invoice) return null;

  const serviceSummary = invoice.items.map((i) => i.name).join(' + ');
  const checkinUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://aurelia-house-of-beauty.vercel.app'}/checkin/${booking.bookingCode}`;

  const waShareUrl = buildWhatsAppUrl(
    booking.customerPhone || settings.whatsappAdminNumber,
    `Invoice Resmi ${settings.brandName}\nNo. Invoice: ${invoice.invoiceNo}\nKode Booking: ${invoice.bookingCode}\nPelanggan: ${invoice.customerName}\nLayanan: ${serviceSummary}\nJadwal: ${invoice.date} ${invoice.startTime} WIB\nTotal: ${formatIdr(invoice.totalAmount)} (${invoice.paymentStatus})\nLink QR Check-in: ${checkinUrl}`
  );

  const handleDownloadInvoice = () => {
    downloadOfficialInvoicePdf(
      invoice,
      settings.brandName,
      settings.address,
      settings.whatsappAdminNumber,
      settings.email
    );
    notify('success', `Invoice PDF ${invoice.invoiceNo} berhasil diunduh.`);
  };

  const handleDownloadPass = async () => {
    await downloadBookingPassPdf(booking, serviceSummary, settings.brandName, settings.address, checkinUrl);
    notify('success', `Bukti Pemesanan + QR Code ${booking.bookingCode} berhasil diunduh.`);
  };

  const handlePrint = () => {
    const printWin = window.open('', '_blank', 'width=820,height=900');
    if (!printWin) {
      window.print();
      return;
    }
    const rowsHtml = invoice.items
      .map(
        (it, idx) =>
          `<tr><td style="padding:8px;border:1px solid #E8DFD7;text-align:center;">${idx + 1}</td><td style="padding:8px;border:1px solid #E8DFD7;">${it.name}</td><td style="padding:8px;border:1px solid #E8DFD7;text-align:right;">${it.duration} mnt</td><td style="padding:8px;border:1px solid #E8DFD7;text-align:right;font-weight:600;">${formatIdr(it.price)}</td></tr>`
      )
      .join('');

    printWin.document.write(`<!doctype html><html lang="id"><head><title>${invoice.invoiceNo}</title>
      <style>body{font-family:Inter,Arial,sans-serif;color:#463735;padding:32px;max-width:740px;margin:auto}
      table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}
      th{background:#B97883;color:#fff;padding:8px;text-align:left;border:1px solid #B97883}
      .hdr{border-bottom:2px solid #B97883;padding-bottom:14px;display:flex;justify-content:space-between}
      </style></head><body>
      <div class="hdr">
        <div><h2 style="margin:0">${settings.brandName}</h2><p style="margin:4px 0 0;font-size:12px;color:#7C6B68">${settings.address}<br/>WA: ${settings.whatsappAdminNumber} · ${settings.email}</p></div>
        <div style="text-align:right"><strong style="color:#B97883;font-size:16px">INVOICE RESMI</strong><p style="margin:4px 0 0;font-size:12px">${invoice.invoiceNo}<br/>Kode Booking: ${invoice.bookingCode}<br/>${invoice.issuedAt}</p></div>
      </div>
      <p style="font-size:13px;margin-top:16px"><strong>Pelanggan:</strong> ${invoice.customerName} (${invoice.customerPhone})<br/>
      <strong>Jadwal:</strong> ${invoice.date} · ${invoice.startTime} WIB · Ruangan: ${invoice.roomName}<br/>
      <strong>Staf Ditugaskan:</strong> ${invoice.assignedStaffName ?? 'Ditetapkan oleh Salon'}</p>
      <table><thead><tr><th style="width:40px">No</th><th>Rincian Treatment</th><th style="width:90px;text-align:right">Durasi</th><th style="width:130px;text-align:right">Harga</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <div style="margin-top:16px;margin-left:auto;width:300px;font-size:13px;line-height:1.8">
        <div style="display:flex;justify-content:space-between"><span>Subtotal</span><strong>${formatIdr(invoice.subtotal)}</strong></div>
        <div style="display:flex;justify-content:space-between"><span>Diskon</span><strong>-${formatIdr(invoice.discountAmount)}</strong></div>
        <div style="display:flex;justify-content:space-between"><span>Point (${invoice.pointsUsed} pt)</span><strong>-${formatIdr(invoice.pointsValueIdr)}</strong></div>
        <div style="display:flex;justify-content:space-between;border-top:1px solid #E8DFD7;padding-top:6px;font-size:15px"><span>Total</span><strong>${formatIdr(invoice.totalAmount)}</strong></div>
        <div style="display:flex;justify-content:space-between"><span>Terbayar (${invoice.paymentMethod})</span><strong>${formatIdr(invoice.depositPaid)}</strong></div>
        <div style="display:flex;justify-content:space-between"><span>Status</span><strong>${invoice.paymentStatus}</strong></div>
      </div>
      <script>window.onload=function(){window.print();}</script></body></html>`);
    printWin.document.close();
  };

  const handleSendEmail = async () => {
    const targetEmail = (emailInput || invoice.customerEmail || '').trim();
    if (!targetEmail) {
      setEmailFeedback('Masukkan alamat email penerima terlebih dahulu.');
      return;
    }
    setSendingEmail(true);
    setEmailFeedback(null);
    const res = await sendInvoiceByEmail(
      invoice.bookingCode,
      targetEmail,
      `Invoice ${invoice.invoiceNo} — ${serviceSummary} (${formatIdr(invoice.totalAmount)})`
    );
    setEmailFeedback(res.message);
    setSendingEmail(false);
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`Invoice Resmi — ${invoice.invoiceNo}`}
      subtitle={`Kode Booking ${invoice.bookingCode} · Diterbitkan ${invoice.issuedAt}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4 text-xs text-[#463735]">
        {/* Header Identity */}
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-4">
          <div>
            <p className="font-editorial text-xl font-semibold text-[#463735]">{settings.brandName}</p>
            <p className="mt-0.5 max-w-sm text-[11px] text-[#7C6B68]">{settings.address}</p>
            <p className="text-[11px] text-[#7C6B68]">
              WA: {settings.whatsappAdminNumber} · {settings.email}
            </p>
          </div>
          <div className="text-right">
            <StatusBadge tone={invoice.paymentStatus === 'Paid' ? 'green' : 'amber'}>
              {invoice.paymentStatus}
            </StatusBadge>
            <p className="mt-1.5 font-mono text-xs font-bold">{invoice.invoiceNo}</p>
            <p className="text-[11px] text-[#7C6B68]">Metode: {invoice.paymentMethod}</p>
          </div>
        </div>

        {/* Customer & Schedule Details */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#EFE6DC] p-3">
            <p className="text-[10.5px] font-semibold text-[#7C6B68] uppercase">Pelanggan</p>
            <p className="mt-1 font-bold">{invoice.customerName}</p>
            <p className="text-[#6B5A57]">{invoice.customerPhone}</p>
          </div>
          <div className="rounded-xl border border-[#EFE6DC] p-3">
            <p className="text-[10.5px] font-semibold text-[#7C6B68] uppercase">Jadwal &amp; Staf</p>
            <p className="mt-1 font-bold">
              {invoice.date} · {invoice.startTime} WIB ({invoice.totalDurationMinutes} mnt)
            </p>
            <p className="text-[#6B5A57]">
              {invoice.roomName} · Staf: {invoice.assignedStaffName ?? 'Ditetapkan oleh Salon'}
            </p>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="overflow-hidden rounded-xl border border-[#E8DFD7]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#B97883] text-[10.5px] text-white uppercase">
                <th className="px-3 py-2">Treatment</th>
                <th className="px-3 py-2 text-right">Durasi</th>
                <th className="px-3 py-2 text-right">Harga</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E9E2]">
              {invoice.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-2 font-medium">{item.name}</td>
                  <td className="px-3 py-2 text-right text-[#6B5A57]">{item.duration} mnt</td>
                  <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatIdr(item.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Breakdown */}
        <div className="space-y-1.5 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3.5">
          <div className="flex justify-between text-[#6B5A57]">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatIdr(invoice.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#2F7D57]">
            <span>Diskon</span>
            <span className="tabular-nums">-{formatIdr(invoice.discountAmount)}</span>
          </div>
          <div className="flex justify-between text-[#2F7D57]">
            <span>Point Digunakan ({invoice.pointsUsed} pt)</span>
            <span className="tabular-nums">-{formatIdr(invoice.pointsValueIdr)}</span>
          </div>
          <div className="flex justify-between border-t border-[#E8DFD7] pt-2 text-sm font-bold">
            <span>Total Pembayaran</span>
            <span className="tabular-nums">{formatIdr(invoice.totalAmount)}</span>
          </div>
          <div className="flex justify-between text-[#6B5A57]">
            <span>Terbayar / Deposit</span>
            <span className="tabular-nums font-semibold text-[#2F7D57]">{formatIdr(invoice.depositPaid)}</span>
          </div>
        </div>

        {/* Action Buttons: Print, Download Invoice PDF, Download Booking Pass + QR PDF, Share WA */}
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleDownloadInvoice}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#B97883] px-3.5 font-semibold text-white hover:bg-[#A46570]"
          >
            <Download className="h-4 w-4" /> Unduh Invoice (PDF)
          </button>
          <button
            type="button"
            onClick={handleDownloadPass}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#B97883] bg-[#F7ECEE] px-3.5 font-semibold text-[#9A5562] hover:bg-[#EFE0E3]"
          >
            <QrCode className="h-4 w-4" /> Unduh Bukti Booking + QR (PDF)
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3.5 font-semibold text-[#463735] hover:bg-[#FAF7F4]"
          >
            <Printer className="h-4 w-4" /> Cetak Invoice
          </button>
          <a
            href={waShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#2F7D57] px-3.5 font-semibold text-white hover:bg-[#266747]"
          >
            <Share2 className="h-4 w-4" /> Bagikan via WhatsApp
          </a>
        </div>

        {/* Email Invoice Delivery */}
        <div className="rounded-xl border border-[#EFE6DC] bg-white p-3">
          <p className="font-semibold text-[#463735]">Kirim Invoice ke Email (Gmail API)</p>
          <div className="mt-2 flex gap-2">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="email.pelanggan@domain.com"
              className="min-h-[38px] flex-1 rounded-xl border border-[#E8DFD7] px-3 text-xs"
            />
            <button
              type="button"
              disabled={sendingEmail}
              onClick={handleSendEmail}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-3.5 font-semibold text-[#463735] hover:bg-[#EFE6DC] disabled:opacity-60"
            >
              <Mail className="h-3.5 w-3.5 text-[#B97883]" />
              {sendingEmail ? 'Mengirim...' : 'Kirim Email'}
            </button>
          </div>
          {emailFeedback && <p className="mt-2 text-[11px] text-[#7C6B68]">{emailFeedback}</p>}
        </div>
      </div>
    </ModalDialog>
  );
}
