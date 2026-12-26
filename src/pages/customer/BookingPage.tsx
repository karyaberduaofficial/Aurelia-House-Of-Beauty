import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Clock, Info, ShieldCheck, Ticket, WifiOff } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { useAuth } from '../../store/AuthContext';
import type { BookingRecord } from '../../types/domain';
import { formatIdr } from '../../utils/format';

const DATES = [
  { value: '2026-12-26', label: 'Sab 26 Des' },
  { value: '2026-12-27', label: 'Min 27 Des' },
  { value: '2026-12-28', label: 'Sen 28 Des' },
  { value: '2026-12-29', label: 'Sel 29 Des' },
];

const TIME_SLOTS = ['09:30', '11:00', '13:30', '15:00', '16:30'];
const PREF_CHIPS = ['Relaksasi', 'Hidrasi Wajah', 'Tekanan Lembut', 'Tanpa Pewangi Kuat'];

export function BookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { services, settings, loyalty, vouchers, checkSlotAvailability, createBooking, isOffline } =
    useBeautyFlow();
  const { user } = useAuth();

  const activeServices = services.filter((s) => s.active);
  const initialSvc = searchParams.get('service');

  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialSvc ? 2 : 1);
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialSvc && activeServices.some((s) => s.id === initialSvc)
      ? [initialSvc]
      : ['svc-hydrating-facial', 'svc-brow-shaping']
  );
  const [date, setDate] = useState('2026-12-26');
  const [startTime, setStartTime] = useState('13:30');
  const [holdSeconds, setHoldSeconds] = useState(582); // 09:42 temporary slot lock countdown

  // Step 3: Minimal consultation & consent
  const [customerName, setCustomerName] = useState(user?.role === 'customer' ? user.name : 'Rina Kartika');
  const [customerPhone, setCustomerPhone] = useState('0812-8899-0011');
  const [allergies, setAllergies] = useState('Kulit agak sensitif terhadap parfum kuat');
  const [prefs, setPrefs] = useState<string[]>(['Relaksasi', 'Hidrasi Wajah', 'Tekanan Lembut']);
  const [servicePolicyAccepted, setServicePolicyAccepted] = useState(true);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  // Step 4: Payment & Promo
  const [voucherCode, setVoucherCode] = useState('AURELIA10');
  const [appliedVoucher, setAppliedVoucher] = useState<string>('AURELIA10');
  const [usePoints, setUsePoints] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<BookingRecord['paymentMethod']>('QRIS');
  const [payDepositOnly, setPayDepositOnly] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHoldSeconds((s) => (s > 0 ? s - 1 : 600));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const selectedServices = activeServices.filter((s) => selectedIds.includes(s.id));
  const totalDuration = selectedServices.reduce((acc, s) => acc + s.durationMinutes, 0);
  const buffer = selectedServices.length ? Math.max(...selectedServices.map((s) => s.bufferMinutes), 15) : 15;
  const primaryCat = selectedServices[0]?.category ?? 'Facial';
  const targetRoom =
    primaryCat === 'Facial' || primaryCat === 'Brow & Lash'
      ? 'Facial Room'
      : primaryCat === 'Nail'
        ? 'Nail Studio'
        : primaryCat === 'Body & Wellness'
          ? 'Wellness Room'
          : 'Hair Studio';

  const subtotal = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const voucherObj = vouchers.find((v) => v.code.toUpperCase() === appliedVoucher.toUpperCase());
  const voucherDiscount =
    voucherObj && subtotal >= voucherObj.minTransaction
      ? voucherObj.type === 'percent'
        ? Math.round((subtotal * voucherObj.value) / 100)
        : voucherObj.value
      : 0;
  const pointsValue = usePoints ? Math.min(200, loyalty.points) * 100 : 0;
  const totalAmount = Math.max(0, subtotal - voucherDiscount - pointsValue);
  const payableNow =
    paymentMethod === 'Bayar di Lokasi'
      ? 0
      : payDepositOnly
        ? Math.round((totalAmount * settings.depositPercent) / 100)
        : totalAmount;

  const toggleService = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const togglePref = (chip: string) => {
    setPrefs((prev) => (prev.includes(chip) ? prev.filter((x) => x !== chip) : [...prev, chip]));
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (selectedIds.length === 0) {
      setFormError('Pilih minimal satu layanan terlebih dahulu.');
      return;
    }
    if (!servicePolicyAccepted) {
      setFormError('Persetujuan kebijakan booking & pemrosesan data konsultasi wajib dicentang.');
      return;
    }
    const res = createBooking({
      customerName,
      customerPhone,
      serviceIds: selectedIds,
      date,
      startTime,
      source: 'Online',
      paymentMethod,
      payDepositOnly,
      voucherCode: appliedVoucher,
      usePoints,
      consultation: {
        allergiesOrSensitivity: allergies,
        preferences: prefs,
        notes: '',
        servicePolicyAccepted,
        marketingOptIn,
        policyVersion: 'v2.0',
        submittedAt: new Date().toISOString(),
      },
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Booking gagal diproses.');
      return;
    }
    if (user?.role === 'customer') {
      navigate('/portal');
    } else if (res.booking) {
      navigate(`/checkin/${res.booking.bookingCode}`);
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Top 4-Step Progress Bar (Matches Screen 05) */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE6DC] pb-5">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-[#463735]">
            Smart Appointment Booking
          </h1>
          <p className="mt-0.5 text-xs text-[#7C6B68]">
            Validasi slot real-time anti double-booking · Zona waktu Asia/Jakarta (WIB)
          </p>
        </div>

        <nav aria-label="Tahapan Booking">
          <ol className="flex flex-wrap items-center gap-2 text-xs">
            {[
              { n: 1, label: '1. Pilih Layanan' },
              { n: 2, label: '2. Tanggal & Slot' },
              { n: 3, label: '3. Konsultasi & Data' },
              { n: 4, label: '4. Pembayaran' },
            ].map((item) => {
              const done = step > item.n;
              const current = step === item.n;
              return (
                <li key={item.n}>
                  <button
                    type="button"
                    aria-current={current ? 'step' : undefined}
                    onClick={() => setStep(item.n as 1 | 2 | 3 | 4)}
                    className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 font-semibold transition-colors ${
                      current
                        ? 'border-[#B97883] bg-[#B97883] text-white'
                        : done
                          ? 'border-[#E8C9CE] bg-[#F7ECEE] text-[#9A5562]'
                          : 'border-[#E8DFD7] bg-white text-[#7C6B68]'
                    }`}
                  >
                    {item.label}
                    {done && <Check className="h-3 w-3" />}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {isOffline && (
        <div role="alert" className="mt-5 flex items-center gap-2 rounded-xl border border-[#F0CFD4] bg-[#FBEFEF] px-4 py-3 text-xs font-medium text-[#A83A4A]">
          <WifiOff className="h-4 w-4 shrink-0" />
          Anda sedang offline. Pengiriman booking dan pembayaran dinonaktifkan sementara hingga koneksi kembali tersambung.
        </div>
      )}

      <form onSubmit={handleConfirmBooking} className="mt-7 grid items-start gap-7 lg:grid-cols-12">
        {/* LEFT COLUMN (62%) */}
        <div className="space-y-6 lg:col-span-7">
          {/* Card 1: Service Picker (collapsible / always accessible) */}
          <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-[#463735]">
                1. Layanan Dipilih ({selectedServices.length})
              </h2>
              <button
                type="button"
                onClick={() => setStep(step === 1 ? 2 : 1)}
                className="text-xs font-semibold text-[#B97883] hover:underline"
              >
                {step === 1 ? 'Tutup Pilihan' : 'Ubah Layanan'}
              </button>
            </div>
            {step === 1 ? (
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {activeServices.map((svc) => {
                  const checked = selectedIds.includes(svc.id);
                  return (
                    <label
                      key={svc.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                        checked ? 'border-[#B97883] bg-[#F7ECEE]/50' : 'border-[#EFE6DC] hover:bg-[#FAF7F4]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleService(svc.id)}
                        className="mt-0.5 h-4 w-4 accent-[#B97883]"
                      />
                      <div className="flex-1">
                        <p className="font-semibold text-[#463735]">{svc.name}</p>
                        <p className="text-[11px] text-[#7C6B68]">
                          {svc.durationMinutes} mnt · {svc.isStartingPrice ? `Mulai ${formatIdr(svc.price)}` : formatIdr(svc.price)}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedServices.map((s) => (
                  <span
                    key={s.id}
                    className="rounded-full border border-[#E8C9CE] bg-[#F7ECEE] px-3 py-1 text-xs font-medium text-[#463735]"
                  >
                    {s.name} ({s.durationMinutes} mnt)
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Card 2: Date & Time Slots + NO Stylist Picker Notice (Matches Screen 05) */}
          <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <h2 className="font-editorial text-2xl font-semibold text-[#463735]">
              2. Tanggal &amp; Slot Tersedia
            </h2>

            <div className="mt-4 flex flex-wrap gap-2">
              {DATES.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => {
                    setDate(d.value);
                    setStep(3);
                  }}
                  className={`min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                    date === d.value
                      ? 'border-[#B97883] bg-[#B97883] text-white'
                      : 'border-[#E8DFD7] bg-white text-[#463735] hover:bg-[#FAF7F4]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {TIME_SLOTS.map((slot) => {
                const available = checkSlotAvailability(date, slot, totalDuration + buffer, targetRoom);
                const selected = startTime === slot && available;
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={!available}
                    onClick={() => setStartTime(slot)}
                    className={`min-h-[42px] rounded-xl border px-4 py-2 tabular-nums text-xs font-semibold transition-colors ${
                      !available
                        ? 'cursor-not-allowed border-[#EFE6DC] bg-[#F5F2EE] text-[#A99C98]'
                        : selected
                          ? 'border-[#B97883] bg-[#B97883] text-white'
                          : 'border-[#E8DFD7] bg-white text-[#463735] hover:border-[#B97883]'
                    }`}
                  >
                    {slot} {!available && '· Penuh'}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#E8C9CE] bg-[#F7ECEE] px-3.5 py-1 text-xs font-medium text-[#9A5562]">
              <Clock className="h-3.5 w-3.5" />
              Slot dikunci sementara selama <strong className="tabular-nums">{formatTimer(holdSeconds)}</strong> menit
            </div>

            {/* Strictly NO stylist selector — transparent explanation */}
            <div className="mt-4 rounded-xl border border-[#E8DFD7] border-l-4 border-l-[#C9AE83] bg-[#FAF7F4] p-3.5 text-xs leading-relaxed">
              <p className="font-bold text-[#463735]">Penugasan Staf Profesional (Tanpa Pemilihan Staf)</p>
              <p className="mt-1 text-[#6B5A57]">
                Anda tidak perlu memilih staf. Sistem &amp; Admin menetapkan staf perempuan kompeten secara internal
                berdasarkan jenis layanan, verifikasi pelatihan/sertifikasi, ketersediaan, dan beban kerja terbaik.
              </p>
            </div>
          </section>

          {/* Card 3: Digital Consultation Form (Minimum Data + Separated Consents) */}
          <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <h2 className="font-editorial text-2xl font-semibold text-[#463735]">
              3. Formulir Konsultasi Awal (Data Minimum)
            </h2>
            <p className="mt-1 text-xs text-[#7C6B68]">
              Kami hanya mengumpulkan informasi yang dibutuhkan untuk keselamatan &amp; kenyamanan treatment non-medis Anda.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bk-name" className="block text-xs font-semibold text-[#463735]">
                  Nama Lengkap <span aria-hidden="true" className="text-[#B97883]">*</span>
                </label>
                <input
                  id="bk-name"
                  name="customer_name"
                  type="text"
                  autoComplete="name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E8DFD7] px-3.5 text-sm text-[#463735]"
                />
              </div>

              <div>
                <label htmlFor="bk-phone" className="block text-xs font-semibold text-[#463735]">
                  Nomor WhatsApp <span aria-hidden="true" className="text-[#B97883]">*</span>
                </label>
                <input
                  id="bk-phone"
                  name="customer_phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E8DFD7] px-3.5 text-sm text-[#463735]"
                />
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="bk-allergy" className="block text-xs font-semibold text-[#463735]">
                Alergi / Sensitivitas Kulit atau Produk? (Opsional)
              </label>
              <input
                id="bk-allergy"
                name="allergies"
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="Contoh: sensitif parfum kuat, riwayat iritasi produk tertentu"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E8DFD7] px-3.5 text-sm text-[#463735]"
              />
            </div>

            <fieldset className="mt-4">
              <legend className="text-xs font-semibold text-[#463735]">Tujuan &amp; Preferensi Perawatan</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {PREF_CHIPS.map((chip) => {
                  const active = prefs.includes(chip);
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => togglePref(chip)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#E8C9CE] bg-[#F7ECEE] text-[#9A5562]'
                          : 'border-[#E8DFD7] bg-white text-[#6B5A57]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {chip}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Separated Mandatory Service Consent vs Optional Marketing Consent */}
            <div className="mt-5 space-y-2.5 border-t border-[#F0E9E2] pt-4 text-xs">
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  required
                  checked={servicePolicyAccepted}
                  onChange={(e) => setServicePolicyAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#B97883]"
                />
                <span className="text-[#463735]">
                  Saya menyetujui <strong>Kebijakan Booking, Reschedule &amp; Pemrosesan Data Konsultasi (Non-Medis)</strong> sesuai versi kebijakan berlaku.
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#B97883]"
                />
                <span className="text-[#6B5A57]">
                  Saya bersedia menerima informasi promo, voucher &amp; pengingat penawaran (opsional, terpisah dari persetujuan layanan).
                </span>
              </label>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (38%): Sticky Summary & Payment (Matches Screen 05 Right) */}
        <aside className="sticky top-24 rounded-2xl border border-[#E8DFD7] bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="font-editorial text-2xl font-semibold text-[#463735]">
            Ringkasan Booking &amp; Pembayaran
          </h2>

          <div className="mt-4 space-y-2 text-xs">
            {selectedServices.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2">
                <span className="text-[#463735]">
                  {s.name} ({s.durationMinutes} mnt)
                </span>
                <span className="tabular-nums font-semibold text-[#463735]">{formatIdr(s.price)}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl bg-[#FAF7F4] p-3 text-xs text-[#6B5A57]">
            <p className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#B97883]" />
              Total durasi: <strong>{totalDuration} menit</strong> (+{buffer} mnt jeda ruang · {targetRoom})
            </p>
            <p className="mt-1 font-medium text-[#463735]">
              Jadwal: {DATES.find((d) => d.value === date)?.label} 2026 · {startTime} WIB
            </p>
          </div>

          {/* Voucher & Loyalty Points */}
          <div className="mt-4 space-y-3 border-t border-[#F0E9E2] pt-4">
            <div className="flex gap-2">
              <label htmlFor="voucher-code" className="sr-only">
                Kode Voucher
              </label>
              <div className="relative flex-1">
                <Ticket className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7C6B68]" />
                <input
                  id="voucher-code"
                  type="text"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value)}
                  placeholder="Kode Voucher (AURELIA10)"
                  className="min-h-[40px] w-full rounded-xl border border-[#E8DFD7] pr-3 pl-9 text-xs uppercase"
                />
              </div>
              <button
                type="button"
                onClick={() => setAppliedVoucher(voucherCode)}
                className="rounded-xl border border-[#E8DFD7] bg-white px-3.5 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
              >
                Terapkan
              </button>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] px-3 py-2.5 text-xs">
              <span>Gunakan 200 Poin Loyalty (-Rp20.000)</span>
              <input
                type="checkbox"
                checked={usePoints}
                onChange={(e) => setUsePoints(e.target.checked)}
                className="h-4 w-4 accent-[#B97883]"
              />
            </label>
          </div>

          {/* Price Breakdown */}
          <div className="mt-4 space-y-1.5 border-t border-[#F0E9E2] pt-4 text-xs">
            <div className="flex justify-between text-[#6B5A57]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatIdr(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#2F7D57]">
              <span>Diskon Voucher &amp; Poin</span>
              <span className="tabular-nums">-{formatIdr(voucherDiscount + pointsValue)}</span>
            </div>
            <div className="flex justify-between border-t border-[#F0E9E2] pt-2 text-base font-bold text-[#463735]">
              <span>Total Estimasi</span>
              <span className="tabular-nums">{formatIdr(totalAmount)}</span>
            </div>
          </div>

          {/* Payment Method Radio Options */}
          <fieldset className="mt-4 space-y-2 border-t border-[#F0E9E2] pt-4 text-xs">
            <legend className="mb-2 font-semibold text-[#463735]">4. Metode Pembayaran</legend>
            {(['QRIS', 'Virtual Account', 'E-Wallet', 'Bayar di Lokasi'] as const).map((method) => (
              <label
                key={method}
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors ${
                  paymentMethod === method ? 'border-[#B97883] bg-[#F7ECEE]/40' : 'border-[#EFE6DC]'
                }`}
              >
                <input
                  type="radio"
                  name="payment_method"
                  checked={paymentMethod === method}
                  onChange={() => setPaymentMethod(method)}
                  className="mt-0.5 accent-[#B97883]"
                />
                <div>
                  <p className="font-semibold text-[#463735]">
                    {method === 'Bayar di Lokasi'
                      ? 'Bayar di Lokasi (Sesuai kebijakan salon)'
                      : `Bayar Online — ${method} (${settings.paymentProvider})`}
                  </p>
                  {method !== 'Bayar di Lokasi' && paymentMethod === method && (
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPayDepositOnly(true)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                          payDepositOnly
                            ? 'border-[#B97883] bg-[#B97883] text-white'
                            : 'border-[#E8DFD7] bg-white text-[#6B5A57]'
                        }`}
                      >
                        Deposit {settings.depositPercent}% ({formatIdr(Math.round((totalAmount * settings.depositPercent) / 100))})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayDepositOnly(false)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                          !payDepositOnly
                            ? 'border-[#B97883] bg-[#B97883] text-white'
                            : 'border-[#E8DFD7] bg-white text-[#6B5A57]'
                        }`}
                      >
                        Bayar Lunas ({formatIdr(totalAmount)})
                      </button>
                    </div>
                  )}
                </div>
              </label>
            ))}
          </fieldset>

          {formError && (
            <p role="alert" className="mt-3 rounded-lg bg-[#FBEFEF] px-3 py-2 text-xs font-medium text-[#A83A4A]">
              {formError}
            </p>
          )}

          <p className="mt-4 flex items-center gap-1.5 text-[11px] text-[#7C6B68]">
            <Info className="h-3.5 w-3.5 shrink-0" />
            Pembatalan gratis maks. H-{settings.freeCancelHours} jam · Reschedule maks. H-{settings.maxRescheduleHours} jam.
          </p>

          <button
            type="submit"
            disabled={isOffline}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#B97883] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A46570] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            {paymentMethod === 'Bayar di Lokasi'
              ? `Konfirmasi Booking · ${formatIdr(totalAmount)}`
              : `Konfirmasi & Bayar · ${formatIdr(payableNow)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
