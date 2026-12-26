import React, { useState } from 'react';
import { QrCode, Plus, AlertTriangle, CheckCircle2, FileSpreadsheet, Receipt, RotateCcw, ShieldCheck } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { bookingStatusTone, StatusBadge } from '../../components/ui/StatusBadge';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { InvoiceModal } from '../../components/ui/InvoiceModal';
import { AdminQrScannerModal } from '../../components/admin/AdminQrScannerModal';
import { downloadExcelReport } from '../../utils/excelExport';

export function AdminOperationsPage() {
  const {
    settings,
    bookings,
    transactions,
    services,
    staff,
    memberDirectory,
    qaList,
    inventory,
    createBooking,
    updateBookingStatus,
    confirmBookingCheckIn,
    revertBookingCheckIn,
    verifyBookingPayment,
    assignStaffToBooking,
    buildInvoiceForBooking,
    notify,
  } = useBeautyFlow();

  const [walkInOpen, setWalkInOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [invoiceBookingId, setInvoiceBookingId] = useState<string | null>(null);
  const [walkName, setWalkName] = useState('');
  const [walkPhone, setWalkPhone] = useState('');
  const [walkServiceId, setWalkServiceId] = useState(services[0].id);
  const [walkTime, setWalkTime] = useState('15:00');
  const [selectedBookingId, setSelectedBookingId] = useState<string>(
    bookings.find((b) => !b.assignedStaffId)?.id ?? bookings[0]?.id ?? ''
  );

  const todayBookings = bookings.filter((b) => b.date === '2026-12-26');
  const inServiceCount = todayBookings.filter((b) => b.status === 'In Service').length;
  const waitingQueue = todayBookings.filter((b) => ['Confirmed', 'Checked-in'].includes(b.status));
  const unreadQa = qaList.filter((q) => ['New', 'Assigned', 'Waiting for Staff'].includes(q.status)).length;
  const lowStock = inventory.filter((p) => p.stock <= p.minStock).length;

  const selectedBooking = bookings.find((b) => b.id === selectedBookingId) ?? todayBookings[0];

  const getServiceLabel = (ids: string[]) =>
    ids.map((id) => services.find((s) => s.id === id)?.name ?? id).join(' + ');

  const handleWalkInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createBooking({
      customerName: walkName,
      customerPhone: walkPhone,
      serviceIds: [walkServiceId],
      date: '2026-12-26',
      startTime: walkTime,
      source: 'Walk-in',
      paymentMethod: 'Bayar di Lokasi',
    });
    if (res.ok) {
      setWalkInOpen(false);
      setWalkName('');
      setWalkPhone('');
    }
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DFD7] bg-white px-6 py-4">
        <div>
          <h1 className="text-lg font-bold text-[#463735]">
            Operasional Hari Ini — Kalender Terpadu &amp; Antrean
          </h1>
          <p className="text-xs text-[#7C6B68]">
            Sabtu, 26 Des 2026 · Asia/Jakarta (WIB) · Booking online &amp; walk-in dalam satu kalender anti-bentrok
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusBadge tone="green">Operasional Aktif · WIB</StatusBadge>
          <button
            type="button"
            onClick={async () => {
              await downloadExcelReport('booking', {
                brandName: settings.brandName,
                address: settings.address,
                bookings,
                transactions,
                staff,
                members: memberDirectory,
                services,
              });
              notify('success', 'Laporan Booking Excel (.xlsx) berhasil diunduh.');
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3 text-xs font-semibold text-[#2F7D57] hover:bg-[#ECF6F0]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
          </button>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3.5 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
          >
            <QrCode className="h-3.5 w-3.5" /> Scan QR Check-in
          </button>
          <button
            type="button"
            onClick={() => setWalkInOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#B97883] px-3.5 text-xs font-semibold text-white hover:bg-[#A46570]"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Walk-in
          </button>
        </div>
      </header>

      <div className="space-y-5 p-6">
        {/* KPI Strip (Matches Screen 07) */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-[#E8DFD7] bg-white p-3.5">
            <p className="text-[11px] font-medium text-[#7C6B68]">Booking Hari Ini</p>
            <p className="mt-1 text-2xl font-bold text-[#463735]">{todayBookings.length}</p>
            <p className="text-[11px] text-[#7C6B68]">
              {todayBookings.filter((b) => b.source === 'Online').length} Online ·{' '}
              {todayBookings.filter((b) => b.source === 'Walk-in').length} Walk-in
            </p>
          </div>
          <div className="rounded-xl border border-[#E8DFD7] bg-white p-3.5">
            <p className="text-[11px] font-medium text-[#7C6B68]">Sedang Dilayani</p>
            <p className="mt-1 text-2xl font-bold text-[#463735]">{inServiceCount}</p>
            <p className="text-[11px] font-semibold text-[#2F7D57]">Sesuai durasi ruang</p>
          </div>
          <div className="rounded-xl border border-[#E8DFD7] bg-white p-3.5">
            <p className="text-[11px] font-medium text-[#7C6B68]">Antrean Menunggu</p>
            <p className="mt-1 text-2xl font-bold text-[#463735]">{waitingQueue.length}</p>
            <p className="text-[11px] text-[#7C6B68]">Est. tunggu ±{waitingQueue.length * 10} mnt</p>
          </div>
          <div className="rounded-xl border border-[#E8DFD7] bg-white p-3.5">
            <p className="text-[11px] font-medium text-[#7C6B68]">Q&amp;A Belum Dibalas</p>
            <p className="mt-1 text-2xl font-bold text-[#463735]">{unreadQa}</p>
            <p className="text-[11px] font-semibold text-[#B97883]">Perlu respons staf</p>
          </div>
          <div className="rounded-xl border border-[#E8DFD7] bg-white p-3.5">
            <p className="text-[11px] font-medium text-[#7C6B68]">Alert Stok Minimum</p>
            <p className="mt-1 text-2xl font-bold text-[#463735]">{lowStock}</p>
            <p className="text-[11px] font-semibold text-[#A66B24]">Perlu tinjauan PO</p>
          </div>
        </section>

        {/* Main Split: Unified Calendar + Right Queue & Internal Staff Assignment */}
        <div className="grid items-start gap-5 xl:grid-cols-12">
          {/* Unified Online + Walk-in Schedule */}
          <section className="overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white xl:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0E9E2] px-5 py-3.5">
              <div>
                <h2 className="text-sm font-bold text-[#463735]">
                  Kalender Jadwal Terpadu (Online + Walk-in)
                </h2>
                <p className="text-[11px] text-[#7C6B68]">
                  Klik salah satu booking untuk mengatur penugasan staf internal &amp; status
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#7C6B68]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#B97883]" /> Online
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C9AE83]" /> Walk-in
                </span>
              </div>
            </div>

            <div className="table-scroll-region" tabIndex={0} role="region" aria-label="Tabel jadwal terpadu hari ini">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8DFD7] bg-[#FBF9F7] text-[10.5px] text-[#7C6B68] uppercase">
                    <th className="px-4 py-2.5">Jam</th>
                    <th className="px-4 py-2.5">Pelanggan &amp; Sumber</th>
                    <th className="px-4 py-2.5">Layanan &amp; Ruangan</th>
                    <th className="px-4 py-2.5">Staf Ditugaskan</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Aksi Cepat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E9E2]">
                  {todayBookings.map((bk) => {
                    const isSelected = selectedBooking?.id === bk.id;
                    return (
                      <tr
                        key={bk.id}
                        onClick={() => setSelectedBookingId(bk.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#F7ECEE]/55' : 'hover:bg-[#FAF7F4]'
                        }`}
                      >
                        <td className="px-4 py-3 font-semibold whitespace-nowrap">
                          {bk.startTime}
                          <div className="text-[10.5px] font-normal text-[#7C6B68]">
                            {bk.totalDurationMinutes} mnt
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 font-bold text-[#463735]">
                            {bk.customerName}
                            <StatusBadge tone={bk.source === 'Online' ? 'rose' : 'amber'}>
                              {bk.source}
                            </StatusBadge>
                          </div>
                          <div className="text-[10.5px] text-[#7C6B68]">{bk.bookingCode}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#463735]">{getServiceLabel(bk.serviceIds)}</div>
                          <div className="text-[10.5px] text-[#7C6B68]">{bk.roomName}</div>
                        </td>
                        <td className="px-4 py-3">
                          {bk.assignedStaffName ? (
                            <span className="font-medium text-[#463735]">{bk.assignedStaffName}</span>
                          ) : (
                            <StatusBadge tone="amber">Belum Ditugaskan</StatusBadge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge tone={bookingStatusTone(bk.status)}>{bk.status}</StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInvoiceBookingId(bk.id)}
                              title="Lihat & Cetak Invoice"
                              className="rounded-lg border border-[#E8DFD7] bg-white px-2 py-1 text-[11px] font-semibold text-[#463735] hover:bg-[#F7ECEE]"
                            >
                              <Receipt className="inline h-3 w-3 text-[#B97883]" /> Invoice
                            </button>
                            {!bk.paymentVerified && bk.status !== 'Cancelled' && (
                              <button
                                type="button"
                                onClick={() => void verifyBookingPayment(bk.id, bk.paymentMethod)}
                                title="Verifikasi Pelunasan untuk Stempel Invoice"
                                className="rounded-lg border border-[#C9E6D6] bg-[#ECF6F0] px-2 py-1 text-[11px] font-semibold text-[#2F7D57] hover:bg-[#DCF0E4]"
                              >
                                <ShieldCheck className="inline h-3 w-3" /> Verifikasi Bayar
                              </button>
                            )}
                            {bk.status === 'Confirmed' && (
                              <button
                                type="button"
                                onClick={() => void confirmBookingCheckIn(bk.bookingCode)}
                                className="rounded-lg border border-[#E8DFD7] bg-white px-2.5 py-1 text-[11px] font-semibold hover:bg-[#FAF7F4]"
                              >
                                Check-in
                              </button>
                            )}
                            {bk.status === 'Checked-in' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => updateBookingStatus(bk.id, 'In Service')}
                                  className="rounded-lg bg-[#B97883] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#A46570]"
                                >
                                  Mulai Layanan
                                </button>
                                <button
                                  type="button"
                                  title="Batalkan status check-in (tercatat di audit log)"
                                  onClick={() => void revertBookingCheckIn(bk.bookingCode, 'Koreksi kedatangan oleh Admin')}
                                  className="rounded-lg border border-[#F0CFD4] bg-white px-2 py-1 text-[11px] font-semibold text-[#A83A4A] hover:bg-[#FBEFEF]"
                                >
                                  <RotateCcw className="inline h-3 w-3" />
                                </button>
                              </>
                            )}
                            {bk.status === 'In Service' && (
                              <button
                                type="button"
                                onClick={() => updateBookingStatus(bk.id, 'Completed')}
                                className="rounded-lg bg-[#2F7D57] px-2.5 py-1 text-[11px] font-semibold text-white"
                              >
                                Selesaikan
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Right Panel: Internal Staff Assignment Drawer with Competency & Cert Warnings */}
          <aside className="space-y-4 xl:col-span-4">
            <div className="rounded-2xl border border-[#E8DFD7] bg-white p-4">
              <h2 className="text-sm font-bold text-[#463735]">Penugasan Staf Internal</h2>
              <p className="mt-0.5 text-[11px] text-[#7C6B68]">
                Customer tidak memilih staf · Validasi kompetensi, jadwal &amp; beban kerja
              </p>

              {selectedBooking && (
                <>
                  <div className="mt-3 rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] p-3 text-xs">
                    <p className="font-bold text-[#463735]">
                      {selectedBooking.customerName} — {getServiceLabel(selectedBooking.serviceIds)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#7C6B68]">
                      {selectedBooking.bookingCode} · {selectedBooking.startTime} WIB ({selectedBooking.totalDurationMinutes} mnt)
                    </p>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {staff.map((st) => {
                      const reqSvcs = services.filter((s) => selectedBooking.serviceIds.includes(s.id));
                      const skillMatch = reqSvcs.every((s) => st.skills.includes(s.requiredSkill));
                      const hasVerifiedCert = st.certifications.some((c) => c.status === 'verified');
                      const needsCert = reqSvcs.some((s) => s.requiresVerifiedCert);
                      const isAssigned = selectedBooking.assignedStaffId === st.id;

                      return (
                        <div
                          key={st.id}
                          className={`rounded-xl border p-3 text-xs ${
                            skillMatch ? 'border-[#E8C9CE] bg-[#FFFDFD]' : 'border-[#E8DFD7] bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="font-bold text-[#463735]">{st.publicName}</p>
                              <p className="text-[11px] text-[#7C6B68]">
                                {st.roleTitle} · Beban {st.dailyHoursUsed} jam/hari
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => assignStaffToBooking(selectedBooking.id, st.id)}
                              className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                                isAssigned
                                  ? 'bg-[#ECF6F0] text-[#2F7D57]'
                                  : skillMatch
                                    ? 'bg-[#B97883] text-white hover:bg-[#A46570]'
                                    : 'border border-[#E8DFD7] bg-white text-[#6B5A57]'
                              }`}
                            >
                              {isAssigned ? 'Ditugaskan ✓' : 'Tugaskan'}
                            </button>
                          </div>

                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {skillMatch ? (
                              <span className="inline-flex items-center gap-1 rounded bg-[#ECF6F0] px-2 py-0.5 text-[10.5px] font-semibold text-[#2F7D57]">
                                <CheckCircle2 className="h-3 w-3" /> Kompetensi Cocok
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded bg-[#FDF5E8] px-2 py-0.5 text-[10.5px] font-medium text-[#A66B24]">
                                <AlertTriangle className="h-3 w-3" /> Keahlian tidak sesuai layanan
                              </span>
                            )}
                            {needsCert && !hasVerifiedCert && (
                              <span className="rounded bg-[#FDF5E8] px-2 py-0.5 text-[10.5px] font-medium text-[#A66B24]">
                                Sertifikasi belum diverifikasi
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Walk-in Creation Modal */}
      <ModalDialog
        open={walkInOpen}
        onClose={() => setWalkInOpen(false)}
        title="Tambah Antrean Walk-in"
        subtitle="Menggunakan kalender kapasitas & aturan anti-bentrok yang sama dengan booking online"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleWalkInSubmit} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="wi-name" className="block font-semibold text-[#463735]">
              Nama Pelanggan
            </label>
            <input
              id="wi-name"
              type="text"
              required
              value={walkName}
              onChange={(e) => setWalkName(e.target.value)}
              placeholder="Contoh: Fika Ananda"
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="wi-phone" className="block font-semibold text-[#463735]">
              Nomor Telepon / WhatsApp
            </label>
            <input
              id="wi-phone"
              type="tel"
              required
              value={walkPhone}
              onChange={(e) => setWalkPhone(e.target.value)}
              placeholder="0812-xxxx-xxxx"
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="wi-svc" className="block font-semibold text-[#463735]">
              Layanan
            </label>
            <select
              id="wi-svc"
              value={walkServiceId}
              onChange={(e) => setWalkServiceId(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            >
              {services
                .filter((s) => s.active)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.durationMinutes} mnt)
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label htmlFor="wi-time" className="block font-semibold text-[#463735]">
              Slot Waktu (Hari Ini)
            </label>
            <select
              id="wi-time"
              value={walkTime}
              onChange={(e) => setWalkTime(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            >
              {['10:00', '12:00', '13:30', '15:00', '16:30'].map((t) => (
                <option key={t} value={t}>
                  {t} WIB
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-[#B97883] text-xs font-semibold text-white hover:bg-[#A46570]"
          >
            Daftarkan ke Antrean Terpadu
          </button>
        </form>
      </ModalDialog>

      {/* Genuine Live Camera QR Scanner Modal */}
      <AdminQrScannerModal open={qrOpen} onClose={() => setQrOpen(false)} />

      <InvoiceModal
        open={Boolean(invoiceBookingId)}
        onClose={() => setInvoiceBookingId(null)}
        booking={invoiceBookingId ? bookings.find((b) => b.id === invoiceBookingId) ?? null : null}
        invoice={invoiceBookingId ? buildInvoiceForBooking(invoiceBookingId) : null}
      />
    </>
  );
}
