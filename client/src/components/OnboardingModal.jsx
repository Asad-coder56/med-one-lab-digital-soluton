/**
 * OnboardingModal – professional multi-step onboarding modal.
 *
 * Props
 * ─────
 * steps   : Array<{ icon: ReactNode, badge?: string, title: string, body: string | ReactNode, cta?: string }>
 * onDone  : () => void   – called when user finishes or skips
 * accent  : optional CSS background colour for the header area
 */
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';

export default function OnboardingModal({ steps, onDone, accent }) {
  const [current, setCurrent] = useState(0);
  const [exiting, setExiting] = useState(false);
  const overlayRef = useRef(null);

  // Lock body scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  const total = steps.length;
  const step = steps[current];
  const isLast = current === total - 1;

  const close = () => {
    setExiting(true);
    setTimeout(onDone, 280);
  };

  const next = () => {
    if (isLast) { close(); return; }
    setCurrent((c) => c + 1);
  };

  const back = () => setCurrent((c) => Math.max(0, c - 1));

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bgAccent = accent || 'linear-gradient(135deg, var(--theme-brand-dark) 0%, var(--theme-brand) 100%)';

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome guide"
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(7,25,71,0.65)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        padding: '1rem',
        animation: exiting ? 'ob-fade-out 0.28s ease forwards' : 'ob-fade-in 0.3s ease',
      }}
      onClick={(e) => { if (e.target === overlayRef.current) close(); }}
    >
      <style>{`
        @keyframes ob-fade-in  { from { opacity:0; } to { opacity:1; } }
        @keyframes ob-fade-out { from { opacity:1; } to { opacity:0; } }
        @keyframes ob-slide-up { from { opacity:0; transform:translateY(28px) scale(0.97); } to { opacity:1; transform:translateY(0) scale(1); } }
        @keyframes ob-slide-next { from { opacity:0; transform:translateX(32px); } to { opacity:1; transform:translateX(0); } }
      `}</style>

      <div
        className="relative w-full max-w-[480px] overflow-hidden rounded-3xl bg-white shadow-2xl"
        style={{
          animation: 'ob-slide-up 0.35s cubic-bezier(0.22,1,0.36,1)',
        }}
      >
        {/* ── Gradient header with React icon ── */}
        <div
          style={{ background: bgAccent }}
          className="relative overflow-hidden px-8 pb-9 pt-8 text-center text-white"
        >
          <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-white/[0.06]" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-8 size-32 rounded-full bg-white/[0.05]" />

          {/* Close button */}
          <button
            type="button"
            onClick={close}
            aria-label="Skip onboarding"
            className="absolute right-4 top-4 flex size-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
          >
            <X className="size-4" />
          </button>

          {/* Badge label */}
          {step.badge && (
            <span className="mb-4 inline-block rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white/85">
              {step.badge}
            </span>
          )}

          {/* Icon */}
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white shadow-inner">
            {step.icon}
          </div>

          <h2 className="font-display text-xl font-extrabold leading-snug tracking-tight text-white sm:text-2xl">
            {step.title}
          </h2>
        </div>

        {/* ── Body ── */}
        <div
          key={current}
          className="px-7 py-6 sm:px-8"
          style={{ animation: 'ob-slide-next 0.25s ease' }}
        >
          <div className="text-sm leading-relaxed text-ink/80">
            {typeof step.body === 'string'
              ? <p className="m-0">{step.body}</p>
              : step.body}
          </div>

          {/* ── Step dots ── */}
          <div className="mt-6 flex justify-center gap-1.5">
            {steps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrent(i)}
                aria-label={`Go to step ${i + 1}`}
                className={`h-2 rounded-full transition-all duration-200 ${
                  i === current ? 'w-6 bg-brand' : 'w-2 bg-line hover:bg-brand/40'
                }`}
              />
            ))}
          </div>
        </div>

        {/* ── Footer buttons ── */}
        <div className="flex items-center justify-between gap-3 px-7 pb-7 sm:px-8">
          {current > 0 ? (
            <button
              type="button"
              onClick={back}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink/80 transition-colors hover:bg-mist"
            >
              <ArrowLeft className="size-4" />
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={close}
              className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink/60 transition-colors hover:bg-mist hover:text-ink"
            >
              Skip
            </button>
          )}

          <button
            type="button"
            onClick={next}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-brand/20 transition-all hover:bg-brand-dark"
          >
            <span>{isLast ? (step.cta || 'Get Started') : (step.cta || `Next (${current + 1}/${total})`)}</span>
            {isLast ? <Check className="size-4" /> : <ArrowRight className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
