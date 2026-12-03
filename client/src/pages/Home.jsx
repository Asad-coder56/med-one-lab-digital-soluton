import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Droplets,
  Syringe,
  Truck,
  CheckCircle2,
  Clock,
  Stethoscope,
  Monitor,
  ArrowRight,
  Phone,
  MessageCircle,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../usecontext/api.js';
import { locationLabel, waLink } from '../config.js';
import TestRow from '../components/TestRow.jsx';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';
import { useI18n } from '../i18n/index.js';
import { useAnalytics } from '../hooks/useAnalytics.js';
import { DEFAULT_DOCTORS, localizedLabServices, testCategoryList } from '../data/defaults.js';
import OnboardingModal from '../components/OnboardingModal.jsx';
import Testimonials from '../components/Testimonials.jsx';
import { useOnboarding } from '../hooks/useOnboarding.js';
import { VISITOR_STEPS } from '../data/onboardingSteps.jsx';

export default function Home() {
  const { lab, services } = useSiteContent();
  const { t, isRTL } = useI18n();
  const { trackCall, trackWhatsApp } = useAnalytics();
  const { show: showOnboarding, dismiss: dismissOnboarding } = useOnboarding('visitor');
  const location = t.labAddressLocalized || locationLabel(lab.address);
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lab.address)}`;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(lab.address)}&output=embed`;
  const [tests, setTests] = useState([]);
  const [testsLoading, setTestsLoading] = useState(true);
  const [doctors, setDoctors] = useState(DEFAULT_DOCTORS);

  useEffect(() => {
    api('/tests?limit=6')
      .then((d) => setTests(d.items || []))
      .catch(() => setTests([]))
      .finally(() => setTestsLoading(false));

    api('/doctors')
      .then((d) => {
        const list = Array.isArray(d) ? d : (d?.items || []);
        if (list.length > 0) setDoctors(list.slice(0, 4));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;

    const sections = document.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    document.documentElement.classList.add('has-scroll-reveal');
    sections.forEach((section) => observer.observe(section));

    return () => {
      observer.disconnect();
      document.documentElement.classList.remove('has-scroll-reveal');
    };
  }, []);

  const homeHealthStrip = [
    { icon: Droplets, title: t.homeHealthSample, desc: t.homeHealthSampleDesc },
    { icon: Syringe, title: t.homeHealthInjection, desc: t.homeHealthInjectionDesc },
    { icon: Truck, title: t.homeHealthDelivery, desc: t.homeHealthDeliveryDesc },
  ];

  const digitalPreview = [
    [t.digitalWeb, t.digitalWebDesc],
    [t.digitalAds, t.digitalAdsDesc],
    [t.digitalSocial, t.digitalSocialDesc],
    [t.digitalSEO, t.digitalSEODesc],
    [t.digitalGraphic, t.digitalGraphicDesc],
    [t.digitalIT, t.digitalITDesc],
  ];

  const displayServices = isRTL || services.length === 0 ? localizedLabServices(t) : services;
  const categories = testCategoryList(t);

  const whyItems = [
    { icon: CheckCircle2, title: t.whyAccurate, desc: t.whyAccurateDesc },
    { icon: Clock, title: t.whyConvenient, desc: t.whyConvenientDesc },
    { icon: Stethoscope, title: t.whySpecialists, desc: t.whySpecialistsDesc },
    { icon: Monitor, title: t.whyDigital, desc: t.whyDigitalDesc },
  ];

  return (
    <>
      {/* First-visit onboarding modal */}
      {showOnboarding && (
        <OnboardingModal steps={VISITOR_STEPS} onDone={dismissOnboarding} />
      )}

      {/* Executive Split Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-dark text-white">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 20%, var(--theme-accent) 0%, transparent 45%), radial-gradient(circle at 15% 85%, var(--theme-accent) 0%, transparent 40%)',
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/95 backdrop-blur-sm">
                <span className="size-2 rounded-full bg-gold" aria-hidden="true" />
                <span>{t.heroTag}</span>
                <span className="text-white/40">•</span>
                <span className="text-mint">{location}</span>
              </div>

              <h1 className="mt-6 text-4xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.35rem]">
                {t.heroTitle}
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
                {t.heroDescription}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/lab-services"
                  className="btn-cta inline-flex min-h-[48px] items-center gap-2 rounded-full px-7 py-3 text-sm font-bold shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:opacity-95"
                >
                  {t.heroCTALab}
                  <ArrowRight className={`size-4 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
                </Link>
                <Link
                  to="/digital-services"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/35 bg-white/5 px-7 py-3 text-sm font-bold text-white backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white/15"
                >
                  {t.heroCTADigital}
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-2 gap-4 border-t border-white/15 pt-7 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-mint">{t.labPreviewTitle}</p>
                  <p className="mt-1 text-sm text-white/80">{t.labBloodTests}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-mint">{t.homeHealthTitle}</p>
                  <p className="mt-1 text-sm text-white/80">{t.homeHealthSubtitle}</p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-mint">{t.digitalPreviewTitle}</p>
                  <p className="mt-1 text-sm text-white/80">{t.digitalSubtitle}</p>
                </div>
              </div>
            </div>

            {/* Right Division Cards */}
            <div className="space-y-4 lg:col-span-5">
              <Link
                to="/lab-services"
                className="group block rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md transition hover:border-mint/60 hover:bg-white/15"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-mint text-white shadow-sm">
                      <Stethoscope className="size-6" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-mint">{t.divisionOne}</span>
                      <h2 className="text-lg font-bold text-white">{t.aboutLabTitle}</h2>
                    </div>
                  </div>
                  <ArrowRight className={`size-5 text-white/60 transition group-hover:translate-x-1 group-hover:text-white ${isRTL ? 'rotate-180' : ''}`} />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-white/75">{t.aboutLabDesc}</p>
              </Link>

              <Link
                to="/digital-services"
                className="group block rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md transition hover:border-mint/60 hover:bg-white/15"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <span className="btn-cta flex size-12 shrink-0 items-center justify-center rounded-xl shadow-sm">
                      <Monitor className="size-6" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gold">{t.divisionTwo}</span>
                      <h2 className="text-lg font-bold text-white">{t.aboutDigitalTitle}</h2>
                    </div>
                  </div>
                  <ArrowRight className={`size-5 text-white/60 transition group-hover:translate-x-1 group-hover:text-white ${isRTL ? 'rotate-180' : ''}`} />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-white/75">{t.aboutDigitalDesc}</p>
              </Link>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 px-5 py-4">
                <div className="flex items-center gap-2.5 text-sm">
                  <ShieldCheck className="size-5 text-mint" aria-hidden="true" />
                  <span className="font-medium text-white/90">{lab.phone}</span>
                </div>
                <a
                  href={waLink('Hello Med One, I need assistance.', lab.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackWhatsApp('hero_card')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/25"
                >
                  <MessageCircle className="size-3.5" aria-hidden="true" />
                  {t.whatsappUs}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Home Health Services Strip */}
      <section data-reveal className="border-b border-line bg-white px-4 py-12 sm:py-14">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-mint">{t.homeHealthTitle}</p>
              <h2 className="mt-1.5 text-2xl font-bold text-ink sm:text-3xl">{t.homeHealthSubtitle}</h2>
            </div>
            <Link
              to="/home-health"
              className="btn-cta inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-sm transition hover:-translate-y-0.5 hover:shadow"
            >
              {t.homeHealthFormTitle}
              <ArrowRight className={`size-4 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-7 grid gap-5 sm:grid-cols-3">
            {homeHealthStrip.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="flex items-start gap-4 rounded-2xl border border-line bg-mist/50 p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-ink">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{item.desc}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Lab Services & Specialists */}
      <section id="lab" data-reveal className="scroll-mt-32 bg-mist px-4 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-dark">
                <span className="size-2 rounded-full bg-mint" aria-hidden="true" />
                {t.labPreviewTitle}
              </p>
              <h2 className="mt-3 text-3xl font-bold leading-tight text-ink sm:text-4xl">{t.labPreviewSubtitle}</h2>
            </div>
            <Link
              to="/lab-services"
              className="inline-flex min-h-[44px] w-fit shrink-0 items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark"
            >
              {t.viewAll}
              <ArrowRight className={`size-4 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-9 grid gap-6 lg:grid-cols-12">
            <div className="rounded-3xl bg-gradient-to-br from-brand to-brand-dark p-6 text-white shadow-lg sm:p-8 lg:col-span-5">
              <h3 className="text-2xl font-bold text-white">{t.labServicesTitle}</h3>
              <p className="mt-1.5 text-sm text-white/70">{t.labServicesSubtitle}</p>
              <div className="mt-6 space-y-3">
                {displayServices.map((service) => (
                  <article key={service.id} className="flex gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-mint/20 text-mint" aria-hidden="true">
                      <CheckCircle2 className="size-4" />
                    </span>
                    <div>
                      <h4 className="font-semibold text-white">{service.name}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-white/70">{service.description}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-2xl font-bold text-ink">{t.labSpecialistsTitle}</h3>
                  <p className="mt-1 text-sm text-ink/65">{t.labSpecialistsSubtitle}</p>
                </div>
                <Link to="/doctors" className="inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline">
                  {t.viewAll}
                  <ArrowRight className={`size-4 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {doctors.map((doc) => (
                  <article
                    key={doc.id}
                    className="flex flex-col justify-between rounded-2xl border border-line bg-paper p-5 transition hover:border-mint/50 hover:shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="h-1 w-8 rounded-full bg-mint" aria-hidden="true" />
                        {Boolean(doc.is_featured) && (
                          <span className="rounded-full bg-gold/20 px-2.5 py-0.5 text-[11px] font-bold text-brand-dark dark:text-gold">
                            {t.doctorFeatured}
                          </span>
                        )}
                      </div>
                      <h4 className="mt-3 text-base font-bold text-ink">
                        {isRTL ? doc.specialty_ur || doc.specialty : doc.specialty}
                      </h4>
                      <p className="mt-1 text-sm font-medium text-ink/80">
                        {isRTL ? doc.name_ur || doc.name : doc.name}
                      </p>
                      {doc.qualification && <p className="mt-0.5 text-xs text-ink/60">{doc.qualification}</p>}
                    </div>
                    {(doc.timings || doc.timings_ur) && (
                      <p className="mt-4 border-t border-line pt-3 text-xs font-semibold text-brand">
                        {isRTL ? doc.timings_ur || doc.timings : doc.timings}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Common Tests */}
      <section data-reveal className="bg-white px-4 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-5 rounded-3xl border border-line bg-mist/60 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-sm" aria-hidden="true">
                <Droplets className="size-6" />
              </span>
              <div>
                <h2 className="text-2xl font-bold text-ink sm:text-3xl">{t.testListTitle}</h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink/70">{t.testListSubtitle}</p>
              </div>
            </div>
            <Link
              to="/tests"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
            >
              {t.viewAll}
              <ArrowRight className={`size-4 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
            </Link>
          </div>
          {testsLoading && <p className="mt-5 rounded-2xl border border-line bg-paper p-5 text-sm text-ink/60" role="status">{t.loading}</p>}
          {tests.length > 0 ? (
            <div className="mt-6 grid gap-3.5 md:grid-cols-2">
              {tests.map((testItem) => <TestRow key={testItem.id} t={testItem} />)}
            </div>
          ) : (
            !testsLoading && (
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {categories.map((cat) => (
                  <Link
                    key={cat}
                    to="/tests"
                    className="group flex items-center justify-between rounded-2xl border border-line bg-paper p-4 font-semibold text-ink transition hover:border-brand/40 hover:bg-mist"
                  >
                    <span>{cat}</span>
                    <ArrowRight className={`size-4 text-brand transition group-hover:translate-x-0.5 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            )
          )}
        </div>
      </section>

      {/* Digital Services Showcase */}
      <section id="digital" data-reveal className="scroll-mt-32 bg-brand-dark px-4 py-14 text-white sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-mint">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {t.digitalTitle}
            </p>
            <h2 className="mt-4 text-3xl font-bold leading-tight text-white sm:text-4xl">
              {t.digitalSubtitle}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/75">
              {t.aboutDigitalDesc}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/digital-services"
                className="btn-cta inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 py-3 text-sm font-bold shadow-md transition hover:-translate-y-0.5 hover:opacity-95"
              >
                {t.digitalQuoteTitle}
                <ArrowRight className={`size-4 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
              </Link>
              <a
                href={waLink('Hello Med One Digital, I want a quote for my business.', lab.whatsapp)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackWhatsApp('home_digital')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/30 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                {t.whatsappUs}
              </a>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-7">
            {digitalPreview.map(([title, detail], index) => (
              <article
                key={title}
                className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition hover:border-mint/40 hover:bg-white/10"
              >
                <span className="inline-flex size-8 items-center justify-center rounded-lg bg-mint/20 text-xs font-bold text-mint">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-3 text-base font-bold text-white">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/70">{detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section data-reveal className="bg-white px-4 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold text-ink sm:text-4xl">{t.whyChooseTitle}</h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {whyItems.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="rounded-2xl border border-line bg-paper p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex size-12 items-center justify-center rounded-xl bg-mist text-brand">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/70">{item.desc}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Admin-Approved Reviews + Public Feedback Form */}
      <Testimonials />

      {/* Contact & Map */}
      <section id="contact" data-reveal className="scroll-mt-32 bg-mist px-4 py-16 text-ink sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-brand to-brand-dark p-8 text-white shadow-xl lg:col-span-5 lg:p-10">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-mint">
                {t.navContact}
              </p>
              <h2 className="mt-4 text-3xl font-bold leading-tight text-white sm:text-4xl">
                {t.contactTitle}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-white/75">
                {t.contactSubtitle}
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={waLink('Hello Med One, I would like to get in touch.', lab.whatsapp)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackWhatsApp('home_contact')}
                className="btn-cta inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition hover:opacity-95"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                {t.whatsappUs}
              </a>
              <a
                href={`tel:+${lab.whatsapp}`}
                onClick={() => trackCall('home_contact')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/30 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10"
              >
                <Phone className="size-4" aria-hidden="true" />
                {lab.phone}
              </a>
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-mist/60 p-5 sm:col-span-2">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-ink/55">{t.contactAddress}</p>
                    <address className="mt-1 not-italic font-semibold leading-relaxed text-ink">{t.labAddressLocalized || lab.address}</address>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-line p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-ink/55">{t.contactPhone}</p>
                <a
                  href={`tel:+${lab.whatsapp}`}
                  onClick={() => trackCall('home_map_card')}
                  className="mt-1.5 inline-block text-lg font-bold text-brand hover:underline"
                >
                  {lab.phone}
                </a>
              </div>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-3 rounded-2xl border border-line p-5 font-semibold text-brand transition hover:bg-mist"
              >
                {t.getDirections}
                <span className="text-lg" aria-hidden="true">↗</span>
              </a>
            </div>
            <div className="mt-5 overflow-hidden rounded-2xl border border-line">
              <iframe
                title={`Map to ${lab.name}, ${location}`}
                src={mapEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block h-64 w-full sm:h-72"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
