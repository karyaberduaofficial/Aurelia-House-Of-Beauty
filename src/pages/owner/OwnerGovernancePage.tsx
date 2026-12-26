import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  CircleDashed,
  Database,
  DoorOpen,
  Lock,
  LogOut,
  MapPin,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { useAuth } from '../../store/AuthContext';
import type { GoLiveCategory, GoLiveStatus } from '../../types/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';

const CATEGORY_ORDER: GoLiveCategory[] = [
  'Identitas Salon',
  'Layanan & Harga',
  'Staf & Kompetensi',
  'Fasilitas & Ruangan',
  'Kontak & Lokasi',
  'Konfigurasi Sistem',
];

const CATEGORY_ICONS: Record<GoLiveCategory, React.ReactNode> = {
  'Identitas Salon': <Building2 className="h-4 w-4 text-[#B97883]" />,
  'Layanan & Harga': <Sparkles className="h-4 w-4 text-[#B97883]" />,
  'Staf & Kompetensi': <Users className="h-4 w-4 text-[#B97883]" />,
  'Fasilitas & Ruangan': <DoorOpen className="h-4 w-4 text-[#B97883]" />,
  'Kontak & Lokasi': <MapPin className="h-4 w-4 text-[#B97883]" />,
  'Konfigurasi Sistem': <Settings className="h-4 w-4 text-[#B97883]" />,
};

const STATUS_META: Record<
  GoLiveStatus,
  { label: string; short: string; tone: 'neutral' | 'amber' | 'green'; pillActive: string }
> = {
  belum_diperiksa: {
    label: 'Belum Diperiksa',
    short: 'Belum Diperiksa',
    tone: 'neutral',
    pillActive: 'border-[#CFC5BC] bg-[#EFEAE4] text-[#463735]',
  },
  perlu_diperbaiki: {
    label: 'Perlu Diperbaiki',
    short: 'Perlu Diperbaiki',
    tone: 'amber',
    pillActive: 'border-[#E6B97A] bg-[#FDF2E2] text-[#8E5312]',
  },
  terverifikasi: {
    label: 'Terverifikasi',
    short: 'Terverifikasi',
    tone: 'green',
    pillActive: 'border-[#9AD3B5] bg-[#E8F6EE] text-[#1F6A44]',
  },
};

export function OwnerGovernancePage() {
  const { settings, updateSettings, goLiveChecks, setGoLiveItemStatus, auditLogs, notify } =
    useBeautyFlow();
  const { logoutAllDevices } = useAuth();
  const navigate = useNavigate();

  const [brandName, setBrandName] = useState(settings.brandName);
  const [address, setAddress] = useState(settings.address);
  const [waNumber, setWaNumber] = useState(settings.whatsappAdminNumber);
  const [depositPct, setDepositPct] = useState(settings.depositPercent);
  const [adminDiscCap, setAdminDiscCap] = useState(settings.adminMaxDiscountPercent);
  const [statusFilter, setStatusFilter] = useState<'all' | GoLiveStatus>('all');
  const [recentUpdatedId, setRecentUpdatedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const verified = goLiveChecks.filter((g) => g.status === 'terverifikasi').length;
    const needsFix = goLiveChecks.filter((g) => g.status === 'perlu_diperbaiki').length;
    const unchecked = goLiveChecks.filter((g) => g.status === 'belum_diperiksa').length;
    const total = goLiveChecks.length || 1;
    return {
      verified,
      needsFix,
      unchecked,
      total: goLiveChecks.length,
      verifiedPct: Math.round((verified / total) * 100),
      needsFixPct: Math.round((needsFix / total) * 100),
    };
  }, [goLiveChecks]);

  const handleStatusChange = (id: string, next: GoLiveStatus) => {
    setGoLiveItemStatus(id, next);
    setRecentUpdatedId(id);
    window.setTimeout(() => {
      setRecentUpdatedId((cur) => (cur === id ? null : cur));
    }, 1600);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      brandName,
      address,
      whatsappAdminNumber: waNumber,
      depositPercent: depositPct,
      adminMaxDiscountPercent: adminDiscCap,
    });
  };

  const handleLogoutAll = async () => {
    await logoutAllDevices();
    notify('warning', 'Seluruh sesi perangkat telah dicabut. Silakan masuk kembali.');
    navigate('/login/owner', { replace: true });
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DFD7] bg-white px-6 py-4">
        <div>
          <h1 className="text-lg font-bold text-[#463735]">
            Owner Governance Console — Verifikasi Go-Live, Pengaturan, RBAC &amp; Audit Log
          </h1>
          <p className="text-xs text-[#7C6B68]">
            Konfigurasi tunggal, proteksi OWASP ASVS, MFA wajib untuk Manajemen, dan Audit Log immutable
          </p>
        </div>
        <StatusBadge tone="green">MFA Terverifikasi · OWASP ASVS</StatusBadge>
      </header>

      <div className="space-y-6 p-6">
        {/* SECTION 12: Modern Structured 6-Category Go-Live Verification Checklist */}
        <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFE6DC] pb-5">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[#463735]">
                  Checklist Verifikasi Data Go-Live Owner
                </h2>
                <StatusBadge tone={counts.verified === counts.total ? 'green' : 'rose'}>
                  {counts.verifiedPct}% Siap Produksi
                </StatusBadge>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#7C6B68]">
                Pastikan seluruh data operasional, layanan, staf, fasilitas, kontak, dan integrasi produksi telah
                diperiksa Owner. Status perubahan tersimpan otomatis di perangkat ini.
              </p>
            </div>

            {/* Summary KPI Badges */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-[#C9E6D6] bg-[#ECF6F0] px-3 py-2">
                <p className="tabular-nums text-base font-bold text-[#216E48]">{counts.verified}</p>
                <p className="text-[10px] font-semibold text-[#2B6F4E]">Terverifikasi</p>
              </div>
              <div className="rounded-xl border border-[#F1D9B3] bg-[#FDF5E8] px-3 py-2">
                <p className="tabular-nums text-base font-bold text-[#98601C]">{counts.needsFix}</p>
                <p className="text-[10px] font-semibold text-[#98601C]">Perlu Perbaikan</p>
              </div>
              <div className="rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-3 py-2">
                <p className="tabular-nums text-base font-bold text-[#6B5A57]">{counts.unchecked}</p>
                <p className="text-[10px] font-semibold text-[#7C6B68]">Belum Diperiksa</p>
              </div>
            </div>
          </div>

          {/* Segmented Progress Bar + Filter Tabs */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#463735]">
                Progres Verifikasi Keseluruhan ({counts.verified} dari {counts.total} item terverifikasi)
              </span>
              <span className="tabular-nums font-bold text-[#B97883]">{counts.verifiedPct}%</span>
            </div>
            <div
              className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-[#EFE6DC]"
              role="progressbar"
              aria-valuenow={counts.verifiedPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres verifikasi Go-Live"
            >
              <div
                className="h-full bg-[#2F7D57] transition-all duration-300"
                style={{ width: `${counts.verifiedPct}%` }}
              />
              <div
                className="h-full bg-[#D99B4E] transition-all duration-300"
                style={{ width: `${counts.needsFixPct}%` }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {(
                [
                  { key: 'all', label: `Semua (${counts.total})` },
                  { key: 'belum_diperiksa', label: `Belum Diperiksa (${counts.unchecked})` },
                  { key: 'perlu_diperbaiki', label: `Perlu Diperbaiki (${counts.needsFix})` },
                  { key: 'terverifikasi', label: `Terverifikasi (${counts.verified})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`min-h-[34px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                    statusFilter === tab.key
                      ? 'border-[#B97883] bg-[#B97883] text-white'
                      : 'border-[#E8DFD7] bg-[#FAF7F4] text-[#6B5A57] hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Grouped 6-Category Structured Checklist */}
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {CATEGORY_ORDER.map((category) => {
              const allInCat = goLiveChecks.filter((item) => item.category === category);
              const visibleInCat =
                statusFilter === 'all'
                  ? allInCat
                  : allInCat.filter((item) => item.status === statusFilter);
              if (visibleInCat.length === 0) return null;

              const catVerified = allInCat.filter((i) => i.status === 'terverifikasi').length;

              return (
                <div
                  key={category}
                  className="flex flex-col rounded-2xl border border-[#EFE6DC] bg-[#FCFBF9] p-4"
                >
                  <div className="flex items-center justify-between border-b border-[#EFE6DC] pb-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E8C9CE] bg-[#F7ECEE]">
                        {CATEGORY_ICONS[category]}
                      </span>
                      <h3 className="text-xs font-bold tracking-wide text-[#463735] uppercase">
                        {category}
                      </h3>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                        catVerified === allInCat.length
                          ? 'bg-[#ECF6F0] text-[#2B6F4E]'
                          : 'bg-[#F5EFE9] text-[#6B5A57]'
                      }`}
                    >
                      {catVerified}/{allInCat.length} Terverifikasi
                    </span>
                  </div>

                  <div className="mt-3 space-y-3">
                    {visibleInCat.map((item) => {
                      const isVerified = item.status === 'terverifikasi';
                      const isJustUpdated = recentUpdatedId === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`rounded-xl border bg-white p-3.5 transition-all ${
                            isJustUpdated
                              ? 'border-[#B97883] ring-2 ring-[#B97883]/20'
                              : item.status === 'perlu_diperbaiki'
                                ? 'border-[#F1D9B3]'
                                : isVerified
                                  ? 'border-[#C9E6D6]'
                                  : 'border-[#E8DFD7]'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {/* Comfortable Interactive Checkbox */}
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isVerified}
                              aria-label={`Tandai ${item.label} sebagai terverifikasi`}
                              onClick={() =>
                                handleStatusChange(
                                  item.id,
                                  isVerified ? 'belum_diperiksa' : 'terverifikasi'
                                )
                              }
                              className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-colors ${
                                isVerified
                                  ? 'border-[#2F7D57] bg-[#2F7D57] text-white'
                                  : 'border-[#CFC5BC] bg-white text-transparent hover:border-[#B97883]'
                              }`}
                            >
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p
                                  className={`text-xs font-bold ${
                                    isVerified ? 'text-[#2B6F4E]' : 'text-[#463735]'
                                  }`}
                                >
                                  {item.label}
                                </p>
                                <StatusBadge tone={STATUS_META[item.status].tone}>
                                  {STATUS_META[item.status].label}
                                </StatusBadge>
                              </div>

                              <p className="mt-1 text-[11px] leading-relaxed text-[#6B5A57]">
                                {item.requirementNote}
                              </p>

                              {/* Actionable Remediation Hint when not yet verified */}
                              {item.status !== 'terverifikasi' && (
                                <div
                                  className={`mt-2.5 flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${
                                    item.status === 'perlu_diperbaiki'
                                      ? 'border-[#F1D9B3] bg-[#FDF5E8] text-[#8E5312]'
                                      : 'border-[#EFE6DC] bg-[#FAF7F4] text-[#6B5A57]'
                                  }`}
                                >
                                  {item.status === 'perlu_diperbaiki' ? (
                                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B8741C]" />
                                  ) : (
                                    <CircleDashed className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9E8E8B]" />
                                  )}
                                  <span>
                                    <strong>Tindak Lanjut:</strong> {item.remediationHint}
                                  </span>
                                </div>
                              )}

                              {isVerified && (item.verifiedBy || item.verifiedAt) && (
                                <p className="mt-2 inline-flex items-center gap-1.5 text-[10.5px] font-medium text-[#2F7D57]">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Diverifikasi oleh {item.verifiedBy ?? 'Owner'}
                                  {item.verifiedAt ? ` · ${item.verifiedAt}` : ''}
                                </p>
                              )}

                              {/* 3-State Explicit Status Controls */}
                              <div
                                role="group"
                                aria-label={`Status verifikasi untuk ${item.label}`}
                                className="mt-3 flex flex-wrap gap-1.5"
                              >
                                {(
                                  ['belum_diperiksa', 'perlu_diperbaiki', 'terverifikasi'] as GoLiveStatus[]
                                ).map((st) => {
                                  const active = item.status === st;
                                  return (
                                    <button
                                      key={st}
                                      type="button"
                                      onClick={() => handleStatusChange(item.id, st)}
                                      className={`min-h-[30px] rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                                        active
                                          ? STATUS_META[st].pillActive
                                          : 'border-[#EFE6DC] bg-white text-[#7C6B68] hover:border-[#D8CAC0] hover:text-[#463735]'
                                      }`}
                                    >
                                      {STATUS_META[st].short}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Main 2-Column Split: Single-Source Settings + RBAC / Audit Log */}
        <div className="grid items-start gap-5 xl:grid-cols-12">
          {/* LEFT: Single-Source Business Settings */}
          <form
            onSubmit={handleSaveSettings}
            className="space-y-4 rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs xl:col-span-6"
          >
            <h2 className="text-sm font-bold text-[#463735]">
              Pengaturan Bisnis, Lokasi, Pembayaran &amp; Loyalty
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="set-brand" className="block font-semibold text-[#463735]">
                  Nama Resmi Salon
                </label>
                <input
                  id="set-brand"
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-tz" className="block font-semibold text-[#463735]">
                  Zona Waktu Default
                </label>
                <input
                  id="set-tz"
                  type="text"
                  readOnly
                  value="Asia/Jakarta (WIB)"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-cur" className="block font-semibold text-[#463735]">
                  Mata Uang
                </label>
                <input
                  id="set-cur"
                  type="text"
                  readOnly
                  value="IDR (Rp)"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="set-addr" className="block font-semibold text-[#463735]">
                  Alamat Lengkap (Bukit Cimanggu, Kota Bogor)
                </label>
                <input
                  id="set-addr"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="set-wa" className="block font-semibold text-[#463735]">
                  Nomor WhatsApp Admin (Konfigurasi Tunggal Semua Tombol WA)
                </label>
                <input
                  id="set-wa"
                  type="text"
                  value={waNumber}
                  onChange={(e) => setWaNumber(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-dep" className="block font-semibold text-[#463735]">
                  Deposit Booking (%)
                </label>
                <input
                  id="set-dep"
                  type="number"
                  min={0}
                  max={100}
                  value={depositPct}
                  onChange={(e) => setDepositPct(Number(e.target.value))}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-disc" className="block font-semibold text-[#463735]">
                  Batas Diskon Mandiri Admin (%)
                </label>
                <input
                  id="set-disc"
                  type="number"
                  min={0}
                  max={50}
                  value={adminDiscCap}
                  onChange={(e) => setAdminDiscCap(Number(e.target.value))}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#C9E6D6] bg-[#ECF6F0] px-3.5 py-2.5 text-[#2B6F4E]">
              <strong>Payment Gateway:</strong> {settings.paymentProvider} · Signature Webhook Verified ✓ · Idempotent Ledger
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-lg border border-[#E8DFD7] bg-[#FBF5EA] px-2.5 py-1 font-semibold">Bronze (0 pt)</span>
              <span className="rounded-lg border border-[#E8DFD7] bg-[#FAF7F4] px-2.5 py-1 font-semibold">Silver (500 pt)</span>
              <span className="rounded-lg border border-[#E9D9BD] bg-[#FBF5EA] px-2.5 py-1 font-semibold">Gold (1.200 pt)</span>
              <span className="rounded-lg border border-[#E8C9CE] bg-[#F7ECEE] px-2.5 py-1 font-semibold">Platinum (2.000 pt)</span>
            </div>

            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#B97883] px-5 text-xs font-semibold text-white hover:bg-[#A46570]"
            >
              Simpan Perubahan Konfigurasi
            </button>
          </form>

          {/* RIGHT: 4-Role RBAC/MFA/Backup + Immutable Audit Log */}
          <div className="space-y-5 xl:col-span-6">
            <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
              <h2 className="text-sm font-bold text-[#463735]">
                Manajemen User, Pemisahan 4 Role (RBAC) &amp; Keamanan Sesi
              </h2>

              <div className="table-scroll-region mt-3" tabIndex={0} role="region" aria-label="Matriks hak akses 4 role RBAC">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E8DFD7] text-[10.5px] text-[#7C6B68] uppercase">
                      <th className="py-2">Modul</th>
                      <th className="py-2 text-center">Customer</th>
                      <th className="py-2 text-center">Staf</th>
                      <th className="py-2 text-center">Admin</th>
                      <th className="py-2 text-center">Owner</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E9E2]">
                    {[
                      ['Portal Booking & Profil Sendiri', '✓', '—', 'Kelola', 'Read'],
                      ['Jadwal Penugasan & Aftercare Staf', '—', 'Milik Sendiri', 'Semua', 'Read'],
                      ['Penempatan Staf, POS & Inventory', '—', '—', 'Kelola', 'Override'],
                      ['Persetujuan Refund & Diskon >15%', '—', '—', 'Ajukan', 'Approve ✓'],
                      ['Audit Log & Pengaturan Keamanan', '—', '—', '—', 'Full ✓'],
                    ].map(([mod, c, s, a, o]) => (
                      <tr key={mod}>
                        <td className="py-2 font-medium text-[#463735]">{mod}</td>
                        <td className="py-2 text-center text-[#6B5A57]">{c}</td>
                        <td className="py-2 text-center text-[#6B5A57]">{s}</td>
                        <td className="py-2 text-center text-[#6B5A57]">{a}</td>
                        <td className="py-2 text-center font-semibold text-[#2F7D57]">{o}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center gap-2 rounded-xl border border-[#C9E6D6] bg-[#ECF6F0] px-3 py-2 text-[#2B6F4E]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>MFA (6 Digit TOTP / Passkey): Wajib Aktif untuk Owner &amp; Admin ✓</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-[#C9E6D6] bg-[#ECF6F0] px-3 py-2 text-[#2B6F4E]">
                  <Database className="h-4 w-4 shrink-0" />
                  <span>
                    Backup Terenkripsi: {settings.lastEncryptedBackup} · Restore Drill: {settings.lastRestoreDrill}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogoutAll}
                className="mt-3.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3.5 text-xs font-semibold text-[#A83A4A] hover:bg-[#FBEFEF]"
              >
                <LogOut className="h-3.5 w-3.5" /> Logout Semua Perangkat Aktif
              </button>
            </section>

            <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#463735]">
                    <Lock className="h-4 w-4 text-[#B97883]" />
                    Immutable Audit Log &amp; Security Events
                  </h2>
                  <p className="text-[11px] text-[#7C6B68]">
                    Log aktivitas sensitif tidak dapat diubah atau dihapus Admin · Tanpa ekspos password/token
                  </p>
                </div>
                <CheckCircle2 className="h-4 w-4 text-[#2F7D57]" />
              </div>

              <div className="table-scroll-region mt-3 max-h-60" tabIndex={0} role="region" aria-label="Tabel audit log immutable">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E8DFD7] bg-[#FBF9F7] text-[10px] text-[#7C6B68] uppercase">
                      <th className="px-2.5 py-2">Waktu</th>
                      <th className="px-2.5 py-2">Pelaku</th>
                      <th className="px-2.5 py-2">Event Code</th>
                      <th className="px-2.5 py-2">Target</th>
                      <th className="px-2.5 py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E9E2]">
                    {auditLogs.slice(0, 8).map((log) => (
                      <tr key={log.id}>
                        <td className="px-2.5 py-2 text-[11px] text-[#7C6B68] whitespace-nowrap">{log.timestamp}</td>
                        <td className="px-2.5 py-2 font-medium">{log.actor}</td>
                        <td className="px-2.5 py-2 font-mono text-[10.5px] text-[#463735]">{log.action}</td>
                        <td className="px-2.5 py-2 text-[#6B5A57]">{log.entity}</td>
                        <td className="px-2.5 py-2 text-right">
                          <StatusBadge tone={log.outcome === 'Berhasil' ? 'green' : 'red'}>
                            {log.outcome}
                          </StatusBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
