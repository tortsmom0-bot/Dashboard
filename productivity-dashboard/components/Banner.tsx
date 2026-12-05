/** Default banner art: a soft, sunlit desk scene drawn in SVG (no external image needed). */
export function DefaultBannerArt() {
  return (
    <svg viewBox="0 0 1200 180" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: "color-mix(in srgb, var(--accent) 18%, #ece4d9)" }} />
          <stop offset="0.55" style={{ stopColor: "color-mix(in srgb, var(--bg) 70%, #f4eee6)" }} />
          <stop offset="1" style={{ stopColor: "color-mix(in srgb, var(--accent) 12%, #efe6da)" }} />
        </linearGradient>
        <linearGradient id="glow" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fffaf2" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fffaf2" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <rect width="1200" height="180" fill="url(#bg)" />
      {/* window panes */}
      <g fill="url(#glow)">
        <rect x="380" y="0" width="150" height="120" rx="2" />
        <rect x="540" y="0" width="150" height="120" rx="2" />
        <rect x="700" y="0" width="150" height="120" rx="2" />
        <rect x="860" y="0" width="150" height="120" rx="2" />
      </g>
      <g stroke="#e2d6c6" strokeWidth="3">
        <line x1="455" y1="0" x2="455" y2="120" /><line x1="615" y1="0" x2="615" y2="120" /><line x1="775" y1="0" x2="775" y2="120" /><line x1="935" y1="0" x2="935" y2="120" />
      </g>
      {/* potted plant on the desk */}
      <g>
        <path d="M940 134 l6 -26 h28 l6 26 z" fill="#efe7dc" />
        <g stroke="#8fa585" strokeWidth="2.5" fill="none" strokeLinecap="round">
          <path d="M960 108 q-4 -22 -20 -34" /><path d="M960 108 q2 -26 16 -40" /><path d="M960 108 q-14 -12 -30 -12" /><path d="M960 108 q14 -10 28 -8" />
        </g>
        <g fill="#a9bb9c">
          <ellipse cx="940" cy="74" rx="9" ry="4" transform="rotate(40 940 74)" /><ellipse cx="976" cy="68" rx="9" ry="4" transform="rotate(-45 976 68)" />
          <ellipse cx="930" cy="96" rx="9" ry="4" transform="rotate(10 930 96)" /><ellipse cx="988" cy="100" rx="9" ry="4" transform="rotate(-10 988 100)" />
        </g>
      </g>
      {/* desk */}
      <rect x="0" y="138" width="1200" height="42" style={{ fill: "color-mix(in srgb, var(--accent) 22%, #d9c9b4)" }} />
      <rect x="0" y="134" width="1200" height="6" style={{ fill: "color-mix(in srgb, var(--accent) 28%, #cdb9a1)" }} />
      {/* books */}
      <rect x="590" y="112" width="140" height="10" rx="2" fill="#e8e2d8" />
      <rect x="600" y="122" width="150" height="12" rx="2" fill="#c7b8a3" />
      <rect x="610" y="102" width="120" height="10" rx="2" fill="#f3efe8" />
      {/* mug */}
      <rect x="780" y="100" width="34" height="34" rx="6" fill="#f6f2ec" />
      <path d="M814 108 q14 2 12 12 q-2 9 -12 9" stroke="#f6f2ec" strokeWidth="5" fill="none" />
      {/* lamp, left (kept clear of the quote in the top-right corner) */}
      <path d="M170 30 l60 0 l18 40 l-96 0 z" fill="#f5efe6" opacity="0.9" />
      <rect x="196" y="70" width="6" height="66" fill="#bda98f" />
    </svg>
  );
}
