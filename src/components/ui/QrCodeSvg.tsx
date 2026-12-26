import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
}

/**
 * Generates a true ISO/IEC 18004 scannable QR code (Error Correction Level H,
 * quiet zone margin = 4, maximum black-on-white contrast) readable by native
 * smartphone cameras and QR scanner apps.
 */
export function QrCodeSvg({ value, size = 180, label }: QrCodeSvgProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      errorCorrectionLevel: 'H',
      margin: 4,
      width: Math.max(size * 2, 360),
      color: {
        dark: '#111111',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (error) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-xl border border-[#E8DFD7] bg-white p-3 text-center text-xs text-[#A83A4A]"
      >
        Gagal membuat QR Code
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center rounded-2xl border border-[#E8DFD7] bg-white p-2.5 shadow-2xs">
      {dataUrl ? (
        <img
          src={dataUrl}
          width={size}
          height={size}
          alt={label ?? `QR Code Check-in ${value}`}
          className="block rounded-lg bg-white"
          style={{ imageRendering: 'pixelated' }}
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="skeleton rounded-lg"
          aria-label="Memuat QR Code"
        />
      )}
    </div>
  );
}
