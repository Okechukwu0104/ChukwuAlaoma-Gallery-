interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  layout?: 'stacked' | 'inline';
  className?: string;
}

/**
 * Bespoke intertwined cursive calligraphy "CA" monogram rendered as a unified
 * ligature in warm candlelit gold (#CFA65B), paired with wide-tracked GALLERY wordmark.
 */
export function BrandMark({ size = 'md', layout = 'stacked', className = '' }: BrandMarkProps) {
  const monogramClass =
    size === 'sm' ? 'h-8 w-auto' : size === 'lg' ? 'h-20 w-auto' : 'h-12 w-auto';

  const wordmarkClass =
    size === 'sm'
      ? 'text-[9px] tracking-[0.34em]'
      : size === 'lg'
        ? 'text-[13px] tracking-[0.35em]'
        : 'text-[10px] tracking-[0.32em]';

  if (layout === 'inline') {
    return (
      <div className={`inline-flex items-center gap-3 select-none whitespace-nowrap shrink-0 ${className}`}>
        <MonogramSvg className="h-7 w-auto shrink-0" />
        <span className="font-sans text-[11px] font-medium uppercase tracking-[0.32em] text-[#CFA65B]">
          Gallery
        </span>
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col items-center gap-1.5 select-none ${className}`}>
      <MonogramSvg className={monogramClass} />
      <span className={`font-sans font-medium uppercase text-[#CFA65B] pl-[0.32em] ${wordmarkClass}`}>
        Gallery
      </span>
    </div>
  );
}

function MonogramSvg({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 112 78"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="CA monogram"
      role="img"
    >
      <defs>
        <linearGradient id="caGoldGradient" x1="12" y1="8" x2="100" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EAD092" />
          <stop offset="50%" stopColor="#CFA65B" />
          <stop offset="100%" stopColor="#A98140" />
        </linearGradient>
      </defs>
      <path
        d="M52 17.5C47.8 11.2 38.4 9.5 29.8 13.8C17.4 20 11.2 36.2 15.8 50.8C19.8 63.6 32.8 68.8 45.2 63.2C56.4 58.1 63.8 45.4 69.2 32.2"
        stroke="url(#caGoldGradient)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M50.5 16.5C53.2 20.5 50.2 26.8 44.5 26.2C40.4 25.8 39.2 21.8 42.2 19.2"
        stroke="url(#caGoldGradient)"
        strokeWidth="2.0"
        strokeLinecap="round"
      />
      <path
        d="M42.8 63.8C50.6 56.4 58.6 37.8 67.2 16.4C69.4 10.9 72.1 10.8 73.6 16.2C77.8 31.8 81.2 48.2 87.2 61.8C89.2 66.2 94.8 66.4 98.4 61.2"
        stroke="url(#caGoldGradient)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M27.4 45.2C38.6 40.4 56.2 39.6 79.4 41.8C86.2 42.5 91.6 40.6 94.2 36.8"
        stroke="url(#caGoldGradient)"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M69.8 14.5C73.4 29.8 76.8 46.2 82.8 60.4"
        stroke="url(#caGoldGradient)"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}
