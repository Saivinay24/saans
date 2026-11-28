/** Inline SVG icons. Decorative: hidden from assistive tech, the adjacent text carries meaning. */
const base = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

/** A map pin: the use-my-location button. */
export function PinIcon() {
  return (
    <svg {...base}>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}

/** A clock: timing advice for the day. */
export function ClockIcon() {
  return (
    <svg {...base}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

/** A house: the home section. */
export function HomeIcon() {
  return (
    <svg {...base}>
      <path d="M4 11.5 12 5l8 6.5" />
      <path d="M6 10v9h12v-9" />
    </svg>
  );
}

/** A leaf: lower-emission choices. */
export function LeafIcon() {
  return (
    <svg {...base}>
      <path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z" />
      <path d="M5 19 13 11" />
    </svg>
  );
}

/** A heart: the health section. */
export function HeartIcon() {
  return (
    <svg {...base}>
      <path d="M12 19s-7-4.4-7-9.5A3.8 3.8 0 0 1 12 7a3.8 3.8 0 0 1 7 2.5C19 14.6 12 19 12 19z" />
    </svg>
  );
}

/** A tick: verified AI text. */
export function CheckIcon() {
  return (
    <svg {...base}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/** A right-pointing chevron: opens a section or question. */
export function ChevronIcon() {
  return (
    <svg {...base} width={16} height={16}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
