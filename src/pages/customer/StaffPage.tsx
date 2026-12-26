import { useState } from 'react';
import { CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import type { StaffProfile } from '../../types/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function StaffPage() {
  const { staff, services } = useBeautyFlow();
  const [selected, setSelected] = useState<StaffProfile>(staff[0]);

  const certTone = (status: string) =>
    status === 'verified' ? 'green' : status === 'expired' ? 'amber' : 'neutral';

  const certLabel = (isInternal: boolean, status: string) => {
    if (status === 'verified') return 'Terverifikasi Admin';
    if (status === 'expired') return 'Kedaluwarsa · Perlu Pembaruan';
    return isInternal ? 'Pelatihan Internal · Belum Diverifikasi' : 'Belum Diverifikasi';
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-editorial text-3xl font-semibold text-[#463735] sm:text-4xl">
          Tim Profesional Kami
        </h1>
        <StatusBadge tone="rose">Profil Simulasi Prototipe</StatusBadge>
      </div>

      {/* Internal Staff Assignment Policy Banner (PRD FR-STA-005 & Screen 03) */}
      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#E9D9BD] bg-[#FBF5EA] p-4 text-xs leading-relaxed text-[#5C4530]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B97883]" />
        <p>
          <strong>Penugasan Staf Internal —</strong> Pelanggan tidak memilih staf saat melakukan booking. Salon
          menugaskan staf perempuan profesional yang kompeten berdasarkan keahlian, verifikasi pelatihan, jadwal, dan
          beban kerja harian. Nama staf yang bertugas akan ditampilkan pada akun Anda setelah penugasan dikonfirmasi.
        </p>
      </div>

      {/* Main Split: 3x2 Staff Cards + Right Credential Detail Drawer (Matches Screen 03) */}
      <div className="mt-7 grid items-start gap-7 lg:grid-cols-12">
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:col-span-8">
          {staff.map((st) => {
            const isSelected = selected.id === st.id;
            const mainCert = st.certifications[0];
            return (
              <article
                key={st.id}
                onClick={() => setSelected(st)}
                className={`cursor-pointer overflow-hidden rounded-2xl border bg-white transition-all ${
                  isSelected
                    ? 'border-[#B97883] ring-2 ring-[#E8C9CE]'
                    : 'border-[#E8DFD7] hover:border-[#D8CAC0] hover:shadow-xs'
                }`}
              >
                <div className="relative aspect-[4/5] bg-[#EFE6DC]">
                  <img
                    src={st.image}
                    alt={`${st.publicName} — ${st.roleTitle}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute right-2 bottom-2 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-medium text-[#6B5A57]">
                    Ilustrasi Profil
                  </span>
                </div>
                <div className="p-4">
                  <h2 className="text-base font-bold text-[#463735]">{st.publicName}</h2>
                  <p className="text-xs font-medium text-[#7C6B68]">{st.roleTitle}</p>

                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {st.skills.slice(0, 3).map((sk) => (
                      <span
                        key={sk}
                        className="rounded-md border border-[#EFE6DC] bg-[#FAF7F4] px-2 py-0.5 text-[10.5px] text-[#6B5A57]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>

                  {mainCert && (
                    <div className="mt-3 pt-2.5 border-t border-[#F0E9E2]">
                      <StatusBadge tone={certTone(mainCert.status)}>
                        {certLabel(mainCert.isInternalTraining, mainCert.status)}
                      </StatusBadge>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Right Detail Drawer */}
        <aside
          aria-label="Detail Kredensial Staf"
          className="sticky top-24 rounded-2xl border border-[#E8DFD7] bg-white p-5 shadow-xs lg:col-span-4"
        >
          <p className="text-[11px] font-semibold tracking-wider text-[#B97883] uppercase">
            DETAIL KREDENSIAL PUBLIK
          </p>
          <div className="mt-3 flex items-center gap-3.5">
            <img
              src={selected.image}
              alt={selected.publicName}
              className="h-16 w-14 rounded-xl border border-[#E8DFD7] object-cover"
            />
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#463735]">{selected.publicName}</h2>
              <p className="text-xs text-[#7C6B68]">{selected.roleTitle}</p>
            </div>
          </div>

          <p className="mt-3.5 text-xs leading-relaxed text-[#6B5A57]">{selected.bio}</p>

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
                  <div key={cert.id} className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3 text-xs">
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

          <div className="mt-4 border-t border-[#F0E9E2] pt-4">
            <h3 className="text-xs font-semibold text-[#463735]">Legenda Status Verifikasi</h3>
            <div className="mt-2 flex flex-col gap-1.5">
              <div>
                <StatusBadge tone="green">Terverifikasi Admin</StatusBadge>
                <span className="ml-2 text-[11px] text-[#7C6B68]">Dokumen asli &amp; masa berlaku diperiksa</span>
              </div>
              <div>
                <StatusBadge tone="neutral">Pelatihan Internal / Belum Diverifikasi</StatusBadge>
                <span className="ml-2 text-[11px] text-[#7C6B68]">Bukan sertifikasi profesi resmi</span>
              </div>
              <div>
                <StatusBadge tone="amber">Kedaluwarsa</StatusBadge>
                <span className="ml-2 text-[11px] text-[#7C6B68]">Memerlukan pembaruan dokumen</span>
              </div>
            </div>
          </div>

          <p className="mt-4 flex items-center gap-1.5 border-t border-[#F0E9E2] pt-3 text-[11px] text-[#7C6B68]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2F7D57]" />
            Data pribadi staf (alamat, nomor pribadi, identitas) tidak ditampilkan ke publik.
          </p>
        </aside>
      </div>
    </div>
  );
}
