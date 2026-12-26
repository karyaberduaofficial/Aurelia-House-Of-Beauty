export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace(/\s+/g, '');
}

export function formatTimeNowWib(): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date()) + ' WIB';
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digitsOnly = phoneNumber.replace(/[^\d]/g, '');
  return `https://wa.me/${digitsOnly}?text=${encodeURIComponent(message)}`;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function hasTimeOverlap(
  startA: string,
  durationA: number,
  startB: string,
  durationB: number
): boolean {
  const a1 = timeToMinutes(startA);
  const a2 = a1 + durationA;
  const b1 = timeToMinutes(startB);
  const b2 = b1 + durationB;
  return a1 < b2 && b1 < a2;
}
