import React, { useState } from 'react';
import { AlertTriangle, Ban, Send, ShieldCheck } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import type { CertificationStatus, QaStatus } from '../../types/domain';
import { formatIdr } from '../../utils/format';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function AdminQaStaffCmsPage() {
  const {
    qaList,
    staff,
    services,
    settings,
    replyQaConversation,
    assignQaStaff,
    toggleQaSpam,
    updateCertificationStatus,
    toggleServiceActive,
    updateSettings,
  } = useBeautyFlow();

  const [activeQaId, setActiveQaId] = useState(qaList[0]?.id ?? '');
  const [replyDraft, setReplyDraft] = useState('');
  const [heroHeadlineDraft, setHeroHeadlineDraft] = useState(settings.heroHeadline);

  const activeQa = qaList.find((q) => q.id === activeQaId) ?? qaList[0];

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQa || !replyDraft.trim()) return;
    replyQaConversation(activeQa.id, replyDraft);
    setReplyDraft('');
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DFD7] bg-white px-6 py-4">
        <div>
          <h1 className="text-lg font-bold text-[#463735]">
            Inbox Live Q&amp;A, Verifikasi Staf &amp; Katalog CMS
          </h1>
          <p className="text-xs text-[#7C6B68]">
            Alokasi pertanyaan ke staf kompeten, verifikasi dokumen sertifikasi, dan pembaruan konten tanpa ubah kode
          </p>
        </div>
        <StatusBadge tone="rose">{qaList.length} Percakapan Q&amp;A</StatusBadge>
      </header>

      <div className="space-y-5 p-6">
        {/* TOP FULL-WIDTH: Inbox Live Q&A (Matches Screen 09 Top) */}
        <section className="grid overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white lg:grid-cols-12">
          <div className="border-b border-[#EFE6DC] lg:col-span-4 lg:border-r lg:border-b-0">
            <div className="border-b border-[#F0E9E2] px-4 py-3 text-xs font-bold text-[#463735]">
              Inbox Live Q&amp;A / Tanya Staf Website
            </div>
            <div className="divide-y divide-[#F0E9E2]">
              {qaList.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActiveQaId(q.id)}
                  className={`flex w-full items-start justify-between gap-2 px-4 py-3 text-left text-xs transition-colors ${
                    activeQa?.id === q.id ? 'bg-[#F7ECEE]/60' : 'hover:bg-[#FAF7F4]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#463735]">{q.customerName}</p>
                    <p className="truncate text-[11px] text-[#7C6B68]">{q.topic}</p>
                  </div>
                  <StatusBadge
                    tone={
                      q.status === 'New'
                        ? 'blue'
                        : q.status === 'Replied' || q.status === 'Resolved'
                          ? 'green'
                          : 'rose'
                    }
                  >
                    {q.status}
                  </StatusBadge>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col lg:col-span-8">
            {activeQa && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0E9E2] px-5 py-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#463735]">
                      {activeQa.customerName} — {activeQa.topic}
                    </h2>
                    <p className="text-[11px] text-[#7C6B68]">{activeQa.createdAt}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Tugaskan staf untuk Q&A"
                      value={activeQa.assignedStaffId ?? ''}
                      onChange={(e) => assignQaStaff(activeQa.id, e.target.value, 'Waiting for Staff')}
                      className="rounded-lg border border-[#E8DFD7] bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="">Pilih Staf Kompeten...</option>
                      {staff.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.publicName} ({st.roleTitle})
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Ubah status tiket Q&A"
                      value={activeQa.status}
                      onChange={(e) =>
                        assignQaStaff(activeQa.id, activeQa.assignedStaffId ?? '', e.target.value as QaStatus)
                      }
                      className="rounded-lg border border-[#E8DFD7] bg-white px-2.5 py-1.5 text-xs"
                    >
                      {(['New', 'Assigned', 'Waiting for Staff', 'Replied', 'Resolved', 'Closed'] as QaStatus[]).map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        )
                      )}
                    </select>
                    <button
                      type="button"
                      onClick={() => toggleQaSpam(activeQa.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#F0CFD4] bg-[#FBEFEF] px-2.5 py-1.5 text-[11px] font-semibold text-[#A83A4A]"
                    >
                      <Ban className="h-3 w-3" />
                      {activeQa.flaggedSpam ? 'Buka Blokir' : 'Tandai Spam'}
                    </button>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 bg-[#FAF7F4] p-4">
                  {activeQa.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-xl rounded-xl p-3 text-xs ${
                        m.senderRole === 'customer'
                          ? 'border border-[#E8DFD7] bg-white'
                          : 'ml-auto bg-[#F7ECEE]'
                      }`}
                    >
                      <p className="mb-1 text-[10.5px] font-semibold text-[#7C6B68]">
                        {m.senderName} · {m.timestamp}
                      </p>
                      <p className="text-[#463735]">{m.text}</p>
                    </div>
                  ))}
                  <div className="flex items-center gap-2 rounded-xl border border-[#F1D9B3] bg-[#FDF5E8] px-3 py-2 text-[11px] text-[#8D5817]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <strong>Batas Kompetensi:</strong> Berikan informasi layanan &amp; perawatan saja; jangan memberi diagnosis medis.
                  </div>
                </div>

                <form onSubmit={handleReply} className="flex items-center gap-2 border-t border-[#F0E9E2] p-3.5">
                  <input
                    type="text"
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder="Tulis balasan staf yang sopan dan informatif..."
                    className="min-h-[40px] flex-1 rounded-xl border border-[#E8DFD7] px-3 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#B97883] px-4 text-xs font-semibold text-white hover:bg-[#A46570]"
                  >
                    <Send className="h-3.5 w-3.5" /> Kirim Balasan
                  </button>
                </form>
              </>
            )}
          </div>
        </section>

        {/* BOTTOM SPLIT: Staff Certification Verification + Catalog & CMS (Matches Screen 09 Bottom) */}
        <div className="grid items-start gap-5 xl:grid-cols-12">
          <section className="overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white xl:col-span-7">
            <div className="flex items-center justify-between border-b border-[#F0E9E2] px-5 py-3.5">
              <div>
                <h2 className="text-sm font-bold text-[#463735]">
                  Manajemen Staf, Shift &amp; Verifikasi Sertifikasi
                </h2>
                <p className="text-[11px] text-[#7C6B68]">
                  Sertifikasi tidak diberi label Terverifikasi sebelum dokumen asli diperiksa Admin
                </p>
              </div>
              <StatusBadge tone="neutral">{staff.length} Staf Perempuan</StatusBadge>
            </div>
            <div className="table-scroll-region" tabIndex={0} role="region" aria-label="Tabel staf dan sertifikasi">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8DFD7] bg-[#FBF9F7] text-[10.5px] text-[#7C6B68] uppercase">
                    <th className="px-4 py-2.5">Nama Staf</th>
                    <th className="px-4 py-2.5">Shift</th>
                    <th className="px-4 py-2.5">Status Kredensial</th>
                    <th className="px-4 py-2.5 text-right">Ubah Verifikasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E9E2]">
                  {staff.map((st) => {
                    const cert = st.certifications[0];
                    return (
                      <tr key={st.id}>
                        <td className="px-4 py-2.5">
                          <div className="font-bold text-[#463735]">{st.publicName}</div>
                          <div className="text-[10.5px] text-[#7C6B68]">{st.roleTitle}</div>
                        </td>
                        <td className="px-4 py-2.5 text-[#6B5A57]">{st.shiftLabel}</td>
                        <td className="px-4 py-2.5">
                          <StatusBadge
                            tone={
                              cert.status === 'verified'
                                ? 'green'
                                : cert.status === 'expired'
                                  ? 'amber'
                                  : 'neutral'
                            }
                          >
                            {cert.status === 'verified'
                              ? 'Terverifikasi Admin'
                              : cert.status === 'expired'
                                ? 'Kedaluwarsa'
                                : 'Pelatihan Internal · Belum Diverifikasi'}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <select
                            aria-label={`Status sertifikasi ${st.publicName}`}
                            value={cert.status}
                            onChange={(e) =>
                              updateCertificationStatus(st.id, cert.id, e.target.value as CertificationStatus)
                            }
                            className="rounded-lg border border-[#E8DFD7] bg-white px-2 py-1 text-[11px]"
                          >
                            <option value="unverified">Pelatihan Internal (Belum Verif)</option>
                            <option value="verified">Terverifikasi Admin</option>
                            <option value="expired">Kedaluwarsa</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-[#E8DFD7] bg-white p-5 xl:col-span-5">
            <div>
              <h2 className="text-sm font-bold text-[#463735]">Katalog Layanan &amp; CMS Konten Website</h2>
              <p className="text-[11px] text-[#7C6B68]">
                Aktif/nonaktifkan layanan dan ubah teks landing page secara langsung
              </p>
            </div>

            <div className="max-h-56 divide-y divide-[#F0E9E2] overflow-y-auto rounded-xl border border-[#EFE6DC]">
              {services.slice(0, 6).map((svc) => (
                <div key={svc.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#463735]">{svc.name}</p>
                    <p className="text-[11px] text-[#7C6B68]">
                      {svc.durationMinutes} mnt · {svc.isStartingPrice ? `Mulai ${formatIdr(svc.price)}` : formatIdr(svc.price)}
                    </p>
                  </div>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px]">
                    <input
                      type="checkbox"
                      checked={svc.active}
                      onChange={() => toggleServiceActive(svc.id)}
                      className="h-4 w-4 accent-[#B97883]"
                    />
                    {svc.active ? 'Aktif' : 'Nonaktif'}
                  </label>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-[#F0E9E2] pt-3 text-xs">
              <label htmlFor="cms-hero" className="flex items-center gap-1.5 font-semibold text-[#463735]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#B97883]" /> Headline Hero Landing Page (CMS)
              </label>
              <div className="flex gap-2">
                <input
                  id="cms-hero"
                  type="text"
                  value={heroHeadlineDraft}
                  onChange={(e) => setHeroHeadlineDraft(e.target.value)}
                  className="min-h-[38px] flex-1 rounded-xl border border-[#E8DFD7] px-3 text-xs"
                />
                <button
                  type="button"
                  onClick={() => updateSettings({ heroHeadline: heroHeadlineDraft })}
                  className="rounded-xl bg-[#B97883] px-3.5 text-xs font-semibold text-white hover:bg-[#A46570]"
                >
                  Simpan CMS
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
