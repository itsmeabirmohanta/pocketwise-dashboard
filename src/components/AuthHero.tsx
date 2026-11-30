/**
 * Decorative panel for the sign-in page: soft abstract ribbons drawn in SVG, with two frosted
 * cards on top. The figures on the cards are labelled sample values, not real user data.
 */
export function AuthHero() {
  return (
    <div className="relative h-full overflow-hidden rounded-3xl bg-[#0d1030]" aria-hidden>
      <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id="hero-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0e1238" />
            <stop offset="1" stopColor="#25134f" />
          </linearGradient>
          <linearGradient id="hero-light" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7e8cf0" />
            <stop offset="1" stopColor="#323fa8" />
          </linearGradient>
          <linearGradient id="hero-blue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a35b8" />
            <stop offset="1" stopColor="#3b2fb0" />
          </linearGradient>
          <linearGradient id="hero-violet" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6a45d8" />
            <stop offset="1" stopColor="#a0456f" />
          </linearGradient>
          <filter id="hero-soft" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        <rect width="600" height="800" fill="url(#hero-bg)" />
        <g transform="rotate(-36 300 400)" filter="url(#hero-soft)">
          <rect x="-400" y="40" width="1400" height="120" rx="60" fill="url(#hero-light)" />
          <rect x="-400" y="205" width="1400" height="100" rx="50" fill="url(#hero-blue)" />
          <rect x="-400" y="350" width="1400" height="150" rx="75" fill="url(#hero-light)" opacity="0.92" />
          <rect x="-400" y="545" width="1400" height="95" rx="47" fill="url(#hero-violet)" />
          <rect x="-400" y="685" width="1400" height="130" rx="65" fill="url(#hero-blue)" />
        </g>
        <g transform="rotate(-36 300 400)" stroke="#fff" strokeOpacity="0.3" strokeWidth="2">
          <line x1="-400" y1="178" x2="1000" y2="178" />
          <line x1="-400" y1="330" x2="1000" y2="330" />
          <line x1="-400" y1="520" x2="1000" y2="520" />
        </g>
      </svg>

      <div className="absolute inset-x-6 bottom-6 grid gap-4 xl:grid-cols-2">
        <div className="rounded-3xl border border-white/15 bg-[oklch(0.17_0.045_268/0.6)] p-5 text-white backdrop-blur-xl">
          <p className="text-[11px] font-medium text-white/60">Food budget · sample</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">118%</p>
          <p className="mt-1 text-[13px] text-white/75">$27.00 over the $150.00 limit this month.</p>
        </div>
        <div className="rounded-3xl border border-white/15 bg-[oklch(0.17_0.045_268/0.6)] p-5 text-white backdrop-blur-xl">
          <p className="text-[11px] font-medium text-white/60">Income kept · sample</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">58%</p>
          <p className="mt-1 text-[13px] text-white/75">$2,108.00 of $3,620.00 earned in November.</p>
        </div>
      </div>
    </div>
  );
}
