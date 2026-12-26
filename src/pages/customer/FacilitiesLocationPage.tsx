import React, { useEffect, useRef, useState } from 'react';
import {
  Car,
  CheckCheck,
  Clock,
  ExternalLink,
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

  const activeRooms = rooms.filter((r) => r.active);
  const [selectedRoom, setSelectedRoom] = useState<RoomFacility>(activeRooms[1] ?? activeRooms[0]);
  const [quickQuestion, setQuickQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const activeThread = qaList.find((q) => q.id === activeCustomerThreadId) ?? qaList[0];

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeThread?.messages.length, isStaffTyping]);

  const handleSelectRoomById = (roomId: string) => {
    const found = activeRooms.find((r) => r.id === roomId);
    if (found) setSelectedRoom(found);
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
      <div>
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[#B97883] uppercase">
          GALERI FASILITAS &amp; EKSPLORASI 360 DERAJAT
        </p>
        <h1 className="font-editorial mt-1 text-3xl font-semibold text-[#463735] sm:text-4xl">
          Suasana Ruangan &amp; Virtual Room Tour 360°
        </h1>
        <p className="mt-1 text-sm text-[#7C6B68]">
          Putar ruangan ke segala arah dengan mouse atau sentuhan jari, perbesar tampilan, dan klik titik navigasi untuk berpindah antar ruangan.
        </p>
      </div>

      {/* Room Selector Tabs — All 7 Rooms Have Dedicated 360° Panorama */}
      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Pilih area ruangan salon">
        {activeRooms.map((room) => {
          const active = room.id === selectedRoom.id;
          return (
            <button
              key={room.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedRoom(room)}
              className={`min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#B97883] bg-[#B97883] text-white'
                  : 'border-[#E8DFD7] bg-white text-[#6B5A57] hover:border-[#E8C9CE]'
              }`}
            >
              {room.category}
            </button>
          );
        })}
      </div>

      {/* Real WebGL 360° Spherical Panorama Viewer + Room Cards */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white shadow-xs lg:col-span-8">
          <Panorama360Viewer
            room={selectedRoom}
            allRooms={activeRooms}
            onSelectRoom={handleSelectRoomById}
          />
        </div>

        {/* Right: Room Switcher Cards & Facility Info */}
        <div className="flex flex-col gap-3 lg:col-span-4">
          <div className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto pr-0.5">
            {activeRooms.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => setSelectedRoom(room)}
                className={`flex items-center gap-3 overflow-hidden rounded-xl border bg-white p-2 text-left transition-colors ${
                  selectedRoom.id === room.id
                    ? 'border-[#B97883] bg-[#F7ECEE]/45'
                    : 'border-[#E8DFD7] hover:bg-[#FAF7F4]'
                }`}
              >
                <img
                  src={room.image}
                  alt={room.name}
                  loading="lazy"
                  className="h-12 w-20 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#463735]">{room.name}</p>
                  <p className="text-[10.5px] text-[#7C6B68]">Tampilan 360° Interaktif</p>
                </div>
              </button>
            ))}
          </div>

          <div className="flex-1 rounded-2xl border border-[#E8DFD7] bg-white p-4 text-xs leading-relaxed">
            <h2 className="text-sm font-bold text-[#463735]">{selectedRoom.name}</h2>
            <p className="mt-1 text-[#6B5A57]">{selectedRoom.description}</p>
            <h3 className="mt-3 font-semibold text-[#463735]">Fasilitas Ruangan:</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#6B5A57]">
              {selectedRoom.facilities.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <p className="mt-3 border-t border-[#F0E9E2] pt-2.5 text-[11px] text-[#7C6B68]">
              <strong>Aturan Penggunaan:</strong> {selectedRoom.usageRules}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Split: REAL Interactive Leaflet Map + Synchronized Live Q&A Chat */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#463735]">
                Lokasi Salon — {settings.locationArea}
              </h2>
              <p className="text-[11px] text-[#7C6B68]">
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
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#D8CAC0] bg-white px-4 py-2 text-xs font-semibold text-[#463735] hover:bg-[#F8F4EF]"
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
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.nativeEvent.isComposing) e.preventDefault();
              }}
              placeholder="Tulis pertanyaan layanan, lokasi, atau ruangan..."
              className="min-h-[42px] flex-1 rounded-xl border border-[#E8DFD7] px-3 text-xs text-[#463735]"
            />
            <button
              type="submit"
              disabled={sending || !quickQuestion.trim()}
              aria-label="Kirim pertanyaan ke staf"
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
