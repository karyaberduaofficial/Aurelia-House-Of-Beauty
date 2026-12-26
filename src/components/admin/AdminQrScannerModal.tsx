import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Calendar,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Keyboard,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { BookingRecord } from '../../types/domain';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { ModalDialog } from '../ui/ModalDialog';
import { bookingStatusTone, StatusBadge } from '../ui/StatusBadge';

interface AdminQrScannerModalProps {
  open: boolean;
  onClose: () => void;
}

export function AdminQrScannerModal({ open, onClose }: AdminQrScannerModalProps) {
  const { services, verifyBookingQr, confirmBookingCheckIn } = useBeautyFlow();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [scanDetectedFlash, setScanDetectedFlash] = useState(false);

  const [manualInput, setManualInput] = useState('');
  const [showManual, setShowManual] = useState(false);

  const [verifiedBooking, setVerifiedBooking] = useState<BookingRecord | null>(null);
  const [verifiedToken, setVerifiedToken] = useState<string | undefined>(undefined);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [successDone, setSuccessDone] = useState<BookingRecord | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const handleDecodedQr = useCallback(
    async (rawText: string) => {
      stopCamera();
      setScanDetectedFlash(true);
      setVerifyError(null);
      setSuccessDone(null);
      const res = await verifyBookingQr(rawText);
      if (!res.ok || !res.booking) {
        setVerifiedBooking(null);
        setVerifyError(res.error ?? 'QR Code tidak valid atau tidak terdaftar.');
        return;
      }
      setVerifiedBooking(res.booking);
      setVerifiedToken(res.token);
    },
    [stopCamera, verifyBookingQr]
  );

  const scanFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0 && video.videoHeight > 0) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: 'dontInvert',
        });
        if (decoded?.data) {
          void handleDecodedQr(decoded.data);
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  }, [handleDecodedQr]);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      stopCamera();
      setCameraError(null);
      setVerifyError(null);
      setVerifiedBooking(null);
      setSuccessDone(null);
      setScanDetectedFlash(false);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Browser atau perangkat ini tidak mendukung akses kamera langsung. Gunakan mode input kode booking di bawah.'
        );
        setShowManual(true);
        return;
      }

      try {
        const videoConstraints: MediaTrackConstraints = deviceId
          ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } };

        const stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });
        streamRef.current = stream;

        // Enumerate available cameras so user can switch front/back if multiple exist
        try {
          const allDevices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
          setCameras(videoInputs);
          const activeTrack = stream.getVideoTracks()[0];
          const activeId = activeTrack?.getSettings?.().deviceId;
          if (activeId) setSelectedDeviceId(activeId);
        } catch {
          // ignore device enumeration restrictions
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraActive(true);
        rafRef.current = requestAnimationFrame(scanFrame);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/NotAllowedError|Permission/i.test(msg)) {
          setCameraError(
            'Izin akses kamera ditolak oleh browser. Aktifkan izin kamera pada pengaturan browser Anda atau gunakan input manual.'
          );
        } else if (/NotFoundError|DevicesNotFound/i.test(msg)) {
          setCameraError('Kamera tidak terdeteksi pada perangkat ini. Anda tetap dapat memverifikasi kode QR secara manual.');
        } else {
          setCameraError(`Kamera tidak dapat dibuka (${msg}). Silakan coba lagi atau gunakan input manual.`);
        }
        setShowManual(true);
      }
    },
    [scanFrame, stopCamera]
  );

  // Stop camera cleanly whenever modal closes or unmounts
  useEffect(() => {
    if (!open) {
      stopCamera();
      setVerifiedBooking(null);
      setVerifyError(null);
      setSuccessDone(null);
      setScanDetectedFlash(false);
    }
    return () => stopCamera();
  }, [open, stopCamera]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    await handleDecodedQr(manualInput.trim());
  };

  const handleConfirmCheckIn = async () => {
    if (!verifiedBooking) return;
    setConfirming(true);
    setVerifyError(null);
    const res = await confirmBookingCheckIn(verifiedBooking.bookingCode, verifiedToken);
    setConfirming(false);
    if (!res.ok) {
      setVerifyError(res.error ?? 'Konfirmasi check-in gagal diproses.');
      return;
    }
    setSuccessDone(res.booking ?? verifiedBooking);
    setVerifiedBooking(null);
  };

  const getServiceLabel = (ids: string[]) =>
    ids.map((id) => services.find((s) => s.id === id)?.name ?? id).join(' + ');

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Pemindai QR Check-in Pelanggan"
      subtitle="Arahkan kamera ke QR Code bukti pemesanan pelanggan untuk verifikasi dan konfirmasi kedatangan"
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4 text-xs text-[#463735]">
        {/* Camera Control Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {!cameraActive ? (
              <button
                type="button"
                onClick={() => void startCamera(selectedDeviceId || undefined)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#B97883] px-4 font-semibold text-white transition-colors hover:bg-[#A46570]"
              >
                <Camera className="h-4 w-4" />
                Buka Kamera Pemindai
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E8DFD7] bg-white px-3.5 font-semibold text-[#6B5A57] hover:bg-[#FAF7F4]"
              >
                <CameraOff className="h-4 w-4" />
                Matikan Kamera
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {cameras.length > 1 && (
              <select
                aria-label="Pilih kamera perangkat"
                value={selectedDeviceId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedDeviceId(id);
                  if (cameraActive) void startCamera(id);
                }}
                className="min-h-[38px] max-w-[180px] rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-2.5 text-[11px]"
              >
                {cameras.map((cam, i) => (
                  <option key={cam.deviceId} value={cam.deviceId}>
                    {cam.label || `Kamera ${i + 1}`}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setShowManual((v) => !v)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3 text-[11px] font-semibold text-[#6B5A57] hover:bg-[#FAF7F4]"
            >
              <Keyboard className="h-3.5 w-3.5" />
              {showManual ? 'Tutup Input Manual' : 'Input Kode Manual'}
            </button>
          </div>
        </div>

        {/* Live Camera Viewfinder */}
        <div className="relative overflow-hidden rounded-2xl border border-[#E8DFD7] bg-[#1F1716]">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`aspect-[4/3] w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {cameraActive ? (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <div className="relative h-48 w-48 rounded-2xl border-2 border-[#E8C9CE]/90 shadow-[0_0_0_9999px_rgba(25,18,17,0.45)]">
                <span className="absolute -top-0.5 -left-0.5 h-5 w-5 rounded-tl-xl border-t-4 border-l-4 border-[#B97883]" />
                <span className="absolute -top-0.5 -right-0.5 h-5 w-5 rounded-tr-xl border-t-4 border-r-4 border-[#B97883]" />
                <span className="absolute -bottom-0.5 -left-0.5 h-5 w-5 rounded-bl-xl border-b-4 border-l-4 border-[#B97883]" />
                <span className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-br-xl border-b-4 border-r-4 border-[#B97883]" />
                <div className="animate-scan-beam absolute inset-x-2 top-1/2 h-0.5 bg-[#B97883] shadow-[0_0_12px_#B97883]" />
              </div>
              <p className="mt-3 rounded-full bg-[#2A1F1E]/85 px-3 py-1 text-[11px] font-medium text-white">
                <ScanLine className="mr-1 inline h-3.5 w-3.5 text-[#E8C9CE]" />
                Memindai QR Code secara langsung (kamera belakang)...
              </p>
            </div>
          ) : (
            <div className="flex aspect-[16/9] flex-col items-center justify-center p-6 text-center text-[#EFE6DC]">
              <Camera className="h-9 w-9 text-[#C9AE83]" />
              <p className="mt-2.5 text-sm font-semibold text-white">Kamera Pemindai Siap Digunakan</p>
              <p className="mt-1 max-w-xs text-[11px] text-[#D8CAC0]">
                Klik tombol <strong>Buka Kamera Pemindai</strong> di atas untuk meminta izin kamera perangkat dan memindai QR Code pelanggan.
              </p>
            </div>
          )}
        </div>

        {cameraError && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#F1D9B3] bg-[#FDF5E8] p-3 text-[#7A5422]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{cameraError}</span>
          </div>
        )}

        {/* QR Detected Indicator */}
        {scanDetectedFlash && verifiedBooking && (
          <div className="flex items-center gap-2 rounded-xl border border-[#C9E6D6] bg-[#ECF6F0] px-3.5 py-2 font-semibold text-[#2B6F4E]">
            <ShieldCheck className="h-4 w-4" />
            QR Code Terdeteksi &amp; Tervalidasi! Periksa detail sebelum konfirmasi check-in.
          </div>
        )}

        {/* Validation Error */}
        {verifyError && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#F0CFD4] bg-[#FBEFEF] p-3 text-[#A83A4A]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">Verifikasi QR Ditolak</p>
              <p className="mt-0.5">{verifyError}</p>
            </div>
          </div>
        )}

        {/* Verified Booking Preview Card (Requires Explicit Admin Confirmation!) */}
        {verifiedBooking && (
          <div className="space-y-3 rounded-2xl border-2 border-[#B97883] bg-[#FAF7F4] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10.5px] font-bold tracking-wider text-[#B97883] uppercase">Detail Booking Terdeteksi</p>
                <p className="font-mono text-base font-bold text-[#463735]">{verifiedBooking.bookingCode}</p>
              </div>
              <StatusBadge tone={bookingStatusTone(verifiedBooking.status)}>{verifiedBooking.status}</StatusBadge>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-[#EFE6DC] bg-white p-2.5">
                <p className="flex items-center gap-1 text-[10.5px] text-[#7C6B68]"><User className="h-3 w-3" /> Pelanggan</p>
                <p className="mt-0.5 font-bold">{verifiedBooking.customerName}</p>
              </div>
              <div className="rounded-xl border border-[#EFE6DC] bg-white p-2.5">
                <p className="flex items-center gap-1 text-[10.5px] text-[#7C6B68]"><Calendar className="h-3 w-3" /> Jadwal</p>
                <p className="mt-0.5 font-bold">{verifiedBooking.date} · {verifiedBooking.startTime} WIB</p>
              </div>
              <div className="rounded-xl border border-[#EFE6DC] bg-white p-2.5">
                <p className="flex items-center gap-1 text-[10.5px] text-[#7C6B68]"><Clock className="h-3 w-3" /> Treatment &amp; Durasi</p>
                <p className="mt-0.5 font-bold">{getServiceLabel(verifiedBooking.serviceIds)} ({verifiedBooking.totalDurationMinutes} mnt)</p>
              </div>
              <div className="rounded-xl border border-[#EFE6DC] bg-white p-2.5">
                <p className="text-[10.5px] text-[#7C6B68]">Staf &amp; Ruangan</p>
                <p className="mt-0.5 font-bold">
                  {verifiedBooking.assignedStaffName ?? 'Menunggu Penugasan'} · {verifiedBooking.roomName}
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setVerifiedBooking(null);
                  void startCamera(selectedDeviceId || undefined);
                }}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3.5 font-semibold text-[#6B5A57]"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Pindai Ulang
              </button>
              <button
                type="button"
                disabled={confirming}
                onClick={handleConfirmCheckIn}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#2F7D57] px-4 font-semibold text-white hover:bg-[#266747] disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {confirming ? 'Memproses Check-in...' : 'Konfirmasi Check-in Sekarang'}
              </button>
            </div>
          </div>
        )}

        {/* Check-in Success Confirmation */}
        {successDone && (
          <div className="rounded-2xl border border-[#BFE4CE] bg-[#ECF6F0] p-4 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-[#2F7D57]" />
            <p className="mt-2 text-sm font-bold text-[#2B6F4E]">
              Check-in Berhasil Dikonfirmasi — {successDone.bookingCode}
            </p>
            <p className="mt-1 text-xs text-[#2B6F4E]">
              Dashboard pelanggan {successDone.customerName} telah diperbarui otomatis dengan ucapan selamat datang.
            </p>
            <button
              type="button"
              onClick={() => {
                setSuccessDone(null);
                void startCamera(selectedDeviceId || undefined);
              }}
              className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#2F7D57] px-4 text-xs font-semibold text-white"
            >
              <Camera className="h-3.5 w-3.5" /> Pindai Pelanggan Berikutnya
            </button>
          </div>
        )}

        {/* Optional Manual Fallback Input (desk entry / non-camera desktop) */}
        {showManual && (
          <form onSubmit={handleManualSubmit} className="space-y-2 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3.5">
            <label htmlFor="manual-qr-input" className="block font-semibold text-[#463735]">
              Verifikasi Manual Kode / Tautan QR Booking
            </label>
            <div className="flex gap-2">
              <input
                id="manual-qr-input"
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Contoh: BF-2026-0842 atau URL QR Check-in"
                className="min-h-[40px] flex-1 rounded-xl border border-[#E8DFD7] bg-white px-3 font-mono text-xs"
              />
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-[#B97883] px-4 font-semibold text-white hover:bg-[#A46570]"
              >
                Periksa
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalDialog>
  );
}
