/** A header line with a tick: the mark for Headers Checker. */
export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className="logo-mark">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="currentColor" />
      <path d="M8 10h10M8 16h7M8 22h5" stroke="var(--accent-fg)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="m17.5 21 3 3 5.5-7" fill="none" stroke="var(--accent-fg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
