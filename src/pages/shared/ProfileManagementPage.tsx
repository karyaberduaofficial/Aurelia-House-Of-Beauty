import React, { useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  KeyRound,
  LogOut,
  Save,
  ShieldCheck,
  Smartphone,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth, validatePasswordStrength } from '../../store/AuthContext';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { formatIdr } from '../../utils/format';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function ProfileManagementPage() {
  const {
    user,
    managedUsers,
    activeSessions,
    loginHistory,
    updateProfile,
    changePassword,
    createAdminByOwner,
    updateManagedUserStatus,
    logoutOtherDevices,
  } = useAuth();
  const { bookings, services, loyalty, pointLedger, auditLogs, staff, notify } = useBeautyFlow();

  const [tab, setTab] = useState<'general' | 'security' | 'role'>('general');

  // General profile form
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [prefBooking, setPrefBooking] = useState(user?.notificationPrefs?.booking ?? true);
  const [prefPromo, setPrefPromo] = useState(user?.notificationPrefs?.promo ?? false);
  const [prefSecurity, setPrefSecurity] = useState(user?.notificationPrefs?.security ?? true);

  // Staff-specific editable fields
  const [staffPos, setStaffPos] = useState(user?.staffPosition ?? 'Beauty Specialist');
  const [staffAvail, setStaffAvail] = useState<'available' | 'busy' | 'off'>(
    user?.staffAvailability ?? 'available'
  );
  const [staffExp, setStaffExp] = useState(user?.staffPublishableExp ?? '');

  // Password form
  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // Owner -> Create Admin account form
  const [admName, setAdmName] = useState('');
  const [admEmail, setAdmEmail] = useState('');
  const [admPhone, setAdmPhone] = useState('');
  const [admPassword, setAdmPassword] = useState('');

  if (!user) return null;

  const strength = validatePasswordStrength(newPw);
  const myStaffProfile = staff.find((s) => s.id === user.staffId);
  const myBookings = bookings.filter((b) => b.customerId === (user.customerId ?? 'cus-rina'));

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('error', 'Unggah file gambar (JPG, PNG, atau WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 4;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        setAvatarUrl(canvas.toDataURL('image/webp', 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await updateProfile({
      name,
      phone,
      address,
      avatarUrl,
      notificationPrefs: { booking: prefBooking, promo: prefPromo, security: prefSecurity },
      ...(user.role === 'staff'
        ? {
            staffPosition: staffPos,
            staffAvailability: staffAvail,
            staffPublishableExp: staffExp,
          }
        : {}),
    });
    if (res.ok) notify('success', 'Perubahan profil berhasil disimpan dan disinkronkan.');
    else notify('error', res.error ?? 'Gagal menyimpan profil.');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPw !== confirmPw) {
      setPwMsg({ tone: 'err', text: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }
    const res = await changePassword(currPw, newPw);
    if (!res.ok) {
      setPwMsg({ tone: 'err', text: res.error ?? 'Gagal mengubah kata sandi.' });
      return;
    }
    setCurrPw('');
    setNewPw('');
    setConfirmPw('');
    setPwMsg({ tone: 'ok', text: 'Kata sandi akun berhasil diperbarui.' });
    notify('success', 'Kata sandi berhasil diperbarui.');
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createAdminByOwner({
      fullName: admName,
      email: admEmail,
      phone: admPhone,
      password: admPassword,
    });
    if (!res.ok) {
      notify('error', res.error ?? 'Gagal membuat akun Admin.');
      return;
    }
    setAdmName('');
    setAdmEmail('');
    setAdmPhone('');
    setAdmPassword('');
    notify('success', 'Akun Admin baru berhasil dibuat dengan MFA aktif.');
  };

  const roleTitleMap = {
    customer: 'Profil & Ringkasan Member Pelanggan',
    staff: 'Profil Profesional & Jadwal Staf',
    admin: 'Profil Admin & Aktivitas Administrasi',
    owner: 'Profil Owner, Akun Admin & Persetujuan Staf',
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE6DC] pb-4">
        <div className="flex items-center gap-3.5">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={user.name}
              className="h-14 w-14 rounded-2xl border border-[#E8DFD7] object-cover object-top"
            />
          ) : (
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E8C9CE] bg-[#F7ECEE] text-lg font-bold text-[#B97883]">
              {user.name.slice(0, 2).toUpperCase()}
            </span>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-editorial text-2xl font-semibold text-[#463735] sm:text-3xl">
                {user.name}
              </h1>
              <StatusBadge tone="rose">{user.role.toUpperCase()}</StatusBadge>
            </div>
            <p className="text-xs text-[#7C6B68]">
              {user.email} · {user.phone || 'Nomor belum diisi'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'general', label: 'Informasi Profil', icon: User },
            { key: 'security', label: 'Keamanan & Sesi', icon: KeyRound },
            { key: 'role', label: roleTitleMap[user.role].split(' ')[1] === 'Owner,' ? 'Akun Admin & Staf' : 'Info Khusus Role', icon: Award },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key as typeof tab)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                  tab === t.key
                    ? 'border-[#B97883] bg-[#B97883] text-white'
                    : 'border-[#E8DFD7] bg-white text-[#463735] hover:bg-[#FAF7F4]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: GENERAL PROFILE */}
      {tab === 'general' && (
        <form onSubmit={handleSaveGeneral} className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-[#E8DFD7] bg-white p-5 lg:col-span-8">
            <h2 className="text-sm font-bold text-[#463735]">Informasi Profil Umum</h2>

            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3.5">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Pratinjau foto profil"
                  className="h-16 w-16 rounded-2xl object-cover object-top"
                />
              ) : (
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F7ECEE] text-base font-bold text-[#B97883]">
                  {name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="flex-1 text-xs">
                <p className="font-semibold text-[#463735]">Foto Profil</p>
                <p className="text-[11px] text-[#7C6B68]">Format JPG, PNG, atau WebP — otomatis dipotong proporsional.</p>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8CAC0] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#463735] hover:bg-[#FAF7F4]">
                  <Camera className="h-3.5 w-3.5 text-[#B97883]" />
                  Unggah Foto Profil
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} className="sr-only" />
                </label>
              </div>
            </div>

            <div className="grid gap-4 text-xs sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="block font-semibold text-[#463735]">Nama Lengkap</label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-email" className="block font-semibold text-[#463735]">Email Terdaftar</label>
                <input
                  id="prof-email"
                  type="email"
                  readOnly
                  value={user.email}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-3 text-sm text-[#7C6B68]"
                />
              </div>
              <div>
                <label htmlFor="prof-phone" className="block font-semibold text-[#463735]">Nomor WhatsApp / Kontak</label>
                <input
                  id="prof-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-addr" className="block font-semibold text-[#463735]">Alamat</label>
                <input
                  id="prof-addr"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                />
              </div>
            </div>

            {user.role === 'staff' && (
              <div className="space-y-3 border-t border-[#EFE6DC] pt-4 text-xs">
                <h3 className="font-bold text-[#463735]">Profil Profesional Staf</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="stf-pos" className="block font-semibold">Posisi</label>
                    <input
                      id="stf-pos"
                      type="text"
                      value={staffPos}
                      onChange={(e) => setStaffPos(e.target.value)}
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="stf-avail" className="block font-semibold">Status Ketersediaan Layanan</label>
                    <select
                      id="stf-avail"
                      value={staffAvail}
                      onChange={(e) => setStaffAvail(e.target.value as 'available' | 'busy' | 'off')}
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
                    >
                      <option value="available">Tersedia untuk Penugasan</option>
                      <option value="busy">Sedang Menangani Treatment</option>
                      <option value="off">Sedang Cuti / Libur Shift</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="stf-exp" className="block font-semibold">Pengalaman yang Boleh Dipublikasikan</label>
                  <textarea
                    id="stf-exp"
                    rows={2}
                    value={staffExp}
                    onChange={(e) => setStaffExp(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E8DFD7] p-3 text-xs"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#B97883] px-5 text-xs font-semibold text-white hover:bg-[#A46570]"
            >
              <Save className="h-4 w-4" /> Simpan Perubahan Profil
            </button>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs lg:col-span-4">
            <h2 className="text-sm font-bold text-[#463735]">Preferensi Notifikasi</h2>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3">
              <div>
                <p className="font-semibold text-[#463735]">Notifikasi Jadwal &amp; Booking</p>
                <p className="text-[11px] text-[#7C6B68]">Pengingat jadwal &amp; perubahan status</p>
              </div>
              <input type="checkbox" checked={prefBooking} onChange={(e) => setPrefBooking(e.target.checked)} className="h-4 w-4 accent-[#B97883]" />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3">
              <div>
                <p className="font-semibold text-[#463735]">Promo &amp; Reward Member</p>
                <p className="text-[11px] text-[#7C6B68]">Info penawaran khusus &amp; kenaikan tier</p>
              </div>
              <input type="checkbox" checked={prefPromo} onChange={(e) => setPrefPromo(e.target.checked)} className="h-4 w-4 accent-[#B97883]" />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3">
              <div>
                <p className="font-semibold text-[#463735]">Peringatan Keamanan Akun</p>
                <p className="text-[11px] text-[#7C6B68]">Aktivitas login baru &amp; perubahan sandi</p>
              </div>
              <input type="checkbox" checked={prefSecurity} onChange={(e) => setPrefSecurity(e.target.checked)} className="h-4 w-4 accent-[#B97883]" />
            </label>
          </div>
        </form>
      )}

      {/* TAB 2: SECURITY, PASSWORD, SESSIONS & LOGIN HISTORY */}
      {tab === 'security' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleChangePassword} className="space-y-3.5 rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs lg:col-span-5">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#463735]">
              <KeyRound className="h-4 w-4 text-[#B97883]" /> Ubah Kata Sandi
            </h2>
            <div>
              <label htmlFor="sec-curr" className="block font-semibold">Kata Sandi Lama</label>
              <input
                id="sec-curr"
                type="password"
                autoComplete="current-password"
                required
                value={currPw}
                onChange={(e) => setCurrPw(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sec-new" className="block font-semibold">Kata Sandi Baru</label>
              <input
                id="sec-new"
                type="password"
                autoComplete="new-password"
                required
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
              />
              {newPw.length > 0 && (
                <p className="mt-1 text-[10.5px] text-[#7C6B68]">
                  Kekuatan: <strong>{strength.label}</strong> — {strength.hint}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="sec-conf" className="block font-semibold">Konfirmasi Kata Sandi Baru</label>
              <input
                id="sec-conf"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
              />
            </div>
            {pwMsg && (
              <div
                role="alert"
                className={`rounded-xl border px-3 py-2 font-medium ${
                  pwMsg.tone === 'ok'
                    ? 'border-[#C9E6D6] bg-[#ECF6F0] text-[#2B6F4E]'
                    : 'border-[#F0CFD4] bg-[#FBEFEF] text-[#A83A4A]'
                }`}
              >
                {pwMsg.text}
              </div>
            )}
            <button
              type="submit"
              className="min-h-[42px] w-full rounded-xl bg-[#B97883] font-semibold text-white hover:bg-[#A46570]"
            >
              Perbarui Kata Sandi
            </button>
          </form>

          <div className="space-y-5 lg:col-span-7">
            <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#463735]">
                  <Smartphone className="h-4 w-4 text-[#B97883]" /> Sesi Login Aktif
                </h2>
                <button
                  type="button"
                  onClick={async () => {
                    const count = await logoutOtherDevices();
                    notify('success', `Sesi perangkat lain dicabut (${count} perangkat keluar).`);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-3 py-1.5 font-semibold text-[#A83A4A] hover:bg-[#FBEFEF]"
                >
                  <LogOut className="h-3.5 w-3.5" /> Logout Perangkat Lain
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {activeSessions.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] px-3.5 py-2.5">
                    <div>
                      <p className="font-bold text-[#463735]">{s.deviceLabel}</p>
                      <p className="text-[11px] text-[#7C6B68]">Masuk: {s.createdAt} · {s.rememberMe ? 'Sesi Diingat (7 hari)' : 'Sesi Standar (4 jam)'}</p>
                    </div>
                    {s.isCurrent && <StatusBadge tone="green">Perangkat Ini</StatusBadge>}
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#463735]">
                <ShieldCheck className="h-4 w-4 text-[#2F7D57]" /> Riwayat Aktivitas Login
              </h2>
              <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto">
                {loginHistory.length === 0 ? (
                  <p className="text-[#7C6B68]">Belum ada catatan riwayat login tambahan pada perangkat ini.</p>
                ) : (
                  loginHistory.map((h) => (
                    <div key={h.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#F0E9E2] bg-[#FAF7F4] px-3 py-2">
                      <div>
                        <p className="font-semibold text-[#463735]">{h.email} ({h.role})</p>
                        <p className="text-[10.5px] text-[#7C6B68]">{h.deviceLabel} · {h.timestamp}</p>
                      </div>
                      <StatusBadge tone={h.outcome === 'success' ? 'green' : 'amber'}>{h.outcome}</StatusBadge>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: ROLE-SPECIFIC MANAGEMENT */}
      {tab === 'role' && (
        <div className="space-y-5">
          {user.role === 'customer' && (
            <div className="grid gap-5 md:grid-cols-2">
              <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs">
                <h2 className="text-sm font-bold text-[#463735]">Status Membership &amp; Saldo Point</h2>
                <div className="mt-3 rounded-xl bg-[#FAF7F4] p-4">
                  <p className="text-[11px] font-semibold text-[#B97883] uppercase">
                    Member {loyalty.tier} · {loyalty.memberId}
                  </p>
                  <p className="mt-1 tabular-nums text-2xl font-bold text-[#463735]">{loyalty.points} Point</p>
                  <p className="mt-1 text-[11px] text-[#7C6B68]">
                    Akumulasi Transaksi: <strong>{formatIdr(loyalty.totalSpendIdr)}</strong> · Bergabung {loyalty.joinedAt}
                  </p>
                </div>
                <div className="mt-3 max-h-48 space-y-1.5 overflow-y-auto">
                  {pointLedger.slice(0, 6).map((pt) => (
                    <div key={pt.id} className="flex items-center justify-between rounded-lg border border-[#F0E9E2] px-3 py-2">
                      <div>
                        <p className="font-medium text-[#463735]">{pt.description}</p>
                        <p className="text-[10.5px] text-[#7C6B68]">{pt.createdAt}</p>
                      </div>
                      <strong className={pt.pointsDelta >= 0 ? 'text-[#2F7D57]' : 'text-[#A83A4A]'}>
                        {pt.pointsDelta >= 0 ? `+${pt.pointsDelta}` : pt.pointsDelta} pt
                      </strong>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs">
                <h2 className="text-sm font-bold text-[#463735]">Riwayat Booking &amp; Treatment ({myBookings.length})</h2>
                <div className="mt-3 space-y-2">
                  {myBookings.map((bk) => (
                    <div key={bk.id} className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3">
                      <div className="flex items-center justify-between">
                        <strong>{bk.bookingCode}</strong>
                        <StatusBadge tone="rose">{bk.status}</StatusBadge>
                      </div>
                      <p className="mt-1 text-[#463735]">
                        {bk.serviceIds.map((id) => services.find((s) => s.id === id)?.name ?? id).join(' + ')}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#7C6B68]">
                        {bk.date} · {bk.startTime} WIB · {formatIdr(bk.totalAmount)} ({bk.paymentStatus})
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {user.role === 'staff' && (
            <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs">
              <h2 className="text-sm font-bold text-[#463735]">Kompetensi, Pelatihan &amp; Jadwal Kerja Staf</h2>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-4">
                  <p className="font-bold text-[#463735]">{user.staffPosition ?? myStaffProfile?.roleTitle}</p>
                  <p className="mt-1 text-[#6B5A57]">Shift: {myStaffProfile?.shiftLabel ?? 'Shift 09.00–17.00'}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(user.staffSpecialties ?? myStaffProfile?.skills ?? []).map((sk) => (
                      <span key={sk} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#463735]">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  {(myStaffProfile?.certifications ?? []).map((c) => (
                    <div key={c.id} className="rounded-xl border border-[#EFE6DC] p-3">
                      <p className="font-bold text-[#463735]">{c.title}</p>
                      <p className="text-[11px] text-[#7C6B68]">{c.issuer}</p>
                      <div className="mt-1.5">
                        <StatusBadge tone={c.status === 'verified' ? 'green' : 'neutral'}>
                          {c.status === 'verified' ? 'Terverifikasi Admin' : 'Pelatihan Internal · Menunggu Verifikasi'}
                        </StatusBadge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {(user.role === 'admin' || user.role === 'owner') && (
            <div className="grid gap-5 lg:grid-cols-12">
              <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs lg:col-span-7">
                <h2 className="text-sm font-bold text-[#463735]">
                  {user.role === 'owner'
                    ? 'Manajemen Akun Admin & Verifikasi Staf'
                    : 'Persetujuan Akun Staf Baru & Daftar Tim'}
                </h2>
                <p className="mt-0.5 text-[11px] text-[#7C6B68]">
                  Akun staf yang mendaftar manual wajib disetujui terlebih dahulu sebelum dapat mengakses Portal Staf.
                </p>
                <div className="mt-3 space-y-2">
                  {managedUsers
                    .filter((u) => (user.role === 'owner' ? u.role !== 'owner' : u.role === 'staff'))
                    .map((u) => (
                      <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3">
                        <div>
                          <p className="font-bold text-[#463735]">
                            {u.name} <span className="font-normal text-[#7C6B68]">({u.role.toUpperCase()})</span>
                          </p>
                          <p className="text-[11px] text-[#7C6B68]">
                            {u.email} · {u.phone} {u.staffPosition ? `· ${u.staffPosition}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge
                            tone={
                              u.accountStatus === 'active'
                                ? 'green'
                                : u.accountStatus === 'pending_approval'
                                  ? 'amber'
                                  : 'red'
                            }
                          >
                            {u.accountStatus === 'active'
                              ? 'Aktif'
                              : u.accountStatus === 'pending_approval'
                                ? 'Menunggu Persetujuan'
                                : 'Nonaktif'}
                          </StatusBadge>
                          {u.accountStatus !== 'active' && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await updateManagedUserStatus(u.id, 'active');
                                if (res.ok) notify('success', `Akun ${u.name} disetujui & diaktifkan.`);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#2F7D57] px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              <CheckCircle2 className="h-3 w-3" /> Setujui
                            </button>
                          )}
                          {u.accountStatus === 'active' && u.role !== 'customer' && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await updateManagedUserStatus(u.id, 'suspended');
                                if (res.ok) notify('warning', `Akun ${u.name} dinonaktifkan.`);
                              }}
                              className="rounded-lg border border-[#E8DFD7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#A83A4A]"
                            >
                              Nonaktifkan
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </section>

              {user.role === 'owner' ? (
                <form onSubmit={handleCreateAdmin} className="space-y-3 rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs lg:col-span-5">
                  <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#463735]">
                    <UserPlus className="h-4 w-4 text-[#B97883]" /> Buat Akun Admin Baru (Khusus Owner)
                  </h2>
                  <p className="text-[11px] text-[#7C6B68]">
                    Admin baru otomatis diwajibkan menggunakan autentikasi MFA 6 digit saat login.
                  </p>
                  <div>
                    <label htmlFor="adm-name" className="block font-semibold">Nama Lengkap Admin</label>
                    <input id="adm-name" type="text" required value={admName} onChange={(e) => setAdmName(e.target.value)} className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="adm-email" className="block font-semibold">Email Resmi Admin</label>
                    <input id="adm-email" type="email" required value={admEmail} onChange={(e) => setAdmEmail(e.target.value)} className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="adm-phone" className="block font-semibold">Nomor WhatsApp</label>
                    <input id="adm-phone" type="tel" required value={admPhone} onChange={(e) => setAdmPhone(e.target.value)} className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="adm-pw" className="block font-semibold">Kata Sandi Awal Kuat</label>
                    <input id="adm-pw" type="password" autoComplete="new-password" required value={admPassword} onChange={(e) => setAdmPassword(e.target.value)} className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm" />
                  </div>
                  <button type="submit" className="min-h-[42px] w-full rounded-xl bg-[#B97883] font-semibold text-white hover:bg-[#A46570]">
                    Buat Akun Admin
                  </button>
                </form>
              ) : (
                <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 text-xs lg:col-span-5">
                  <h2 className="text-sm font-bold text-[#463735]">Riwayat Aktivitas Administrasi</h2>
                  <div className="mt-3 space-y-2">
                    {auditLogs.slice(0, 6).map((log) => (
                      <div key={log.id} className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-2.5">
                        <p className="font-semibold text-[#463735]">{log.action} · {log.entity}</p>
                        <p className="text-[11px] text-[#7C6B68]">{log.detail} ({log.timestamp})</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
