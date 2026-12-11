/* Animated GlobalFix mark: the G draws itself, the globe fades in, and the
   orbit swoosh flies across. Plays once on mount — used on auth screens. */
export default function LogoAnimated({ size = 120, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      role="img"
      aria-label="GlobalFix logo"
    >
      <style>{`
        @keyframes gf-draw { to { stroke-dashoffset: 0; } }
        @keyframes gf-fade { to { opacity: 1; } }
        @keyframes gf-pop { from { transform: scale(.92); } to { transform: scale(1); } }
        .gf-ring {
          stroke-dasharray: 182;
          stroke-dashoffset: 182;
          animation: gf-draw 0.9s cubic-bezier(.6,0,.3,1) 0.15s forwards;
        }
        .gf-globe { opacity: 0; animation: gf-fade 0.5s ease 0.75s forwards; }
        .gf-swoosh {
          stroke-dasharray: 175;
          stroke-dashoffset: 175;
          animation: gf-draw 0.8s cubic-bezier(.5,0,.2,1) 1.05s forwards;
        }
        .gf-group { transform-origin: 60px 60px; animation: gf-pop 0.9s cubic-bezier(.3,1.4,.4,1) both; }
      `}</style>

      <defs>
        <linearGradient id="gfa-sw" x1="0" y1="80" x2="115" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1D4ED8" />
          <stop offset="0.55" stopColor="#2F7FE8" />
          <stop offset="1" stopColor="#60A5FA" />
        </linearGradient>
        <clipPath id="gfa-gc">
          <circle cx="56" cy="56" r="26" />
        </clipPath>
      </defs>

      <g className="gf-group">
        {/* Globe */}
        <g className="gf-globe">
          <circle cx="56" cy="56" r="26" fill="#7CC4F8" />
          <g clipPath="url(#gfa-gc)">
            <path d="M38 46 q10 -12 22 -5 q9 6 1 15 q-9 10 -20 3 q-8 -6 -3 -13z" fill="#2E71C5" />
            <path d="M68 42 q11 -3 14 7 q3 11 -7 15 q-9 3 -13 -5 q-3 -9 6 -17z" fill="#2E71C5" />
            <path d="M48 76 q9 -4 13 3 q3 8 -7 9 q-11 0 -6 -12z" fill="#2E71C5" />
          </g>
        </g>

        {/* The G */}
        <path className="gf-ring" d="M79 32 A 34 34 0 1 0 95.5 60" stroke="#1B3366" strokeWidth="12" strokeLinecap="butt" />
        <path className="gf-ring" style={{ animationDelay: "0.3s", strokeDasharray: 34, strokeDashoffset: 34 }} d="M72 60 H 95.5" stroke="#1B3366" strokeWidth="12" />
      </g>

      {/* Orbit swoosh */}
      <path
        className="gf-swoosh"
        d="M5 62 C 7 99 61 107 92 71 C 103 58 111 42 114 22"
        stroke="url(#gfa-sw)"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
