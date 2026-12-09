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

/** A brass printer's seal with a check, pressed in when a word is solved. */
export const Seal = () => (
  <svg
    className="seal"
    width="46"
    height="46"
    viewBox="0 0 46 46"
    aria-hidden="true"
  >
    <circle
      cx="23"
      cy="23"
      r="21"
      fill="rgb(212 171 106 / 0.12)"
      stroke="var(--brass)"
      strokeWidth="1.5"
    />
    <circle
      cx="23"
      cy="23"
      r="17"
      fill="none"
      stroke="var(--brass)"
      strokeWidth="1"
      strokeDasharray="1.5 2.6"
      opacity="0.8"
    />
    <path
      d="M15.5 23.5l5 5 10-11"
      fill="none"
      stroke="var(--brass)"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** A printer's rule: two hairlines and a small diamond. */
export const Ornament = () => (
  <svg
    className="ornament"
    width="132"
    height="10"
    viewBox="0 0 132 10"
    aria-hidden="true"
  >
    <path d="M0 5h54M78 5h54" stroke="currentColor" strokeWidth="1" />
    <path d="M66 1l4 4-4 4-4-4z" fill="currentColor" />
    <circle cx="57.5" cy="5" r="1.2" fill="currentColor" />
    <circle cx="74.5" cy="5" r="1.2" fill="currentColor" />
  </svg>
);

export const ExpandIcon = ({ size = 18 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M9.5 2.5h4v4M13.5 2.5L9 7M6.5 13.5h-4v-4M2.5 13.5L7 9" />
  </svg>
);
