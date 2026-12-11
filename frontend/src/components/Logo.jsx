/* GlobalFix brand mark — a bold "G" cradling the globe, orbited by a blue swoosh. */
export default function Logo({ size = 32, className = "" }) {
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
      <defs>
        <linearGradient id="gf-sw" x1="0" y1="80" x2="115" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1D4ED8" />
          <stop offset="0.55" stopColor="#2F7FE8" />
          <stop offset="1" stopColor="#60A5FA" />
        </linearGradient>
        <clipPath id="gf-gc">
          <circle cx="56" cy="56" r="26" />
        </clipPath>
      </defs>

      {/* Globe filling the G's counter */}
      <circle cx="56" cy="56" r="26" fill="#7CC4F8" />
      <g clipPath="url(#gf-gc)">
        <path d="M38 46 q10 -12 22 -5 q9 6 1 15 q-9 10 -20 3 q-8 -6 -3 -13z" fill="#2E71C5" />
        <path d="M68 42 q11 -3 14 7 q3 11 -7 15 q-9 3 -13 -5 q-3 -9 6 -17z" fill="#2E71C5" />
        <path d="M48 76 q9 -4 13 3 q3 8 -7 9 q-11 0 -6 -12z" fill="#2E71C5" />
      </g>

      {/* The G */}
      <path d="M79 32 A 34 34 0 1 0 95.5 60" stroke="#1B3366" strokeWidth="12" strokeLinecap="butt" />
      <path d="M72 60 H 95.5" stroke="#1B3366" strokeWidth="12" />

      {/* Orbit swoosh */}
      <path
        d="M5 62 C 7 99 61 107 92 71 C 103 58 111 42 114 22"
        stroke="url(#gf-sw)"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
