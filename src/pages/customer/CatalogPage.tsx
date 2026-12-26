import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Phone, Search, ShieldAlert, Sparkles } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import type { ServiceCategory, ServiceItem } from '../../types/domain';
import { buildWhatsAppUrl, formatIdr } from '../../utils/format';

const CATEGORIES: ('Semua' | ServiceCategory)[] = [
  'Semua',
  'Hair',
  'Hair Coloring',
  'Nail',
  'Facial',
  'Brow & Lash',
  'Body & Wellness',
];

export function CatalogPage() {
  const { services, settings } = useBeautyFlow();
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | ServiceCategory>('Semua');
  const [query, setQuery] = useState('');
  const activeServices = services.filter((s) => s.active);
  const [selectedService, setSelectedService] = useState<ServiceItem>(
    activeServices.find((s) => s.id === 'svc-hydrating-facial') ?? activeServices[0]
  );

  const filtered = activeServices.filter((s) => {
    const matchCat = selectedCategory === 'Semua' || s.category === selectedCategory;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.shortDescription.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const waDetailUrl = buildWhatsAppUrl(
    settings.whatsappAdminNumber,
    `Halo Admin ${settings.brandName}, saya ingin bertanya mengenai layanan ${selectedService.name}.`
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-[#463735] sm:text-4xl">
            Katalog Layanan Salon &amp; Wellness
          </h1>
          <p className="mt-1 text-sm text-[#7C6B68]">
            Harga simulasi transparan &amp; estimasi durasi jelas. Seluruh layanan kosmetik/wellness bersifat non-medis.
          </p>
        </div>

        <search className="w-full sm:w-72">
          <label htmlFor="catalog-search" className="sr-only">
            Cari layanan salon atau wellness
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7C6B68]" />
            <input
              id="catalog-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari facial, hair color, nail..."
              className="min-h-[44px] w-full rounded-xl border border-[#E8DFD7] bg-white py-2 pr-3 pl-10 text-sm text-[#463735]"
            />
          </div>
        </search>
      </div>

      {/* Category Pills (Matches Screen 02) */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter kategori layanan">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[40px] rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#B97883] bg-[#B97883] text-white'
                  : 'border-[#E8DFD7] bg-white text-[#6B5A57] hover:border-[#E8C9CE] hover:text-[#463735]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Main Split: Catalog Grid (Left) + Sticky Detail Panel (Right) — Matches Screen 02 */}
      <div className="mt-7 grid items-start gap-7 lg:grid-cols-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7 xl:grid-cols-3">
          {filtered.map((svc) => {
            const isSelected = selectedService.id === svc.id;
            return (
              <article
                key={svc.id}
                onClick={() => setSelectedService(svc)}
                className={`cursor-pointer overflow-hidden rounded-2xl border bg-white transition-all ${
                  isSelected
                    ? 'border-[#B97883] ring-2 ring-[#E8C9CE]'
                    : 'border-[#E8DFD7] hover:border-[#D8CAC0] hover:shadow-xs'
                }`}
              >
                <div className="relative aspect-[4/3] bg-[#EFE6DC]">
                  <img
                    src={svc.image}
                    alt={svc.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-2 right-2 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-medium text-[#6B5A57]">
                    Ilustrasi
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="inline-block rounded-full bg-[#F7ECEE] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#9A5562] uppercase">
                    {svc.category}
                  </span>
                  <h2 className="mt-1.5 text-sm font-semibold text-[#463735]">{svc.name}</h2>
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-[#7C6B68]">
                    {svc.shortDescription}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-[#F0E9E2] pt-2.5 text-xs">
                    <span className="text-[#7C6B68]">{svc.durationMinutes} mnt</span>
                    <span className="tabular-nums font-bold text-[#463735]">
                      {svc.isStartingPrice ? `Mulai ${formatIdr(svc.price)}` : formatIdr(svc.price)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full rounded-2xl border border-[#E8DFD7] bg-white p-8 text-center text-sm text-[#7C6B68]">
              Tidak ada layanan yang cocok dengan pencarian Anda.
            </div>
          )}
        </div>

        {/* Sticky Detail Layanan Panel (Matches Screen 02 Right Column) */}
        <aside
          aria-label="Detail Layanan Terpilih"
          className="sticky top-24 overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white shadow-xs lg:col-span-5"
        >
          <div className="border-b border-[#EFE6DC] px-5 py-3.5">
            <p className="text-xs font-semibold text-[#7C6B68]">Detail Layanan</p>
          </div>
          <div className="p-5">
            <div className="relative overflow-hidden rounded-xl border border-[#EFE6DC]">
              <img
                src={selectedService.image}
                alt={selectedService.name}
                className="aspect-[4/3] w-full object-cover"
              />
              <span className="absolute right-2.5 bottom-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[10.5px] font-medium text-[#463735]">
                {selectedService.imageLabel}
              </span>
            </div>

            <div className="mt-4">
              <span className="inline-block rounded-full bg-[#F7ECEE] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#9A5562] uppercase">
                {selectedService.category}
              </span>
              <h2 className="font-editorial mt-1.5 text-3xl font-semibold text-[#463735]">
                {selectedService.name}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                <span className="tabular-nums font-bold text-[#463735]">
                  {selectedService.isStartingPrice
                    ? `Mulai ${formatIdr(selectedService.price)}`
                    : formatIdr(selectedService.price)}
                </span>
                <span className="flex items-center gap-1 text-xs text-[#7C6B68]">
                  <Clock className="h-3.5 w-3.5" />
                  Estimasi {selectedService.durationMinutes} menit (+{selectedService.bufferMinutes} mnt jeda ruang)
                </span>
              </div>
              <p className="mt-2 inline-block rounded-lg bg-[#FBF5EA] px-2.5 py-1 text-[11px] font-medium text-[#7A5422]">
                Harga final dikonfirmasi &amp; disetujui pelanggan sebelum treatment dimulai
              </p>
            </div>

            <div className="mt-4 space-y-3 border-t border-[#F0E9E2] pt-4 text-xs leading-relaxed">
              <div>
                <h3 className="font-semibold text-[#463735]">Deskripsi &amp; Tujuan</h3>
                <p className="mt-0.5 text-[#6B5A57]">{selectedService.fullDescription}</p>
              </div>
              {selectedService.isStartingPrice && selectedService.priceFactors && (
                <div className="rounded-xl border border-[#E8C9CE] bg-[#F7ECEE]/60 p-3">
                  <h3 className="flex items-center gap-1 font-semibold text-[#9A5562]">
                    <Sparkles className="h-3.5 w-3.5" /> Faktor Penentu Harga ("Mulai dari")
                  </h3>
                  <p className="mt-0.5 text-[#463735]">{selectedService.priceFactors}</p>
                </div>
              )}
              <div>
                <h3 className="font-semibold text-[#463735]">Persiapan Sebelum Treatment</h3>
                <p className="mt-0.5 text-[#6B5A57]">{selectedService.preparation}</p>
              </div>
              <div>
                <h3 className="font-semibold text-[#463735]">Instruksi Aftercare</h3>
                <p className="mt-0.5 text-[#6B5A57]">{selectedService.aftercare}</p>
              </div>
              <div>
                <h3 className="font-semibold text-[#463735]">Produk Utama</h3>
                <p className="mt-0.5 text-[#6B5A57]">{selectedService.keyProducts}</p>
              </div>

              <div className="rounded-xl border border-[#F1D9B3] bg-[#FDF5E8] p-3 text-[#7A5422]">
                <p className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <strong>Perhatian &amp; Batasan Non-Medis:</strong> {selectedService.cautions}
                  </span>
                </p>
              </div>

              <p className="text-[11px] text-[#7C6B68]">
                <strong>Kebijakan:</strong> {selectedService.depositPolicy} · Reschedule maks. H-
                {settings.maxRescheduleHours} jam · Penugasan staf dilakukan oleh salon.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Link
                to={`/booking?service=${selectedService.id}`}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#B97883] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#A46570]"
              >
                Booking Layanan Ini
              </Link>
              <a
                href={waDetailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#D8CAC0] bg-white px-4 py-2.5 text-xs font-semibold text-[#463735] hover:bg-[#F8F4EF]"
              >
                <Phone className="h-3.5 w-3.5 text-[#2F7D57]" />
                Tanya via WhatsApp
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
