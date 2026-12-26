import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Flower2,
  LogOut,
  MessageSquare,
  Send,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../../store/AuthContext';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { buildGoogleCalendarTemplateUrl, downloadBookingIcs } from '../../utils/googleCalendarLink';
import { bookingStatusTone, StatusBadge } from '../../components/ui/StatusBadge';
import { DemoModeBanner } from '../../components/auth/DemoModeBanner';

export function StaffPortalPage() {
  const { user, logout } = useAuth();
  const {
    settings,
    staff,
    bookings,
    services,
    qaList,
    updateBookingStatus,
    updateTreatmentAndConsent,
    replyQaConversation,
  } = useBeautyFlow();
  const navigate = useNavigate();

  const myStaff = staff.find((s) => s.id === user?.staffId) ?? staff[3];
  const myBookings = bookings.filter((b) => b.assignedStaffId === myStaff.id);
  const myQa = qaList.filter((q) => q.assignedStaffId === myStaff.id);

  const [selectedBookingId, setSelectedBookingId] = useState(myBookings[0]?.id ?? '');
  const activeBooking = myBookings.find((b) => b.id === selectedBookingId) ?? myBookings[0];

  const [notesDraft, setNotesDraft] = useState(activeBooking?.treatmentNotes ?? '');
  const [aftercareDraft, setAftercareDraft] = useState(activeBooking?.aftercareSummary ?? '');
  const [qaReply, setQaReply] = useState('');

  const getServiceNames = (ids: string[]) =>
    ids.map((id) => services.find((s) => s.id === id)?.name ?? id).join(' + ');

  const handleSelectBooking = (id: string) => {
    setSelectedBookingId(id);
    const bk = myBookings.find((b) => b.id === id);
    setNotesDraft(bk?.treatmentNotes ?? '');
    setAftercareDraft(bk?.aftercareSummary ?? '');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login/staf', { replace: true });
  };

  return (
    <div className="font-operational flex min-h-dvh flex-col bg-[#FAF7F4] text-[#463735]">
      <DemoModeBanner />
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DFD7] bg-white px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8C9CE] bg-[#F7ECEE] text-[#B97883]">
            <Flower2 className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-bold text-[#463735]">
              Portal Staf Layanan — {myStaff.publicName}
            </h1>
            <p className="text-xs text-[#7C6B68]">
              {myStaff.roleTitle} · {myStaff.shiftLabel} · Akses terbatas hanya pada penugasan &amp; konsultasi Anda
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <StatusBadge tone="green">Sesi Staf Terautentikasi</StatusBadge>
          <Link
            to="/staf/profil"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3.5 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
          >
            <UserCog className="h-3.5 w-3.5 text-[#B97883]" /> Profil Saya
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3.5 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
          >
            <LogOut className="h-3.5 w-3.5" /> Keluar
          </button>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-6 p-6 lg:grid-cols-12">
        {/* Left: Assigned Bookings */}
        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#463735]">
                <CalendarClock className="h-4 w-4 text-[#B97883]" />
                Jadwal Penugasan Saya ({myBookings.length})
              </h2>
              <span className="text-xs text-[#7C6B68]">Beban: {myStaff.dailyHoursUsed} jam</span>
            </div>

            <div className="mt-3.5 space-y-2.5">
              {myBookings.map((bk) => (
                <button
                  key={bk.id}
                  type="button"
                  onClick={() => handleSelectBooking(bk.id)}
                  className={`w-full rounded-xl border p-3.5 text-left text-xs transition-colors ${
                    activeBooking?.id === bk.id
                      ? 'border-[#B97883] bg-[#F7ECEE]/55'
                      : 'border-[#EFE6DC] bg-[#FAF7F4] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#463735]">
                      {bk.startTime} WIB · {bk.customerName}
                    </span>
                    <StatusBadge tone={bookingStatusTone(bk.status)}>{bk.status}</StatusBadge>
                  </div>
                  <p className="mt-1 text-[#6B5A57]">{getServiceNames(bk.serviceIds)}</p>
                  <p className="mt-0.5 text-[11px] text-[#7C6B68]">
                    {bk.bookingCode} · {bk.roomName} ({bk.totalDurationMinutes} mnt)
                  </p>
                </button>
              ))}
              {myBookings.length === 0 && (
                <p className="rounded-xl bg-[#FAF7F4] p-4 text-xs text-[#7C6B68]">
                  Belum ada jadwal penugasan aktif untuk shift ini.
                </p>
              )}
            </div>
          </div>

          {/* Own Training & Certification Summary */}
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#463735]">
              <ShieldCheck className="h-4 w-4 text-[#2F7D57]" />
              Status Kompetensi &amp; Pelatihan Anda
            </h2>
            <div className="mt-3 space-y-2">
              {myStaff.certifications.map((c) => (
                <div key={c.id} className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3">
                  <p className="font-semibold text-[#463735]">{c.title}</p>
                  <p className="mt-0.5 text-[11px] text-[#7C6B68]">{c.issuer}</p>
                  <div className="mt-2">
                    <StatusBadge tone={c.status === 'verified' ? 'green' : c.status === 'expired' ? 'amber' : 'neutral'}>
                      {c.status === 'verified'
                        ? 'Terverifikasi Admin'
                        : c.status === 'expired'
                          ? 'Kedaluwarsa'
                          : 'Pelatihan Internal · Menunggu Verifikasi'}
                    </StatusBadge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Active Treatment Workspace + Assigned Q&A */}
        <section className="space-y-5 lg:col-span-7">
          {activeBooking && (
            <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0E9E2] pb-3.5">
                <div>
                  <h2 className="text-base font-bold text-[#463735]">
                    Penanganan Treatment — {activeBooking.customerName}
                  </h2>
                  <p className="text-xs text-[#7C6B68]">
                    {activeBooking.bookingCode} · {getServiceNames(activeBooking.serviceIds)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={buildGoogleCalendarTemplateUrl(
                      activeBooking,
                      getServiceNames(activeBooking.serviceIds),
                      settings.address
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E8DFD7] bg-white px-3 py-1.5 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-[#B97883]" /> Google Calendar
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
                    className="rounded-xl border border-[#E8DFD7] bg-white px-3 py-1.5 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
                  >
                    .ICS
                  </button>
                  {activeBooking.status === 'Checked-in' && (
                    <button
                      type="button"
                      onClick={() => updateBookingStatus(activeBooking.id, 'In Service', `Dimulai oleh ${myStaff.publicName}`)}
                      className="rounded-xl bg-[#B97883] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A46570]"
                    >
                      Mulai Treatment
                    </button>
                  )}
                  {activeBooking.status === 'In Service' && (
                    <button
                      type="button"
                      onClick={() => updateBookingStatus(activeBooking.id, 'Completed', `Diselesaikan oleh ${myStaff.publicName}`)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F7D57] px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Selesaikan Treatment
                    </button>
                  )}
                </div>
              </div>

              {activeBooking.consultation && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F1D9B3] bg-[#FDF5E8] p-3.5 text-xs text-[#8D5817]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-bold">Catatan Konsultasi Pra-Treatment (Non-Medis):</p>
                    <p className="mt-0.5">
                      Sensitivitas: <strong>{activeBooking.consultation.allergiesOrSensitivity || 'Tidak ada catatan alergi'}</strong>
                    </p>
                    {activeBooking.consultation.preferences.length > 0 && (
                      <p className="mt-0.5">Preferensi: {activeBooking.consultation.preferences.join(', ')}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <label htmlFor="staff-notes" className="block font-semibold text-[#463735]">
                    Catatan Treatment &amp; Pemakaian Bahan
                  </label>
                  <textarea
                    id="staff-notes"
                    rows={3}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E8DFD7] p-3 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="staff-aftercare" className="block font-semibold text-[#463735]">
                    Instruksi Aftercare (Dibagikan ke Portal Pelanggan)
                  </label>
                  <textarea
                    id="staff-aftercare"
                    rows={2}
                    value={aftercareDraft}
                    onChange={(e) => setAftercareDraft(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E8DFD7] p-3 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateTreatmentAndConsent(activeBooking.id, {
                      treatmentNotes: notesDraft,
                      aftercareSummary: aftercareDraft,
                    })
                  }
                  className="min-h-[40px] rounded-xl bg-[#B97883] px-4 text-xs font-semibold text-white hover:bg-[#A46570]"
                >
                  Simpan Catatan &amp; Aftercare
                </button>
              </div>
            </div>
          )}

          {/* Assigned Q&A Tickets */}
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#463735]">
              <MessageSquare className="h-4 w-4 text-[#B97883]" />
              Pertanyaan Pelanggan yang Dialokasikan ke Anda ({myQa.length})
            </h2>
            <div className="mt-3 space-y-3">
              {myQa.map((q) => (
                <div key={q.id} className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <strong>{q.customerName} — {q.topic}</strong>
                    <StatusBadge tone="rose">{q.status}</StatusBadge>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {q.messages.map((m) => (
                      <div key={m.id} className="rounded-lg bg-white p-2.5">
                        <p className="text-[10.5px] font-semibold text-[#7C6B68]">{m.senderName} · {m.timestamp}</p>
                        <p className="mt-0.5 text-[#463735]">{m.text}</p>
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!qaReply.trim()) return;
                      replyQaConversation(q.id, qaReply, myStaff.publicName);
                      setQaReply('');
                    }}
                    className="mt-3 flex gap-2"
                  >
                    <input
                      type="text"
                      value={qaReply}
                      onChange={(e) => setQaReply(e.target.value)}
                      placeholder="Balas sesuai kompetensi layanan non-medis..."
                      className="min-h-[38px] flex-1 rounded-xl border border-[#E8DFD7] bg-white px-3 text-xs"
                    />
                    <button
                      type="submit"
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#B97883] px-3.5 text-xs font-semibold text-white"
                    >
                      <Send className="h-3.5 w-3.5" /> Balas
                    </button>
                  </form>
                </div>
              ))}
              {myQa.length === 0 && (
                <p className="text-xs text-[#7C6B68]">Tidak ada tiket Q&amp;A baru yang menunggu balasan Anda.</p>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
