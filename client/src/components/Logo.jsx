export default function Logo({ dark = false }) {
  return (
    <div className="flex items-center gap-2.5">
      {/* Placeholder emblem: test tube + syringe forming M */}
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-mint text-white shadow-sm ring-1 ring-white/15">
        <svg viewBox="0 0 36 36" className="size-6" fill="none" aria-hidden="true">
          <path
            d="M8 27V10.5a2.5 2.5 0 0 1 5 0V21l5-6.5L23 21V9.5"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M23 9.5V6m-2.5 0h5" stroke="var(--theme-cta)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M23 21v6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </span>
      <div className="leading-none">
        <span
          className={`block font-display text-base font-bold tracking-tight sm:text-lg ${
            dark ? 'text-white' : 'text-brand dark:text-white'
          }`}
        >
          MED ONE
        </span>
        <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-mint">
          LAB · DIGITAL
        </span>
      </div>
    </div>
  );
}
