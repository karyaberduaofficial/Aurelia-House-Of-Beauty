import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  MapPin,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { formatIdr } from '../../utils/format';

export function LandingPage() {
  const { settings, services, staff, reviews, rooms } = useBeautyFlow();
  const [motionPlaying, setMotionPlaying] = useState(true);

  const featuredServices = services.filter((s) => s.active && s.featured).slice(0, 4);

  return (
    <div>
      {/* Editorial Hero Section (Matches Screen 01) */}
      <section className="relative overflow-hidden border-b border-[#EFE6DC] bg-gradient-to-b from-[#FAF6F1] to-[#F8F4EF]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#9A5562] uppercase">
              BEAUTY SALON &amp; WELLNESS · {settings.locationArea.toUpperCase()}
            </p>
            <h1 className="font-editorial mt-3 text-4xl leading-[1.08] font-semibold text-[#463735] sm:text-5xl lg:text-6xl">
              {settings.heroHeadline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#6B5A57]">
              {settings.heroSubtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/booking"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#B97883] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#A46570]"
              >
                Booking Sekarang
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/layanan"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D8CAC0] bg-white px-6 py-3 text-sm font-semibold text-[#463735] transition-colors hover:bg-[#FBF9F7]"
              >
                Lihat Katalog Layanan
              </Link>
            </div>

            <div className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-[#E8DFD7] pt-6 text-xs">
              <div>
                <p className="font-semibold text-[#463735]">Harga Transparan</p>
                <p className="mt-0.5 text-[#7C6B68]">Tanpa biaya tersembunyi</p>
              </div>
              <div>
                <p className="font-semibold text-[#463735]">Tim Perempuan</p>
                <p className="mt-0.5 text-[#7C6B68]">Penugasan berbasis kompetensi</p>
              </div>
              <div>
                <p className="font-semibold text-[#463735]">Wellness Non-Medis</p>
                <p className="mt-0.5 text-[#7C6B68]">Privasi &amp; sanitasi terjaga</p>
              </div>
            </div>
          </div>

          <div className="relative lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-[#EFE6DC] bg-[#FBF7F2] p-4 shadow-sm">
              <img
                src="/images/hero-stylist.webp"
                alt="Ilustrasi hair stylist Aurelia House of Beauty menata rambut pelanggan dengan lembut"
                width={720}
                height={560}
                fetchPriority="high"
                className={`mx-auto aspect-[5/4] w-full rounded-2xl object-cover ${
                  motionPlaying ? 'hero-motion-active' : ''
                }`}
              />
              <div className="mt-3 flex items-center justify-between gap-2 px-1 text-[11px] text-[#7C6B68]">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#C9AE83]" />
                  Ilustrasi Editorial Salon · Satu Lokasi Bukit Cimanggu
                </span>
                <button
                  type="button"
                  onClick={() => setMotionPlaying((p) => !p)}
                  aria-label={motionPlaying ? 'Jeda animasi hero' : 'Putar animasi hero'}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8DFD7] bg-white px-2 py-1 text-[10.5px] font-medium text-[#463735] hover:bg-[#F8F4EF]"
                >
                  {motionPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  {motionPlaying ? 'Jeda' : 'Putar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Services Strip (Matches Screen 01 bottom) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.14em] text-[#B97883] uppercase">
              PILIHAN TERBAIK
            </p>
            <h2 className="font-editorial mt-1 text-3xl font-semibold text-[#463735] sm:text-4xl">
              Layanan Unggulan
            </h2>
            <p className="mt-1 text-sm text-[#7C6B68]">
              Estimasi durasi dan harga simulasi dalam Rupiah yang jelas sebelum treatment dimulai.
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
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#EFE6DC]">
                <img
                  src={svc.image}
                  alt={svc.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute top-2.5 right-2.5 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-medium text-[#6B5A57]">
                  Ilustrasi
                </span>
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
      <section className="border-y border-[#EFE6DC] bg-white py-14">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
          {/* Team Preview */}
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
                  <img
                    src={st.image}
                    alt={`${st.publicName} - ${st.roleTitle}`}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover"
                  />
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
                  Suasana Ruangan &amp; Room Tour
                </h2>
              </div>
              <Link to="/ruangan" className="text-xs font-semibold text-[#B97883] hover:underline">
                Buka Room Tour →
              </Link>
            </div>
            <div className="relative mt-4 overflow-hidden rounded-xl border border-[#E8DFD7]">
              <img
                src={rooms[0].image}
                alt="Ilustrasi suasana ruang Hair Studio Aurelia House of Beauty"
                loading="lazy"
                className="aspect-[16/9] w-full object-cover"
              />
              <span className="absolute top-2.5 left-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[10.5px] font-semibold text-[#463735]">
                Ilustrasi Fasilitas (Simulasi)
              </span>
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
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12">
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
