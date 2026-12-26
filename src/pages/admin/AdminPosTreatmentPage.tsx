import { useState } from 'react';
import { AlertTriangle, Camera, CheckCircle2, Download, Lock, Plus, Printer, Receipt } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import type { PosOrderItem } from '../../types/domain';
import { formatIdr } from '../../utils/format';
import { downloadBookingReceiptPdf } from '../../utils/pdfReport';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { InvoiceModal } from '../../components/ui/InvoiceModal';

export function AdminPosTreatmentPage() {
  const {
    bookings,
    services,
    inventory,
    settings,
    transactions,
    completePosCheckout,
    requestRefundOrVoid,
    updateTreatmentAndConsent,
    buildInvoiceForBooking,
  } = useBeautyFlow();

  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const activeBooking = bookings.find((b) => b.bookingCode === 'BF-2026-0842') ?? bookings[0];
  const retailProducts = inventory.filter((p) => p.category === 'Produk Retail' && p.sellPrice);

  const initialItems: PosOrderItem[] = activeBooking
    ? [
        ...activeBooking.serviceIds.map((sid, idx) => {
          const svc = services.find((s) => s.id === sid);
          return {
            id: `svc-line-${idx}`,
            type: 'service' as const,
            refId: sid,
            name: `[Layanan] ${svc?.name ?? sid} (${svc?.durationMinutes ?? 60} mnt)`,
            staffName: activeBooking.assignedStaffName ?? 'Staf Bertugas',
            qty: 1,
            unitPrice: svc?.price ?? 0,
          };
        }),
        {
          id: 'rtl-line-1',
          type: 'retail',
          refId: 'prd-cleanser',
          name: '[Produk Retail] Gentle Rose Cleanser 100ml',
          qty: 1,
          unitPrice: 145000,
        },
      ]
    : [];

  const [posItems, setPosItems] = useState<PosOrderItem[]>(initialItems);
  const [discountPercent, setDiscountPercent] = useState(5);
  const [paymentMethod, setPaymentMethod] = useState('QRIS');
  const [treatmentNotes, setTreatmentNotes] = useState(activeBooking?.treatmentNotes ?? '');
  const [aftercareSummary, setAftercareSummary] = useState(activeBooking?.aftercareSummary ?? '');
  const [posError, setPosError] = useState<string | null>(null);

  const subtotal = posItems.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const depositApplied = activeBooking?.depositPaid ?? 0;
  const remaining = Math.max(0, subtotal - discountAmount - depositApplied);

  const addRetailProduct = (prdId: string) => {
    const prd = retailProducts.find((p) => p.id === prdId);
    if (!prd || !prd.sellPrice) return;
    setPosItems((prev) => [
      ...prev,
      {
        id: `rtl-${Date.now()}`,
        type: 'retail',
        refId: prd.id,
        name: `[Produk Retail] ${prd.name}`,
        qty: 1,
        unitPrice: prd.sellPrice!,
      },
    ]);
  };

  const handleCheckout = () => {
    setPosError(null);
    const res = completePosCheckout({
      bookingId: activeBooking?.id,
      customerName: activeBooking?.customerName ?? 'Pelanggan Walk-in',
      items: posItems,
      discountPercent,
      depositApplied,
      paymentMethod,
    });
    if (!res.ok) setPosError(res.error ?? 'Gagal menyelesaikan transaksi.');
  };

  const latestTx = transactions[0];

  const handleDownloadLatestPdf = () => {
    if (!activeBooking) return;
    const rows = activeBooking.serviceIds.map((sid) => {
      const svc = services.find((s) => s.id === sid);
      return {
        name: svc?.name ?? sid,
        duration: svc?.durationMinutes ?? 60,
        price: svc?.price ?? 0,
      };
    });
    downloadBookingReceiptPdf(activeBooking, rows, settings.brandName, settings.address);
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DFD7] bg-white px-6 py-4">
        <div>
          <h1 className="text-lg font-bold text-[#463735]">
            POS Kasir, Digital Receipt, Treatment Notes &amp; Before-After
          </h1>
          <p className="text-xs text-[#7C6B68]">
            Transaksi final tidak dapat dihapus; void/refund melalui persetujuan Owner · Pengurangan bahan BOM 1x per treatment
          </p>
        </div>
        <StatusBadge tone="green">Online · Kasir #01</StatusBadge>
      </header>

      {/* 2-Column Workspace (Matches Screen 08) */}
      <div className="grid items-start gap-5 p-6 xl:grid-cols-12">
        {/* LEFT: POS Kasir & Live Digital Receipt */}
        <section className="space-y-4 xl:col-span-7">
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#463735]">
                  POS &amp; Transaksi — #{activeBooking?.bookingCode ?? 'WALKIN'}
                </h2>
                <p className="mt-0.5 text-xs text-[#7C6B68]">
                  Pelanggan: <strong>{activeBooking?.customerName}</strong> (Gold Member)
                </p>
              </div>
              <div className="flex items-center gap-2">
                {retailProducts.map((rp) => (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() => addRetailProduct(rp.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E8DFD7] bg-[#FAF7F4] px-2.5 py-1.5 text-[11px] font-semibold text-[#463735] hover:bg-[#EFE6DC]"
                  >
                    <Plus className="h-3 w-3" /> {rp.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="table-scroll-region mt-4" tabIndex={0} role="region" aria-label="Daftar item transaksi POS">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8DFD7] text-[10.5px] text-[#7C6B68] uppercase">
                    <th className="py-2">Item / Layanan</th>
                    <th className="py-2">Staf / Qty</th>
                    <th className="py-2 text-right">Harga</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E9E2]">
                  {posItems.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 font-medium text-[#463735]">{item.name}</td>
                      <td className="py-2.5 text-[#7C6B68]">
                        {item.staffName ? `Staf: ${item.staffName}` : `Qty ${item.qty}`}
                      </td>
                      <td className="py-2.5 text-right font-semibold">{formatIdr(item.unitPrice * item.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Discount & Payment */}
            <div className="mt-4 space-y-2 border-t border-[#F0E9E2] pt-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label htmlFor="pos-disc" className="font-semibold text-[#463735]">
                    Diskon Voucher / Promo (%)
                  </label>
                  <p className="text-[11px] text-[#7C6B68]">
                    Batas diskon mandiri Admin maks. {settings.adminMaxDiscountPercent}% (di atas batas butuh persetujuan Owner)
                  </p>
                </div>
                <input
                  id="pos-disc"
                  type="number"
                  min={0}
                  max={50}
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                  className="w-20 rounded-lg border border-[#E8DFD7] px-2.5 py-1.5 text-right font-semibold"
                />
              </div>

              <div className="flex justify-between text-[#6B5A57]">
                <span>Subtotal</span>
                <span>{formatIdr(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#2F7D57]">
                <span>Diskon ({discountPercent}%)</span>
                <span>-{formatIdr(discountAmount)}</span>
              </div>
              <div className="flex justify-between text-[#6B5A57]">
                <span>Deposit Terbayar</span>
                <span>-{formatIdr(depositApplied)}</span>
              </div>
              <div className="flex justify-between border-t border-[#F0E9E2] pt-2 text-base font-bold text-[#463735]">
                <span>Sisa Pelunasan</span>
                <span>{formatIdr(remaining)}</span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {['QRIS', 'Virtual Account', 'EDC / Kartu', 'Tunai'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold ${
                    paymentMethod === m
                      ? 'border-[#B97883] bg-[#B97883] text-white'
                      : 'border-[#E8DFD7] bg-white text-[#463735]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {posError && (
              <p role="alert" className="mt-3 rounded-lg bg-[#FBEFEF] px-3 py-2 text-xs font-medium text-[#A83A4A]">
                {posError}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCheckout}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#B97883] px-4 text-xs font-semibold text-white hover:bg-[#A46570]"
              >
                <Printer className="h-4 w-4" /> Selesaikan Transaksi &amp; Cetak Receipt
              </button>
              <button
                type="button"
                onClick={() =>
                  requestRefundOrVoid(
                    latestTx?.receiptNo ?? 'TRX-LATEST',
                    remaining || 225000,
                    'Pengajuan void/refund operasional oleh Admin'
                  )
                }
                className="min-h-[42px] rounded-xl border border-[#E8DFD7] bg-white px-4 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
              >
                Ajukan Void / Refund (Otorisasi Owner)
              </button>
            </div>
          </div>

          {/* Live Digital Receipt Preview */}
          {latestTx && (
            <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#463735]">Preview Digital Receipt Terakhir</h2>
                  <p className="text-[11px] text-[#7C6B68]">
                    No. {latestTx.receiptNo} · {latestTx.createdAt}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone="green">LUNAS</StatusBadge>
                  <button
                    type="button"
                    onClick={() => setInvoiceOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#B97883] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#A46570]"
                  >
                    <Receipt className="h-3.5 w-3.5" /> Invoice Resmi
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadLatestPdf}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E8DFD7] bg-[#FAF7F4] px-2.5 py-1 text-[11px] font-semibold text-[#463735] hover:bg-[#EFE6DC]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#B97883]" /> Unduh PDF
                  </button>
                </div>
              </div>
              <div className="mt-3 space-y-1 border-t border-[#F0E9E2] pt-3 text-xs">
                {latestTx.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span className="text-[#6B5A57]">{it.name}</span>
                    <span className="font-semibold">{formatIdr(it.unitPrice * it.qty)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-[#F0E9E2] pt-2 font-bold text-[#463735]">
                  <span>Dibayar ({latestTx.paymentMethod})</span>
                  <span>{formatIdr(latestTx.netPaid)}</span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT: Consultation, Treatment Notes & Before-After Separated Consent */}
        <section className="space-y-4 xl:col-span-5">
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <h2 className="text-sm font-bold text-[#463735]">Info Konsultasi &amp; Catatan Treatment</h2>

            {activeBooking?.consultation && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#F1D9B3] bg-[#FDF5E8] p-3 text-xs text-[#8D5817]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Sensitivitas Pelanggan:</strong> {activeBooking.consultation.allergiesOrSensitivity}{' '}
                  (Info Non-Medis)
                </span>
              </div>
            )}

            <div className="mt-3.5 space-y-3 text-xs">
              <div>
                <label htmlFor="tx-notes" className="block font-semibold text-[#463735]">
                  Catatan Treatment &amp; Produk/Bahan Terpakai (BOM 1x Otomatis)
                </label>
                <textarea
                  id="tx-notes"
                  rows={3}
                  value={treatmentNotes}
                  onChange={(e) => setTreatmentNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E8DFD7] p-2.5 text-xs"
                />
              </div>

              <div>
                <label htmlFor="tx-aftercare" className="block font-semibold text-[#463735]">
                  Ringkasan Aftercare (Dibagikan ke Portal Customer)
                </label>
                <textarea
                  id="tx-aftercare"
                  rows={2}
                  value={aftercareSummary}
                  onChange={(e) => setAftercareSummary(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E8DFD7] p-2.5 text-xs"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  activeBooking &&
                  updateTreatmentAndConsent(activeBooking.id, { treatmentNotes, aftercareSummary })
                }
                className="min-h-[38px] rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-4 text-xs font-semibold text-[#463735] hover:bg-[#EFE6DC]"
              >
                Simpan Catatan &amp; Bagikan Aftercare
              </button>
            </div>
          </div>

          {/* Before & After Separated Consent Card (Matches Screen 08 Bottom Right) */}
          {activeBooking?.beforeAfter && (
            <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
              <h2 className="text-sm font-bold text-[#463735]">
                Dokumentasi Foto Before &amp; After (Consent Terpisah)
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {[activeBooking.beforeAfter.beforeLabel, activeBooking.beforeAfter.afterLabel].map((lbl) => (
                  <div
                    key={lbl}
                    className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D8CAC0] bg-[#FAF7F4] p-5 text-center"
                  >
                    <Camera className="h-6 w-6 text-[#9E8E8B]" />
                    <p className="mt-2 text-xs font-semibold text-[#463735]">{lbl}</p>
                    <p className="text-[10.5px] text-[#7C6B68]">Staf: {activeBooking.beforeAfter?.staffName}</p>
                  </div>
                ))}
              </div>

              <div className="mt-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-[#C9E6D6] bg-[#ECF6F0] px-3 py-2.5 font-semibold text-[#2B6F4E]">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    Persetujuan Dokumentasi Internal Pelanggan
                  </span>
                  <span>{activeBooking.beforeAfter.internalConsent ? 'AKTIF' : 'NONAKTIF'}</span>
                </div>
                <div
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 font-semibold ${
                    activeBooking.beforeAfter.marketingConsent
                      ? 'border-[#C9E6D6] bg-[#ECF6F0] text-[#2B6F4E]'
                      : 'border-[#F1D9B3] bg-[#FDF5E8] text-[#8D5817]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    Persetujuan Publikasi Marketing / Galeri
                  </span>
                  <span>
                    {activeBooking.beforeAfter.marketingConsent
                      ? 'DISETUJUI'
                      : 'TIDAK DISETUJUI — DILARANG PUBLIKASI'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      <InvoiceModal
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        booking={activeBooking ?? null}
        invoice={activeBooking ? buildInvoiceForBooking(activeBooking.id) : null}
      />
    </>
  );
}
