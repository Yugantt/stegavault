export function VaultMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="0.5"
        y="0.5"
        width="39"
        height="39"
        rx="11"
        fill="#0b1512"
        stroke="rgba(16,185,129,0.34)"
      />
      <path
        d="M26.8 12.4H16.9a4.9 4.9 0 0 0 0 9.8h6.2a4.9 4.9 0 0 1 0 9.8H12.9"
        stroke="#f8fafc"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="16.9" cy="17.3" r="2.7" fill="#10b981" />
      <circle cx="23.1" cy="27" r="2.7" fill="#10b981" />
      <circle cx="16.9" cy="17.3" r="1" fill="#d1fae5" />
      <circle cx="23.1" cy="27" r="1" fill="#d1fae5" />
    </svg>
  )
}
