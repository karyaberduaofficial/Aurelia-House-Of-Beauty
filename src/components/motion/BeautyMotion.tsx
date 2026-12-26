import React, { useEffect, useRef } from 'react';

/**
 * Editorial curved organic section divider that smoothly bridges two contrasting salon bands
 * without boxy horizontal borders.
 */
export function CurvedDivider({
  fill = '#FFFFFF',
  flip = false,
  className = '',
}: {
  fill?: string;
  flip?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none w-full overflow-hidden leading-none ${flip ? 'rotate-180' : ''} ${className}`}
    >
      <svg
        viewBox="0 0 1440 72"
        fill="none"
        preserveAspectRatio="none"
        className="block h-10 w-full sm:h-14"
      >
        <path
          d="M0,48 C320,92 640,0 980,38 C1190,62 1340,46 1440,26 L1440,72 L0,72 Z"
          fill={fill}
        />
      </svg>
    </div>
  );
}

/**
 * Scroll-triggered editorial reveal wrapper with staggered entrance support.
 * Respects `prefers-reduced-motion: reduce` automatically and ensures elements never stay hidden.
 */
export function BeautyReveal({
  children,
  className = '',
  variant = 'up',
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: 'up' | 'left' | 'right' | 'mask' | 'zoom';
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      el.classList.add('is-visible');
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 110) {
      el.classList.add('is-visible');
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.05, rootMargin: '90px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const variantClass =
    variant === 'mask'
      ? 'reveal-mask'
      : variant === 'zoom'
        ? 'reveal-zoom'
        : variant === 'left'
          ? 'reveal-left'
          : variant === 'right'
            ? 'reveal-right'
            : 'reveal-section';

  return (
    <div
      ref={ref}
      className={`${variantClass} ${className}`}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}
