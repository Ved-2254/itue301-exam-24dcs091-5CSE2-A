import { useId } from 'react';

// SwiftParcel mark: a taped box with a delivery arrow sweeping across it.
// The cuts are masked out (transparent), so the amber tile behind shows through.
export default function Logo({ size = 28, className = '' }) {
  const maskId = `logo-cuts-${useId().replace(/:/g, '')}`;

  return (
    <svg
      className={className}
      width={size}
      height={size * 1.08}
      viewBox="0 0 100 108"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="108">
          <path
            d="M50 5 95 28.5V80.5L50 104 5 80.5V28.5Z"
            fill="#fff"
            stroke="#fff"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <g stroke="#000" strokeWidth="5" fill="none">
            <path d="M3 28 49.5 52.5 97 27.5M49.5 52.5V106" />
            <path d="M67 11.5 20 36.5" />
            <path d="M1 82.5C30 82 52 78 74 66" strokeWidth="5.5" />
          </g>
          <path d="M20.5 35.5 28 39.5V59.5L20.5 55.5Z" fill="#000" />
          <path
            d="M65 54.5 92 63.5 79.5 81.5Z"
            fill="#000"
            stroke="#000"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <rect width="100" height="108" fill="currentColor" mask={`url(#${maskId})`} />
    </svg>
  );
}
