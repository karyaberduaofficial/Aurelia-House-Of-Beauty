import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Flower2,
  MapPin,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { formatIdr } from '../../utils/format';
import { BeautyReveal, CurvedDivider } from '../../components/motion/BeautyMotion';

const MARQUEE_PILLARS = [
  'Hair Styling & Spa',
  'Ammonia-Free Hair Coloring',
  'Hygienic Nail Care & Gel Art',
  'Hydrating Cosmetic Facial',
  'Natural Brow & Lash Lift',
  'Private Wellness Relaxation',
  'Transparansi Harga & Durasi',
  'Tim Profesional Perempuan',
];

const HERO_EDITORIAL_SLIDES = [
  {
    src: '/images/hero-salon-hd.webp',
    tag: 'Aurelia Sanctuary · Bukit Cimanggu',
    caption: 'Ruang Perawatan Hangat & Privat',
  },
  {
    src: '/images/tour-03-reception.webp',
    tag: 'Area Resepsionis & Lounge',
    caption: 'Sambutan Elegan Sebelum Treatment',
  },
  {
    src: '/images/tour-09-body-wellness.webp',
    tag: 'Body & Wellness Suite',
    caption: 'Relaksasi Non-Medis yang Menenangkan',
  },
];

export function LandingPage() {
  const { settings, services, staff, reviews, rooms, membershipConfig } = useBeautyFlow();
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);

  const featuredServices = services.filter((s) => s.active && s.featured).slice(0, 4);
  const leadFeatured = featuredServices[0] ?? services[0];
  const secondaryFeatured = featuredServices.slice(1, 4);

  // Smooth automatic editorial image crossfade on Hero (respecting prefers-reduced-motion)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % HERO_EDITORIAL_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, []);

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 16, y: ny * 11 });
  };

  return (
    <div>
      {/* 1. EXPRESSIVE ASYMMETRIC EDITORIAL HERO WITH ARCHED PHOTOGRAPHY & OVERLAPPING CAMEO */}
      <section
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={() => setParallax({ x: 0, y: 0 })}
        className="animate-gradient-silk relative overflow-hidden bg-gradient-to-br from-[#FBF7F2] via-[#F7ECEE]/55 to-[#F3EBE2]"
      >
        {/* Soft continuous ambient champagne & rose-petal organic glows */}
        <div
          aria-hidden="true"
          className="animate-ambient-aura pointer-events-none absolute -top-28 right-1/4 h-96 w-96 rounded-full bg-[#E8C9C9]/45 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-ambient-aura pointer-events-none absolute -bottom-24 left-8 h-80 w-80 rounded-full bg-[#C9AE83]/28 blur-3xl"
          style={{ animationDelay: '-7s' }}
        />

        {/* Delicate decorative botanical line accent */}
        <div
          aria-hidden="true"
          className="animate-petal-soft pointer-events-none absolute top-14 right-8 hidden text-[#C9AE83]/35 lg:block"
        >
          <Flower2 className="h-24 w-24 stroke-[0.9]" />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-12 lg:pt-16 lg:pb-24">
          {/* Left Editorial Typography & Philosophy */}
          <div className="lg:col-span-6">
            <p className="animate-reveal-right inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] text-[#9A5562] uppercase">
              <span className="h-px w-8 bg-[#B97883]" />
              BEAUTY SALON &amp; WELLNESS · {settings.locationArea.toUpperCase()}
            </p>
            <h1
              className="animate-reveal-up font-editorial mt-4 text-4xl leading-[1.03] font-semibold tracking-tight text-[#463735] sm:text-5xl lg:text-[62px]"
              style={{ animationDelay: '90ms' }}
            >
              {settings.heroHeadline}
            </h1>
            <p
              className="animate-reveal-up mt-5 max-w-lg text-base leading-relaxed text-[#6B5A57]"
              style={{ animationDelay: '180ms' }}
            >
              {settings.heroSubtitle}
            </p>

            <div
              className="animate-reveal-up mt-8 flex flex-wrap items-center gap-3.5"
              style={{ animationDelay: '260ms' }}
            >
              <Link
                to="/booking"
                className="inline-flex min-h-[50px] items-center gap-2.5 rounded-full bg-[#B97883] px-7 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#A46570] hover:shadow-md"
              >
                Booking Sekarang
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/layanan"
                className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-[#D8CAC0] bg-white/90 px-6 py-3 text-sm font-semibold text-[#463735] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#B97883] hover:bg-white"
              >
                Jelajahi Katalog
              </Link>
            </div>

            {/* Borderless Editorial Trust Strip (No Boxy Cards!) */}
            <div
              id="filosofi"
              className="animate-reveal-up mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-[#E4D7CC] pt-6 text-xs"
              style={{ animationDelay: '340ms' }}
            >
              <div>
                <p className="font-editorial text-lg font-semibold text-[#463735]">Harga Transparan</p>
                <p className="text-[#7C6B68]">Estimasi jelas sejak awal</p>
              </div>
              <div>
                <p className="font-editorial text-lg font-semibold text-[#463735]">Tim Perempuan</p>
                <p className="text-[#7C6B68]">Penugasan berbasis keahlian</p>
              </div>
              <div>
                <p className="font-editorial text-lg font-semibold text-[#463735]">Wellness Non-Medis</p>
                <p className="text-[#7C6B68]">Privasi &amp; higienitas utama</p>
              </div>
            </div>
          </div>

          {/* Right Layered Organic Arched Composition with Overlapping Cameo & Smooth Crossfade */}
          <div className="relative lg:col-span-6">
            <div
              className="relative mx-auto max-w-xl transition-transform duration-500 ease-out"
              style={{ transform: `translate3d(${parallax.x * 0.4}px, ${parallax.y * 0.4}px, 0)` }}
            >
              {/* Primary Arched Editorial Frame */}
              <div className="arch-frame relative overflow-hidden border-2 border-white bg-[#EFE6DC] shadow-xl">
                <div className="relative aspect-[4/4.3] w-full overflow-hidden">
                  {HERO_EDITORIAL_SLIDES.map((slide, idx) => (
                    <img
                      key={slide.src}
                      src={slide.src}
                      alt={slide.caption}
                      fetchPriority={idx === 0 ? 'high' : 'auto'}
                      className={`animate-ken-burns absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-1000 ${
                        heroSlideIdx === idx ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  ))}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#3B2C2A]/60 via-transparent to-[#3B2C2A]/10" />

                  {/* Bottom Atmospheric Story Tag inside Arch (positioned cleanly above floating cameo) */}
                  <div className="absolute inset-x-5 bottom-12 flex items-end justify-between gap-3 text-white sm:inset-x-6 sm:bottom-14">
                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.18em] text-[#F7ECEE] uppercase">
                        {HERO_EDITORIAL_SLIDES[heroSlideIdx].tag}
                      </p>
                      <p className="font-editorial mt-0.5 text-xl font-semibold sm:text-2xl">
                        {HERO_EDITORIAL_SLIDES[heroSlideIdx].caption}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 pb-1">
                      {HERO_EDITORIAL_SLIDES.map((s, idx) => (
                        <button
                          key={s.src}
                          type="button"
                          onClick={() => setHeroSlideIdx(idx)}
                          aria-label={`Tampilkan foto ${idx + 1}`}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            heroSlideIdx === idx ? 'w-6 bg-white' : 'w-1.5 bg-white/50'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Overlapping Editorial Cameo (Bottom-Left, clear of arch caption) */}
              <div
                className="hidden items-center gap-3 rounded-full border border-[#E8DFD7] bg-white/96 py-2 pr-5 pl-2 shadow-lg backdrop-blur-md sm:absolute sm:-bottom-6 sm:-left-6 sm:flex"
                style={{ transform: `translate3d(${parallax.x * -0.45}px, ${parallax.y * -0.35}px, 0)` }}
              >
                <img
                  src="/images/svc-hydrating-facial.webp"
                  alt="Hydrating Facial Aurelia"
                  className="h-12 w-12 rounded-full object-cover ring-2 ring-[#F7ECEE]"
                />
                <div>
                  <p className="text-[10px] font-bold tracking-wider text-[#B97883] uppercase">Signature Ritual</p>
                  <p className="text-xs font-bold text-[#463735]">Hydrating Facial · Rp325.000</p>
                </div>
              </div>

              {/* Overlapping Floating Tour Pill (Top-Right) */}
              <Link
                to="/ruangan"
                className="absolute top-6 right-5 inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/92 px-4 py-2 text-xs font-semibold text-[#463735] shadow-md backdrop-blur-md transition-transform duration-300 hover:scale-105"
              >
                <Compass className="h-3.5 w-3.5 text-[#B97883]" />
                Virtual Tour 9 Area 360°
              </Link>
            </div>
          </div>
        </div>

        {/* Continuous Automatic Horizontal Beauty Pillars Ribbon */}
        <div className="overflow-hidden border-t border-[#E8DFD7]/80 bg-white/80 py-3.5">
          <div className="animate-marquee-track flex items-center gap-10 text-xs font-medium tracking-wide text-[#6B5A57]">
            {[...MARQUEE_PILLARS, ...MARQUEE_PILLARS].map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-3 whitespace-nowrap">
                <Sparkles className="h-3.5 w-3.5 text-[#C9AE83]" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2. EDITORIAL MAGAZINE FEATURED TREATMENTS (Asymmetric Lead Spotlight + Staggered Trio — NOT 4 Uniform Boxes!) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-22">
        <BeautyReveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B97883] uppercase">
                KURASI PERAWATAN PILIHAN
              </p>
              <h2 className="font-editorial mt-2 text-3xl leading-tight font-semibold text-[#463735] sm:text-5xl">
                Ritual Kecantikan untuk Keseimbangan Diri
              </h2>
            </div>
            <Link
              to="/layanan"
              className="inline-flex items-center gap-2 border-b border-[#B97883] pb-1 text-sm font-semibold text-[#9A5562] transition-colors hover:text-[#463735]"
            >
              Lihat Semua {services.filter((s) => s.active).length} Treatment
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </BeautyReveal>

        {/* Asymmetric Split Signature Spotlight */}
        {leadFeatured && (
          <BeautyReveal variant="mask" className="mt-10">
            <div className="grid items-center gap-8 overflow-hidden rounded-[32px] bg-white p-4 shadow-sm sm:p-6 lg:grid-cols-12 lg:p-8">
              <div className="overflow-hidden rounded-[24px] bg-[#EFE6DC] lg:col-span-7">
                <img
                  src={leadFeatured.image}
                  alt={leadFeatured.name}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover object-center transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="px-2 lg:col-span-5 lg:px-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7ECEE] px-3 py-1 text-[10.5px] font-bold tracking-wider text-[#9A5562] uppercase">
                  <Sparkles className="h-3 w-3" /> {leadFeatured.category} · Paling Diminati
                </span>
                <h3 className="font-editorial mt-3 text-3xl font-semibold text-[#463735] sm:text-4xl">
                  {leadFeatured.name}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#6B5A57]">
                  {leadFeatured.fullDescription}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-6 border-y border-[#EFE6DC] py-4 text-xs">
                  <div>
                    <span className="text-[#7C6B68]">Estimasi Durasi</span>
                    <p className="mt-0.5 flex items-center gap-1 font-bold text-[#463735]">
                      <Clock className="h-3.5 w-3.5 text-[#B97883]" /> {leadFeatured.durationMinutes} Menit
                    </p>
                  </div>
                  <div>
                    <span className="text-[#7C6B68]">Tarif Transparan</span>
                    <p className="mt-0.5 tabular-nums text-base font-bold text-[#463735]">
                      {leadFeatured.isStartingPrice
                        ? `Mulai ${formatIdr(leadFeatured.price)}`
                        : formatIdr(leadFeatured.price)}
                    </p>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to={`/booking?service=${leadFeatured.id}`}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#B97883] px-6 text-xs font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#A46570]"
                  >
                    Jadwalkan Treatment <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    to="/layanan"
                    className="inline-flex min-h-[44px] items-center rounded-full border border-[#E8DFD7] px-5 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
                  >
                    Lihat Detail
                  </Link>
                </div>
              </div>
            </div>
          </BeautyReveal>
        )}

        {/* Staggered Editorial Trio (Organic Rhythmic Offset) */}
        <div className="mt-10 grid gap-7 md:grid-cols-3">
          {secondaryFeatured.map((svc, idx) => (
            <BeautyReveal
              key={svc.id}
              variant="zoom"
              delayMs={idx * 120}
              className={idx === 1 ? 'md:mt-8' : ''}
            >
              <article className="editorial-hover-lift group flex h-full flex-col overflow-hidden rounded-[26px] border border-[#EFE6DC] bg-white">
                <div className="overflow-hidden bg-[#EFE6DC]">
                  <img
                    src={svc.image}
                    alt={svc.name}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover object-center transition-transform duration-700 group-hover:scale-106"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-[10.5px] font-semibold tracking-[0.14em] text-[#B97883] uppercase">
                    {svc.category}
                  </span>
                  <h3 className="font-editorial mt-1 text-2xl font-semibold text-[#463735]">{svc.name}</h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#7C6B68]">
                    {svc.shortDescription}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-[#F0E9E2] pt-3.5 text-xs">
                    <span className="flex items-center gap-1 text-[#7C6B68]">
                      <Clock className="h-3.5 w-3.5" /> {svc.durationMinutes} mnt
                    </span>
                    <span className="tabular-nums text-sm font-bold text-[#463735]">
                      {svc.isStartingPrice ? `Mulai ${formatIdr(svc.price)}` : formatIdr(svc.price)}
                    </span>
                  </div>
                  <Link
                    to={`/booking?service=${svc.id}`}
                    className="mt-3.5 inline-flex min-h-[40px] w-full items-center justify-center rounded-full border border-[#E8C9CE] bg-[#F7ECEE]/70 text-xs font-semibold text-[#9A5562] transition-colors hover:bg-[#B97883] hover:text-white"
                  >
                    Pilih &amp; Booking
                  </Link>
                </div>
              </article>
            </BeautyReveal>
          ))}
        </div>
      </section>

      {/* 3. IMMERSIVE FULL-WIDTH VIRTUAL TOUR SANCTUARY BAND */}
      <CurvedDivider fill="#382A29" />
      <section className="relative overflow-hidden bg-gradient-to-br from-[#382A29] via-[#463534] to-[#2E2120] py-16 text-white lg:py-22">
        <div
          aria-hidden="true"
          className="animate-ambient-aura pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[#B97883]/25 blur-3xl"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <BeautyReveal variant="left" className="lg:col-span-5">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#E6CFA8] uppercase">
              VIRTUAL TOUR 360° · 9 AREA BERURUTAN
            </p>
            <h2 className="font-editorial mt-2 text-3xl leading-tight font-semibold text-[#FAF6F1] sm:text-5xl">
              Rasakan Ketenangan Setiap Ruangan Sebelum Berkunjung
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#DFD4CC]">
              Jelajahi fasilitas salon kami secara berurutan — dari Area Lahan Parkir, Pintu Masuk Gedung,
              Resepsionis, hingga 6 ruang treatment khusus dalam panorama 360° interaktif.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-[11px] text-[#E6CFA8]">
              {rooms.slice(0, 5).map((r) => (
                <span key={r.id} className="rounded-full border border-white/15 bg-white/8 px-3 py-1">
                  {r.sequenceOrder}. {r.name}
                </span>
              ))}
              <span className="rounded-full border border-[#C9AE83]/45 bg-[#C9AE83]/15 px-3 py-1 font-semibold">
                +4 Ruang Lainnya
              </span>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/ruangan"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#C9AE83] px-6 text-xs font-bold text-[#2E2120] transition-all hover:-translate-y-0.5 hover:bg-[#DFC69C]"
              >
                <Compass className="h-4 w-4" /> Mulai Virtual Tour 360°
              </Link>
              <span className="flex items-center gap-1.5 text-xs text-[#DFD4CC]">
                <MapPin className="h-3.5 w-3.5 text-[#E6CFA8]" /> Bukit Cimanggu, Kota Bogor
              </span>
            </div>
          </BeautyReveal>

          {/* Layered Overlapping 360 Preview Composition */}
          <BeautyReveal variant="mask" className="lg:col-span-7">
            <div className="relative">
              <div className="overflow-hidden rounded-[28px] border border-white/15 shadow-2xl">
                <img
                  src={rooms[3]?.image ?? rooms[0].image}
                  alt="Ruang Hair Treatment Aurelia House of Beauty"
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover transition-transform duration-700 hover:scale-104"
                />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 sm:mt-5">
                {[rooms[0], rooms[2], rooms[8]].filter(Boolean).map((rm) => (
                  <Link
                    key={rm.id}
                    to="/ruangan"
                    className="group overflow-hidden rounded-2xl border border-white/15 bg-white/8 p-1.5 backdrop-blur-xs transition-transform hover:-translate-y-1"
                  >
                    <div className="aspect-[16/10] overflow-hidden rounded-xl">
                      <img
                        src={rm.image}
                        alt={rm.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>
                    <p className="mt-1.5 truncate px-1 text-[11px] font-medium text-[#F7ECEE]">
                      {rm.sequenceOrder}. {rm.name}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </BeautyReveal>
        </div>
      </section>
      <CurvedDivider fill="#382A29" flip />

      {/* 4. ASYMMETRIC OVERLAPPING TEAM STORYTELLING (Non-Uniform Lookbook) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-22">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Staggered Organic Portrait Collage */}
          <BeautyReveal variant="left" className="lg:col-span-7">
            <div className="grid grid-cols-12 items-start gap-4">
              <div className="col-span-7">
                <div className="overflow-hidden rounded-[28px] border border-[#E8DFD7] bg-white p-2 shadow-sm">
                  <div className="aspect-[4/3.6] overflow-hidden rounded-[22px] bg-[#EFE6DC]">
                    <img
                      src={staff[0].image}
                      alt={staff[0].publicName}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition-transform duration-700 hover:scale-105"
                    />
                  </div>
                  <div className="px-2 pt-3 pb-1">
                    <p className="font-editorial text-xl font-semibold text-[#463735]">{staff[0].publicName}</p>
                    <p className="text-xs text-[#7C6B68]">{staff[0].roleTitle}</p>
                  </div>
                </div>
              </div>
              <div className="col-span-5 space-y-4 pt-8">
                {staff.slice(1, 3).map((st) => (
                  <div
                    key={st.id}
                    className="overflow-hidden rounded-[22px] border border-[#E8DFD7] bg-white p-1.5 shadow-xs"
                  >
                    <div className="aspect-[4/3] overflow-hidden rounded-[16px] bg-[#EFE6DC]">
                      <img
                        src={st.image}
                        alt={st.publicName}
                        loading="lazy"
                        className="h-full w-full object-cover object-top transition-transform duration-700 hover:scale-105"
                      />
                    </div>
                    <div className="px-2 py-2">
                      <p className="truncate text-xs font-bold text-[#463735]">{st.publicName}</p>
                      <p className="truncate text-[10.5px] text-[#7C6B68]">{st.roleTitle}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </BeautyReveal>

          {/* Editorial Team Philosophy Copy */}
          <BeautyReveal variant="right" className="lg:col-span-5">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B97883] uppercase">
              TIM PROFESIONAL PEREMPUAN
            </p>
            <h2 className="font-editorial mt-2 text-3xl leading-tight font-semibold text-[#463735] sm:text-5xl">
              Sentuhan Ahli yang Terlatih &amp; Terverifikasi
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#6B5A57]">
              Setiap perawatan ditangani oleh terapis dan stylist perempuan terlatih sesuai spesialisasi.
              Penugasan dilakukan secara internal berdasarkan kompetensi, verifikasi pelatihan, dan
              keseimbangan jadwal demi mutu layanan yang konsisten.
            </p>
            <ul className="mt-5 space-y-2.5 text-xs text-[#463735]">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#2F7D57]" />
                Transparansi status pelatihan &amp; sertifikasi publik
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#B97883]" />
                Nama staf bertugas tampil otomatis di Portal Pelanggan
              </li>
            </ul>
            <Link
              to="/tim"
              className="mt-7 inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#B97883] bg-[#F7ECEE] px-6 text-xs font-semibold text-[#9A5562] transition-all hover:bg-[#B97883] hover:text-white"
            >
              Kenali Seluruh {staff.length} Tim Kami <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </BeautyReveal>
        </div>
      </section>

      {/* 5. HORIZONTAL MEMBERSHIP & LOYALTY STORYTELLING STRIP */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <BeautyReveal variant="zoom">
          <div className="animate-gradient-silk overflow-hidden rounded-[32px] border border-[#E8D8C8] bg-gradient-to-r from-[#F9F1EB] via-[#FBF5EE] to-[#F7ECEE] p-7 sm:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] text-[#9A5562] uppercase">
                  <Award className="h-3.5 w-3.5 text-[#C9AE83]" /> AURELIA PRIVILEGE CIRCLE
                </p>
                <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#463735] sm:text-4xl">
                  Membership Bronze, Silver &amp; Gold
                </h2>
                <p className="mt-2.5 text-xs leading-relaxed text-[#6B5A57]">
                  Kumpulkan point dari setiap treatment lunas dan tukarkan langsung menjadi potongan harga atau
                  bonus perawatan favorit Anda.
                </p>
                <Link
                  to="/portal"
                  className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#463735] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#5E4A47]"
                >
                  Lihat Manfaat &amp; Katalog Point <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid gap-3.5 sm:grid-cols-3 lg:col-span-7">
                {membershipConfig.tiers.map((tier, idx) => (
                  <div
                    key={tier.key}
                    className={`rounded-2xl border p-4 transition-transform duration-300 hover:-translate-y-1 ${
                      idx === 2
                        ? 'border-[#C9AE83] bg-[#463735] text-white'
                        : 'border-[#E8DFD7] bg-white/90 text-[#463735]'
                    }`}
                  >
                    <p
                      className={`text-[10.5px] font-bold tracking-wider uppercase ${
                        idx === 2 ? 'text-[#E6CFA8]' : 'text-[#B97883]'
                      }`}
                    >
                      {tier.displayName}
                    </p>
                    <p className="mt-1 tabular-nums text-xs font-semibold">
                      {tier.minSpendIdr === 0 ? 'Mulai Rp0' : `Mulai ${formatIdr(tier.minSpendIdr)}`}
                    </p>
                    <p
                      className={`mt-2 text-[11px] leading-relaxed ${
                        idx === 2 ? 'text-[#E8DFD7]' : 'text-[#7C6B68]'
                      }`}
                    >
                      {tier.benefits[0]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </BeautyReveal>
      </section>

      {/* 6. EDITORIAL TESTIMONIALS (PULL-QUOTE + SIDE QUOTES) & BORDERLESS HAIRLINE FAQ */}
      <section id="faq" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-12 lg:grid-cols-12">
          <BeautyReveal variant="left" className="lg:col-span-5">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#B97883] uppercase">
              ULASAN TERVERIFIKASI
            </p>
            <h2 className="font-editorial mt-1.5 text-3xl font-semibold text-[#463735] sm:text-4xl">
              Suara Pelanggan Aurelia
            </h2>

            {reviews[0] && (
              <blockquote className="mt-6 rounded-[26px] bg-white p-6 shadow-xs">
                <Quote className="h-7 w-7 text-[#E8C9CE]" />
                <p className="font-editorial mt-3 text-xl leading-relaxed text-[#463735]">
                  “{reviews[0].comment}”
                </p>
                <footer className="mt-4 flex items-center justify-between border-t border-[#F0E9E2] pt-3.5 text-xs">
                  <div>
                    <p className="font-bold text-[#463735]">{reviews[0].customerName}</p>
                    <p className="text-[11px] text-[#7C6B68]">{reviews[0].serviceName}</p>
                  </div>
                  <div className="flex gap-0.5 text-[#C9AE83]">
                    {Array.from({ length: reviews[0].rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                </footer>
              </blockquote>
            )}

            <div className="mt-4 space-y-3">
              {reviews.slice(1, 3).map((rev) => (
                <div key={rev.id} className="border-l-2 border-[#E8C9CE] pl-4">
                  <p className="text-xs leading-relaxed text-[#463735]">“{rev.comment}”</p>
                  <p className="mt-1 text-[11px] font-semibold text-[#7C6B68]">
                    {rev.customerName} · {rev.serviceName}
                  </p>
                </div>
              ))}
            </div>
          </BeautyReveal>

          <BeautyReveal variant="right" className="lg:col-span-7">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#B97883] uppercase">
              PERTANYAAN UMUM (FAQ)
            </p>
            <h2 className="font-editorial mt-1.5 text-3xl font-semibold text-[#463735] sm:text-4xl">
              Transparansi Layanan &amp; Kebijakan
            </h2>
            <div className="mt-6 divide-y divide-[#E8DFD7] border-y border-[#E8DFD7]">
              {settings.faqs.map((item) => (
                <details key={item.id} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[#463735] transition-colors hover:text-[#B97883]">
                    <span>{item.q}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#B97883] transition-transform duration-300 group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 pr-6 text-xs leading-relaxed text-[#6B5A57]">{item.a}</p>
                </details>
              ))}
            </div>
          </BeautyReveal>
        </div>
      </section>
    </div>
  );
}
