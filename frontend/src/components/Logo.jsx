/* GlobalFix brand mark — a globe being repaired by a wrench.
   Self-contained SVG so it stays crisp at any size (navbar, footer, favicon). */
export default function Logo({ size = 32, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      role="img"
      aria-label="GlobalFix logo"
    >
      <defs>
        <linearGradient id="gf-g" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>

      {/* Badge */}
      <rect width="48" height="48" rx="12" fill="url(#gf-g)" />

      {/* Globe */}
      <circle cx="19" cy="19" r="11.5" stroke="#fff" strokeWidth="2.6" />
      <path d="M7.3 15.5 Q19 11.1 30.7 15.5" stroke="#fff" strokeWidth="1.9" opacity="0.8" />
      <path d="M7.3 22.5 Q19 26.9 30.7 22.5" stroke="#fff" strokeWidth="1.9" opacity="0.8" />
      <path d="M17.5 7.9 Q22.5 19 15.8 30.3" stroke="#fff" strokeWidth="1.9" opacity="0.8" />

      {/* Wrench — fixing the globe */}
      <g transform="translate(3.5,3.5) scale(1.45)">
        <path
          d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"
          fill="#fff"
          stroke="#1E40AF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
