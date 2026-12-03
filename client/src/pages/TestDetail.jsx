import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Plus, Check, ShoppingCart } from 'lucide-react';
import { api, rs } from '../usecontext/api.js';
import { waLink } from '../config.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';
import { useTestCart } from '../usecontext/TestCartContext.jsx';
import { useI18n } from '../i18n/index.js';
import { useAnalytics } from '../hooks/useAnalytics.js';
import SEOMeta from '../components/SEOMeta.jsx';

export default function TestDetail() {
  const { lab } = useSiteContent();
  const { isInCart, toggleCart, count } = useTestCart();
  const { t: tr } = useI18n();
  const { trackCall, trackWhatsApp } = useAnalytics();
  const { id } = useParams();
  const [t, setT] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setT(null); setError('');
    api(`/tests/${id}`).then(setT).catch((e) => setError(e.message));
  }, [id]);

  if (error) return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <p role="alert">{error}</p>
      <Link to="/tests" className="mt-4 inline-block font-semibold text-brand-dark">{tr.navTestList}</Link>
    </div>
  );
  if (!t) return <p className="mx-auto max-w-3xl px-4 py-16 text-ink/60">{tr.loading}</p>;

  const priceLabel = rs(t.price, tr.callForRate);
  const facts = [
    [tr.testSample, t.sample_type],
    [tr.testTurnaround, t.turnaround],
    [tr.preparation, t.preparation],
    [tr.testCategory, t.category],
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <SEOMeta
        title={`${t.name} - Price & Report | MED-ONE LAB`}
        description={`${t.name} (${priceLabel}) at MED-ONE LAB. Sample: ${t.sample_type || 'Standard'}, Turnaround: ${t.turnaround || 'Same day'}.`}
      />
      <Link to="/tests" className="text-sm font-semibold text-brand-dark hover:underline">← {tr.navTestList}</Link>
      <h1 className="mt-3 text-3xl font-bold">{t.name}</h1>
      <p className="mt-2 font-display text-3xl font-bold text-brand-dark">{priceLabel}</p>

      <p className="mt-6 text-lg leading-relaxed text-ink/80">{t.description}</p>

      <dl className="mt-8 divide-y divide-line rounded-lg border border-line bg-white">
        {facts.map(([k, v]) => v && (
          <div key={k} className="flex justify-between gap-4 px-5 py-3">
            <dt className="text-ink/60">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => toggleCart(t)}
          className={`inline-flex items-center gap-2 rounded-lg px-5 py-3 font-semibold transition ${
            isInCart(t.id)
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'border border-brand bg-mist text-brand-dark hover:bg-brand hover:text-white'
          }`}
        >
          {isInCart(t.id) ? <Check className="size-4" /> : <Plus className="size-4" />}
          {isInCart(t.id) ? 'Added to Cart' : 'Add to Test Cart'}
        </button>
        {count > 0 && (
          <Link
            to="/home-health"
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-600/30 bg-emerald-50 px-5 py-3 font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <ShoppingCart className="size-4" />
            Book Cart ({count})
          </Link>
        )}
        <a
          href={waLink(`Hi ${lab.name}, I want to book: ${t.name} (${priceLabel}).`, lab.whatsapp)}
          target="_blank"
          rel="noreferrer"
          onClick={() => trackWhatsApp('test_detail')}
          className="rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark"
        >
          {tr.doctorBookWhatsApp}
        </a>
        <a
          href={`tel:+${lab.whatsapp}`}
          onClick={() => trackCall('test_detail')}
          className="rounded-lg border border-brand px-6 py-3 font-semibold text-brand-dark hover:bg-mist"
        >
          {tr.callNow} ({lab.phone})
        </a>
      </div>
    </div>
  );
}
