import React from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
}

/** Deterministic crisp SVG QR-style matrix for booking check-in verification */
export function QrCodeSvg({ value, size = 148 }: QrCodeSvgProps) {
  const grid = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) => {
    const inBox = (br: number, bc: number) => r >= br && r < br + 7 && c >= bc && c < bc + 7;
    const isTopLeft = inBox(0, 0);
    const isTopRight = inBox(0, grid - 7);
    const isBottomLeft = inBox(grid - 7, 0);
    if (!isTopLeft && !isTopRight && !isBottomLeft) return null;
    const lr = isBottomLeft ? r - (grid - 7) : r;
    const lc = isTopRight ? c - (grid - 7) : c;
    const border = lr === 0 || lr === 6 || lc === 0 || lc === 6;
    const center = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
    return border || center;
  };

  const cells: React.ReactNode[] = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const finder = isFinder(r, c);
      let fill = false;
      if (finder !== null) {
        fill = finder;
      } else if (r === 6 || c === 6) {
        fill = (r + c) % 2 === 0;
      } else {
        const bit = ((hash >>> ((r * 7 + c * 13) % 24)) ^ (r * 31 + c * 17)) & 1;
        fill = bit === 1;
      }
      if (fill) {
        cells.push(<rect key={`${r}-${c}`} x={c + 1} y={r + 1} width={1} height={1} fill="#463735" rx={0.14} />);
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid + 2} ${grid + 2}`}
      role="img"
      aria-label={`Kode QR Check-in ${value}`}
      className="rounded-xl border border-[#E8DFD7] bg-white p-1"
    >
      <rect width={grid + 2} height={grid + 2} fill="#FFFFFF" />
      {cells}
    </svg>
  );
}
