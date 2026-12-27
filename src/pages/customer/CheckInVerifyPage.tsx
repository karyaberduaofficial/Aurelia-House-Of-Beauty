import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Calendar, CalendarPlus, CheckCircle2, Clock, Download, MapPin, RotateCcw, ShieldCheck, User } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { useAuth } from '../../store/AuthContext';
import { formatIdr } from '../../utils/format';
import { buildGoogleCalendarTemplateUrl } from '../../utils/googleCalendarLink';
import { downloadBookingPassPdf } from '../../utils/pdfReport';
import { buildBookingQrPayload } from '../../utils/qrBooking';
import { bookingStatusTone, StatusBadge } from '../../components/ui/StatusBadge';
import { QrCodeSvg } from '../../components/ui/QrCodeSvg';

export function CheckInVerifyPage() {
  const { bookingCode } = useParams<{ bookingCode: string }>();
  const [searchParams] = useSearchParams();
  const qrTokenParam = searchParams.get('t') ?? undefined;
  const { settings, bookings, services, confirmBookingCheckIn, revertBookingCheckIn } = useBeautyFlow();
  const { user } = useAuth();

  const normalized = (bookingCode ?? '').trim().toUpperCase();
  const booking = bookings.find((b) => b.bookingCode.toUpperCase() === normalized);

  const canCheckIn = user?.role === 'admin' || user?.role === 'owner';
  const serviceNames = booking
    ? booking.serviceIds.map((id) => services.find((s) => s.id === id)?.name ?? id).join(' + ')
    : '';
  const qrPayloadUrl = booking ? buildBookingQrPayload(booking) : '';
  const isConfirmedCheckIn = Boolean(booking && booking.status === 'Checked-in' && booking.checkedInAt);
  const [animateFresh, setAnimateFresh] = useState(false);

  useEffect(() => {
    if (!isConfirmedCheckIn || !booking) {
      setAnimateFresh(false);
      return;
    }
    const seenKey = `aurelia_checkin_welcomed_${booking.bookingCode}_${booking.checkedInAt}`;
    try {
      if (!sessionStorage.getItem(seenKey)) {
        sessionStorage.setItem(seenKey, '1');
        setAnimateFresh(true);
      } else {
        setAnimateFresh(false);
      }
    } catch {
      setAnimateFresh(true);
    }
  }, [isConfirmedCheckIn, booking?.bookingCode, booking?.checkedInAt]);

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-[#E8DFD7] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-3 border-b border-[#EFE6DC] pb-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] text-[#B97883] uppercase">
              VERIFIKASI QR CHECK-IN
            </p>
            <h1 className="font-editorial mt-1 text-3xl font-semibold text-[#463735]">
              Aurelia House of Beauty
            </h1>
          </div>
          {booking && <StatusBadge tone={bookingStatusTone(booking.status)}>{booking.status}</StatusBadge>}
        </div>

        {!booking ? (
          <div className="mt-6 rounded-2xl border border-[#F0CFD4] bg-[#FBEFEF] p-5 text-center text-sm text-[#A83A4A]">
            <p className="font-semibold">Kode Booking "{normalized || 'Tidak Dikenal'}" Tidak Ditemukan</p>
            <p className="mt-1 text-xs">
              Pastikan QR Code berasal dari portal booking resmi Aurelia House of Beauty.
            </p>
            <Link
              to="/"
              className="mt-4 inline-flex min-h-[42px] items-center rounded-xl bg-[#B97883] px-5 text-xs font-semibold text-white"
            >
              Kembali ke Beranda
            </Link>
          </div>
        ) : (
          <div className="mt-5 space-y-4 text-sm">
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#EFE6DC] bg-[#FAF7F4] p-4 sm:flex-row sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold text-[#7C6B68] uppercase">Kode Booking Unik</p>
                <p className="mt-0.5 font-mono text-xl font-bold tracking-wide text-[#463735]">
                  {booking.bookingCode}
                </p>
                <p className="mt-1 text-[11px] text-[#7C6B68]">
                  Tunjukkan QR Code ini saat tiba di meja resepsionis.
                </p>
              </div>
              <QrCodeSvg
                value={qrPayloadUrl}
                size={128}
                label={`QR Code Verifikasi ${booking.bookingCode}`}
              />
            </div>

            {isConfirmedCheckIn && (
              <div
                role="status"
                aria-live="polite"
                className={`${animateFresh ? 'animate-success-pop' : ''} rounded-2xl border border-[#E8C9CE] bg-gradient-to-br from-[#FBF5F6] via-white to-[#ECF6F0]/70 p-5 text-center shadow-xs`}
              >
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#2F7D57] text-white">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <p className="mt-2 text-[11px] font-bold tracking-[0.14em] text-[#2F7D57] uppercase">
                  ✓ Check-in Berhasil Dikonfirmasi
                </p>
                <p className="font-editorial mt-1.5 text-2xl leading-snug font-semibold text-[#463735]">
                  Selamat datang di Aurelia House of Beauty, {booking.customerName}! Your beauty moment starts here.
                  Enjoy your day!
                </p>
                <p className="mt-2 text-[11px] text-[#7C6B68]">
                  Check-in dicatat pada {booking.checkedInAt}
                  {booking.checkedInBy ? ` oleh ${booking.checkedInBy}` : ''}
                </p>
              </div>
            )}

            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#EFE6DC] p-3">
                <User className="mt-0.5 h-4 w-4 text-[#B97883]" />
                <div>
                  <p className="text-[#7C6B68]">Pelanggan</p>
                  <p className="font-bold text-[#463735]">{booking.customerName}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-[#EFE6DC] p-3">
                <Calendar className="mt-0.5 h-4 w-4 text-[#B97883]" />
                <div>
                  <p className="text-[#7C6B68]">Jadwal Treatment</p>
                  <p className="font-bold text-[#463735]">
                    {booking.date} · {booking.startTime} WIB
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-[#EFE6DC] p-3">
                <Clock className="mt-0.5 h-4 w-4 text-[#B97883]" />
                <div>
                  <p className="text-[#7C6B68]">Layanan &amp; Durasi</p>
                  <p className="font-bold text-[#463735]">
                    {serviceNames} ({booking.totalDurationMinutes} mnt)
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-[#EFE6DC] p-3">
                <MapPin className="mt-0.5 h-4 w-4 text-[#B97883]" />
                <div>
                  <p className="text-[#7C6B68]">Ruangan &amp; Staf</p>
                  <p className="font-bold text-[#463735]">
                    {booking.roomName} · {booking.assignedStaffName ?? 'Menunggu Penugasan'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] px-4 py-3 text-xs">
              <span className="text-[#6B5A57]">Total &amp; Pembayaran ({booking.paymentStatus})</span>
              <strong className="tabular-nums text-sm text-[#463735]">{formatIdr(booking.totalAmount)}</strong>
            </div>

            {canCheckIn ? (
              <div className="space-y-2.5 pt-2">
                {booking.status === 'Confirmed' && (
                  <button
                    type="button"
                    onClick={() => void confirmBookingCheckIn(booking.bookingCode, qrTokenParam)}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#2F7D57] text-xs font-semibold text-white hover:bg-[#266747]"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Konfirmasi Kedatangan (Check-in Sekarang)
                  </button>
                )}
                {booking.status === 'Checked-in' && (
                  <button
                    type="button"
                    onClick={() => void revertBookingCheckIn(booking.bookingCode, 'Pembatalan check-in melalui halaman verifikasi')}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#F0CFD4] bg-white text-xs font-semibold text-[#A83A4A] hover:bg-[#FBEFEF]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Batalkan Check-in (Tercatat Audit Log)
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3.5 text-xs text-[#6B5A57]">
                <p className="flex items-center gap-1.5 font-semibold text-[#463735]">
                  <ShieldCheck className="h-4 w-4 text-[#2F7D57]" />
                  QR Code Valid &amp; Terhubung ke Booking Anda
                </p>
                <p className="mt-1">
                  Tunjukkan halaman atau QR Code ini kepada resepsionis saat tiba di Aurelia House of Beauty.
                </p>
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  downloadBookingPassPdf(
                    booking,
                    serviceNames,
                    settings.brandName,
                    settings.address,
                    qrPayloadUrl
                  )
                }
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#B97883] px-4 text-xs font-semibold text-white hover:bg-[#A46570]"
              >
                <Download className="h-3.5 w-3.5" /> Unduh Bukti Booking + QR (PDF)
              </button>
              <a
                href={buildGoogleCalendarTemplateUrl(booking, serviceNames, settings.address)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D8CAC0] bg-white px-4 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
              >
                <CalendarPlus className="h-3.5 w-3.5 text-[#B97883]" /> Tambah ke Google Calendar
              </a>
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2 text-xs">
              <Link to="/portal" className="font-semibold text-[#B97883] hover:underline">
                Buka Portal Pelanggan →
              </Link>
              <Link to="/" className="text-[#7C6B68] hover:text-[#463735]">
                Ke Beranda
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
