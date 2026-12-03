import { ShieldCheck } from 'lucide-react';
import { useI18n } from '../i18n/index.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';

export default function Privacy() {
  const { t, isRTL } = useI18n();
  const { lab } = useSiteContent();

  const sections = isRTL
    ? [
        {
          title: '1. ہم کون سی معلومات جمع کرتے ہیں',
          items: [
            'رابطہ کی تفصیلات: نام، فون نمبر، ای میل اور پتہ (ہوم ہیلتھ سیمپلنگ یا ڈیلیوری کے لیے)۔',
            'طبی اور ٹیسٹ کی معلومات: مطلوبہ لیب ٹیسٹ، ڈاکٹر کی ملاقات کی درخواستیں۔',
            'ڈیجیٹل پروجیکٹ کی تفصیلات: ویب سائٹ یا مارکیٹنگ کوٹیشن کے لیے فراہم کردہ معلومات۔',
          ],
        },
        {
          title: '2. ہم آپ کی معلومات کیسے استعمال کرتے ہیں',
          items: [
            'لیب ٹیسٹ بکنگ، ہوم سیمپلنگ اور ڈاکٹر کی ملاقات کا وقت طے کرنے کے لیے۔',
            'ٹیسٹ رپورٹس اور طبی دستاویزات آپ تک پہنچانے کے لیے۔',
            'آپ کے سوالات کا جواب دینے اور کسٹمر سپورٹ فراہم کرنے کے لیے۔',
            'ہم آپ کی ذاتی معلومات کسی تیسرے فریق کو فروخت یا کرایے پر نہیں دیتے۔',
          ],
        },
        {
          title: '3. ڈیٹا سیکیورٹی اور رازداری',
          items: [
            'طبی ریکارڈ اور ٹیسٹ کے نتائج کو محفوظ طریقے سے اسٹور کیا جاتا ہے۔',
            'صرف مجاز عملے کو ہی متعلقہ ڈیٹا تک رسائی حاصل ہوتی ہے۔',
            'ویب سائٹ پر محفوظ کنکشن (HTTPS) استعمال کیا جاتا ہے۔',
          ],
        },
        {
          title: '4. آپ کے حقوق',
          items: [
            'اپنی ذاتی معلومات تک رسائی، درستگی یا حذف کرنے کی درخواست کرنے کا حق۔',
          ],
        },
      ]
    : [
        {
          title: '1. Information We Collect',
          items: [
            'Contact details: name, phone number, email address, and home address (for home sampling or delivery).',
            'Medical & test information: requested lab tests and specialist appointment bookings.',
            'Digital project details: project type and requirements submitted via our quote form.',
          ],
        },
        {
          title: '2. How We Use Your Information',
          items: [
            'Process lab test bookings, home sampling requests, and doctor appointments.',
            'Deliver test reports and medical documents securely to you.',
            'Respond to your enquiries and provide customer or digital service support.',
            'We do not sell, trade, or rent your personal information to third parties.',
          ],
        },
        {
          title: '3. Data Security & Confidentiality',
          items: [
            'Secure storage of medical records and test results.',
            'Strict access controls limiting who can view personal patient data.',
            'Encrypted HTTPS data transmission across our website.',
          ],
        },
        {
          title: '4. Your Rights',
          items: [
            'Request access to, correction of, or deletion of your personal information where legally permissible.',
          ],
        },
      ];

  return (
    <>
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-dark text-white">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative mx-auto max-w-5xl px-4 py-14 sm:px-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-mint">
            <ShieldCheck className="size-4" aria-hidden="true" />
            {lab.name}
          </p>
          <h1 className="mt-4 text-3xl font-bold sm:text-5xl">{t.privacyTitle}</h1>
          <p className="mt-3 max-w-2xl text-base text-white/80 sm:text-lg">{t.privacySubtitle}</p>
        </div>
      </section>

      <section className="bg-paper px-4 py-12 sm:py-14">
        <div className="mx-auto max-w-4xl space-y-5">
          {sections.map((sec) => (
            <article key={sec.title} className="rounded-2xl border border-line bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-ink">{sec.title}</h2>
              <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-relaxed text-ink/75">
                {sec.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}

          <article className="rounded-2xl border border-line bg-mist/60 p-6">
            <h2 className="text-lg font-bold text-ink">{t.contactTitle}</h2>
            <p className="mt-2 text-sm text-ink/75">{t.privacyNote}</p>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold text-ink/55">{t.contactAddress}</dt>
                <dd className="mt-0.5 font-medium text-ink">{t.labAddressLocalized || lab.address}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-ink/55">{t.contactPhone}</dt>
                <dd className="mt-0.5 font-semibold text-brand">{lab.phone}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-ink/55">{t.contactEmail}</dt>
                <dd className="mt-0.5 break-all font-medium text-ink">{lab.email}</dd>
              </div>
            </dl>
          </article>
        </div>
      </section>
    </>
  );
}
