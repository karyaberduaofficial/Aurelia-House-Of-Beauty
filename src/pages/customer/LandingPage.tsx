import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { formatIdr } from '../../utils/format';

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

export function LandingPage() {
  const { settings, services, staff, reviews, rooms } = useBeautyFlow();
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const featuredServices = services.filter((s) => s.active && s.featured).slice(0, 4);

  // Smooth scroll-triggered reveals via IntersectionObserver (automatic & immediately visible above/near fold)
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>('.reveal-section');
    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '140px 0px' }
    );
    nodes.forEach((n) => {
      const rect = n.getBoundingClientRect();
      if (rect.top < window.innerHeight + 120) {
        n.classList.add('is-visible');
      } else {
        io.observe(n);
      }
    });
    return () => io.disconnect();
  }, []);

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 14, y: ny * 10 });
  };

  return (
    <div>
      {/* Editorial Hero Section — Modern Luxury Motion (Zero Monotonous Bob, Zero Jeda Button) */}
      <section
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={() => setParallax({ x: 0, y: 0 })}
        className="relative overflow-hidden border-b border-[#EFE6DC] bg-gradient-to-b from-[#FAF6F1] via-[#F8F4EF] to-[#F5EFE9]"
      >
        {/* Soft continuous ambient champagne/blush glow aura */}
        <div
          aria-hidden="true"
          className="animate-ambient-aura pointer-events-none absolute -top-24 right-1/4 h-80 w-80 rounded-full bg-[#E8C9C9]/45 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-ambient-aura pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-[#C9AE83]/25 blur-3xl"
          style={{ animationDelay: '-6s' }}
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-6">
            <p className="animate-reveal-right text-[11px] font-semibold tracking-[0.18em] text-[#9A5562] uppercase">
              BEAUTY SALON &amp; WELLNESS · {settings.locationArea.toUpperCase()}
            </p>
            <h1
              className="animate-reveal-up font-editorial mt-3 text-4xl leading-[1.06] font-semibold text-[#463735] sm:text-5xl lg:text-6xl"
              style={{ animationDelay: '90ms' }}
            >
              {settings.heroHeadline}
            </h1>
            <p
              className="animate-reveal-up mt-5 max-w-xl text-base leading-relaxed text-[#6B5A57]"
              style={{ animationDelay: '180ms' }}
            >
              {settings.heroSubtitle}
            </p>

            <div
              className="animate-reveal-up mt-7 flex flex-wrap items-center gap-3"
              style={{ animationDelay: '260ms' }}
            >
              <Link
                to="/booking"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#B97883] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#A46570]"
              >
                Booking Sekarang
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/layanan"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D8CAC0] bg-white px-6 py-3 text-sm font-semibold text-[#463735] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FBF9F7]"
              >
                Lihat Katalog Layanan
              </Link>
            </div>

            <div
              className="animate-reveal-up mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-[#E8DFD7] pt-6 text-xs"
              style={{ animationDelay: '340ms' }}
            >
              <div>
                <p className="font-semibold text-[#463735]">Harga Transparan</p>
                <p className="mt-0.5 text-[#7C6B68]">Estimasi jelas sejak awal</p>
              </div>
              <div>
                <p className="font-semibold text-[#463735]">Tim Perempuan</p>
                <p className="mt-0.5 text-[#7C6B68]">Penugasan berbasis keahlian</p>
              </div>
              <div>
                <p className="font-semibold text-[#463735]">Wellness Non-Medis</p>
                <p className="mt-0.5 text-[#7C6B68]">Privasi &amp; sanitasi terjaga</p>
              </div>
            </div>
          </div>

          {/* Right Editorial Multi-Layer Visual Showcase with Subtle Parallax & Slow Ken Burns */}
          <div className="relative lg:col-span-6">
            <div
              className="relative transition-transform duration-500 ease-out"
              style={{ transform: `translate3d(${parallax.x * 0.4}px, ${parallax.y * 0.4}px, 0)` }}
            >
              <div className="overflow-hidden rounded-3xl border border-[#E8DFD7] bg-white p-2.5 shadow-md">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#EFE6DC]">
                  <img
                    src="/images/hero-salon-hd.webp"
                    alt="Interior salon elegan Aurelia House of Beauty"
                    width={1440}
                    height={1080}
                    fetchPriority="high"
                    className="animate-ken-burns h-full w-full object-cover object-center"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#463735]/35 via-transparent to-[#463735]/15" />
                  <div className="absolute top-3.5 right-3.5 left-3.5 flex items-start justify-between gap-2 text-white">
                    <div className="rounded-xl bg-[#463735]/65 px-3 py-1.5 backdrop-blur-xs">
                      <p className="text-[10px] font-semibold tracking-wider text-[#F7ECEE] uppercase">
                        Aurelia Sanctuary · Bogor
                      </p>
                      <p className="font-editorial text-base leading-tight font-semibold sm:text-lg">
                        Ruang Perawatan Hangat &amp; Privat
                      </p>
                    </div>
                    <Link
                      to="/ruangan"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-[#463735] shadow-xs transition-transform hover:scale-105"
                    >
                      <Compass className="h-3.5 w-3.5 text-[#B97883]" /> Tur 360°
                    </Link>
                  </div>
                </div>
              </div>

              {/* Subtle horizontal gliding editorial detail cards cleanly positioned below photo */}
              <div
                className="animate-horizontal-glide mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3"
                style={{ transform: `translate3d(${parallax.x * -0.4}px, ${parallax.y * -0.3}px, 0)` }}
              >
                <div className="flex items-center gap-3 rounded-2xl border border-[#E8DFD7] bg-white p-2.5 shadow-sm">
                  <img
                    src="/images/svc-hydrating-facial.webp"
                    alt="Hydrating Facial Aurelia"
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#463735]">Hydrating Facial</p>
                    <p className="text-[11px] text-[#7C6B68]">75 mnt · Rp325.000</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-[#E8DFD7] bg-white p-2.5 shadow-sm">
                  <img
                    src="/images/svc-nail-art.webp"
                    alt="Nail Art Simple Aurelia"
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#463735]">Nail Art Simple</p>
                    <p className="text-[11px] text-[#7C6B68]">90 mnt · Mulai Rp250.000</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Continuous Automatic Horizontal Beauty Pillars Ribbon */}
        <div className="overflow-hidden border-t border-[#E8DFD7] bg-white/80 py-3">
          <div className="animate-marquee-track flex items-center gap-8 text-xs font-medium tracking-wide text-[#6B5A57]">
            {[...MARQUEE_PILLARS, ...MARQUEE_PILLARS].map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-3 whitespace-nowrap">
                <Sparkles className="h-3.5 w-3.5 text-[#C9AE83]" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Services Strip */}
      <section className="reveal-section mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.14em] text-[#B97883] uppercase">
              PILIHAN TERBAIK
            </p>
            <h2 className="font-editorial mt-1 text-3xl font-semibold text-[#463735] sm:text-4xl">
              Layanan Unggulan
            </h2>
            <p className="mt-1 text-sm text-[#7C6B68]">
              Estimasi durasi dan harga transparan dalam Rupiah sebelum treatment dimulai.
            </p>
          </div>
          <Link
            to="/layanan"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B97883] hover:text-[#9A5562]"
          >
            Lihat Semua {services.filter((s) => s.active).length} Layanan
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredServices.map((svc) => (
            <article
              key={svc.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#EFE6DC]">
                <img
                  src={svc.image}
                  alt={svc.name}
                  loading="lazy"
                  className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <span className="text-[10.5px] font-semibold tracking-wide text-[#B97883] uppercase">
                  {svc.category}
                </span>
                <h3 className="mt-1 text-base font-semibold text-[#463735]">{svc.name}</h3>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-[#7C6B68]">
                  {svc.shortDescription}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[#F0E9E2] pt-3">
                  <span className="flex items-center gap-1 text-xs text-[#7C6B68]">
                    <Clock className="h-3.5 w-3.5" />
                    {svc.durationMinutes} menit
                  </span>
                  <span className="tabular-nums text-sm font-bold text-[#463735]">
                    {svc.isStartingPrice ? `Mulai ${formatIdr(svc.price)}` : formatIdr(svc.price)}
                  </span>
                </div>
                <Link
                  to={`/booking?service=${svc.id}`}
                  className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-[#E8C9CE] bg-[#F7ECEE] text-xs font-semibold text-[#9A5562] transition-colors hover:bg-[#B97883] hover:text-white"
                >
                  Pilih &amp; Booking
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Staff & Room Preview Dual Section */}
      <section className="reveal-section border-y border-[#EFE6DC] bg-white py-14">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
          {/* Team Preview (exact 4:3 aspect ratio matching natural crop — zero stretching!) */}
          <div className="rounded-2xl border border-[#E8DFD7] bg-[#FAF7F4] p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#B97883] uppercase">
                  TIM PROFESIONAL PEREMPUAN
                </p>
                <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#463735]">
                  Kenali Tim Staf &amp; Kredensial
                </h2>
              </div>
              <Link to="/tim" className="text-xs font-semibold text-[#B97883] hover:underline">
                Lihat Semua →
              </Link>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#7C6B68]">
              Pelanggan dapat melihat keahlian dan status pelatihan staf secara transparan. Penugasan staf dilakukan
              internal berdasarkan kompetensi dan jadwal terbaik.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {staff.slice(0, 3).map((st) => (
                <div key={st.id} className="overflow-hidden rounded-xl border border-[#E8DFD7] bg-white">
                  <div className="aspect-[4/3] overflow-hidden bg-[#EFE6DC]">
                    <img
                      src={st.image}
                      alt={`${st.publicName} — ${st.roleTitle}`}
                      loading="lazy"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="p-2.5">
                    <p className="truncate text-xs font-semibold text-[#463735]">{st.publicName}</p>
                    <p className="truncate text-[10.5px] text-[#7C6B68]">{st.roleTitle}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Room Tour & Location Preview */}
          <div className="rounded-2xl border border-[#E8DFD7] bg-[#FAF7F4] p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#B97883] uppercase">
                  FASILITAS &amp; LOKASI
                </p>
                <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#463735]">
                  Eksplorasi Ruangan 360°
                </h2>
              </div>
              <Link to="/ruangan" className="text-xs font-semibold text-[#B97883] hover:underline">
                Buka Tur 360° →
              </Link>
            </div>
            <div className="relative mt-4 overflow-hidden rounded-xl border border-[#E8DFD7]">
              <img
                src={rooms[3]?.image ?? rooms[0].image}
                alt="Interior Ruang Hair Treatment Aurelia House of Beauty"
                loading="lazy"
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B5A57]">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#B97883]" />
                Bukit Cimanggu, Tanah Sareal, Kota Bogor
              </span>
              <span className="flex items-center gap-1.5 font-medium text-[#463735]">
                <ShieldCheck className="h-4 w-4 text-[#2F7D57]" />
                {settings.operatingHoursWeekday}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials & FAQ Accordion */}
      <section className="reveal-section mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#B97883] uppercase">
            ULASAN TERVERIFIKASI
          </p>
          <h2 className="font-editorial mt-1 text-3xl font-semibold text-[#463735]">
            Kata Pelanggan Kami
          </h2>
          <p className="mt-1 text-xs text-[#7C6B68]">
            Ulasan hanya dapat dikirim untuk booking yang telah selesai dilayani.
          </p>
          <div className="mt-5 space-y-3.5">
            {reviews.slice(0, 3).map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-[#E8DFD7] bg-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#463735]">{rev.customerName}</p>
                    <p className="text-[11px] text-[#7C6B68]">
                      {rev.serviceName} · {rev.createdAt}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 text-[#C9AE83]" aria-label={`Rating ${rev.rating} dari 5`}>
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#463735]">{rev.comment}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {rev.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F7ECEE] px-2 py-0.5 text-[10px] font-medium text-[#9A5562]"
                    >
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#B97883] uppercase">
            PERTANYAAN UMUM (FAQ)
          </p>
          <h2 className="font-editorial mt-1 text-3xl font-semibold text-[#463735]">
            Transparansi Layanan &amp; Kebijakan
          </h2>
          <div className="mt-5 space-y-3">
            {settings.faqs.map((item) => (
              <details
                key={item.id}
                className="group rounded-2xl border border-[#E8DFD7] bg-white px-5 py-4 open:border-[#E8C9CE]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[#463735]">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#7C6B68] transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 border-t border-[#F0E9E2] pt-3 text-xs leading-relaxed text-[#6B5A57]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
