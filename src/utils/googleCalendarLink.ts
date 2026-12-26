import type { BookingRecord } from '../types/domain';

function toUtcCompact(dateStr: string, timeStr: string, addMinutes = 0): string {
  const iso = `${dateStr}T${timeStr}:00+07:00`;
  const d = new Date(new Date(iso).getTime() + addMinutes * 60_000);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Generates an official Google Calendar template URL so any Customer or Staff
 * can immediately add a confirmed treatment booking to their own Google Calendar.
 */
export function buildGoogleCalendarTemplateUrl(
  booking: BookingRecord,
  serviceSummary: string,
  locationAddress: string
): string {
  const startUtc = toUtcCompact(booking.date, booking.startTime, 0);
  const endUtc = toUtcCompact(booking.date, booking.startTime, booking.totalDurationMinutes);
  const title = `Aurelia House of Beauty — ${serviceSummary}`;
  const details = [
    `Kode Booking: ${booking.bookingCode}`,
    `Layanan: ${serviceSummary}`,
    `Durasi: ${booking.totalDurationMinutes} menit`,
    `Ruangan: ${booking.roomName}`,
    booking.assignedStaffName ? `Staf Bertugas: ${booking.assignedStaffName}` : '',
    `Status: ${booking.status}`,
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startUtc}/${endUtc}`,
    details,
    location: `Aurelia House of Beauty, ${locationAddress}`,
    ctz: 'Asia/Jakarta',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Downloads a standards-compliant RFC 5545 .ics calendar file for Apple/Google/Outlook Calendar.
 */
export function downloadBookingIcs(
  booking: BookingRecord,
  serviceSummary: string,
  locationAddress: string
): void {
  const startUtc = toUtcCompact(booking.date, booking.startTime, 0);
  const endUtc = toUtcCompact(booking.date, booking.startTime, booking.totalDurationMinutes);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Aurelia House of Beauty//BeautyFlow PWA//ID',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${booking.bookingCode}@aurelia-house-of-beauty`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:Aurelia Treatment: ${serviceSummary} (${booking.bookingCode})`,
    `LOCATION:Aurelia House of Beauty\\, ${locationAddress.replace(/,/g, '\\,')}`,
    `DESCRIPTION:Kode Booking: ${booking.bookingCode}\\nLayanan: ${serviceSummary}\\nDurasi: ${booking.totalDurationMinutes} menit`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Aurelia-Jadwal-${booking.bookingCode}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
