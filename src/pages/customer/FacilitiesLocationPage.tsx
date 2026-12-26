import { useState } from 'react';
import { Compass, ExternalLink, MapPin, Phone, Clock, Car, Info, Send } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import type { RoomFacility } from '../../types/domain';
import { buildWhatsAppUrl } from '../../utils/format';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function FacilitiesLocationPage() {
  const { rooms, settings, submitCustomerQuestion, qaList } = useBeautyFlow();
  const activeRooms = rooms.filter((r) => r.active);
  const [selectedRoom, setSelectedRoom] = useState<RoomFacility>(activeRooms[0]);
  const [panOffset, setPanOffset] = useState(50);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
  const [quickQuestion, setQuickQuestion] = useState('');

  const waUrl = buildWhatsAppUrl(
    settings.whatsappAdminNumber,
    `Halo Admin ${settings.brandName}, saya ingin bertanya mengenai lokasi dan fasilitas salon di Bukit Cimanggu.`
  );

  const sampleThread = qaList[2] ?? qaList[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Room Tour Header (Matches Screen 04 Top) */}
      <div>
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[#B97883] uppercase">
          GALERI FASILITAS &amp; VIRTUAL ROOM TOUR
        </p>
        <h1 className="font-editorial mt-1 text-3xl font-semibold text-[#463735] sm:text-4xl">
          Suasana Ruangan &amp; Virtual Room Tour
        </h1>
        <p className="mt-1 text-sm text-[#7C6B68]">
          Jelajahi area salon dan ruang wellness kami sebelum berkunjung. Media tidak menampilkan wajah pelanggan.
        </p>
      </div>

      {/* Room Filter Tabs */}
      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Pilih area ruangan salon">
        {activeRooms.map((room) => {
          const active = room.id === selectedRoom.id;
          return (
            <button
              key={room.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSelectedRoom(room);
                setActiveHotspot(null);
                setPanOffset(50);
              }}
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

      {/* 360° Interactive Viewer + Side Thumbnails */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white lg:col-span-8">
          <div className="relative aspect-[16/9] overflow-hidden bg-[#EFE6DC]">
            <img
              src={selectedRoom.image}
              alt={`${selectedRoom.name} — ${selectedRoom.imageLabel}`}
              style={{ objectPosition: `${panOffset}% 50%` }}
              className="h-full w-full scale-[1.08] object-cover transition-all duration-300"
            />
            <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#463735] shadow-xs">
              {selectedRoom.imageLabel}
            </span>

            {selectedRoom.has360Preview && (
              <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#463735]/85 px-3 py-1 text-[11px] font-semibold text-white">
                <Compass className="h-3.5 w-3.5 text-[#E8C9C9]" />
                360° Tour Preview
              </span>
            )}

            {/* Interactive Hotspots */}
            {selectedRoom.hotspots.map((hs) => (
              <button
                key={hs.label}
                type="button"
                onClick={() => setActiveHotspot(activeHotspot === hs.label ? null : hs.label)}
                style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
                aria-label={`Info fasilitas: ${hs.label}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#B97883] p-2 text-white shadow-md transition-transform hover:scale-110"
              >
                <span className="block h-2 w-2 rounded-full bg-white" />
              </button>
            ))}

            {activeHotspot && (
              <div className="absolute inset-x-4 bottom-4 rounded-xl border border-[#E8DFD7] bg-white/95 p-3 text-xs shadow-lg">
                <p className="font-bold text-[#463735]">{activeHotspot}</p>
                <p className="mt-0.5 text-[#6B5A57]">
                  {selectedRoom.hotspots.find((h) => h.label === activeHotspot)?.detail}
                </p>
              </div>
            )}
          </div>

          {selectedRoom.has360Preview && (
            <div className="flex items-center gap-3 border-t border-[#EFE6DC] bg-[#FAF7F4] px-4 py-2.5 text-xs">
              <label htmlFor="pan-360" className="font-medium text-[#6B5A57] whitespace-nowrap">
                Geser Sudut Pandang 360°
              </label>
              <input
                id="pan-360"
                type="range"
                min={10}
                max={90}
                value={panOffset}
                onChange={(e) => setPanOffset(Number(e.target.value))}
                className="w-full accent-[#B97883]"
              />
            </div>
          )}
        </div>

        {/* Right side: Room Thumbnails & Facility Info */}
        <div className="flex flex-col gap-3 lg:col-span-4">
          <div className="grid grid-cols-3 gap-2.5 lg:grid-cols-1">
            {activeRooms.slice(3, 6).map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => setSelectedRoom(room)}
                className={`flex items-center gap-3 overflow-hidden rounded-xl border bg-white p-2 text-left transition-colors ${
                  selectedRoom.id === room.id ? 'border-[#B97883] bg-[#F7ECEE]/30' : 'border-[#E8DFD7] hover:bg-[#FAF7F4]'
                }`}
              >
                <img
                  src={room.image}
                  alt={room.name}
                  loading="lazy"
                  className="h-14 w-20 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#463735]">{room.name}</p>
                  <p className="text-[10.5px] text-[#7C6B68]">Ilustrasi · Klik tinjau</p>
                </div>
              </button>
            ))}
          </div>

          <div className="flex-1 rounded-2xl border border-[#E8DFD7] bg-white p-4 text-xs leading-relaxed">
            <h2 className="text-sm font-bold text-[#463735]">{selectedRoom.name}</h2>
            <p className="mt-1 text-[#6B5A57]">{selectedRoom.description}</p>
            <h3 className="mt-3 font-semibold text-[#463735]">Fasilitas Tersedia:</h3>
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

      {/* Bottom Split: Bukit Cimanggu Map + Embedded Q&A Panel (Matches Screen 04 Bottom) */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-[#463735]">
              Lokasi Salon — {settings.locationArea}
            </h2>
            {!settings.coordinatesVerified && (
              <StatusBadge tone="amber">Koordinat Simulasi · Wajib Verifikasi Owner</StatusBadge>
            )}
          </div>

          {/* Clean stylized map card (never publishes unverified fake coordinates as final) */}
          <div className="relative mt-4 flex h-48 flex-col items-center justify-center overflow-hidden rounded-xl border border-[#E8DFD7] bg-[#F5F1EB] p-4 text-center">
            <div
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #D8CAC0 1px, transparent 1px), linear-gradient(to bottom, #D8CAC0 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />
            <div className="relative z-10 flex flex-col items-center">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#B97883] text-white shadow-md">
                <MapPin className="h-5 w-5" />
              </span>
              <p className="mt-2 text-sm font-bold text-[#463735]">Bukit Cimanggu, Tanah Sareal, Kota Bogor</p>
              <span className="mt-1 rounded-full border border-[#E8DFD7] bg-white/95 px-3 py-0.5 text-[11px] text-[#7C6B68]">
                {settings.coordinatesVerified
                  ? 'Koordinat Terverifikasi Owner'
                  : 'Area Simulasi — Pin koordinat akurat diaktifkan setelah verifikasi Owner'}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-2 text-xs text-[#6B5A57]">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B97883]" />
              <span>{settings.addressExample}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-[#B97883]" />
              <span>
                {settings.operatingHoursWeekday} · {settings.operatingHoursSunday}
              </span>
            </p>
            <p className="flex items-center gap-2">
              <Car className="h-4 w-4 shrink-0 text-[#B97883]" />
              <span>Info Parkir: Area parkir ruko Bukit Cimanggu City tersedia untuk mobil &amp; motor (Simulasi).</span>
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
            Tombol WhatsApp membuka aplikasi eksternal ({settings.whatsappIsDummy ? 'Nomor Dummy Simulasi' : 'Nomor Resmi'}) dan tidak otomatis menjadi tiket Q&amp;A website.
          </p>
        </section>

        {/* Embedded Q&A Preview Box */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white lg:col-span-5">
          <div className="flex items-center justify-between bg-[#463735] px-5 py-3.5 text-white">
            <div>
              <h2 className="text-sm font-semibold">Tanya Staf {settings.brandName.split(' ')[0]}</h2>
              <p className="text-[11px] text-[#E8DFD7]">
                Jam layanan: {settings.qaServiceHours} · Est. {settings.qaEstimatedResponse}
              </p>
            </div>
            <StatusBadge tone="rose">{sampleThread.status}</StatusBadge>
          </div>

          <div className="flex-1 space-y-3 bg-[#FAF7F4] p-4">
            {sampleThread.messages.map((m) => (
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
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickQuestion.trim()) return;
              const res = submitCustomerQuestion('Pengunjung Halaman Lokasi', 'Sesi Website', 'Tanya Fasilitas & Lokasi', quickQuestion);
              if (res.ok) setQuickQuestion('');
            }}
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
              placeholder="Tulis pertanyaan layanan atau ruangan..."
              className="min-h-[42px] flex-1 rounded-xl border border-[#E8DFD7] px-3 text-xs text-[#463735]"
            />
            <button
              type="submit"
              aria-label="Kirim pertanyaan ke inbox staf"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#B97883] text-white hover:bg-[#A46570]"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
