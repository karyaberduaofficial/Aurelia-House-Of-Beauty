import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Bell,
  CalendarPlus,
  CheckCircle2,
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
  UserCog,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { useAuth } from '../../store/AuthContext';
import type { LoyaltyRewardItem } from '../../types/domain';
import { formatIdr } from '../../utils/format';
import { buildGoogleCalendarTemplateUrl, downloadBookingIcs } from '../../utils/googleCalendarLink';
import { downloadBookingPassPdf } from '../../utils/pdfReport';
import { buildBookingQrPayload } from '../../utils/qrBooking';
import { QrCodeSvg } from '../../components/ui/QrCodeSvg';
import { bookingStatusTone, StatusBadge } from '../../components/ui/StatusBadge';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { InvoiceModal } from '../../components/ui/InvoiceModal';

const REVIEW_TAGS = ['Pelayanan Ramah', 'Ruangan Nyaman', 'Tepat Waktu', 'Harga Transparan'];

export function CustomerPortalPage() {
  const { user } = useAuth();
  const {
    bookings,
    services,
    staff,
    settings,
    loyalty,
    membershipConfig,
    rewards,
    pointLedger,
    redeemedVouchers,
    redeemReward,
    vouchers,
    buildInvoiceForBooking,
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
  const [invoiceBookingId, setInvoiceBookingId] = useState<string | null>(null);
  const [aftercareModal, setAftercareModal] = useState<string | null>(null);
  const [confirmReward, setConfirmReward] = useState<LoyaltyRewardItem | null>(null);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [animateFreshCheckIn, setAnimateFreshCheckIn] = useState(false);

  // Deduplicate welcome animation/notification per confirmed check-in event (never repeats on refresh/re-sync)
  const isConfirmedCheckIn = Boolean(
    activeBooking && activeBooking.status === 'Checked-in' && activeBooking.checkedInAt
  );
  useEffect(() => {
    if (!isConfirmedCheckIn || !activeBooking) {
      setAnimateFreshCheckIn(false);
      return;
    }
    const seenKey = `aurelia_checkin_welcomed_${activeBooking.bookingCode}_${activeBooking.checkedInAt}`;
    try {
      if (!sessionStorage.getItem(seenKey)) {
        sessionStorage.setItem(seenKey, '1');
        setAnimateFreshCheckIn(true);
      } else {
        setAnimateFreshCheckIn(false);
      }
    } catch {
      setAnimateFreshCheckIn(true);
    }
  }, [isConfirmedCheckIn, activeBooking?.bookingCode, activeBooking?.checkedInAt]);

  // Compute exact 3-Tier Membership Progress (Bronze -> Silver -> Gold)
  const orderedTiers = [...membershipConfig.tiers].sort((a, b) => a.minSpendIdr - b.minSpendIdr);
  const currentTierIdx = orderedTiers.findIndex((t) => t.key === loyalty.tier);
  const currentTierRule = orderedTiers[currentTierIdx] ?? orderedTiers[0];
  const nextTierRule = currentTierIdx >= 0 && currentTierIdx < orderedTiers.length - 1 ? orderedTiers[currentTierIdx + 1] : null;
  const remainingSpend = nextTierRule ? Math.max(0, nextTierRule.minSpendIdr - loyalty.totalSpendIdr) : 0;
  const tierProgressPct = nextTierRule
    ? Math.min(
        100,
        Math.round(
          ((loyalty.totalSpendIdr - currentTierRule.minSpendIdr) /
            Math.max(1, nextTierRule.minSpendIdr - currentTierRule.minSpendIdr)) *
            100
        )
      )
    : 100;

  const evalLabel =
    membershipConfig.evaluationPeriod === 'permanent'
      ? 'Berlaku permanen'
      : membershipConfig.evaluationPeriod === 'semi_annual_6m'
        ? 'Evaluasi setiap 6 bulan'
        : 'Evaluasi tahunan (12 bulan)';

  const copyCode = async (code: string, label: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore clipboard fallback
    }
    notify('success', `${label} ${code} berhasil disalin!`);
  };

  const getServiceNames = (ids: string[]) =>
    ids.map((id) => services.find((s) => s.id === id)?.name ?? id).join(' + ');

  const assignedStaffProfile = activeBooking?.assignedStaffId
    ? staff.find((s) => s.id === activeBooking.assignedStaffId)
    : undefined;

  const checkinQrUrl = activeBooking ? buildBookingQrPayload(activeBooking) : '';

  const selectedInvoiceBooking = invoiceBookingId
    ? bookings.find((b) => b.id === invoiceBookingId) ?? null
    : null;
  const selectedInvoice = invoiceBookingId ? buildInvoiceForBooking(invoiceBookingId) : null;

  const handleConfirmRedeem = async () => {
    if (!confirmReward) return;
    setRedeemError(null);
    const res = await redeemReward(confirmReward.id);
    if (!res.ok) {
      setRedeemError(res.error ?? 'Penukaran reward gagal.');
      return;
    }
    setConfirmReward(null);
  };

  const tierCardStyle =
    loyalty.tier === 'Gold'
      ? 'from-[#6C5230] to-[#3B2E2C]'
      : loyalty.tier === 'Silver'
        ? 'from-[#5A5458] to-[#3B3336]'
        : 'from-[#6B4A3E] to-[#3E2C28]';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-[#463735] sm:text-4xl">
            Portal Pelanggan — {user?.name ?? loyalty.customerName}
          </h1>
          <p className="mt-0.5 text-xs text-[#7C6B68]">
            QR Check-in, Invoice &amp; Bukti Pemesanan, Google Calendar, Membership {loyalty.tier}, dan Katalog Reward Point
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/portal/profil"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D8CAC0] bg-white px-3.5 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
          >
            <UserCog className="h-3.5 w-3.5 text-[#B97883]" />
            Kelola Profil &amp; Akun
          </Link>
          <StatusBadge tone="green">Member {loyalty.tier} · {loyalty.memberId}</StatusBadge>
        </div>
      </div>

      {/* 3-Column Portal Grid */}
      <div className="mt-7 grid items-start gap-6 lg:grid-cols-3">
        {/* COLUMN 1: Active Booking, Scannable QR Check-in, Invoice & Google Calendar */}
        <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl font-semibold text-[#463735]">Detail Booking</h2>
            {activeBooking && (
              <StatusBadge tone={bookingStatusTone(activeBooking.status)}>
                {activeBooking.status}
              </StatusBadge>
            )}
          </div>

          {activeBooking ? (
            <div className="mt-4 flex flex-col items-center rounded-2xl border border-[#EFE6DC] bg-[#FAF7F4] p-5 text-center">
              {/* Automatic Real-Time Personalized Check-in Welcome Banner (ONLY after confirmed check-in, zero repeat spam on refresh) */}
              {isConfirmedCheckIn && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`${animateFreshCheckIn ? 'animate-success-pop' : ''} mb-4 w-full rounded-2xl border border-[#E8C9CE] bg-gradient-to-br from-[#FBF5F6] via-white to-[#ECF6F0]/70 p-4.5 text-center shadow-xs`}
                >
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#2F7D57] text-white shadow-xs">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <p className="mt-2 text-[11px] font-bold tracking-[0.14em] text-[#2F7D57] uppercase">
                    ✓ Check-in Berhasil Dikonfirmasi
                  </p>
                  <p className="font-editorial mt-1.5 text-xl leading-snug font-semibold text-[#463735]">
                    Selamat datang di Aurelia House of Beauty, {activeBooking.customerName}! Your beauty moment
                    starts here. Enjoy your day!
                  </p>
                  <p className="mt-2.5 text-[11px] text-[#6B5A57]">
                    Treatment Anda: <strong>{getServiceNames(activeBooking.serviceIds)}</strong> ({activeBooking.totalDurationMinutes} mnt) · {activeBooking.roomName}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[#7C6B68]">
                    Tercatat pada {activeBooking.checkedInAt}
                    {activeBooking.checkedInBy ? ` · Diverifikasi oleh ${activeBooking.checkedInBy}` : ''}
                  </p>
                </div>
              )}

              <QrCodeSvg
                value={checkinQrUrl}
                size={168}
                label={`QR Code Check-in Booking ${activeBooking.bookingCode}`}
              />
              <p className="mt-3 tabular-nums text-base font-bold tracking-wide text-[#463735]">
                {activeBooking.bookingCode}
              </p>
              <p className="mt-0.5 text-[11px] text-[#7C6B68]">
                {activeBooking.status === 'Checked-in'
                  ? 'Status Check-in: Sudah Check-in (QR sekali pakai telah digunakan)'
                  : 'QR Code unik aktif — tunjukkan ke Admin saat tiba di resepsionis'}
              </p>
              <Link
                to={`/checkin/${activeBooking.bookingCode}${activeBooking.qrToken ? `?t=${encodeURIComponent(activeBooking.qrToken)}` : ''}`}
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

              {/* Invoice, Booking Pass PDF & Reschedule Actions */}
              <div className="mt-4 grid w-full grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInvoiceBookingId(activeBooking.id)}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#B97883] px-3 text-xs font-semibold text-white hover:bg-[#A46570]"
                >
                  <Receipt className="h-3.5 w-3.5" />
                  Invoice Resmi
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadBookingPassPdf(
                      activeBooking,
                      getServiceNames(activeBooking.serviceIds),
                      settings.brandName,
                      settings.address,
                      checkinQrUrl
                    )
                  }
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#D8CAC0] bg-white px-3 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
                >
                  <Download className="h-3.5 w-3.5 text-[#B97883]" />
                  Bukti + QR
                </button>
              </div>

              {/* Google Calendar Integration (Customer Personal Calendar + .ics) */}
              <div className="mt-2.5 grid w-full grid-cols-2 gap-2">
                <a
                  href={buildGoogleCalendarTemplateUrl(
                    activeBooking,
                    getServiceNames(activeBooking.serviceIds),
                    settings.address
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-2.5 text-[11px] font-semibold text-[#463735] hover:bg-[#F7ECEE]"
                >
                  <CalendarPlus className="h-3.5 w-3.5 text-[#B97883]" />
                  Google Calendar
                </a>
                <button
                  type="button"
                  onClick={() =>
                    downloadBookingIcs(
                      activeBooking,
                      getServiceNames(activeBooking.serviceIds),
                      settings.address
                    )
                  }
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-2.5 text-[11px] font-semibold text-[#463735] hover:bg-[#FAF7F4]"
                >
                  Unduh .ICS
                </button>
              </div>

              <button
                type="button"
                onClick={() => updateBookingStatus(activeBooking.id, 'Rescheduled', 'Permintaan reschedule pelanggan')}
                className="mt-2.5 min-h-[38px] w-full rounded-xl border border-[#E8DFD7] bg-white text-xs font-semibold text-[#6B5A57] hover:bg-[#FAF7F4]"
              >
                Ajukan Reschedule Jadwal
              </button>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-[#EFE6DC] bg-[#FAF7F4] p-6 text-center text-xs text-[#7C6B68]">
              Belum ada booking aktif. <Link to="/booking" className="font-semibold text-[#B97883] underline">Buat Booking Sekarang</Link>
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

        {/* COLUMN 2: 3-Tier Membership (Bronze / Silver / Gold), Reward Redemption Catalog & Vouchers */}
        <section className="space-y-4">
          {/* 3-Tier Membership Card */}
          <div className={`rounded-2xl bg-gradient-to-br ${tierCardStyle} p-5 text-white shadow-sm`}>
            <div className="flex items-center justify-between text-[11px] tracking-wider text-[#E6CFA8] uppercase">
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-4 w-4" />
                {currentTierRule.displayName} MEMBER · {loyalty.memberId}
              </span>
              <Sparkles className="h-4 w-4" />
            </div>
            <p className="font-editorial mt-2 tabular-nums text-4xl font-semibold text-[#F4E3C5]">
              {loyalty.points.toLocaleString('id-ID')}{' '}
              <span className="font-sans text-sm font-normal">Point</span>
            </p>
            <p className="mt-1 text-[11px] text-[#E8DFD7]">
              Akumulasi Transaksi: <strong>{formatIdr(loyalty.totalSpendIdr)}</strong> · {evalLabel}
            </p>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#C9AE83] transition-all" style={{ width: `${tierProgressPct}%` }} />
            </div>
            <p className="mt-2 text-[11px] text-[#E8DFD7]">
              {nextTierRule
                ? `Tambah ${formatIdr(remainingSpend)} lagi untuk naik ke tingkat ${nextTierRule.displayName} (Bonus +${nextTierRule.bonusPointPercent}% point)`
                : `Anda berada di tingkat tertinggi ${currentTierRule.displayName} (Bonus +${currentTierRule.bonusPointPercent}% point)`}
            </p>
            <ul className="mt-3 space-y-1 border-t border-white/15 pt-2.5 text-[11px] text-[#F4E3C5]">
              {currentTierRule.benefits.map((b) => (
                <li key={b} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-[#E6CFA8]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive Loyalty Reward Redemption Catalog */}
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-xs font-bold text-[#463735]">
                <Gift className="h-4 w-4 text-[#B97883]" /> Katalog Tukar Loyalty Point
              </h2>
              <span className="tabular-nums text-[11px] font-bold text-[#B97883]">
                Saldo: {loyalty.points} pt
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#7C6B68]">
              Pilih reward untuk menerbitkan kode voucher unik yang langsung dapat dipakai saat booking.
            </p>

            <div className="mt-3 space-y-2">
              {rewards
                .filter((r) => r.active)
                .map((rwd) => {
                  const enough = loyalty.points >= rwd.pointsRequired;
                  return (
                    <div
                      key={rwd.id}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#463735]">{rwd.title}</p>
                        <p className="text-[10.5px] text-[#7C6B68]">
                          {rwd.pointsRequired} point · Berlaku {rwd.validityDays} hari
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!enough}
                        onClick={() => {
                          setRedeemError(null);
                          setConfirmReward(rwd);
                        }}
                        className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                          enough
                            ? 'bg-[#B97883] text-white hover:bg-[#A46570]'
                            : 'cursor-not-allowed border border-[#E8DFD7] bg-white text-[#A99C98]'
                        }`}
                      >
                        {enough ? 'Tukarkan' : 'Kurang'}
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Active Vouchers (Including Newly Redeemed Reward Vouchers!) */}
          <div className="space-y-2.5 rounded-2xl border border-[#E8DFD7] bg-white p-4">
            <h2 className="flex items-center gap-1.5 text-xs font-bold text-[#463735]">
              <Ticket className="h-4 w-4 text-[#B97883]" /> Voucher Aktif Anda ({vouchers.length})
            </h2>
            {vouchers.map((v) => (
              <div key={v.code} className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#463735]">{v.title}</strong>
                  <button
                    type="button"
                    onClick={() => copyCode(v.code, 'Kode voucher')}
                    className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#B97883] hover:bg-[#F7ECEE]"
                  >
                    {v.code} <Copy className="h-2.5 w-2.5" />
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#7C6B68]">
                  Min. {formatIdr(v.minTransaction)} · Berlaku s/d {v.validUntil}
                </p>
              </div>
            ))}
          </div>

          {/* Point History Ledger */}
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-4 text-xs">
            <h2 className="font-bold text-[#463735]">
              Riwayat Perolehan &amp; Penukaran Point ({redeemedVouchers.length} ditukar)
            </h2>
            <div className="mt-2.5 max-h-48 space-y-1.5 overflow-y-auto">
              {pointLedger.slice(0, 8).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#F0E9E2] bg-[#FAF7F4] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#463735]">{entry.description}</p>
                    <p className="text-[10.5px] text-[#7C6B68]">
                      {entry.referenceCode} · {entry.createdAt}
                    </p>
                  </div>
                  <strong
                    className={`shrink-0 tabular-nums ${
                      entry.pointsDelta >= 0 ? 'text-[#2F7D57]' : 'text-[#A83A4A]'
                    }`}
                  >
                    {entry.pointsDelta >= 0 ? `+${entry.pointsDelta}` : entry.pointsDelta} pt
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* COLUMN 3: Booking/Invoice History, Aftercare, Review & Separated Photo Consent */}
        <section className="space-y-4">
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <h2 className="font-editorial text-2xl font-semibold text-[#463735]">
              Riwayat Booking, Invoice &amp; Aftercare
            </h2>
            <div className="mt-3 space-y-2.5">
              {myBookings.map((bk) => (
                <div key={bk.id} className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#463735]">{getServiceNames(bk.serviceIds)}</span>
                    <StatusBadge tone={bookingStatusTone(bk.status)}>{bk.status}</StatusBadge>
                  </div>
                  <p className="mt-1 text-[11px] text-[#7C6B68]">
                    {bk.date} · {bk.bookingCode} · {formatIdr(bk.totalAmount)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setInvoiceBookingId(bk.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E8DFD7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#463735] hover:bg-[#F7ECEE]"
                    >
                      <Receipt className="h-3 w-3 text-[#B97883]" />
                      Lihat Invoice
                    </button>
                    {bk.aftercareSummary && (
                      <button
                        type="button"
                        onClick={() => setAftercareModal(bk.aftercareSummary ?? null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E8DFD7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#463735] hover:bg-[#F8F4EF]"
                      >
                        <FileText className="h-3 w-3 text-[#B97883]" />
                        Aftercare
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Review Form (Completed Bookings Only) */}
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

          {/* Separated Before-After Photo Consent */}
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
              <p className="mt-3 flex items-center gap-1.5 border-t border-[#F0E9E2] pt-3 text-[11px] text-[#7C6B68]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2F7D57]" />
                Catatan kecantikan &amp; wellness bersifat non-medis.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Official Invoice & Booking Pass Modal */}
      <InvoiceModal
        open={Boolean(invoiceBookingId)}
        onClose={() => setInvoiceBookingId(null)}
        booking={selectedInvoiceBooking}
        invoice={selectedInvoice}
      />

      {/* Reward Redemption Confirmation Modal */}
      <ModalDialog
        open={Boolean(confirmReward)}
        onClose={() => setConfirmReward(null)}
        title="Konfirmasi Penukaran Loyalty Point"
        subtitle="Pastikan pilihan reward Anda sebelum saldo point dikurangi"
        maxWidthClass="max-w-md"
      >
        {confirmReward && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3.5">
              <p className="text-sm font-bold text-[#463735]">{confirmReward.title}</p>
              <p className="mt-1 text-[#6B5A57]">{confirmReward.description}</p>
              <p className="mt-2 font-semibold text-[#B97883]">
                Kebutuhan Point: {confirmReward.pointsRequired} pt · Masa berlaku {confirmReward.validityDays} hari
              </p>
            </div>
            <div className="flex justify-between text-[#6B5A57]">
              <span>Saldo Saat Ini</span>
              <strong className="tabular-nums">{loyalty.points} pt</strong>
            </div>
            <div className="flex justify-between text-[#463735]">
              <span>Sisa Saldo Setelah Penukaran</span>
              <strong className="tabular-nums text-[#2F7D57]">
                {Math.max(0, loyalty.points - confirmReward.pointsRequired)} pt
              </strong>
            </div>
            {redeemError && (
              <p role="alert" className="rounded-lg bg-[#FBEFEF] px-3 py-2 text-[#A83A4A]">
                {redeemError}
              </p>
            )}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmReward(null)}
                className="min-h-[42px] flex-1 rounded-xl border border-[#E8DFD7] bg-white font-semibold text-[#463735]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmRedeem}
                className="min-h-[42px] flex-1 rounded-xl bg-[#B97883] font-semibold text-white hover:bg-[#A46570]"
              >
                Konfirmasi &amp; Terbitkan Voucher
              </button>
            </div>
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
