import { Link } from 'react-router-dom';
import { Plus, Check } from 'lucide-react';
import { rs } from '../usecontext/api.js';
import { useI18n } from '../i18n/index.js';
import { useTestCart } from '../usecontext/TestCartContext.jsx';

export default function TestRow({ t }) {
  const { t: tr } = useI18n();
  const { isInCart, toggleCart } = useTestCart();
  const inCart = isInCart(t.id);

  const handleCartClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCart(t);
  };

  return (
    <Link
      to={`/tests/${t.id}`}
      className="group flex min-w-0 items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md sm:p-5"
    >
      <div className="min-w-0">
        <span className="inline-flex rounded-full bg-mist px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-brand">
          {t.category || 'Lab test'}
        </span>
        <p className="mt-2 truncate font-display text-lg font-bold text-brand-dark sm:text-xl">{t.name}</p>
        <p className="mt-1.5 text-sm leading-5 text-ink/60">
          {tr.testSample}: {t.sample_type || '—'}
          <span className="mx-1.5 text-ink/30">·</span>
          {tr.testTurnaround}: {t.turnaround || '—'}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <p className="text-right">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-ink/50">{tr.testPrice}</span>
          <span className="mt-0.5 block whitespace-nowrap font-display text-lg font-bold text-brand-dark">{rs(t.price, tr.callForRate)}</span>
        </p>
        <button
          type="button"
          onClick={handleCartClick}
          title={inCart ? 'Remove from Test Cart' : 'Add to Test Cart'}
          aria-label={inCart ? 'Remove from Test Cart' : 'Add to Test Cart'}
          className={`inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-bold transition-all ${
            inCart
              ? 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
              : 'border border-brand/30 bg-mist text-brand hover:bg-brand hover:text-white'
          }`}
        >
          {inCart ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
          <span className="hidden sm:inline">{inCart ? 'Added' : 'Add'}</span>
        </button>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mist text-brand transition-colors group-hover:bg-brand group-hover:text-white">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
            <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
    </Link>
  );
}
