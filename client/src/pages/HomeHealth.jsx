import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Home, Syringe, Truck, CheckCircle, AlertCircle, ShieldCheck, Phone, Copy, Check, Lock, ShoppingCart, Trash2, Printer, Upload, FileImage } from 'lucide-react';
import { useI18n } from '../i18n/index.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';
import { useTestCart } from '../usecontext/TestCartContext.jsx';
import { api, rs } from '../usecontext/api.js';
import { waLink } from '../config.js';
import { useAnalytics } from '../hooks/useAnalytics.js';
import SampleTracker from '../components/SampleTracker.jsx';
import { toast } from '../components/Toast.jsx';

const field = 'mt-1.5 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink transition-colors focus:border-mint focus:outline-none focus:ring-2 focus:ring-mint/20';

export default function HomeHealth() {
  const { t, isRTL } = useI18n();
  const { lab } = useSiteContent();
  const { cart, totalPrice, removeFromCart, clearCart } = useTestCart();
  const { trackFormSubmit, trackWhatsApp, trackCall } = useAnalytics();

  const [form, setForm] = useState({ name: '', phone: '', email: '', area: '', time: '', tests: '', website: '' });
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [portalCreds, setPortalCreds] = useState(null);
  const [copied, setCopied] = useState(false);
  const [prescription, setPrescription] = useState(null); // { name, dataUrl }
  const prescriptionRef = useRef(null);

  useEffect(() => {
    if (cart.length > 0) {
      const summaryText = cart.map((item) => `${item.name}${item.price ? ` (Rs. ${item.price})` : ''}`).join(', ');
      setForm((prev) => ({ ...prev, tests: summaryText }));
    }
  }, [cart]);

  const handlePrescriptionChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError('Prescription file must be under 3 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => setPrescription({ name: file.name, dataUrl: ev.target.result });
    reader.readAsDataURL(file);
  };

  const handlePrintCart = () => {
    if (cart.length === 0) return;
    const lines = cart.map((item, i) => `${i + 1}. ${item.name}${item.price ? ` — Rs. ${Number(item.price).toLocaleString()}` : ''} (Report: ${item.turnaround || 'Same Day'})`).join('\n');
    const total = totalPrice > 0 ? `\nEstimated Total: Rs. ${totalPrice.toLocaleString()}` : '';
    const win = window.open('', '_blank', 'width=600,height=700');
    win.document.write(`<html><head><title>MED-ONE LAB – Test Estimate</title><style>body{font-family:Arial,sans-serif;padding:30px;color:#111}h2{color:#0A2463}table{width:100%;border-collapse:collapse;margin-top:16px}td,th{border:1px solid #ddd;padding:8px 12px;text-align:left}th{background:#f4f7fb}tfoot td{font-weight:bold;background:#f4f7fb}.footer{margin-top:24px;font-size:12px;color:#666}</style></head><body><h2>MED-ONE LAB – Test Estimate</h2><p>24-Kamran Block, Wahdat Road, Allama Iqbal Town, Lahore | 0321-4790619</p><table><thead><tr><th>#</th><th>Test</th><th>Price</th><th>Turnaround</th></tr></thead><tbody>${cart.map((item, i) => `<tr><td>${i + 1}</td><td>${item.name}</td><td>${item.price ? 'Rs. ' + Number(item.price).toLocaleString() : 'Call'}</td><td>${item.turnaround || 'Same Day'}</td></tr>`).join('')}</tbody>${totalPrice > 0 ? `<tfoot><tr><td colspan="2">Estimated Total</td><td colspan="2">Rs. ${totalPrice.toLocaleString()}</td></tr></tfoot>` : ''}</table><p class="footer">This is an estimate only. Final prices may vary. Generated on ${new Date().toLocaleString()}.</p></body></html>`);
    win.document.close();
    win.print();
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.website) return;

    setStatus('sending');
    setError('');
    setPortalCreds(null);
    setCopied(false);

    try {
      const res = await api('/requests', {
        method: 'POST',
        body: JSON.stringify({
          request_type: 'home_sampling',
          name: form.name,
          phone: form.phone,
          email: form.email,
          area: form.area,
          preferred_time: form.time,
          details: form.tests,
          prescription_data: prescription?.dataUrl || '',
        }),
      });
      setStatus('sent');
      if (res?.portal_credentials) {
        setPortalCreds(res.portal_credentials);
      }
      toast('Home sampling request submitted!', 'success');
      trackFormSubmit('home_sampling');

      const idNote = res?.portal_credentials?.user_code ? `\nPortal ID: ${res.portal_credentials.user_code}` : '';
      const summary = `Home Sampling Request:\nName: ${form.name}\nPhone: ${form.phone}\nArea: ${form.area}\nTime: ${form.time}\nTests: ${form.tests}${idNote}`;
      window.open(waLink(summary, lab.whatsapp), '_blank');

      setForm({ name: '', phone: '', email: '', area: '', time: '', tests: '', website: '' });
      clearCart();
      setPrescription(null);
    } catch (err) {
      setError(err.message);
      setStatus('error');
      toast(err.message || 'Could not submit request.', 'error');
    }
  };

  const homeServices = [
    { icon: Home, title: t.homeHealthSample, desc: t.homeHealthSampleDesc, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { icon: Syringe, title: t.homeHealthInjection, desc: t.homeHealthInjectionDesc, color: 'text-amber-500', bg: 'bg-amber-50' },
    { icon: Truck, title: t.homeHealthDelivery, desc: t.homeHealthDeliveryDesc, color: 'text-cyan-500', bg: 'bg-cyan-50' },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-dark text-white">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-mint">
                <Home className="size-3.5" aria-hidden="true" />
                {t.homeHealthTitle}
              </p>
              <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-5xl">
                {t.homeHealthPageTitle}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-white/80 sm:text-lg">
                {t.homeHealthPageSubtitle}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <a
                href={`tel:+${lab.whatsapp}`}
                onClick={() => trackCall('home_health_hero')}
                className="btn-cta inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-sm transition hover:-translate-y-0.5"
              >
                <Phone className="size-4" aria-hidden="true" />
                {t.callNow} · {lab.phone}
              </a>
              <a
                href={waLink(`Hello ${lab.name}, I need home health services.`, lab.whatsapp)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackWhatsApp('home_health_hero')}
                className="inline-flex min-h-[44px] items-center rounded-full border border-white/35 bg-white/5 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-white/15"
              >
                {t.whatsappUs}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Content: Services + Booking Form */}
      <section className="bg-paper px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Doorstep Services */}
          <div className="space-y-4 lg:col-span-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{t.homeHealthTitle}</p>
              <h2 className="mt-1.5 text-2xl font-bold text-ink sm:text-3xl">{t.homeHealthSubtitle}</h2>
            </div>

            {homeServices.map((svc) => {
              const Icon = svc.icon;
              return (
                <article
                  key={svc.title}
                  className="flex items-start gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:border-mint/40"
                >
                  <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${svc.bg} ${svc.color}`}>
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-ink">{svc.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink/70">{svc.desc}</p>
                  </div>
                </article>
              );
            })}

            <div className="flex items-start gap-3 rounded-2xl border border-line bg-mist/60 p-5 text-sm text-ink/75">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
              <p>{t.disclaimer}</p>
            </div>
          </div>

          {/* Right: Booking Form */}
          <div id="booking-form" className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
            <h2 className="text-2xl font-bold text-ink">{t.homeHealthFormTitle}</h2>
            <p className="mt-1 text-sm text-ink/65">{t.homeHealthPageSubtitle}</p>

            {cart.length > 0 && (
              <div id="cart-booking" className="mt-5 rounded-2xl border border-brand/25 bg-mist/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-brand-dark">
                    <ShoppingCart className="size-4 text-brand" />
                    Selected Tests ({cart.length})
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handlePrintCart}
                      title="Print / Save Estimate"
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-bold text-ink hover:bg-mist"
                    >
                      <Printer className="size-3.5" /> Print
                    </button>
                    <button
                      type="button"
                      onClick={clearCart}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Clear All
                    </button>
                  </div>
                </div>
                <ul className="mt-3 divide-y divide-line/60">
                  {cart.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span className="font-medium text-ink">{item.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-brand-dark">
                          {item.price ? rs(item.price, 'Call') : 'Call'}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="text-ink/40 hover:text-red-600"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                {totalPrice > 0 && (
                  <div className="mt-2 flex items-center justify-between border-t border-line pt-2.5 text-sm font-extrabold text-brand-dark">
                    <span>Estimated Total</span>
                    <span>{rs(totalPrice, '')}</span>
                  </div>
                )}
              </div>
            )}

            {status === 'sent' && (
              <div role="status" className="mt-5 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <div className="flex items-start gap-3">
                  <CheckCircle className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                  <p className="font-semibold">{t.requestSent}</p>
                </div>

                {portalCreds && (
                  <div className="rounded-xl border border-emerald-200 bg-white p-4 text-ink shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand">
                        <Lock className="size-3.5" />
                        Your Patient Portal Login (Save This)
                      </p>
                      {portalCreds.is_new && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(`User ID: ${portalCreds.user_code}\nPIN: ${portalCreds.pin}`);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2500);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-bold text-brand hover:bg-mist"
                        >
                          {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                          {copied ? 'Copied' : 'Copy'}
                        </button>
                      )}
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <div className="rounded-lg bg-paper px-3 py-2">
                        <p className="text-[11px] font-semibold text-ink/55">User ID</p>
                        <p className="font-mono text-base font-extrabold text-brand-dark">{portalCreds.user_code}</p>
                      </div>
                      <div className="rounded-lg bg-paper px-3 py-2">
                        <p className="text-[11px] font-semibold text-ink/55">PIN</p>
                        <p className="font-mono text-base font-extrabold text-brand-dark">
                          {portalCreds.is_new ? portalCreds.pin : 'Use your existing PIN'}
                        </p>
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs text-ink/65">
                      {portalCreds.is_new
                        ? 'Save this User ID and PIN. Once your test report is uploaded, sign in on the Portal to download your PDF.'
                        : 'Your request is linked to your existing Patient Portal account. Sign in with your existing PIN to track status and download reports.'}
                    </p>
                    <Link
                      to="/portal"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark"
                    >
                      Open Patient Portal
                    </Link>
                  </div>
                )}
              </div>
            )}
            {status === 'error' && (
              <div role="alert" className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" />
                <p>{error}</p>
              </div>
            )}

            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="hidden" aria-hidden="true">
                <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-ink">
                  {t.homeHealthFormName} <span className="text-accent-red">*</span>
                  <input required value={form.name} onChange={set('name')} className={field} />
                </label>
                <label className="block text-sm font-semibold text-ink">
                  {t.homeHealthFormPhone} <span className="text-accent-red">*</span>
                  <input required inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="03XX XXXXXXX" className={field} dir="ltr" />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-ink">
                  {t.homeHealthFormArea} <span className="text-accent-red">*</span>
                  <input required value={form.area} onChange={set('area')} placeholder={isRTL ? 'اعوان ٹاؤن، لاہور' : 'e.g. Ali Block, Awan Town'} className={field} />
                </label>
                <label className="block text-sm font-semibold text-ink">
                  {t.homeHealthFormTime}
                  <input value={form.time} onChange={set('time')} placeholder={isRTL ? 'صبح 9 تا 12' : 'e.g. Morning 9 AM – 12 PM'} className={field} />
                </label>
              </div>

              <label className="block text-sm font-semibold text-ink">
                Email <span className="text-xs font-normal text-ink/55">(Optional — receive Portal ID confirmation by email)</span>
                <input type="email" value={form.email} onChange={set('email')} placeholder="name@example.com" className={field} dir="ltr" />
              </label>

              <label className="block text-sm font-semibold text-ink">
                {t.homeHealthFormTests} <span className="text-accent-red">*</span>
                <textarea required rows={3} value={form.tests} onChange={set('tests')} placeholder={t.homeHealthFormTestsPlaceholder} className={field} />
              </label>

              {/* Prescription Upload */}
              <div>
                <p className="text-sm font-semibold text-ink">Upload Prescription <span className="text-xs font-normal text-ink/55">(Optional — JPG, PNG, or PDF, max 3 MB)</span></p>
                <div className="mt-1.5">
                  <input
                    ref={prescriptionRef}
                    type="file"
                    accept="image/jpeg,image/png,application/pdf"
                    className="hidden"
                    onChange={handlePrescriptionChange}
                  />
                  {prescription ? (
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm">
                      <FileImage className="size-5 shrink-0 text-emerald-600" />
                      <span className="min-w-0 flex-1 truncate font-medium text-emerald-900">{prescription.name}</span>
                      <button type="button" onClick={() => { setPrescription(null); prescriptionRef.current.value = ''; }} className="text-xs font-bold text-red-600 hover:underline">Remove</button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => prescriptionRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-xl border border-dashed border-brand/40 bg-mist/60 px-4 py-3 text-xs font-bold text-brand-dark transition hover:border-brand hover:bg-mist"
                    >
                      <Upload className="size-4" />
                      Click to upload doctor's prescription
                    </button>
                  )}
                </div>
              </div>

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

      {/* Live Sample Status Tracker */}
      <section className="bg-mist/40 px-4 pb-14 pt-2 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SampleTracker />
        </div>
      </section>
    </>
  );
}
