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
  SwitchCamera,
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

type CameraPermissionState = 'unknown' | 'prompt' | 'granted' | 'denied';

export function AdminQrScannerModal({ open, onClose }: AdminQrScannerModalProps) {
  const { services, verifyBookingQr, confirmBookingCheckIn } = useBeautyFlow();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const startingRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [permissionState, setPermissionState] = useState<CameraPermissionState>('unknown');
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
    startingRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore already-stopped tracks
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.pause();
      } catch {
        // ignore
      }
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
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

    if (video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth > 0 && video.videoHeight > 0) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (decoded?.data) {
          void handleDecodedQr(decoded.data);
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  }, [handleDecodedQr]);

  // Observe browser camera permission state without triggering unnecessary prompts
  useEffect(() => {
    if (!open || typeof navigator === 'undefined' || !navigator.permissions?.query) return;
    let active = true;
    let permStatus: PermissionStatus | null = null;

    navigator.permissions
      .query({ name: 'camera' as PermissionName })
      .then((status) => {
        if (!active) return;
        permStatus = status;
        setPermissionState(status.state as CameraPermissionState);
        status.onchange = () => {
          if (active) setPermissionState(status.state as CameraPermissionState);
        };
      })
      .catch(() => {
        // Safari and some browsers do not support permissions.query({ name: 'camera' })
      });

    return () => {
      active = false;
      if (permStatus) permStatus.onchange = null;
    };
  }, [open]);

  const acquireCameraStream = async (deviceId?: string): Promise<MediaStream> => {
    const attempts: MediaStreamConstraints[] = deviceId
      ? [
          { video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
          { video: { deviceId: { ideal: deviceId } }, audio: false },
          { video: true, audio: false },
        ]
      : [
          { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
          { video: { facingMode: 'environment' }, audio: false },
          { video: true, audio: false },
        ];

    let lastErr: unknown;
    for (const constraints of attempts) {
      try {
        return await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        lastErr = err;
        const name = err instanceof DOMException ? err.name : '';
        // Do NOT retry constraint fallbacks when user denied permission or hardware is busy/missing
        if (
          name === 'NotAllowedError' ||
          name === 'PermissionDeniedError' ||
          name === 'SecurityError' ||
          name === 'NotReadableError' ||
          name === 'TrackStartError'
        ) {
          throw err;
        }
      }
    }
    throw lastErr;
  };

  const startCamera = useCallback(
    async (deviceId?: string) => {
      if (startingRef.current) return;
      stopCamera();
      startingRef.current = true;
      setCameraStarting(true);
      setCameraError(null);
      setVerifyError(null);
      setVerifiedBooking(null);
      setSuccessDone(null);
      setScanDetectedFlash(false);

      // 1. Validate Secure Context (HTTPS or localhost)
      const isLocalhost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
      if (typeof window !== 'undefined' && !window.isSecureContext && !isLocalhost) {
        startingRef.current = false;
        setCameraStarting(false);
        setCameraError(
          'Akses kamera membutuhkan koneksi aman (HTTPS atau localhost). Buka aplikasi melalui HTTPS untuk menggunakan pemindai QR kamera.'
        );
        setShowManual(true);
        return;
      }

      // 2. Validate MediaDevices API support
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        startingRef.current = false;
        setCameraStarting(false);
        setCameraError(
          'Browser atau perangkat ini tidak mendukung akses kamera langsung (getUserMedia). Gunakan input kode manual di bawah.'
        );
        setShowManual(true);
        return;
      }

      try {
        const stream = await acquireCameraStream(deviceId);
        if (!startingRef.current) {
          // Modal closed while waiting for browser permission dialog
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        setPermissionState('granted');

        // Enumerate cameras AFTER permission is granted so full device labels are available
        try {
          const allDevices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
          setCameras(videoInputs);
          const activeTrack = stream.getVideoTracks()[0];
          const activeId = activeTrack?.getSettings?.().deviceId;
          if (activeId) setSelectedDeviceId(activeId);
        } catch {
          // ignore device enumeration limitations
        }

        const video = videoRef.current;
        if (video) {
          video.muted = true;
          video.playsInline = true;
          video.setAttribute('playsinline', 'true');
          video.srcObject = stream;

          // Wait for video metadata before calling play() so frames never stay blank
          await new Promise<void>((resolve) => {
            if (video.readyState >= video.HAVE_METADATA) {
              resolve();
              return;
            }
            const onLoaded = () => {
              video.removeEventListener('loadedmetadata', onLoaded);
              resolve();
            };
            video.addEventListener('loadedmetadata', onLoaded, { once: true });
            window.setTimeout(resolve, 1500);
          });

          await video.play();
        }

        startingRef.current = false;
        setCameraStarting(false);
        setCameraActive(true);
        rafRef.current = requestAnimationFrame(scanFrame);
      } catch (err) {
        startingRef.current = false;
        setCameraStarting(false);
        const domName = err instanceof DOMException ? err.name : '';
        const msg = err instanceof Error ? err.message : String(err);

        if (domName === 'NotAllowedError' || domName === 'PermissionDeniedError' || /Permission|denied/i.test(msg)) {
          setPermissionState('denied');
          setCameraError(
            'Izin akses kamera ditolak oleh browser. Klik ikon gembok/kamera pada address bar browser Anda, pilih "Izinkan Kamera" (Allow), lalu tekan "Buka Kamera Pemindai" kembali.'
          );
        } else if (domName === 'NotFoundError' || domName === 'DevicesNotFoundError' || /not found/i.test(msg)) {
          setCameraError(
            'Kamera tidak ditemukan pada perangkat ini. Pastikan kamera terpasang atau gunakan verifikasi kode manual di bawah.'
          );
        } else if (domName === 'NotReadableError' || domName === 'TrackStartError' || domName === 'AbortError') {
          setCameraError(
            'Kamera sedang digunakan oleh aplikasi atau tab browser lain. Tutup aplikasi lain yang memakai kamera, lalu coba buka kembali.'
          );
        } else if (domName === 'SecurityError') {
          setCameraError(
            'Akses kamera diblokir kebijakan keamanan browser. Pastikan halaman dibuka melalui HTTPS resmi.'
          );
        } else {
          setCameraError(`Kamera tidak dapat diaktifkan (${domName || msg}). Coba lagi atau gunakan input kode manual.`);
        }
        setShowManual(true);
      }
    },
    [scanFrame, stopCamera]
  );

  const handleCycleCamera = () => {
    if (cameras.length < 2) return;
    const currentIdx = cameras.findIndex((c) => c.deviceId === selectedDeviceId);
    const nextCam = cameras[(currentIdx + 1) % cameras.length];
    if (nextCam) {
      setSelectedDeviceId(nextCam.deviceId);
      void startCamera(nextCam.deviceId);
    }
  };

  // Stop camera immediately when closing modal, switching tabs, or leaving page
  useEffect(() => {
    if (!open) {
      stopCamera();
      setVerifiedBooking(null);
      setVerifyError(null);
      setSuccessDone(null);
      setScanDetectedFlash(false);
      return;
    }

    const onVisibilityOrLeave = () => {
      if (document.visibilityState === 'hidden') {
        stopCamera();
      }
    };
    window.addEventListener('pagehide', stopCamera);
    document.addEventListener('visibilitychange', onVisibilityOrLeave);
    return () => {
      window.removeEventListener('pagehide', stopCamera);
      document.removeEventListener('visibilitychange', onVisibilityOrLeave);
      stopCamera();
    };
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
      onClose={() => {
        stopCamera();
        onClose();
      }}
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
                disabled={cameraStarting}
                onClick={() => void startCamera(selectedDeviceId || undefined)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#B97883] px-4 font-semibold text-white transition-colors hover:bg-[#A46570] disabled:opacity-60"
              >
                <Camera className="h-4 w-4" />
                {cameraStarting ? 'Meminta Izin Kamera...' : 'Buka Kamera Pemindai'}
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
              <>
                <select
                  aria-label="Pilih kamera perangkat"
                  value={selectedDeviceId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedDeviceId(id);
                    if (cameraActive) void startCamera(id);
                  }}
                  className="min-h-[38px] max-w-[165px] rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-2.5 text-[11px]"
                >
                  {cameras.map((cam, i) => (
                    <option key={cam.deviceId} value={cam.deviceId}>
                      {cam.label || `Kamera ${i + 1}`}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleCycleCamera}
                  title="Ganti kamera depan/belakang"
                  className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[#E8DFD7] bg-white px-2.5 text-[#463735] hover:bg-[#FAF7F4]"
                >
                  <SwitchCamera className="h-4 w-4 text-[#B97883]" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setShowManual((v) => !v)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3 text-[11px] font-semibold text-[#6B5A57] hover:bg-[#FAF7F4]"
            >
              <Keyboard className="h-3.5 w-3.5" />
              {showManual ? 'Tutup Manual' : 'Input Manual'}
            </button>
          </div>
        </div>

        {/* Live Camera Viewfinder (video stays mounted & non-display:none so mobile/desktop playback always succeeds) */}
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#E8DFD7] bg-[#1F1716]">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              cameraActive ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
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
                Kamera aktif — arahkan tepat ke QR Code booking pelanggan
              </p>
            </div>
          ) : (
            <div className="relative z-10 flex h-full flex-col items-center justify-center p-6 text-center text-[#EFE6DC]">
              <Camera className="h-9 w-9 text-[#C9AE83]" />
              <p className="mt-2.5 text-sm font-semibold text-white">
                {cameraStarting ? 'Menghubungkan ke Kamera Perangkat...' : 'Kamera Pemindai Siap Digunakan'}
              </p>
              <p className="mt-1 max-w-xs text-[11px] text-[#D8CAC0]">
                {permissionState === 'granted'
                  ? 'Izin kamera sudah aktif. Klik "Buka Kamera Pemindai" untuk mulai memindai tanpa perlu izin ulang.'
                  : permissionState === 'denied'
                    ? 'Izin kamera sedang diblokir pada browser Anda. Aktifkan izin kamera di pengaturan situs browser lalu coba lagi.'
                    : 'Klik tombol "Buka Kamera Pemindai" lalu pilih Izinkan (Allow) saat browser meminta akses kamera.'}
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
              Dashboard pelanggan {successDone.customerName} telah diperbarui otomatis dengan ucapan selamat datang personal.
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

        {/* Optional Manual Fallback Input */}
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
