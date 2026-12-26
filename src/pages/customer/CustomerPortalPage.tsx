import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Gift,
  Lock,
  Receipt,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { useAuth } from '../../store/AuthContext';
import { formatIdr } from '../../utils/format';
import { downloadBookingReceiptPdf } from '../../utils/pdfReport';
import { QrCodeSvg } from '../../components/ui/QrCodeSvg';
import { bookingStatusTone, StatusBadge } from '../../components/ui/StatusBadge';
import { ModalDialog } from '../../components/ui/ModalDialog';

const REVIEW_TAGS = ['Pelayanan Ramah', 'Ruangan Nyaman', 'Tepat Waktu', 'Harga Transparan'];

export function CustomerPortalPage() {
  const { user } = useAuth();
  const {
    bookings,
    services,
    staff,
    settings,
    loyalty,
    vouchers,
    pushEnabled,
    enablePushNotifications,
    updateTreatmentAndConsent,
    submitReview,
    updateBookingStatus,
    notify,
  } = useBeautyFlow();

  const customerId = user?.customerId ?? 'cus-rina';
  const myBookings = bookings.filter((b) => b.customerId === customerId);
  const activeBooking =
    myBookings.find((b) => !['Completed', 'Cancelled'].includes(b.status)) ?? myBookings[0];
  const reviewableBooking = myBookings.find((b) => b.status === 'Completed' && !b.reviewed);

  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Pelayanan Ramah', 'Ruangan Nyaman']);
  const [reviewComment, setReviewComment] = useState('');
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [aftercareModal, setAftercareModal] = useState<string | null>(null);

  const progressPct = Math.min(100, Math.round((loyalty.points / loyalty.nextTierPoints) * 100));

  const copyReferral = async () => {
    try {
      await navigator.clipboard.writeText(loyalty.referralCode);
    } catch {
      // Fallback ignored
    }
    notify('success', `Kode referral ${loyalty.referralCode} disalin! Bagikan ke teman (anti self-referral aktif).`);
  };

  const getServiceNames = (ids: string[]) =>
    ids.map((id) => services.find((s) => s.id === id)?.name ?? id).join(' + ');

  const assignedStaffProfile = activeBooking?.assignedStaffId
    ? staff.find((s) => s.id === activeBooking.assignedStaffId)
    : undefined;

  const checkinQrUrl = activeBooking
    ? `${typeof window !== 'undefined' ? window.location.origin : 'https://aurelia-house-of-beauty.vercel.app'}/checkin/${activeBooking.bookingCode}`
    : '';

  const handleDownloadReceipt = () => {
    if (!activeBooking) return;
    const rows = activeBooking.serviceIds.map((id) => {
      const svc = services.find((s) => s.id === id);
      return {
        name: svc?.name ?? id,
        duration: svc?.durationMinutes ?? 60,
        price: svc?.price ?? 0,
      };
    });
    downloadBookingReceiptPdf(activeBooking, rows, settings.brandName, settings.address);
    notify('success', `Bukti transaksi ${activeBooking.bookingCode} (PDF) berhasil diunduh.`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-[#463735] sm:text-4xl">
            Portal Pelanggan — {user?.name ?? loyalty.customerName}
          </h1>
          <p className="mt-0.5 text-xs text-[#7C6B68]">
            QR Check-in, Loyalty &amp; Voucher, Riwayat Aftercare, dan Kontrol Privasi Foto Terpisah
          </p>
        </div>

        <StatusBadge tone="green">Sesi Pelanggan Terverifikasi</StatusBadge>
      </div>

      {/* 3-Column Portal Grid */}
      <div className="mt-7 grid items-start gap-6 lg:grid-cols-3">
        {/* COLUMN 1: Active Booking, Scannable QR Check-in & Contextual Push */}
        <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl font-semibold text-[#463735]">Detail Booking</h2>
            {activeBooking && (
              <StatusBadge tone={bookingStatusTone(activeBooking.status)}>
                {activeBooking.status}
              </StatusBadge>
            )}
          </div>

          {activeBooking && (
            <div className="mt-4 flex flex-col items-center rounded-2xl border border-[#EFE6DC] bg-[#FAF7F4] p-5 text-center">
              <QrCodeSvg
                value={checkinQrUrl}
                size={172}
                label={`QR Code Check-in Booking ${activeBooking.bookingCode}`}
              />
              <p className="mt-3 tabular-nums text-base font-bold tracking-wide text-[#463735]">
                {activeBooking.bookingCode}
              </p>
              <p className="mt-0.5 text-[11px] text-[#7C6B68]">
                Pindai dengan kamera smartphone untuk verifikasi Check-in
              </p>
              <Link
                to={`/checkin/${activeBooking.bookingCode}`}
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#B97883] hover:underline"
              >
                Buka Halaman Verifikasi QR <ExternalLink className="h-3 w-3" />
              </Link>

              <p className="mt-3 text-xs text-[#6B5A57]">
                {activeBooking.date} · {activeBooking.startTime} WIB
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#463735]">
                {getServiceNames(activeBooking.serviceIds)}
              </p>

              {/* Assigned Staff revealed AFTER confirmation */}
              <div className="mt-4 flex w-full items-center gap-3 rounded-xl border border-[#E8DFD7] bg-white p-3 text-left">
                <img
                  src={assignedStaffProfile?.image ?? '/images/staff-zahra.webp'}
                  alt={activeBooking.assignedStaffName ?? 'Penugasan Internal'}
                  className="h-11 w-11 shrink-0 rounded-full object-cover object-top"
                />
                <div>
                  <p className="text-[10.5px] text-[#7C6B68]">Staf Ditugaskan (Penugasan Internal):</p>
                  <p className="text-xs font-bold text-[#463735]">
                    {activeBooking.assignedStaffName ?? 'Menunggu Penugasan Admin'}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid w-full grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateBookingStatus(activeBooking.id, 'Rescheduled', 'Permintaan reschedule pelanggan')}
                  className="min-h-[40px] rounded-xl border border-[#D8CAC0] bg-white px-3 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
                >
                  Reschedule
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptOpen(true)}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#D8CAC0] bg-white px-3 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
                >
                  <Receipt className="h-3.5 w-3.5" />
                  Bukti Bayar
                </button>
              </div>
            </div>
          )}

          {/* Contextual Push Notification Opt-in */}
          <div className="mt-4 rounded-2xl border border-[#E8C9CE] bg-[#F7ECEE] p-4">
            <div className="flex items-start gap-2.5">
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#9A5562]" />
              <div>
                <p className="text-xs font-bold text-[#463735]">
                  Aktifkan Pengingat Jadwal (H-1 &amp; H-2 Jam)
                </p>
                <p className="mt-0.5 text-[11px] text-[#6B5A57]">
                  Notifikasi push kontekstual tanpa menyertakan data pribadi sensitif.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={enablePushNotifications}
              className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center rounded-xl bg-[#B97883] text-xs font-semibold text-white hover:bg-[#A46570]"
            >
              {pushEnabled ? '✓ Pengingat Jadwal Aktif' : 'Aktifkan Notifikasi'}
            </button>
          </div>
        </section>

        {/* COLUMN 2: Loyalty, Vouchers, Gift Card, Referral & Review */}
        <section className="space-y-4">
          {/* Gold Member Card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#5A4843] to-[#3B2E2C] p-5 text-white shadow-sm">
            <div className="flex items-center justify-between text-[11px] tracking-wider text-[#E6CFA8] uppercase">
              <span>{loyalty.tier} MEMBER · {user?.name ?? loyalty.customerName}</span>
              <Sparkles className="h-4 w-4" />
            </div>
            <p className="font-editorial mt-2 tabular-nums text-4xl font-semibold text-[#F4E3C5]">
              {loyalty.points.toLocaleString('id-ID')} <span className="font-sans text-sm font-normal">Poin</span>
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#C9AE83]" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="mt-2 text-[11px] text-[#E8DFD7]">
              {Math.max(0, loyalty.nextTierPoints - loyalty.points)} poin lagi menuju Platinum · Poin anti duplikat
            </p>
          </div>

          {/* Vouchers & Gift Card */}
          <div className="space-y-3 rounded-2xl border border-[#E8DFD7] bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-xs font-bold text-[#463735]">
                <Ticket className="h-4 w-4 text-[#B97883]" /> Voucher Saya ({vouchers.length})
              </h2>
            </div>
            {vouchers.map((v) => (
              <div key={v.code} className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-[#463735]">{v.title}</strong>
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#B97883]">
                    {v.code}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#7C6B68]">
                  Min. {formatIdr(v.minTransaction)} · Berlaku s/d {v.validUntil}
                </p>
              </div>
            ))}

            <div className="rounded-xl border border-[#E9D9BD] bg-[#FBF5EA] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-[#463735]">
                  <Gift className="h-4 w-4 text-[#C9AE83]" /> Gift Card Digital
                </span>
                <span className="tabular-nums font-bold text-[#463735]">
                  {formatIdr(loyalty.giftCardBalance)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#7A5422]">
                Kode: <strong className="font-mono">{loyalty.giftCardCode}</strong> · Berlaku s/d {loyalty.giftCardExpiry}
              </p>
            </div>
          </div>

          {/* Referral */}
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-4">
            <h2 className="text-xs font-bold text-[#463735]">Ajak Teman &amp; Dapatkan Poin</h2>
            <p className="mt-0.5 text-[11px] text-[#7C6B68]">
              {loyalty.referralsCount} teman bergabung · Proteksi anti self-referral aktif
            </p>
            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                readOnly
                value={loyalty.referralCode}
                aria-label="Kode referral Anda"
                className="min-h-[40px] flex-1 rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-3 font-mono text-xs font-bold text-[#463735]"
              />
              <button
                type="button"
                onClick={copyReferral}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#B97883] px-4 text-xs font-semibold text-white hover:bg-[#A46570]"
              >
                <Copy className="h-3.5 w-3.5" /> Salin
              </button>
            </div>
          </div>

          {/* Review Form (ONLY for Completed bookings) */}
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-4">
            <h2 className="text-xs font-bold text-[#463735]">Ulasan Treatment Selesai</h2>
            {reviewableBooking ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitReview(reviewableBooking.id, rating, selectedTags, reviewComment || 'Pengalaman sangat memuaskan.');
                  setReviewComment('');
                }}
                className="mt-2.5 space-y-2.5 text-xs"
              >
                <p className="text-[11px] text-[#7C6B68]">
                  {getServiceNames(reviewableBooking.serviceIds)} ({reviewableBooking.date})
                </p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Beri ${star} bintang`}
                      className="p-0.5 text-[#C9AE83]"
                    >
                      <Star className={`h-5 w-5 ${star <= rating ? 'fill-current' : ''}`} />
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {REVIEW_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setSelectedTags((prev) =>
                            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                          )
                        }
                        className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium ${
                          active ? 'bg-[#F7ECEE] text-[#9A5562]' : 'bg-[#F8F4EF] text-[#7C6B68]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  rows={2}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Bagikan pengalaman Anda (opsional)..."
                  className="w-full rounded-xl border border-[#E8DFD7] p-2.5 text-xs"
                />
                <button
                  type="submit"
                  className="min-h-[40px] w-full rounded-xl bg-[#B97883] text-xs font-semibold text-white hover:bg-[#A46570]"
                >
                  Kirim Ulasan
                </button>
              </form>
            ) : (
              <p className="mt-2 text-[11px] text-[#7C6B68]">
                Semua treatment selesai telah Anda ulas. Ulasan hanya terbuka untuk booking berstatus Completed.
              </p>
            )}
          </div>
        </section>

        {/* COLUMN 3: Beauty Profile, Aftercare History & Separated Photo Consent */}
        <section className="space-y-4">
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <h2 className="font-editorial text-2xl font-semibold text-[#463735]">
              Riwayat &amp; Aftercare
            </h2>
            <div className="mt-3 space-y-2.5">
              {myBookings.map((bk) => (
                <div key={bk.id} className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#463735]">{getServiceNames(bk.serviceIds)}</span>
                    <StatusBadge tone={bookingStatusTone(bk.status)}>{bk.status}</StatusBadge>
                  </div>
                  <p className="mt-1 text-[11px] text-[#7C6B68]">
                    {bk.date} · {bk.bookingCode}
                  </p>
                  {bk.aftercareSummary && (
                    <button
                      type="button"
                      onClick={() => setAftercareModal(bk.aftercareSummary ?? null)}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#E8DFD7] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#463735] hover:bg-[#F8F4EF]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#B97883]" />
                      Baca Instruksi Aftercare
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Separated Before-After Internal vs Marketing Consent */}
          {activeBooking?.beforeAfter && (
            <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
              <h2 className="font-editorial text-2xl font-semibold text-[#463735]">
                Dokumentasi &amp; Privasi (Persetujuan Terpisah)
              </h2>
              <p className="mt-1 text-[11px] text-[#7C6B68]">
                Foto publik tidak pernah ditampilkan bila Anda hanya menyetujui dokumentasi internal.
              </p>

              <div className="mt-4 space-y-3">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#463735]">Dokumentasi Internal Salon</p>
                    <p className="text-[11px] text-[#7C6B68]">Hanya untuk catatan perawatan staf bertugas</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={activeBooking.beforeAfter.internalConsent}
                    onChange={(e) =>
                      updateTreatmentAndConsent(activeBooking.id, { internalConsent: e.target.checked })
                    }
                    className="h-5 w-5 accent-[#B97883]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3 text-xs">
                  <div>
                    <p className="flex items-center gap-1 font-semibold text-[#463735]">
                      <Lock className="h-3.5 w-3.5 text-[#A66B24]" />
                      Publikasi Marketing / Galeri
                    </p>
                    <p className="text-[11px] text-[#7C6B68]">
                      {activeBooking.beforeAfter.marketingConsent
                        ? 'Diizinkan untuk portofolio publik'
                        : 'Nonaktif — dilarang dipublikasikan'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={activeBooking.beforeAfter.marketingConsent}
                    onChange={(e) =>
                      updateTreatmentAndConsent(activeBooking.id, { marketingConsent: e.target.checked })
                    }
                    className="h-5 w-5 accent-[#B97883]"
                  />
                </label>
              </div>

              <div className="mt-4 space-y-1.5 border-t border-[#F0E9E2] pt-3 text-[11px] text-[#7C6B68]">
                <p className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#2F7D57]" />
                  Catatan profil kecantikan &amp; wellness bersifat non-medis (bukan rekam medis).
                </p>
                <button
                  type="button"
                  onClick={() =>
                    notify('info', 'Permintaan akses/koreksi/penghapusan data pribadi (UU PDP) dicatat untuk verifikasi Admin.')
                  }
                  className="font-semibold text-[#B97883] hover:underline"
                >
                  Kelola / Minta Penghapusan Data Pribadi
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Digital Receipt Modal */}
      <ModalDialog
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        title="Bukti Transaksi Digital"
        subtitle={activeBooking ? `Kode Booking ${activeBooking.bookingCode}` : undefined}
        maxWidthClass="max-w-md"
      >
        {activeBooking && (
          <div className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#7C6B68]">Pelanggan</span>
              <strong>{activeBooking.customerName}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7C6B68]">Layanan</span>
              <strong className="text-right">{getServiceNames(activeBooking.serviceIds)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7C6B68]">Metode</span>
              <strong>{activeBooking.paymentMethod}</strong>
            </div>
            <div className="flex justify-between border-t border-[#EFE6DC] pt-2">
              <span className="text-[#7C6B68]">Total Tagihan</span>
              <strong className="tabular-nums">{formatIdr(activeBooking.totalAmount)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7C6B68]">Deposit Terbayar</span>
              <strong className="tabular-nums text-[#2F7D57]">{formatIdr(activeBooking.depositPaid)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7C6B68]">Status Pembayaran</span>
              <StatusBadge tone="green">{activeBooking.paymentStatus}</StatusBadge>
            </div>

            <button
              type="button"
              onClick={handleDownloadReceipt}
              className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#B97883] text-xs font-semibold text-white hover:bg-[#A46570]"
            >
              <Download className="h-4 w-4" />
              Unduh Bukti Transaksi (PDF)
            </button>
          </div>
        )}
      </ModalDialog>

      {/* Aftercare Modal */}
      <ModalDialog
        open={Boolean(aftercareModal)}
        onClose={() => setAftercareModal(null)}
        title="Ringkasan Instruksi Aftercare"
        subtitle="Disetujui untuk dibagikan oleh staf bertugas"
        maxWidthClass="max-w-md"
      >
        <p className="text-sm leading-relaxed text-[#463735]">{aftercareModal}</p>
        <p className="mt-4 rounded-xl bg-[#FDF5E8] p-3 text-xs text-[#7A5422]">
          Catatan: Instruksi ini merupakan panduan perawatan kosmetik/relaksasi non-medis. Bila timbul reaksi tidak
          biasa, hubungi tenaga kesehatan terkait.
        </p>
      </ModalDialog>
    </div>
  );
}
