interface BrandLogoProps {
  compact?: boolean;
  onClick?: () => void;
}

/**
 * Renders the unmodified official LEVEL UP STORE wordmark with a refined,
 * slow Orbit ring, soft purple/cyan outer aura, and subtle passing light glint
 * framing the brand perimeter (never altering the logo letters, colors, or shape).
 * Respects prefers-reduced-motion automatically.
 */
export function BrandLogo({ compact = false, onClick }: BrandLogoProps) {
  const inner = (
    <span className="logo-enter-anim relative inline-flex items-center justify-center overflow-hidden rounded-full px-4 py-2 select-none">
      {/* Soft purple & cosmic cyan ambient glow strictly behind/around the wordmark */}
      <span
        aria-hidden="true"
        className="logo-halo-glow pointer-events-none absolute -inset-x-3 -inset-y-2 rounded-full bg-[radial-gradient(ellipse_at_35%_50%,rgba(124,58,237,0.34)_0%,rgba(56,189,248,0.16)_52%,transparent_78%)] blur-md"
      />

      {/* Elegant calm light sheen sweeping near the logo perimeter */}
      <span
        aria-hidden="true"
        className="logo-light-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 bg-[linear-gradient(105deg,transparent_0%,rgba(236,238,244,0.14)_45%,rgba(56,189,248,0.16)_55%,transparent_100%)]"
      />

      {/* Smooth dual-layer orbital perimeter ring */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <svg
          className="logo-orbit-ring h-[54px] w-[54px] opacity-65"
          viewBox="0 0 64 64"
          fill="none"
        >
          <circle
            cx="32"
            cy="32"
            r="28.5"
            stroke="url(#lus-orbit-grad-main)"
            strokeWidth="0.75"
            strokeDasharray="22 14 8 20"
          />
          <circle cx="32" cy="3.5" r="1.45" fill="#ECEEF4" />
          <circle cx="60.5" cy="32" r="1.15" fill="#38BDF8" fillOpacity="0.85" />
          <defs>
            <linearGradient id="lus-orbit-grad-main" x1="0" y1="0" x2="64" y2="64">
              <stop offset="0%" stopColor="#ECEEF4" stopOpacity="0.82" />
              <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.52" />
            </linearGradient>
          </defs>
        </svg>
      </span>

      {/* Official untouched brand name — zero recolor, zero distortion */}
      <span
        dir="ltr"
        className={`relative z-10 font-[family-name:var(--font-brand)] font-extrabold tracking-[0.11em] text-white whitespace-nowrap shrink-0 ${
          compact ? 'text-[15px] sm:text-[17px]' : 'text-[18px] sm:text-[20px]'
        }`}
      >
        LEVEL UP STORE
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="LEVEL UP STORE"
        className="inline-flex items-center shrink-0 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8CBD6]/60"
      >
        {inner}
      </button>
    );
  }

  return inner;
}
