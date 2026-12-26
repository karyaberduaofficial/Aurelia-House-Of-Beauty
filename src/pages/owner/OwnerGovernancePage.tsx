import React, { useState } from 'react';
import { CheckCircle2, Database, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function OwnerGovernancePage() {
  const { settings, updateSettings, goLiveChecks, cycleGoLiveStatus, auditLogs, notify } =
    useBeautyFlow();

  const [brandName, setBrandName] = useState(settings.brandName);
  const [address, setAddress] = useState(settings.addressExample);
  const [waNumber, setWaNumber] = useState(settings.whatsappAdminNumber);
  const [depositPct, setDepositPct] = useState(settings.depositPercent);
  const [adminDiscCap, setAdminDiscCap] = useState(settings.adminMaxDiscountPercent);

  const verifiedCount = goLiveChecks.filter((g) => g.status === 'Terverifikasi').length;
  const pct = Math.round((verifiedCount / goLiveChecks.length) * 100);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      brandName,
      addressExample: address,
      whatsappAdminNumber: waNumber,
      depositPercent: depositPct,
      adminMaxDiscountPercent: adminDiscCap,
    });
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DFD7] bg-white px-6 py-4">
        <div>
          <h1 className="text-lg font-bold text-[#463735]">
            Owner Governance Console — Verifikasi Go-Live, Pengaturan, RBAC &amp; Audit Log
          </h1>
          <p className="text-xs text-[#7C6B68]">
            Konfigurasi tunggal, proteksi OWASP ASVS, MFA wajib untuk Management, dan Audit Log immutable
          </p>
        </div>
        <StatusBadge tone="amber">Lingkungan Simulasi</StatusBadge>
      </header>

      <div className="space-y-5 p-6">
        {/* Go-Live Data Verification Checklist (Matches Screen 12 Top) */}
        <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#463735]">
                Checklist Verifikasi Data Go-Live (Wajib Konfirmasi Owner Sebelum Produksi)
              </h2>
              <p className="text-xs text-[#7C6B68]">
                Kesiapan Data Produksi: <strong>{verifiedCount} / {goLiveChecks.length} Terverifikasi</strong> ({pct}%) · Klik chip untuk menandai verifikasi
              </p>
            </div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EFE6DC]">
            <div className="h-full rounded-full bg-[#B97883] transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-3.5 flex flex-wrap gap-2">
            {goLiveChecks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => cycleGoLiveStatus(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                  item.status === 'Terverifikasi'
                    ? 'border-[#C9E6D6] bg-[#ECF6F0] text-[#2B6F4E]'
                    : item.status === 'Wajib Verifikasi'
                      ? 'border-[#F1D9B3] bg-[#FDF5E8] text-[#98601C]'
                      : 'border-[#E8DFD7] bg-[#FAF7F4] text-[#6B5A57]'
                }`}
              >
                <span>●</span>
                {item.label}: <strong>{item.status}</strong>
              </button>
            ))}
          </div>
        </section>

        {/* Main 2-Column Split (Matches Screen 12) */}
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
                <label htmlFor="set-tz" className="block font-semibold text-[#463735]">Zona Waktu Default</label>
                <input
                  id="set-tz"
                  type="text"
                  readOnly
                  value="Asia/Jakarta (WIB)"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-cur" className="block font-semibold text-[#463735]">Mata Uang</label>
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
                <label htmlFor="set-dep" className="block font-semibold text-[#463735]">Deposit Booking (%)</label>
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

          {/* RIGHT: RBAC/MFA/Backup + Immutable Audit Log */}
          <div className="space-y-5 xl:col-span-6">
            <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
              <h2 className="text-sm font-bold text-[#463735]">
                Manajemen User, RBAC &amp; Keamanan Sesi (OWASP ASVS)
              </h2>

              <div className="table-scroll-region mt-3" tabIndex={0} role="region" aria-label="Matriks hak akses RBAC">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E8DFD7] text-[10.5px] text-[#7C6B68] uppercase">
                      <th className="py-2">Modul</th>
                      <th className="py-2 text-center">Customer</th>
                      <th className="py-2 text-center">Admin</th>
                      <th className="py-2 text-center">Owner</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E9E2]">
                    {[
                      ['Booking & Profil Sendiri', '✓', 'Kelola Semua', 'Read'],
                      ['Penempatan Staf & POS', '—', 'Kelola', 'Full / Override'],
                      ['Persetujuan Refund & Diskon >15%', '—', 'Ajukan', 'Approve ✓'],
                      ['Audit Log & Pengaturan Keamanan', '—', 'Terbatas (Read)', 'Full ✓'],
                    ].map(([mod, c, a, o]) => (
                      <tr key={mod}>
                        <td className="py-2 font-medium text-[#463735]">{mod}</td>
                        <td className="py-2 text-center text-[#6B5A57]">{c}</td>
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
                  <span>MFA (TOTP / Passkey): Wajib Aktif untuk Owner &amp; Admin ✓</span>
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
                onClick={() =>
                  notify('warning', 'Seluruh sesi perangkat lain dijadwalkan untuk dicabut (rotasi session token).')
                }
                className="mt-3.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3.5 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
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
