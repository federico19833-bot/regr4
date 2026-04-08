interface Props {
  onClick?: () => void;
}

const FirmaDocLogo = ({ onClick }: Props) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center gap-2.5 shrink-0 select-none bg-transparent border-0 p-0 cursor-pointer group"
    aria-label="FirmaDoc – torna alla home"
  >
    {/* ── Animated icon ─────────────────────────────────────── */}
    <div className="relative w-9 h-9 sm:w-10 sm:h-10">

      {/* Spinning gradient arc */}
      <svg
        viewBox="0 0 40 40"
        className="absolute inset-0 w-full h-full logo-ring-spin"
        style={{ transformOrigin: "center" }}
      >
        <defs>
          <linearGradient id="fdRingGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%"   stopColor="#00ff99" stopOpacity="1" />
            <stop offset="45%"  stopColor="#00d4ff" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle
          cx="20" cy="20" r="18"
          fill="none"
          stroke="url(#fdRingGrad)"
          strokeWidth="2.2"
          strokeDasharray="75 39"
          strokeLinecap="round"
        />
      </svg>

      {/* Pulsing inner glow disc */}
      <div
        className="absolute inset-[5px] rounded-full logo-pulse"
        style={{
          background:
            "radial-gradient(circle at 40% 40%, rgba(0,255,153,0.18), rgba(0,212,255,0.10) 60%, transparent 85%)",
          border: "1px solid rgba(0,255,153,0.22)",
        }}
      />

      {/* Document + animated signature */}
      <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full">
        {/* Document body */}
        <path
          d="M 12 7 L 24 7 L 29 12 L 29 33 L 12 33 Z"
          fill="rgba(0,0,0,0.25)"
          stroke="rgba(0,212,255,0.70)"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Fold corner */}
        <path
          d="M 24 7 L 24 12 L 29 12"
          fill="none"
          stroke="rgba(0,212,255,0.70)"
          strokeWidth="1.35"
        />
        {/* Faint text lines */}
        <line x1="15.5" y1="17" x2="25.5" y2="17" stroke="rgba(0,255,153,0.35)" strokeWidth="1.1" />
        <line x1="15.5" y1="20" x2="22"   y2="20" stroke="rgba(0,255,153,0.25)" strokeWidth="1.1" />
        {/* Signature path – draws then erases in a loop */}
        <path
          d="M 14.5 27 Q 17 23 20 26.5 Q 23 30 25.5 25"
          fill="none"
          stroke="#00ff99"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="logo-sign-draw"
        />
        {/* Pen-tip dot */}
        <circle cx="25.5" cy="25" r="1.4" fill="#00ff99" className="logo-dot-pulse" />
      </svg>
    </div>

    {/* ── Text ──────────────────────────────────────────────── */}
    <div className="flex flex-col leading-none gap-0.5">
      <div className="flex items-baseline">
        <span className="font-bold text-[1.05rem] sm:text-lg text-white/90 tracking-wide
                         group-hover:text-white transition-colors duration-200">
          Firma
        </span>
        <span
          className="font-bold text-[1.05rem] sm:text-lg tracking-wide logo-text-shimmer"
        >
          Doc
        </span>
      </div>
      <span
        className="hidden sm:block text-[8px] tracking-[0.20em] uppercase font-medium logo-subtitle"
      >
        firma digitale
      </span>
    </div>
  </button>
);

export default FirmaDocLogo;
