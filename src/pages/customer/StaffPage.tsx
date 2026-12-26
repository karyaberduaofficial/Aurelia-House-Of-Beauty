import { useState } from 'react';
import { CheckCircle2, Info, ShieldCheck, Sparkles } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import type { StaffProfile } from '../../types/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { BeautyReveal } from '../../components/motion/BeautyMotion';

export function StaffPage() {
  const { staff, services } = useBeautyFlow();
  const [selected, setSelected] = useState<StaffProfile>(staff[0]);

  const certTone = (status: string) =>
    status === 'verified' ? 'green' : status === 'expired' ? 'amber' : 'neutral';

  const certLabel = (isInternal: boolean, status: string) => {
    if (status === 'verified') return 'Terverifikasi Admin';
    if (status === 'expired') return 'Kedaluwarsa · Perlu Pembaruan';
    return isInternal ? 'Pelatihan Internal · Menunggu Verifikasi' : 'Menunggu Verifikasi';
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Editorial Asymmetric Header & Assignment Policy */}
      <div className="grid items-end gap-6 border-b border-[#E8DFD7] pb-7 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B97883] uppercase">
            TIM STAF &amp; KOMPETENSI PROFESIONAL
          </p>
          <h1 className="font-editorial mt-1.5 text-3xl font-semibold text-[#463735] sm:text-5xl">
            Tim Profesional Kami
          </h1>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-[#E9D9BD] bg-[#FBF5EA] p-4 text-xs leading-relaxed text-[#5C4530] lg:col-span-6">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B97883]" />
          <p>
            <strong>Penugasan Staf Internal —</strong> Pelanggan tidak memilih staf saat booking. Salon menugaskan
            staf perempuan kompeten berdasarkan keahlian, verifikasi pelatihan, dan jadwal harian. Nama staf tampil
            pada akun Anda setelah penugasan dikonfirmasi.
          </p>
        </div>
      </div>

      {/* Editorial Staggered Portrait Lookbook + Sticky Credential Drawer */}
      <div className="mt-9 grid items-start gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Featured Lead Stylist Spotlight (Asymmetric Horizontal Feature) */}
          {staff[0] && (
            <BeautyReveal variant="mask">
              <article
                onClick={() => setSelected(staff[0])}
                className={`editorial-hover-lift group grid cursor-pointer items-center gap-6 overflow-hidden rounded-[28px] border bg-white p-4 sm:grid-cols-12 ${
                  selected.id === staff[0].id
                    ? 'border-[#B97883] ring-2 ring-[#E8C9CE]'
                    : 'border-[#E8DFD7]'
                }`}
              >
                <div className="sm:col-span-5">
                  <div className="arch-frame aspect-[4/3.6] overflow-hidden bg-[#EFE6DC]">
                    <img
                      src={staff[0].image}
                      alt={`${staff[0].publicName} — ${staff[0].roleTitle}`}
                      className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                </div>
                <div className="sm:col-span-7 sm:pr-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F7ECEE] px-3 py-1 text-[10px] font-bold tracking-wider text-[#9A5562] uppercase">
                    <Sparkles className="h-3 w-3" /> Lead Specialist
                  </span>
                  <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#463735]">
                    {staff[0].publicName}
                  </h2>
                  <p className="text-xs font-semibold text-[#B97883]">{staff[0].roleTitle}</p>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#6B5A57]">{staff[0].bio}</p>
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {staff[0].skills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-full border border-[#EFE6DC] bg-[#FAF7F4] px-2.5 py-0.5 text-[10.5px] text-[#6B5A57]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            </BeautyReveal>
          )}

          {/* Staggered Asymmetric Portrait Mosaic for Remaining 5 Specialists */}
          <div className="grid gap-5 sm:grid-cols-2">
            {staff.slice(1).map((st, idx) => {
              const isSelected = selected.id === st.id;
              const mainCert = st.certifications[0];
              return (
                <BeautyReveal
                  key={st.id}
                  variant="zoom"
                  delayMs={idx * 90}
                  className={idx % 2 === 1 ? 'sm:mt-6' : ''}
                >
                  <article
                    onClick={() => setSelected(st)}
                    className={`editorial-hover-lift group cursor-pointer overflow-hidden rounded-[24px] border bg-white ${
                      isSelected
                        ? 'border-[#B97883] ring-2 ring-[#E8C9CE]'
                        : 'border-[#EFE6DC] hover:border-[#D8CAC0]'
                    }`}
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#EFE6DC]">
                      <img
                        src={st.image}
                        alt={`${st.publicName} — ${st.roleTitle}`}
                        loading="lazy"
                        className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4">
                      <h2 className="font-editorial text-2xl font-semibold text-[#463735]">{st.publicName}</h2>
                      <p className="text-xs font-medium text-[#7C6B68]">{st.roleTitle}</p>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {st.skills.slice(0, 3).map((sk) => (
                          <span
                            key={sk}
                            className="rounded-full border border-[#EFE6DC] bg-[#FAF7F4] px-2.5 py-0.5 text-[10.5px] text-[#6B5A57]"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>

                      {mainCert && (
                        <div className="mt-3 border-t border-[#F0E9E2] pt-2.5">
                          <StatusBadge tone={certTone(mainCert.status)}>
                            {certLabel(mainCert.isInternalTraining, mainCert.status)}
                          </StatusBadge>
                        </div>
                      )}
                    </div>
                  </article>
                </BeautyReveal>
              );
            })}
          </div>
        </div>

        {/* Sticky Right Credential Drawer */}
        <aside
          aria-label="Detail Kredensial Staf"
          className="sticky top-24 rounded-[28px] border border-[#E8DFD7] bg-white p-6 shadow-sm lg:col-span-4"
        >
          <p className="text-[11px] font-semibold tracking-[0.16em] text-[#B97883] uppercase">
            DETAIL KREDENSIAL PUBLIK
          </p>
          <div className="mt-4 flex items-center gap-3.5">
            <img
              src={selected.image}
              alt={selected.publicName}
              className="h-16 w-20 rounded-2xl border border-[#E8DFD7] object-cover object-top"
            />
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#463735]">{selected.publicName}</h2>
              <p className="text-xs text-[#7C6B68]">{selected.roleTitle}</p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[#6B5A57]">{selected.bio}</p>

          <div className="mt-4 border-t border-[#F0E9E2] pt-4">
            <h3 className="text-xs font-semibold text-[#463735]">Layanan yang Ditangani</h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[#6B5A57]">
              {selected.assignedServiceIds.map((sid) => {
                const svc = services.find((s) => s.id === sid);
                return (
                  <li key={sid} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#B97883]" />
                    {svc?.name ?? sid}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-4 border-t border-[#F0E9E2] pt-4">
            <h3 className="text-xs font-semibold text-[#463735]">Catatan Pelatihan &amp; Sertifikasi</h3>
            <div className="mt-2 space-y-2">
              {selected.certifications
                .filter((c) => c.publicVisible)
                .map((cert) => (
                  <div key={cert.id} className="rounded-2xl border border-[#EFE6DC] bg-[#FAF7F4] p-3 text-xs">
                    <p className="font-semibold text-[#463735]">{cert.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#7C6B68]">{cert.issuer}</p>
                    <div className="mt-2">
                      <StatusBadge tone={certTone(cert.status)}>
                        {certLabel(cert.isInternalTraining, cert.status)}
                      </StatusBadge>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <p className="mt-4 flex items-center gap-1.5 border-t border-[#F0E9E2] pt-3 text-[11px] text-[#7C6B68]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2F7D57]" />
            Data pribadi staf tidak ditampilkan ke publik.
          </p>
        </aside>
      </div>
    </div>
  );
}
