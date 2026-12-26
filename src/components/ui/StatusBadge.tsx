import React from 'react';

type BadgeTone = 'rose' | 'green' | 'amber' | 'blue' | 'neutral' | 'red';

const TONE_MAP: Record<BadgeTone, string> = {
  rose: 'bg-[#F7ECEE] text-[#9A5562] border-[#E8C9CE]',
  green: 'bg-[#ECF6F0] text-[#2B6F4E] border-[#C9E6D6]',
  amber: 'bg-[#FDF5E8] text-[#98601C] border-[#F1D9B3]',
  blue: 'bg-[#EEF4FA] text-[#2F5D8A] border-[#CDDFF0]',
  neutral: 'bg-[#F8F4EF] text-[#6B5A57] border-[#E8DFD7]',
  red: 'bg-[#FBEFEF] text-[#A83A4A] border-[#F0CFD4]',
};

export function StatusBadge({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TONE_MAP[tone]}`}
    >
      {children}
    </span>
  );
}

export function bookingStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'Completed':
    case 'Confirmed':
      return 'green';
    case 'In Service':
      return 'rose';
    case 'Checked-in':
      return 'blue';
    case 'Pending Payment':
    case 'Pending Confirmation':
    case 'Rescheduled':
    case 'Refund Pending':
      return 'amber';
    case 'Cancelled':
    case 'No-show':
      return 'red';
    default:
      return 'neutral';
  }
}
