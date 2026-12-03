import { useState } from 'react';
import { Globe, Megaphone, Share2, Search, Palette, FileText, Printer, Monitor, CheckCircle, AlertCircle, MessageCircle } from 'lucide-react';
import { useI18n } from '../i18n/index.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';
import { api } from '../usecontext/api.js';
import { waLink } from '../config.js';
import { useAnalytics } from '../hooks/useAnalytics.js';

const field = 'mt-1.5 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink transition-colors focus:border-mint focus:outline-none focus:ring-2 focus:ring-mint/20';

const serviceCards = (t) => [
  { icon: Globe, title: t.digitalWeb, desc: t.digitalWebDesc, color: 'text-blue-500', bg: 'bg-blue-50' },
  { icon: Megaphone, title: t.digitalAds, desc: t.digitalAdsDesc, color: 'text-pink-500', bg: 'bg-pink-50' },
  { icon: Share2, title: t.digitalSocial, desc: t.digitalSocialDesc, color: 'text-purple-500', bg: 'bg-purple-50' },
  { icon: Search, title: t.digitalSEO, desc: t.digitalSEODesc, color: 'text-emerald-500', bg: 'bg-emerald-50' },
  { icon: Palette, title: t.digitalGraphic, desc: t.digitalGraphicDesc, color: 'text-amber-500', bg: 'bg-amber-50' },
  { icon: FileText, title: t.digitalCV, desc: t.digitalCVDesc, color: 'text-teal-500', bg: 'bg-teal-50' },
  { icon: Printer, title: t.digitalPrint, desc: t.digitalPrintDesc, color: 'text-red-500', bg: 'bg-red-50' },
  { icon: Monitor, title: t.digitalIT, desc: t.digitalITDesc, color: 'text-cyan-500', bg: 'bg-cyan-50' },
];

const processSteps = (t) => [
  { num: 1, title: t.digitalProcessDiscuss, desc: t.digitalProcessDiscussDesc },
  { num: 2, title: t.digitalProcessDesign, desc: t.digitalProcessDesignDesc },
  { num: 3, title: t.digitalProcessBuild, desc: t.digitalProcessBuildDesc },
  { num: 4, title: t.digitalProcessLaunch, desc: t.digitalProcessLaunchDesc },
  { num: 5, title: t.digitalProcessSupport, desc: t.digitalProcessSupportDesc },
];

export default function DigitalServices() {
  const { t } = useI18n();
  const { lab } = useSiteContent();
  const { trackFormSubmit, trackWhatsApp } = useAnalytics();

  const [form, setForm] = useState({ name: '', phone: '', email: '', project: 'Web Development', timeline: 'Standard (2–4 weeks)', details: '', website: '' });
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const SCOPE_SERVICES = ['Web Development', 'App Development', 'Graphic Designing'];
  const SCOPE_TIMELINES = ['Urgent (1–2 weeks)', 'Standard (2–4 weeks)', 'Flexible'];

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.website) return;

    setStatus('sending');
    setError('');

    try {
      await api('/requests', {
        method: 'POST',
        body: JSON.stringify({
          request_type: 'digital_quote',
          name: form.name,
          phone: form.phone,
          email: form.email,
          subject: `${form.project} (${form.timeline})`,
          details: form.details,
        }),
      });
      setStatus('sent');
      trackFormSubmit('digital_quote');
      const summary = `Med One Solutions Scope:\nService: ${form.project}\nTimeline: ${form.timeline}\nName: ${form.name}\nPhone: ${form.phone}\nEmail: ${form.email || '-'}\nDetails: ${form.details}`;
      window.open(waLink(summary, lab.whatsapp), '_blank');
      setForm({ name: '', phone: '', email: '', project: 'Web Development', timeline: 'Standard (2–4 weeks)', details: '', website: '' });
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  };

  const cards = serviceCards(t);
  const steps = processSteps(t);

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-dark text-white">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-mint">
                <Monitor className="size-3.5" aria-hidden="true" />
                {t.aboutDigitalTitle}
              </p>
              <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-5xl">
                {t.digitalTitle}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-white/80 sm:text-lg">
                {t.digitalSubtitle}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <a
                href="#digital-quote"
                className="btn-cta inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-sm transition hover:-translate-y-0.5"
              >
                {t.digitalQuoteTitle}
              </a>
              <a
                href={waLink('Hello Med One Digital, I want a quote for my business.', lab.whatsapp)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackWhatsApp('digital_hero')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/35 bg-white/5 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-white/15"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                {t.whatsappUs}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 8 Services Grid */}
      <section className="bg-mist px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.title}
                  className="rounded-2xl border border-line bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span className={`inline-flex size-11 items-center justify-center rounded-xl ${card.bg} ${card.color}`}>
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-lg font-bold text-ink">{card.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{card.desc}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Process + Quote Form in 2 Columns */}
      <section id="digital-quote" className="bg-paper px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: 5-Step Process */}
          <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8 lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{t.digitalProcessTitle}</p>
            <h2 className="mt-1.5 text-2xl font-bold text-ink">{t.digitalSubtitle}</h2>
            <div className="mt-6 space-y-4">
              {steps.map((step) => (
                <div key={step.num} className="flex items-start gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="font-bold text-ink">{step.title}</h3>
                    <p className="mt-0.5 text-sm text-ink/70">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Quote Form */}
          <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
            <h2 className="text-2xl font-bold text-ink">{t.digitalQuoteTitle}</h2>
            <p className="mt-1 text-sm text-ink/65">{t.aboutDigitalDesc}</p>

            {status === 'sent' && (
              <div role="status" className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <CheckCircle className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                <p>{t.requestSent}</p>
              </div>
            )}
            {status === 'error' && (
              <div role="alert" className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" />
                <p>{error}</p>
              </div>
            )}

            <form onSubmit={submit} className="mt-6 space-y-5">
              <div className="hidden" aria-hidden="true">
                <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-ink/60">1. Choose Service</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SCOPE_SERVICES.map((svc) => (
                    <button
                      key={svc}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, project: svc }))}
                      className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                        form.project === svc
                          ? 'bg-brand text-white shadow-sm'
                          : 'border border-line bg-paper text-ink hover:bg-mist'
                      }`}
                    >
                      {svc}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-ink/60">2. Preferred Timeline</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SCOPE_TIMELINES.map((tl) => (
                    <button
                      key={tl}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, timeline: tl }))}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        form.timeline === tl
                          ? 'bg-brand-dark text-white shadow-sm'
                          : 'border border-line bg-paper text-ink/80 hover:bg-mist'
                      }`}
                    >
                      {tl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-ink">
                  {t.contactFormName} <span className="text-accent-red">*</span>
                  <input required value={form.name} onChange={set('name')} className={field} />
                </label>
                <label className="block text-sm font-semibold text-ink">
                  {t.contactFormPhone} <span className="text-accent-red">*</span>
                  <input required inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="03XX XXXXXXX" className={field} dir="ltr" />
                </label>
              </div>

              <label className="block text-sm font-semibold text-ink">
                {t.contactFormEmail}
                <input type="email" value={form.email} onChange={set('email')} className={field} dir="ltr" />
              </label>

              <label className="block text-sm font-semibold text-ink">
                {t.digitalQuoteDetails} <span className="text-accent-red">*</span>
                <textarea required rows={3} value={form.details} onChange={set('details')} placeholder={t.digitalQuoteDetailsPlaceholder} className={field} />
              </label>

              <button
                type="submit"
                disabled={status === 'sending'}
                className="btn-cta min-h-[48px] w-full rounded-xl px-6 py-3 text-sm font-bold shadow-sm transition hover:opacity-95 disabled:opacity-60 sm:w-auto"
              >
                {status === 'sending' ? t.submitting : t.submitRequest}
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
