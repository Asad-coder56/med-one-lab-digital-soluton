import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Droplets, Radio, Scissors, Home, Syringe, Truck, Clock, Star, MessageCircle } from 'lucide-react';
import { useI18n } from '../i18n/index.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';
import { api } from '../usecontext/api.js';
import { waLink } from '../config.js';
import { useAnalytics } from '../hooks/useAnalytics.js';
import { DEFAULT_DOCTORS } from '../data/defaults.js';
import HealthPackages from '../components/HealthPackages.jsx';

const serviceCards = (t) => [
  { icon: Droplets, title: t.labBloodTests, desc: t.labBloodTestsDesc, color: 'text-red-500', bg: 'bg-red-50' },
  { icon: Radio, title: t.labUltrasound, desc: t.labUltrasoundDesc, color: 'text-blue-500', bg: 'bg-blue-50' },
  { icon: Scissors, title: t.labOperations, desc: t.labOperationsDesc, color: 'text-purple-500', bg: 'bg-purple-50' },
  { icon: Home, title: t.labHomeSampling, desc: t.labHomeSamplingDesc, color: 'text-emerald-500', bg: 'bg-emerald-50' },
  { icon: Syringe, title: t.labHomeInjection, desc: t.labHomeInjectionDesc, color: 'text-amber-500', bg: 'bg-amber-50' },
  { icon: Truck, title: t.labHomeDelivery, desc: t.labHomeDeliveryDesc, color: 'text-cyan-500', bg: 'bg-cyan-50' },
];

export default function LabServices() {
  const { t, isRTL } = useI18n();
  const { lab } = useSiteContent();
  const { trackWhatsApp } = useAnalytics();
  const [doctors, setDoctors] = useState(DEFAULT_DOCTORS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/doctors')
      .then((d) => {
        const list = Array.isArray(d) ? d : d.items || [];
        if (list.length > 0) setDoctors(list);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  /* Scroll-reveal */
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const sections = document.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' },
    );
    document.documentElement.classList.add('has-scroll-reveal');
    sections.forEach((s) => observer.observe(s));
    return () => { observer.disconnect(); document.documentElement.classList.remove('has-scroll-reveal'); };
  }, []);

  const cards = serviceCards(t);

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-dark text-white">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-mint">
                <span className="size-2 rounded-full bg-mint" aria-hidden="true" />
                {t.aboutLabTitle}
              </p>
              <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-5xl">
                {t.labServicesTitle}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-white/80 sm:text-lg">
                {t.labServicesSubtitle}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <a
                href={waLink(`Hello ${lab.name}, I want to book a lab test.`, lab.whatsapp)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackWhatsApp('lab_services_hero')}
                className="btn-cta inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-sm transition hover:-translate-y-0.5"
              >
                {t.bookAppointment}
              </a>
              <Link
                to="/tests"
                className="inline-flex min-h-[44px] items-center rounded-full border border-white/35 bg-white/5 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-white/15"
              >
                {t.viewAll}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Services Grid ── */}
      <section data-reveal className="bg-mist px-4 py-14 sm:py-16">
        <div className={`mx-auto max-w-7xl ${isRTL ? 'text-right' : ''}`}>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-brand-dark">
            <span className="size-2 rounded-full bg-mint" aria-hidden="true" />
            {t.labServicesTitle}
          </p>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
            {t.labServicesSubtitle}
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map(({ icon: Icon, title, desc, color, bg }) => (
              <article
                key={title}
                className="group rounded-xl border border-line bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className={`inline-flex size-12 items-center justify-center rounded-2xl ${bg} ${color}`} aria-hidden="true">
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/65">{desc}</p>
                <a
                  href={waLink(`Hello ${lab.name}, I am interested in: ${title}`, lab.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackWhatsApp(`lab_service_${title}`)}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand-dark transition-colors hover:text-mint"
                >
                  <MessageCircle className="size-4" />
                  {t.bookAppointment}
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Health Packages ── */}
      <HealthPackages />

      {/* ── Specialist Doctors ── */}
      <section data-reveal className="scroll-mt-32 bg-white px-4 py-14 sm:py-16">
        <div className={`mx-auto max-w-7xl ${isRTL ? 'text-right' : ''}`}>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-mist px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-brand-dark">
            <span className="size-2 rounded-full bg-mint" aria-hidden="true" />
            {t.labSpecialistsTitle}
          </p>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
            {t.labSpecialistsSubtitle}
          </h2>

          {loading && (
            <p className="mt-6 rounded-2xl border border-line bg-paper p-5 text-sm text-ink/60" role="status">
              {t.loading}
            </p>
          )}

          {doctors.length > 0 && (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doc) => {
                const displayName = isRTL ? doc.name_ur || doc.name : doc.name;
                return (
                  <article
                    key={doc.id || doc.name}
                    className="relative rounded-xl border border-line bg-paper p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {doc.is_featured && (
                      <span className="btn-cta absolute right-4 top-4 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold">
                        <Star className="size-3" />
                        {t.doctorFeatured}
                      </span>
                    )}
                    <span className="mb-3 block h-1 w-8 rounded-full bg-mint" aria-hidden="true" />
                    <h3 className="font-display text-lg font-bold text-ink">{displayName}</h3>
                    {doc.specialty && <p className="mt-1 text-sm font-semibold text-brand">{doc.specialty}</p>}
                    {doc.qualification && <p className="mt-1 text-sm text-ink/65">{doc.qualification}</p>}
                    {doc.hospital_affiliation && (
                      <p className="mt-1 text-sm text-ink/55">{doc.hospital_affiliation}</p>
                    )}
                    {doc.timings && (
                      <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-xs font-bold text-brand-dark">
                        <Clock className="size-3.5" />
                        <span>{t.doctorTimings}: {doc.timings}</span>
                      </div>
                    )}
                    <a
                      href={waLink(`Hello! I want to book an appointment with ${doc.name}.`, lab.whatsapp)}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => trackWhatsApp(`doctor_${doc.name}`)}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
                    >
                      <MessageCircle className="size-4" />
                      {t.doctorBookWhatsApp}
                    </a>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section data-reveal className="bg-mist px-4 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-5 rounded-3xl bg-gradient-to-br from-brand-dark via-brand to-brand-dark p-6 text-white shadow-xl sm:flex-row sm:items-center sm:justify-between sm:p-9">
            <div>
              <h3 className="font-display text-2xl font-bold sm:text-3xl">
                {t.bookAppointment}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                {t.labServicesSubtitle}
              </p>
            </div>
            <a
              href={waLink(`Hello ${lab.name}, I would like to make a booking.`, lab.whatsapp)}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackWhatsApp('lab_services_cta')}
              className="btn-cta inline-flex shrink-0 items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition hover:opacity-95"
            >
              {t.whatsappUs}
              <span className="text-lg" aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
