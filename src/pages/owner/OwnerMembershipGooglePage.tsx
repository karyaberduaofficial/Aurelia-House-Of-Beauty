import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  Cloud,
  FileSpreadsheet,
  FolderLock,
  Gift,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import type { LoyaltyRewardItem, MembershipProgramConfig } from '../../types/domain';
import { formatIdr } from '../../utils/format';
import { downloadExcelReport } from '../../utils/excelExport';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function OwnerMembershipGooglePage() {
  const {
    settings,
    bookings,
    transactions,
    staff,
    services,
    membershipConfig,
    updateMembershipConfig,
    rewards,
    saveReward,
    toggleRewardActive,
    memberDirectory,
    pointLedger,
    googleStatus,
    refreshGoogleStatus,
    syncBookingCalendar,
    archiveDocumentToDrive,
    notify,
  } = useBeautyFlow();

  const [tab, setTab] = useState<'membership' | 'google'>('membership');
  const [cfgDraft, setCfgDraft] = useState<MembershipProgramConfig>(membershipConfig);

  // Add new reward form
  const [rwdTitle, setRwdTitle] = useState('');
  const [rwdType, setRwdType] = useState<LoyaltyRewardItem['rewardType']>('discount_nominal');
  const [rwdValue, setRwdValue] = useState(30000);
  const [rwdPts, setRwdPts] = useState(300);
  const [rwdDays, setRwdDays] = useState(30);
  const [rwdMax, setRwdMax] = useState(3);
  const [rwdDesc, setRwdDesc] = useState('');

  const handleSaveMembershipConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateMembershipConfig(cfgDraft);
  };

  const handleAddReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rwdTitle.trim()) return;
    saveReward({
      id: `rwd-${Date.now()}`,
      title: rwdTitle.trim(),
      rewardType: rwdType,
      valueAmount: rwdValue,
      pointsRequired: rwdPts,
      validityDays: rwdDays,
      maxUsagePerMember: rwdMax,
      description: rwdDesc.trim() || `Reward eksklusif member: ${rwdTitle.trim()}.`,
      active: true,
    });
    setRwdTitle('');
    setRwdDesc('');
  };

  const handleStartGoogleOAuth = async () => {
    try {
      const res = await fetch('/api/v1/integrations/google/auth-url', { credentials: 'include' });
      const data = await res.json();
      if (res.ok && data.authUrl) {
        window.location.href = data.authUrl;
        return;
      }
      notify('warning', data.error ?? 'Kredensial Google OAuth 2.0 server belum dikonfigurasi.');
    } catch {
      notify(
        'warning',
        'Koneksi Google OAuth 2.0 memerlukan backend API aktif dengan variabel GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, dan GOOGLE_TOKEN_ENCRYPTION_KEY.'
      );
    }
  };

  const handleExportMembershipExcel = async () => {
    await downloadExcelReport('membership', {
      brandName: settings.brandName,
      address: settings.address,
      bookings,
      transactions,
      staff,
      members: memberDirectory,
      services,
    });
    notify('success', 'Laporan Membership (.xlsx) berhasil diunduh.');
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DFD7] bg-white px-6 py-4">
        <div>
          <h1 className="text-lg font-bold text-[#463735]">
            Membership 3-Tier, Katalog Reward &amp; Integrasi Ekosistem Google
          </h1>
          <p className="text-xs text-[#7C6B68]">
            Konfigurasi Bronze/Silver/Gold oleh Owner serta pengaturan OAuth 2.0 Google Calendar, Drive, Gmail &amp; Sheets
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('membership')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold ${
              tab === 'membership'
                ? 'border-[#B97883] bg-[#B97883] text-white'
                : 'border-[#E8DFD7] bg-white text-[#463735]'
            }`}
          >
            <Award className="h-3.5 w-3.5" /> Membership &amp; Point
          </button>
          <button
            type="button"
            onClick={() => setTab('google')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold ${
              tab === 'google'
                ? 'border-[#B97883] bg-[#B97883] text-white'
                : 'border-[#E8DFD7] bg-white text-[#463735]'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" /> Integrasi Google
          </button>
        </div>
      </header>

      <div className="space-y-6 p-6">
        {tab === 'membership' ? (
          <>
            {/* Tier & Point Earning Config Form */}
            <form onSubmit={handleSaveMembershipConfig} className="space-y-5 rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6DC] pb-3.5">
                <div>
                  <h2 className="text-sm font-bold text-[#463735]">
                    Aturan Perolehan Point &amp; 3 Tingkatan Membership (Bronze · Silver · Gold)
                  </h2>
                  <p className="text-[11px] text-[#7C6B68]">
                    Seluruh ambang transaksi, bonus point, diskon khusus, dan periode evaluasi dapat disesuaikan Owner.
                  </p>
                </div>
                <button
                  type="submit"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#B97883] px-4 font-semibold text-white hover:bg-[#A46570]"
                >
                  <Save className="h-3.5 w-3.5" /> Simpan Konfigurasi Membership
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="mc-base" className="block font-semibold">Nominal Basis Transaksi (IDR)</label>
                  <input
                    id="mc-base"
                    type="number"
                    min={1000}
                    step={1000}
                    value={cfgDraft.pointBaseAmountIdr}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, pointBaseAmountIdr: Number(e.target.value) })}
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="mc-pts" className="block font-semibold">Point per Basis</label>
                  <input
                    id="mc-pts"
                    type="number"
                    min={1}
                    value={cfgDraft.pointsPerBase}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, pointsPerBase: Number(e.target.value) })}
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="mc-eval" className="block font-semibold">Periode Evaluasi Tingkat</label>
                  <select
                    id="mc-eval"
                    value={cfgDraft.evaluationPeriod}
                    onChange={(e) =>
                      setCfgDraft({
                        ...cfgDraft,
                        evaluationPeriod: e.target.value as MembershipProgramConfig['evaluationPeriod'],
                      })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                  >
                    <option value="annual_12m">Evaluasi Tahunan (12 Bulan)</option>
                    <option value="semi_annual_6m">Evaluasi Semester (6 Bulan)</option>
                    <option value="permanent">Berlaku Permanen</option>
                  </select>
                </div>
                <label className="flex cursor-pointer items-center gap-2 self-end rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={cfgDraft.reversePointsOnRefund}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, reversePointsOnRefund: e.target.checked })}
                    className="h-4 w-4 accent-[#B97883]"
                  />
                  <span className="font-semibold text-[#463735]">Batalkan point jika refund</span>
                </label>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                {cfgDraft.tiers.map((tier, idx) => (
                  <div key={tier.key} className="space-y-3 rounded-2xl border border-[#EFE6DC] bg-[#FCFBF9] p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-editorial text-xl font-semibold text-[#463735]">{tier.key}</span>
                      <StatusBadge tone={tier.key === 'Gold' ? 'amber' : tier.key === 'Silver' ? 'neutral' : 'rose'}>
                        Bonus +{tier.bonusPointPercent}% pt
                      </StatusBadge>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#7C6B68]">Nama Tampilan</label>
                      <input
                        type="text"
                        value={tier.displayName}
                        onChange={(e) => {
                          const next = [...cfgDraft.tiers];
                          next[idx] = { ...tier, displayName: e.target.value };
                          setCfgDraft({ ...cfgDraft, tiers: next });
                        }}
                        className="mt-1 min-h-[36px] w-full rounded-lg border border-[#E8DFD7] bg-white px-2.5 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#7C6B68]">Min. Transaksi (Rp)</label>
                        <input
                          type="number"
                          min={0}
                          step={50000}
                          value={tier.minSpendIdr}
                          onChange={(e) => {
                            const next = [...cfgDraft.tiers];
                            next[idx] = { ...tier, minSpendIdr: Number(e.target.value) };
                            setCfgDraft({ ...cfgDraft, tiers: next });
                          }}
                          className="mt-1 min-h-[36px] w-full rounded-lg border border-[#E8DFD7] bg-white px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#7C6B68]">Bonus Point (%)</label>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={tier.bonusPointPercent}
                          onChange={(e) => {
                            const next = [...cfgDraft.tiers];
                            next[idx] = { ...tier, bonusPointPercent: Number(e.target.value) };
                            setCfgDraft({ ...cfgDraft, tiers: next });
                          }}
                          className="mt-1 min-h-[36px] w-full rounded-lg border border-[#E8DFD7] bg-white px-2.5 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#7C6B68]">Diskon Khusus Member (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={tier.memberDiscountPercent}
                        onChange={(e) => {
                          const next = [...cfgDraft.tiers];
                          next[idx] = { ...tier, memberDiscountPercent: Number(e.target.value) };
                          setCfgDraft({ ...cfgDraft, tiers: next });
                        }}
                        className="mt-1 min-h-[36px] w-full rounded-lg border border-[#E8DFD7] bg-white px-2.5 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </form>

            {/* Reward Catalog Editor + Add New Reward */}
            <div className="grid gap-5 xl:grid-cols-12">
              <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs xl:col-span-7">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#463735]">
                  <Gift className="h-4 w-4 text-[#B97883]" /> Katalog Reward Penukaran Point ({rewards.length})
                </h2>
                <div className="mt-3 space-y-2.5">
                  {rewards.map((rwd) => (
                    <div
                      key={rwd.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3"
                    >
                      <div>
                        <p className="font-bold text-[#463735]">
                          {rwd.title} · <span className="text-[#B97883]">{rwd.pointsRequired} point</span>
                        </p>
                        <p className="text-[11px] text-[#7C6B68]">
                          Berlaku {rwd.validityDays} hari · Maks. {rwd.maxUsagePerMember}x/member
                        </p>
                      </div>
                      <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold">
                        <input
                          type="checkbox"
                          checked={rwd.active}
                          onChange={() => toggleRewardActive(rwd.id)}
                          className="h-4 w-4 accent-[#B97883]"
                        />
                        {rwd.active ? 'Aktif' : 'Nonaktif'}
                      </label>
                    </div>
                  ))}
                </div>
              </section>

              <form onSubmit={handleAddReward} className="space-y-3 rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs xl:col-span-5">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#463735]">
                  <Plus className="h-4 w-4 text-[#B97883]" /> Tambah Reward Baru
                </h2>
                <div>
                  <label htmlFor="nr-title" className="block font-semibold">Nama Reward</label>
                  <input id="nr-title" type="text" required value={rwdTitle} onChange={(e) => setRwdTitle(e.target.value)} placeholder="Contoh: Bonus Hair Mask" className="mt-1 min-h-[38px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="nr-type" className="block font-semibold">Tipe Reward</label>
                    <select id="nr-type" value={rwdType} onChange={(e) => setRwdType(e.target.value as LoyaltyRewardItem['rewardType'])} className="mt-1 min-h-[38px] w-full rounded-xl border border-[#E8DFD7] px-2.5 text-xs">
                      <option value="discount_nominal">Diskon Nominal (Rp)</option>
                      <option value="discount_percent">Diskon Persen (%)</option>
                      <option value="bonus_service">Bonus Layanan</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="nr-val" className="block font-semibold">Nilai (Rp / %)</label>
                    <input id="nr-val" type="number" min={1} value={rwdValue} onChange={(e) => setRwdValue(Number(e.target.value))} className="mt-1 min-h-[38px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="nr-pts" className="block font-semibold">Point</label>
                    <input id="nr-pts" type="number" min={10} value={rwdPts} onChange={(e) => setRwdPts(Number(e.target.value))} className="mt-1 min-h-[38px] w-full rounded-xl border border-[#E8DFD7] px-2.5 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="nr-days" className="block font-semibold">Masa (Hari)</label>
                    <input id="nr-days" type="number" min={1} value={rwdDays} onChange={(e) => setRwdDays(Number(e.target.value))} className="mt-1 min-h-[38px] w-full rounded-xl border border-[#E8DFD7] px-2.5 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="nr-max" className="block font-semibold">Batas Pakai</label>
                    <input id="nr-max" type="number" min={1} value={rwdMax} onChange={(e) => setRwdMax(Number(e.target.value))} className="mt-1 min-h-[38px] w-full rounded-xl border border-[#E8DFD7] px-2.5 text-sm" />
                  </div>
                </div>
                <input type="text" value={rwdDesc} onChange={(e) => setRwdDesc(e.target.value)} placeholder="Deskripsi singkat syarat penggunaan..." className="min-h-[38px] w-full rounded-xl border border-[#E8DFD7] px-3 text-xs" />
                <button type="submit" className="min-h-[40px] w-full rounded-xl bg-[#B97883] font-semibold text-white hover:bg-[#A46570]">
                  Tambahkan ke Katalog Reward
                </button>
              </form>
            </div>

            {/* Member Directory + Export Excel + Point Ledger */}
            <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#463735]">Daftar Member &amp; Riwayat Transaksi Point</h2>
                  <p className="text-[11px] text-[#7C6B68]">Data aktual keanggotaan &amp; ledger point idempotent (anti pengurangan ganda)</p>
                </div>
                <button
                  type="button"
                  onClick={handleExportMembershipExcel}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-3.5 font-semibold text-[#463735] hover:bg-[#EFE6DC]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#2F7D57]" /> Export Excel Membership (.xlsx)
                </button>
              </div>
              <div className="table-scroll-region mt-3" tabIndex={0} role="region" aria-label="Tabel daftar member">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E8DFD7] bg-[#FBF9F7] text-[10px] text-[#7C6B68] uppercase">
                      <th className="px-3 py-2">ID Member</th>
                      <th className="px-3 py-2">Nama Customer</th>
                      <th className="px-3 py-2">Tingkat</th>
                      <th className="px-3 py-2 text-right">Akumulasi Transaksi</th>
                      <th className="px-3 py-2 text-right">Saldo Point</th>
                      <th className="px-3 py-2 text-right">Diperoleh / Dipakai</th>
                      <th className="px-3 py-2">Bergabung</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E9E2]">
                    {memberDirectory.map((m) => (
                      <tr key={m.memberId}>
                        <td className="px-3 py-2 font-mono text-[11px]">{m.memberId}</td>
                        <td className="px-3 py-2 font-bold">{m.customerName}</td>
                        <td className="px-3 py-2">
                          <StatusBadge tone={m.tier === 'Gold' ? 'amber' : m.tier === 'Silver' ? 'neutral' : 'rose'}>
                            {m.tier}
                          </StatusBadge>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatIdr(m.totalSpendIdr)}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-bold text-[#B97883]">{m.points} pt</td>
                        <td className="px-3 py-2 text-right tabular-nums text-[#6B5A57]">
                          +{m.totalPointsEarned} / -{m.totalPointsUsed}
                        </td>
                        <td className="px-3 py-2 text-[#6B5A57]">{m.joinedAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-[11px] text-[#7C6B68]">
                Total entri ledger tercatat: <strong>{pointLedger.length}</strong> transaksi point terverifikasi.
              </p>
            </section>
          </>
        ) : (
          /* TAB 2: GOOGLE ECOSYSTEM INTEGRATION (HONEST STATUS + REAL OAUTH FLOW + DRIVE FOLDERS) */
          <div className="space-y-5 text-xs">
            <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-[#463735]">
                      Status Koneksi Google Cloud OAuth 2.0
                    </h2>
                    <StatusBadge
                      tone={
                        googleStatus.connected
                          ? 'green'
                          : googleStatus.configured
                            ? 'blue'
                            : 'amber'
                      }
                    >
                      {googleStatus.connected
                        ? `Terhubung (${googleStatus.connectedEmail})`
                        : googleStatus.configured
                          ? 'Siap Dihubungkan'
                          : 'Belum Terkonfigurasi di Server'}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 max-w-2xl text-[#6B5A57]">
                    Integrasi Google Calendar, Google Drive (arsip privat), Gmail (kirim invoice), dan Google Sheets
                    menggunakan OAuth 2.0 dengan token terenkripsi AES-256-GCM di backend. Status hanya berubah aktif
                    setelah kredensial Google Cloud dan otorisasi selesai diverifikasi.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => refreshGoogleStatus()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3.5 font-semibold text-[#463735] hover:bg-[#FAF7F4]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Cek Status Server
                  </button>
                  <button
                    type="button"
                    onClick={handleStartGoogleOAuth}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#B97883] px-4 font-semibold text-white hover:bg-[#A46570]"
                  >
                    <Cloud className="h-3.5 w-3.5" /> Hubungkan Akun Google (OAuth 2.0)
                  </button>
                </div>
              </div>

              {!googleStatus.configured && (
                <div className="mt-4 rounded-xl border border-[#F1D9B3] bg-[#FDF5E8] p-4 text-[#8E5312]">
                  <p className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Environment Variable Google Cloud yang Wajib Dilengkapi di Server Backend:
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {googleStatus.missingEnv.map((v) => (
                      <code key={v} className="rounded-lg border border-[#E9D9BD] bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-[#463735]">
                        {v}
                      </code>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* 4 Google Services Cards */}
            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-[#463735]">
                    <Calendar className="h-4 w-4 text-[#B97883]" /> Google Calendar (Jadwal Treatment)
                  </h3>
                  <StatusBadge tone={googleStatus.connected ? 'green' : 'neutral'}>
                    {googleStatus.syncedEventCount} Event Tersinkron
                  </StatusBadge>
                </div>
                <p className="mt-2 text-[#6B5A57]">
                  Sinkronisasi idempotent menggunakan `extendedProperties.private.bookingCode` mencegah event ganda
                  saat booking dikonfirmasi, diubah, atau dibatalkan. Pelanggan &amp; staf juga dapat langsung
                  menambahkan jadwal ke Google Calendar pribadi dari portal masing-masing.
                </p>
                <button
                  type="button"
                  onClick={() => bookings[0] && syncBookingCalendar(bookings[0].id, 'upsert')}
                  className="mt-3.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-3.5 font-semibold text-[#463735] hover:bg-[#EFE6DC]"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#B97883]" /> Uji Sinkronisasi Booking Terbaru
                </button>
              </section>

              <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-[#463735]">
                    <FolderLock className="h-4 w-4 text-[#B97883]" /> Google Drive (Arsip Dokumen Privat)
                  </h3>
                  <StatusBadge tone="green">Folder Privat · Non-Publik</StatusBadge>
                </div>
                <p className="mt-2 text-[#6B5A57]">
                  Seluruh invoice, laporan PDF/Excel, dokumen administrasi, dan pelatihan staf diarahkan ke folder
                  privat berdasar kategori &amp; hak akses (tidak pernah dibagikan publik).
                </p>
                <div className="mt-3 grid grid-cols-2 gap-1.5">
                  {googleStatus.driveFolders.map((f) => (
                    <div key={f.key} className="rounded-lg border border-[#EFE6DC] bg-[#FAF7F4] px-2.5 py-1.5">
                      <p className="truncate font-semibold text-[#463735]">{f.name}</p>
                      <p className="text-[10px] text-[#7C6B68]">{f.visibility}</p>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    archiveDocumentToDrive(
                      'pdf_reports',
                      'Aurelia-Laporan-Operasional.pdf',
                      'application/pdf',
                      btoa('Aurelia archive check')
                    )
                  }
                  className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3.5 font-semibold text-[#463735] hover:bg-[#FAF7F4]"
                >
                  Uji Arsip ke Google Drive
                </button>
              </section>

              <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#463735]">
                  <Mail className="h-4 w-4 text-[#B97883]" /> Gmail API (Pengiriman Invoice) &amp; Google Sheets
                </h3>
                <p className="mt-2 text-[#6B5A57]">
                  Scope `gmail.send` dan `spreadsheets` disiapkan khusus role Owner/Admin untuk pengiriman invoice
                  resmi melalui email serta pengolahan arsip laporan lanjutan di Google Sheets.
                </p>
              </section>

              <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#463735]">
                  <MapPin className="h-4 w-4 text-[#2F7D57]" /> Google Maps (Lokasi &amp; Petunjuk Arah)
                </h3>
                <p className="mt-2 text-[#6B5A57]">
                  Aktif terhubung pada halaman Ruangan &amp; Lokasi untuk koordinat Bukit Cimanggu City, Kota Bogor
                  (`{settings.latitude}, {settings.longitude}`) beserta navigasi rute langsung.
                </p>
                <div className="mt-3 flex items-center gap-1.5 font-semibold text-[#2F7D57]">
                  <ShieldCheck className="h-4 w-4" /> Aktif &amp; Siap Digunakan
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
