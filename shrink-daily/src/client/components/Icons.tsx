type IconProps = { size?: number };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const LockIcon = ({ size = 11 }: IconProps) => (
  <svg {...base(size)}>
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
);

export const CheckIcon = ({ size = 11 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M3 8.5l3 3 7-7" />
  </svg>
);

export const HelpIcon = ({ size = 20 }: IconProps) => (
  <svg {...base(size)}>
    <circle cx="8" cy="8" r="6.25" />
    <path d="M6.2 6.3a1.9 1.9 0 0 1 3.7.5c0 1.3-1.9 1.6-1.9 2.8" />
    <circle cx="8" cy="11.6" r="0.4" fill="currentColor" />
  </svg>
);
