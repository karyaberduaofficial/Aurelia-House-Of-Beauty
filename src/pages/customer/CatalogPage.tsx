import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock, Phone, Search, ShieldAlert, Sparkles } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import type { ServiceCategory, ServiceItem } from '../../types/domain';
import { buildWhatsAppUrl, formatIdr } from '../../utils/format';
import { BeautyReveal } from '../../components/motion/BeautyMotion';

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
  const [searchParams] = useSearchParams();
  const initialCat = searchParams.get('kategori') as 'Semua' | ServiceCategory | null;

  const [selectedCategory, setSelectedCategory] = useState<'Semua' | ServiceCategory>(
    initialCat && CATEGORIES.includes(initialCat) ? initialCat : 'Semua'
  );
  const [query, setQuery] = useState('');
  const activeServices = services.filter((s) => s.active);
  const [selectedService, setSelectedService] = useState<ServiceItem>(
    activeServices.find((s) => s.id === 'svc-hydrating-facial') ?? activeServices[0]
  );

  useEffect(() => {
    const param = searchParams.get('kategori') as 'Semua' | ServiceCategory | null;
    if (param && CATEGORIES.includes(param)) {
      setSelectedCategory(param);
    }
  }, [searchParams]);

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

  const leadItem = filtered[0];
  const restItems = filtered.slice(1);

  const waDetailUrl = buildWhatsAppUrl(
    settings.whatsappAdminNumber,
    `Halo Admin ${settings.brandName}, saya ingin bertanya mengenai layanan ${selectedService.name}.`
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Editorial Asymmetric Header */}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#E8DFD7] pb-6">
        <div className="max-w-xl">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B97883] uppercase">
            KATALOG KURASI · HARGA TRANSPARAN
          </p>
          <h1 className="font-editorial mt-1.5 text-3xl font-semibold text-[#463735] sm:text-5xl">
            Layanan Salon &amp; Wellness
          </h1>
          <p className="mt-2 text-sm text-[#6B5A57]">
            Estimasi durasi dan harga transparan sebelum treatment dimulai. Seluruh layanan kosmetik &amp;
            relaksasi bersifat non-medis.
          </p>
        </div>

        <search className="w-full sm:w-72">
          <label htmlFor="catalog-search" className="sr-only">
            Cari layanan salon atau wellness
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#7C6B68]" />
            <input
              id="catalog-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari facial, hair color, nail..."
              className="min-h-[44px] w-full rounded-full border border-[#E8DFD7] bg-white py-2 pr-4 pl-10 text-sm text-[#463735]"
            />
          </div>
        </search>
      </div>

      {/* Category Filter Pills */}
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
              className={`min-h-[40px] rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                active
                  ? 'border-[#B97883] bg-[#B97883] text-white shadow-xs'
                  : 'border-[#E8DFD7] bg-white text-[#6B5A57] hover:border-[#E8C9CE] hover:text-[#463735]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Editorial Varied Split Composition (Spotlight + Alternating List + Sticky Detail Panel) */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Editorial Lead Feature Card (Horizontal Split Composition) */}
          {leadItem && (
            <BeautyReveal variant="mask">
              <article
                onClick={() => setSelectedService(leadItem)}
                className={`editorial-hover-lift group grid cursor-pointer items-center gap-5 overflow-hidden rounded-[28px] border bg-white p-4 sm:grid-cols-12 ${
                  selectedService.id === leadItem.id
                    ? 'border-[#B97883] ring-2 ring-[#E8C9CE]'
                    : 'border-[#E8DFD7]'
                }`}
              >
                <div className="overflow-hidden rounded-[20px] bg-[#EFE6DC] sm:col-span-6">
                  <img
                    src={leadItem.image}
                    alt={leadItem.name}
                    className="aspect-[4/3] w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="sm:col-span-6 sm:pr-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F7ECEE] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#9A5562] uppercase">
                    <Sparkles className="h-3 w-3" /> Sorotan {leadItem.category}
                  </span>
                  <h2 className="font-editorial mt-2 text-2xl font-semibold text-[#463735] sm:text-3xl">
                    {leadItem.name}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6B5A57]">{leadItem.shortDescription}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-[#F0E9E2] pt-3 text-xs">
                    <span className="flex items-center gap-1 text-[#7C6B68]">
                      <Clock className="h-3.5 w-3.5" /> {leadItem.durationMinutes} mnt
                    </span>
                    <span className="tabular-nums text-sm font-bold text-[#463735]">
                      {leadItem.isStartingPrice ? `Mulai ${formatIdr(leadItem.price)}` : formatIdr(leadItem.price)}
                    </span>
                  </div>
                </div>
              </article>
            </BeautyReveal>
          )}

          {/* Editorial Alternating List & Compact Showcase (Breaks Uniform Box Template!) */}
          <div className="space-y-3.5">
            {restItems.map((svc, idx) => {
              const isSelected = selectedService.id === svc.id;
              const isImageRight = idx % 3 === 2;
              return (
                <BeautyReveal key={svc.id} delayMs={Math.min(idx * 45, 220)}>
                  <article
                    onClick={() => setSelectedService(svc)}
                    className={`editorial-hover-lift group flex cursor-pointer flex-col gap-4 overflow-hidden rounded-2xl border bg-white p-3.5 sm:flex-row sm:items-center ${
                      isImageRight ? 'sm:flex-row-reverse' : ''
                    } ${
                      isSelected
                        ? 'border-[#B97883] bg-[#FFFDFD] ring-2 ring-[#E8C9CE]'
                        : 'border-[#EFE6DC] hover:border-[#D8CAC0]'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-[#EFE6DC] sm:w-40">
                      <img
                        src={svc.image}
                        alt={svc.name}
                        loading="lazy"
                        className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-106"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-bold tracking-[0.14em] text-[#B97883] uppercase">
                          {svc.category}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] text-[#7C6B68]">
                          <Clock className="h-3 w-3" /> {svc.durationMinutes} mnt
                        </span>
                      </div>
                      <h2 className="font-editorial mt-0.5 text-xl font-semibold text-[#463735]">{svc.name}</h2>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#7C6B68]">
                        {svc.shortDescription}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="tabular-nums text-sm font-bold text-[#463735]">
                          {svc.isStartingPrice ? `Mulai ${formatIdr(svc.price)}` : formatIdr(svc.price)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B97883]">
                          Lihat rincian <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </article>
                </BeautyReveal>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="rounded-3xl border border-[#E8DFD7] bg-white p-8 text-center text-sm text-[#7C6B68]">
              Tidak ada layanan yang cocok dengan pencarian Anda.
            </div>
          )}
        </div>

        {/* Sticky Editorial Detail Layanan Sheet */}
        <aside
          aria-label="Detail Layanan Terpilih"
          className="sticky top-24 overflow-hidden rounded-[28px] border border-[#E8DFD7] bg-white shadow-sm lg:col-span-5"
        >
          <div className="relative aspect-[4/3] overflow-hidden bg-[#EFE6DC]">
            <img
              src={selectedService.image}
              alt={selectedService.name}
              className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-104"
            />
            <span className="absolute top-4 left-4 rounded-full bg-white/92 px-3 py-1 text-[10.5px] font-bold tracking-wider text-[#9A5562] uppercase backdrop-blur-xs">
              {selectedService.category}
            </span>
          </div>

          <div className="p-6">
            <h2 className="font-editorial text-3xl font-semibold text-[#463735]">{selectedService.name}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              <span className="tabular-nums font-bold text-[#463735]">
                {selectedService.isStartingPrice
                  ? `Mulai ${formatIdr(selectedService.price)}`
                  : formatIdr(selectedService.price)}
              </span>
              <span className="flex items-center gap-1 text-xs text-[#7C6B68]">
                <Clock className="h-3.5 w-3.5" />
                {selectedService.durationMinutes} mnt (+{selectedService.bufferMinutes} mnt jeda ruang)
              </span>
            </div>
            <p className="mt-2.5 inline-block rounded-full bg-[#FBF5EA] px-3 py-1 text-[11px] font-medium text-[#7A5422]">
              Harga final dikonfirmasi &amp; disetujui pelanggan sebelum treatment dimulai
            </p>

            <div className="mt-5 space-y-3.5 border-t border-[#F0E9E2] pt-4 text-xs leading-relaxed">
              <div>
                <h3 className="font-semibold text-[#463735]">Deskripsi &amp; Tujuan</h3>
                <p className="mt-0.5 text-[#6B5A57]">{selectedService.fullDescription}</p>
              </div>
              {selectedService.isStartingPrice && selectedService.priceFactors && (
                <div className="rounded-2xl border border-[#E8C9CE] bg-[#F7ECEE]/60 p-3">
                  <h3 className="flex items-center gap-1 font-semibold text-[#9A5562]">
                    <Sparkles className="h-3.5 w-3.5" /> Faktor Penentu Harga ("Mulai dari")
                  </h3>
                  <p className="mt-0.5 text-[#463735]">{selectedService.priceFactors}</p>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <h3 className="font-semibold text-[#463735]">Persiapan</h3>
                  <p className="mt-0.5 text-[#6B5A57]">{selectedService.preparation}</p>
                </div>
                <div>
                  <h3 className="font-semibold text-[#463735]">Aftercare</h3>
                  <p className="mt-0.5 text-[#6B5A57]">{selectedService.aftercare}</p>
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-[#463735]">Produk Utama</h3>
                <p className="mt-0.5 text-[#6B5A57]">{selectedService.keyProducts}</p>
              </div>

              <div className="rounded-2xl border border-[#F1D9B3] bg-[#FDF5E8] p-3 text-[#7A5422]">
                <p className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <strong>Batasan Non-Medis:</strong> {selectedService.cautions}
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Link
                to={`/booking?service=${selectedService.id}`}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#B97883] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#A46570]"
              >
                Booking Layanan Ini
              </Link>
              <a
                href={waDetailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#D8CAC0] bg-white px-4 py-2.5 text-xs font-semibold text-[#463735] hover:bg-[#F8F4EF]"
              >
                <Phone className="h-3.5 w-3.5 text-[#2F7D57]" />
                Tanya WhatsApp
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
