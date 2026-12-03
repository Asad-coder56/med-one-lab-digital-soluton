import { useEffect, useState } from 'react';
import { Star, Clock, MessageCircle, Stethoscope, CalendarDays, X, CheckCircle } from 'lucide-react';
import { useI18n } from '../i18n/index.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';
import { api } from '../usecontext/api.js';
import { waLink } from '../config.js';
import { useAnalytics } from '../hooks/useAnalytics.js';
import { DEFAULT_DOCTORS } from '../data/defaults.js';
import { toast } from '../components/Toast.jsx';

const TIME_SLOTS = [
  { label: '🌅 Morning  10:00 AM', value: '10:00 AM' },
  { label: '☀️ Afternoon 2:00 PM', value: '2:00 PM' },
  { label: '🌙 Evening   6:00 PM', value: '6:00 PM' },
];

const EMPTY_FORM = { name: '', phone: '', email: '', date: '', slot: '' };

export default function Doctors() {
  const { t, isRTL } = useI18n();
  const { lab } = useSiteContent();
  const { trackWhatsApp } = useAnalytics();
  const [doctors, setDoctors] = useState(DEFAULT_DOCTORS);
  const [loading, setLoading] = useState(true);

  // appointment picker state  { docId | null }
  const [openPicker, setOpenPicker] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [successDocId, setSuccessDocId] = useState(null);

  function openForm(docId) { setOpenPicker(docId); setForm(EMPTY_FORM); setSuccessDocId(null); }
  function closeForm() { setOpenPicker(null); setForm(EMPTY_FORM); }

  async function handleBooking(e, doc) {
    e.preventDefault();
    if (!form.name || !form.phone || !form.date || !form.slot) return;
    setSubmitting(true);
    try {
      await api('/requests', {
        method: 'POST',
        body: JSON.stringify({
          request_type: 'appointment',
          name: form.name,
          phone: form.phone,
          email: form.email,
          subject: `Dr. ${doc.name} Appointment`,
          preferred_time: `${form.date} ${form.slot}`,
          details: `Date: ${form.date} | Time: ${form.slot}`,
        }),
      });
      setSuccessDocId(doc.id || doc.name);
      setOpenPicker(null);
      setForm(EMPTY_FORM);
      toast(`Appointment booked with ${doc.name}!`, 'success');
      // also open WhatsApp
      const waMsg = `Hello! I would like to book an appointment with ${doc.name} on ${form.date} at ${form.slot}. My name is ${form.name}, phone: ${form.phone}.`;
      window.open(waLink(waMsg, lab.whatsapp), '_blank', 'noreferrer');
    } catch (err) {
      toast(err.message || 'Could not submit appointment. Please try WhatsApp.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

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

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-dark text-white">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-mint">
            <Stethoscope className="size-3.5" aria-hidden="true" />
            {t.aboutLabTitle}
          </p>
          <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight sm:text-5xl">
            {t.doctorsTitle}
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
            {t.doctorsSubtitle}
          </p>
        </div>
      </section>

      {/* ── Doctors Grid ── */}
      <section data-reveal className="bg-mist px-4 py-14 sm:py-16">
        <div className={`mx-auto max-w-7xl ${isRTL ? 'text-right' : ''}`}>
          {loading && (
            <p className="mb-6 rounded-2xl border border-line bg-white p-4 text-sm text-ink/60" role="status">
              {t.loading}
            </p>
          )}

          {doctors.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doc) => {
                const docId = doc.id || doc.name;
                const displayName = isRTL ? doc.name_ur || doc.name : doc.name;
                const isOpen = openPicker === docId;
                const isSuccess = successDocId === docId;
                return (
                  <article
                    key={docId}
                    className={`relative flex flex-col rounded-xl border bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                      doc.is_featured ? 'border-gold ring-2 ring-gold/30' : 'border-line'
                    }`}
                  >
                    {doc.is_featured && (
                      <span className="btn-cta absolute right-4 top-4 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold">
                        <Star className="size-3" />
                        {t.doctorFeatured}
                      </span>
                    )}

                    {/* Avatar */}
                    <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-mint text-white shadow-sm">
                      <Stethoscope className="size-7" />
                    </div>

                    <h3 className="mt-4 font-display text-xl font-bold text-ink">{displayName}</h3>
                    {doc.specialty && (
                      <p className="mt-1 inline-block w-fit rounded-full bg-mist px-3 py-1 text-xs font-bold text-brand">
                        {doc.specialty}
                      </p>
                    )}
                    {doc.qualification && (
                      <p className="mt-2 text-sm leading-relaxed text-ink/65">{doc.qualification}</p>
                    )}
                    {doc.hospital_affiliation && (
                      <p className="mt-1 text-sm text-ink/55">{doc.hospital_affiliation}</p>
                    )}

                    {doc.timings && (
                      <div className="mt-4 border-t border-line pt-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-brand-dark">
                          <Clock className="size-4 shrink-0 text-mint" />
                          <span>{t.doctorTimings}: {doc.timings}</span>
                        </div>
                      </div>
                    )}

                    {/* ── Success banner ── */}
                    {isSuccess && (
                      <div className="mt-4 flex items-center gap-2 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm font-bold text-green-700">
                        <CheckCircle className="size-4 shrink-0" />
                        Appointment request sent! WhatsApp opened.
                      </div>
                    )}

                    {/* ── Slot Picker ── */}
                    {isOpen && (
                      <form
                        onSubmit={(e) => handleBooking(e, doc)}
                        className="mt-4 flex flex-col gap-3 rounded-xl border border-brand/30 bg-mist p-4"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold uppercase tracking-wider text-brand">Book Appointment</p>
                          <button type="button" onClick={closeForm} className="text-ink/40 hover:text-ink">
                            <X className="size-4" />
                          </button>
                        </div>
                        <input
                          required
                          type="text"
                          placeholder="Your Name *"
                          value={form.name}
                          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                          className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                        />
                        <input
                          required
                          type="tel"
                          placeholder="Phone Number *"
                          value={form.phone}
                          onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                          className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                        />
                        <input
                          type="email"
                          placeholder="Email (optional for confirmation)"
                          value={form.email}
                          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                          className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                        />
                        <input
                          required
                          type="date"
                          min={new Date().toISOString().split('T')[0]}
                          value={form.date}
                          onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                          className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                        />
                        <div className="flex flex-col gap-1.5">
                          <p className="text-xs font-semibold text-ink/60">Select Time Slot *</p>
                          <div className="flex flex-wrap gap-2">
                            {TIME_SLOTS.map((s) => (
                              <button
                                key={s.value}
                                type="button"
                                onClick={() => setForm((f) => ({ ...f, slot: s.value }))}
                                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                                  form.slot === s.value
                                    ? 'border-brand bg-brand text-white'
                                    : 'border-line bg-white text-ink hover:border-brand hover:text-brand'
                                }`}
                              >
                                {s.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          type="submit"
                          disabled={submitting || !form.name || !form.phone || !form.date || !form.slot}
                          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
                        >
                          <CalendarDays className="size-4" />
                          {submitting ? 'Submitting...' : 'Confirm Appointment'}
                        </button>
                      </form>
                    )}

                    {/* ── Action buttons ── */}
                    {!isOpen && !isSuccess && (
                      <div className="mt-4 flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => openForm(docId)}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
                        >
                          <CalendarDays className="size-4" />
                          Book Appointment
                        </button>
                        <a
                          href={waLink(`Hello! I want to book an appointment with ${doc.name}.`, lab.whatsapp)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => trackWhatsApp(`doctor_${doc.name}`)}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand px-4 py-2.5 text-sm font-bold text-brand transition-colors hover:bg-brand/5"
                        >
                          <MessageCircle className="size-4" />
                          {t.doctorBookWhatsApp}
                        </a>
                      </div>
                    )}

                    {isSuccess && (
                      <button
                        type="button"
                        onClick={() => setSuccessDocId(null)}
                        className="mt-2 text-xs text-ink/50 underline hover:text-ink"
                      >
                        Book another slot
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── CTA ── */}
      <section data-reveal className="bg-white px-4 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-5 rounded-3xl bg-gradient-to-br from-brand-dark via-brand to-brand-dark p-6 text-white shadow-xl sm:flex-row sm:items-center sm:justify-between sm:p-9">
            <div>
              <h3 className="font-display text-2xl font-bold sm:text-3xl">{t.bookAppointment}</h3>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/75">
                {t.doctorsSubtitle}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={waLink(`Hello ${lab.name}, I would like to book a doctor appointment.`, lab.whatsapp)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackWhatsApp('doctors_cta')}
                className="btn-cta inline-flex shrink-0 items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition hover:opacity-95"
              >
                {t.whatsappUs} <span className="text-lg" aria-hidden="true">→</span>
              </a>
              <a
                href={`tel:+${lab.whatsapp}`}
                className="inline-flex shrink-0 items-center rounded-full border border-white/35 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/10"
              >
                {t.callNow} · {lab.phone}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
