import React, { useEffect, useRef, useState } from 'react';
import {
  Car,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Grid2x2,
  Info,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Send,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { useAuth } from '../../store/AuthContext';
import type { RoomFacility } from '../../types/domain';
import { buildWhatsAppUrl } from '../../utils/format';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Panorama360Viewer } from '../../components/facilities/Panorama360Viewer';
import { LocationMap } from '../../components/facilities/LocationMap';

export function FacilitiesLocationPage() {
  const {
    rooms,
    settings,
    qaList,
    activeCustomerThreadId,
    isStaffTyping,
    sendCustomerChatMessage,
    retryCustomerChatMessage,
  } = useBeautyFlow();
  const { user } = useAuth();

  const activeRooms = [...rooms.filter((r) => r.active)].sort(
    (a, b) => a.sequenceOrder - b.sequenceOrder
  );
  // Start naturally from Location 1 (Area Lahan Parkir) so visitors walk through sequentially
  const [selectedRoom, setSelectedRoom] = useState<RoomFacility>(activeRooms[0]);
  const [viewMode, setViewMode] = useState<'tour' | 'grid'>('tour');
  const [quickQuestion, setQuickQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const activeThread = qaList.find((q) => q.id === activeCustomerThreadId) ?? qaList[0];

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeThread?.messages.length, isStaffTyping]);

  const currentIdx = activeRooms.findIndex((r) => r.id === selectedRoom.id);
  const prevRoom = currentIdx > 0 ? activeRooms[currentIdx - 1] : null;
  const nextRoom = currentIdx < activeRooms.length - 1 ? activeRooms[currentIdx + 1] : null;

  const handleSelectRoomById = (roomId: string) => {
    const found = activeRooms.find((r) => r.id === roomId);
    if (found) {
      setSelectedRoom(found);
      setViewMode('tour');
    }
  };

  const waUrl = buildWhatsAppUrl(
    settings.whatsappAdminNumber,
    `Halo Admin ${settings.brandName}, saya ingin bertanya mengenai lokasi dan fasilitas salon di Bukit Cimanggu.`
  );

  const handleSendEmbeddedChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuestion.trim();
    if (!trimmed || sending) return;
    setQuickQuestion('');
    setSending(true);
    await sendCustomerChatMessage(
      user?.name ?? 'Pelanggan Aurelia',
      user?.email ?? 'Sesi Website',
      'Tanya Fasilitas & Lokasi',
      trimmed
    );
    setSending(false);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.16em] text-[#B97883] uppercase">
            VIRTUAL TOUR 360 DERAJAT · 9 AREA BERURUTAN
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[#463735] sm:text-4xl">
            Eksplorasi Area Parkir hingga Ruang Treatment
          </h1>
          <p className="mt-1 text-sm text-[#7C6B68]">
            Rasakan perjalanan masuk ke Aurelia House of Beauty mulai dari area parkir, pintu masuk gedung,
            resepsionis, hingga seluruh ruang perawatan secara interaktif 360°.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setViewMode((v) => (v === 'tour' ? 'grid' : 'tour'))}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D8CAC0] bg-white px-4 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
        >
          <Grid2x2 className="h-3.5 w-3.5 text-[#B97883]" />
          {viewMode === 'tour' ? 'Lihat Semua Daftar Ruangan (9)' : 'Kembali ke Tur 360°'}
        </button>
      </div>

      {/* Sequential 9-Stop Journey Stepper Bar */}
      <nav aria-label="Urutan perjalanan virtual tour" className="mt-5 overflow-x-auto pb-1">
        <ol className="flex min-w-max items-center gap-1.5">
          {activeRooms.map((room, idx) => {
            const isActive = selectedRoom.id === room.id && viewMode === 'tour';
            return (
              <li key={room.id} className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectRoomById(room.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-[#B97883] bg-[#B97883] text-white shadow-xs'
                      : 'border-[#E8DFD7] bg-white text-[#6B5A57] hover:border-[#E8C9CE] hover:text-[#463735]'
                  }`}
                >
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white text-[#B97883]' : 'bg-[#F7ECEE] text-[#9A5562]'
                    }`}
                  >
                    {room.sequenceOrder}
                  </span>
                  <span className="whitespace-nowrap">{room.name}</span>
                </button>
                {idx < activeRooms.length - 1 && (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#C5B7B1]" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* GRID OVERVIEW MODE (Back to Room List) OR FULL 360° VIRTUAL TOUR */}
      {viewMode === 'grid' ? (
        <section className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {activeRooms.map((room) => (
            <article
              key={room.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-[#EFE6DC]">
                <img
                  src={room.image}
                  alt={room.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute top-3 left-3 rounded-full bg-[#463735]/85 px-2.5 py-1 text-[10.5px] font-semibold text-white">
                  Lokasi {room.sequenceOrder} / {activeRooms.length}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h2 className="font-editorial text-xl font-semibold text-[#463735]">{room.name}</h2>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-[#6B5A57]">{room.description}</p>
                <button
                  type="button"
                  onClick={() => handleSelectRoomById(room.id)}
                  className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#B97883] text-xs font-semibold text-white hover:bg-[#A46570]"
                >
                  Jelajahi Ruangan 360°
                </button>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 rounded-2xl border border-[#E8DFD7] bg-white p-3.5 shadow-xs lg:col-span-8">
            <Panorama360Viewer
              room={selectedRoom}
              allRooms={activeRooms}
              onSelectRoom={handleSelectRoomById}
              onShowRoomList={() => setViewMode('grid')}
            />

            {/* Prominent Previous / Next Location Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] px-3.5 py-2.5 text-xs">
              <button
                type="button"
                disabled={!prevRoom}
                onClick={() => prevRoom && handleSelectRoomById(prevRoom.id)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3.5 font-semibold text-[#463735] hover:bg-[#F7ECEE] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ChevronLeft className="h-4 w-4" />
                {prevRoom ? `${prevRoom.sequenceOrder}. ${prevRoom.name}` : 'Awal Tur'}
              </button>

              <span className="font-semibold text-[#7C6B68]">
                Lokasi {selectedRoom.sequenceOrder} dari {activeRooms.length}
              </span>

              <button
                type="button"
                disabled={!nextRoom}
                onClick={() => nextRoom && handleSelectRoomById(nextRoom.id)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#B97883] px-3.5 font-semibold text-white hover:bg-[#A46570] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {nextRoom ? `${nextRoom.sequenceOrder}. ${nextRoom.name}` : 'Akhir Tur'}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-[#E8DFD7] bg-white p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold tracking-wider text-[#463735] uppercase">
                  Urutan Area &amp; Ruangan ({activeRooms.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className="text-[11px] font-semibold text-[#B97883] hover:underline"
                >
                  Semua Kartu
                </button>
              </div>
              <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-1">
                {activeRooms.map((room) => {
                  const active = selectedRoom.id === room.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => setSelectedRoom(room)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition-colors ${
                        active
                          ? 'border-[#B97883] bg-[#F7ECEE]/70'
                          : 'border-[#EFE6DC] bg-white hover:bg-[#FAF7F4]'
                      }`}
                    >
                      <img
                        src={room.image}
                        alt={room.name}
                        className="h-11 w-16 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#463735]">
                          {room.sequenceOrder}. {room.name}
                        </p>
                        <p className="truncate text-[10.5px] text-[#7C6B68]">Panorama Interior 360°</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#463735]">{selectedRoom.name}</h3>
                <StatusBadge tone="rose">#{selectedRoom.sequenceOrder}</StatusBadge>
              </div>
              <p className="mt-1.5 leading-relaxed text-[#6B5A57]">{selectedRoom.description}</p>
              <div className="mt-3">
                <p className="font-semibold text-[#463735]">Perlengkapan &amp; Fasilitas Area:</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#6B5A57]">
                  {selectedRoom.facilities.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
              <p className="mt-3 border-t border-[#F0E9E2] pt-3 text-[11px] text-[#7C6B68]">
                <strong className="text-[#463735]">Ketentuan Area:</strong> {selectedRoom.usageRules}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Bottom Split: Real Interactive Leaflet Map + Synchronized Live Q&A */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#463735]">
                Lokasi Salon — {settings.locationArea}
              </h2>
              <p className="text-xs text-[#7C6B68]">
                Klik marker untuk detail lokasi, geser peta, atau gunakan tombol zoom (+/-)
              </p>
            </div>
            <StatusBadge tone="green">Peta Interaktif</StatusBadge>
          </div>

          <div className="mt-4">
            <LocationMap
              brandName={settings.brandName}
              address={settings.address}
              hoursWeekday={settings.operatingHoursWeekday}
              hoursSunday={settings.operatingHoursSunday}
              latitude={settings.latitude}
              longitude={settings.longitude}
            />
          </div>

          <div className="mt-4 space-y-2 text-xs text-[#6B5A57]">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B97883]" />
              <span>{settings.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-[#B97883]" />
              <span>
                {settings.operatingHoursWeekday} · {settings.operatingHoursSunday}
              </span>
            </p>
            <p className="flex items-center gap-2">
              <Car className="h-4 w-4 shrink-0 text-[#B97883]" />
              <span>Info Parkir: Area parkir ruko Bukit Cimanggu City tersedia untuk kendaraan roda dua &amp; roda empat.</span>
            </p>
          </div>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            <a
              href={settings.mapExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#D8CAC0] bg-white px-4 py-2 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Buka Petunjuk Arah (Google Maps)
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#2F7D57] px-4 py-2 text-xs font-semibold text-white hover:bg-[#266747]"
            >
              <Phone className="h-3.5 w-3.5" />
              Chat WhatsApp Admin
            </a>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#7C6B68]">
            <Info className="h-3.5 w-3.5 shrink-0" />
            Percakapan WhatsApp berlangsung di aplikasi eksternal; untuk riwayat tercatat di website, gunakan panel Tanya Staf di samping.
          </p>
        </section>

        {/* Embedded Synchronized Live Chat Box */}
        <section className="flex h-[540px] flex-col overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white lg:col-span-5">
          <div className="flex items-center justify-between bg-[#463735] px-5 py-3.5 text-white">
            <div>
              <h2 className="text-sm font-semibold">Tanya Staf Aurelia</h2>
              <p className="text-[11px] text-[#E8DFD7]">
                Jam layanan: {settings.qaServiceHours} · {settings.qaEstimatedResponse}
              </p>
            </div>
            <StatusBadge tone="rose">{activeThread?.status ?? 'Online'}</StatusBadge>
          </div>

          <div
            ref={chatScrollRef}
            role="log"
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto bg-[#FAF7F4] p-4"
          >
            {activeThread?.messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl p-3 text-xs leading-relaxed ${
                  m.senderRole === 'customer'
                    ? 'ml-6 bg-[#F7ECEE] text-[#463735]'
                    : 'mr-6 border border-[#E8DFD7] bg-white text-[#463735]'
                }`}
              >
                <p className="mb-1 text-[10.5px] font-semibold text-[#7C6B68]">
                  {m.senderName} · {m.timestamp}
                </p>
                <p>{m.text}</p>
                {m.senderRole === 'customer' && (
                  <div className="mt-1 flex justify-end text-[10px]">
                    {m.deliveryStatus === 'failed' && m.clientMessageId ? (
                      <button
                        type="button"
                        onClick={() => retryCustomerChatMessage(activeThread.id, m.clientMessageId!)}
                        className="inline-flex items-center gap-1 font-semibold text-[#A83A4A]"
                      >
                        <RefreshCw className="h-2.5 w-2.5" /> Coba Lagi
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[#2F7D57]">
                        <CheckCheck className="h-2.5 w-2.5" /> Dibaca
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
            {isStaffTyping && (
              <div className="mr-6 inline-flex items-center gap-2 rounded-2xl border border-[#E8DFD7] bg-white px-3.5 py-2.5 text-xs text-[#7C6B68]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B97883]" />
                Staf Aurelia sedang mengetik...
              </div>
            )}
          </div>

          <form
            onSubmit={handleSendEmbeddedChat}
            className="flex items-center gap-2 border-t border-[#EFE6DC] bg-white p-3.5"
          >
            <label htmlFor="quick-qa" className="sr-only">
              Tulis pertanyaan untuk staf
            </label>
            <input
              id="quick-qa"
              type="text"
              value={quickQuestion}
              onChange={(e) => setQuickQuestion(e.target.value)}
              placeholder="Tulis pertanyaan layanan, lokasi, atau ruangan..."
              className="min-h-[40px] flex-1 rounded-xl border border-[#E8DFD7] px-3 text-xs"
            />
            <button
              type="submit"
              disabled={sending || !quickQuestion.trim()}
              aria-label="Kirim pertanyaan"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#B97883] text-white hover:bg-[#A46570] disabled:opacity-50"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
