import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Cpu,
  Globe,
  HeartHandshake,
  MapPin,
  Microscope,
  Monitor,
  Phone,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { useI18n } from '../i18n/index.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';

const LAB_DEPARTMENTS = [
  'Chemical Pathology',
  'Hematology',
  'Biochemistry',
  'Serology',
  'Immunology',
  'Microbiology',
  'Histopathology',
  'Cytology',
  'Molecular Diagnostics (DNA Sequencing & PCR)',
  'Endocrinology',
  'Tumour Markers Studies',
  'Viral Markers Studies',
  'Infectious Diseases',
  'Autoimmune Diseases',
  'Dengue & Malaria Diagnosis',
];

const SPECIALIZED_TESTING = [
  'Hormone Assays',
  'Cancer / Tumour Markers',
  'Infectious Disease Screening',
  'Autoimmune Diseases',
  'Dengue & Malaria Screening',
  'DNA Sequencing & PCR',
];

export default function About() {
  const { t, isRTL } = useI18n();
  const { lab } = useSiteContent();

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-dark text-white">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-mint">
            Top-Rated Pathological Laboratory in Pakistan
          </p>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold leading-tight sm:text-5xl">
            MED-ONE LAB — About Us
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
            Your trusted partner in healthcare diagnostics and pathology services — delivering accurate, reliable, and timely diagnostic results to empower patients and healthcare providers.
          </p>
        </div>
      </section>

      {/* About Us + Our Commitment */}
      <section className="bg-paper px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-12">
          <article className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">About Us</p>
            <h2 className="mt-2 text-2xl font-bold text-ink">
              Trusted Healthcare Diagnostics &amp; Pathology Services
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink/80">
              Welcome to <strong>MED-ONE LAB</strong>, your trusted partner in healthcare diagnostics and pathology services. We are a leading pathology laboratory dedicated to delivering accurate, reliable, and timely diagnostic results to empower patients and healthcare providers in their quest for better health.
            </p>
            <p className="mt-3 text-base leading-relaxed text-ink/80">
              Your health and peace of mind are paramount to us. When you choose MED-ONE LAB, you are choosing a partner in healthcare dedicated to upholding the highest standard of diagnostic services.
            </p>
          </article>

          <article className="flex flex-col justify-center rounded-3xl bg-gradient-to-br from-brand to-brand-dark p-6 text-white shadow-lg sm:p-8 lg:col-span-5">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white/10">
              <Target className="size-6 text-gold" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-2xl font-bold">Our Commitment</h2>
            <p className="mt-3 text-base leading-relaxed text-white/85">
              At <strong>MED-ONE LAB</strong>, we uphold a strong commitment to excellence, integrity, and the well-being of our community. We understand the critical role diagnosis plays in healthcare decisions, and our mission is to provide comprehensive, state-of-the-art laboratory services that make a positive impact on people&apos;s lives.
            </p>
          </article>
        </div>

        {/* Our Services & Specialized Testing */}
        <div className="mx-auto mt-8 grid max-w-7xl gap-6 lg:grid-cols-12">
          <article className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8 lg:col-span-8">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-mist text-brand">
                <Microscope className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Our Services</p>
                <h2 className="text-xl font-bold text-ink">Comprehensive Diagnostic Departments</h2>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink/75">
              We offer a wide range of diagnostic and pathology services under strict quality protocols:
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {LAB_DEPARTMENTS.map((dept) => (
                <span
                  key={dept}
                  className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink"
                >
                  {dept}
                </span>
              ))}
            </div>
            <Link
              to="/tests"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
            >
              Browse Lab Tests
              <ArrowRight className={`size-4 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
            </Link>
          </article>

          <article className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8 lg:col-span-4">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-mist text-brand">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xl font-bold text-ink">Specialized Testing</h2>
            <ul className="mt-3 space-y-2 text-sm text-ink/80">
              {SPECIALIZED_TESTING.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-brand" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>

        {/* 4 Pillars: Team, Technology, Quality Assurance, Convenience & Community */}
        <div className="mx-auto mt-8 grid max-w-7xl gap-6 md:grid-cols-2">
          <article className="rounded-3xl border border-line bg-white p-6 shadow-sm">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-mist text-brand">
              <Users className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-ink">Our Team</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/75">
              Our laboratory staff consists of highly qualified and experienced professionals—including pathologists, medical technologists, and supporting staff—dedicated to delivering accuracy and precision while maintaining the highest standards of quality and safety to serve humanity.
            </p>
          </article>

          <article className="rounded-3xl border border-line bg-white p-6 shadow-sm">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-mist text-brand">
              <Cpu className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-ink">Technology &amp; Innovation</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/75">
              MED-ONE LAB is equipped with cutting-edge technology and automated systems to streamline the testing process and minimize errors. We continuously invest in modern laboratory equipment and information systems to stay at the forefront of diagnostic science.
            </p>
          </article>

          <article className="rounded-3xl border border-line bg-white p-6 shadow-sm">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-mist text-brand">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-ink">Quality Assurance</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/75">
              Quality is our top priority. We adhere to stringent quality control measures, follow industry standards, and participate in external quality assurance programs to ensure reliable results—so your health is always in safe hands.
            </p>
          </article>

          <article className="rounded-3xl border border-line bg-white p-6 shadow-sm">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-mist text-brand">
              <HeartHandshake className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-ink">Convenience &amp; Community Involvement</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/75">
              With multiple strategically located collection centers and a user-friendly online platform for appointment scheduling and report access, we make diagnostics seamless. We also actively engage in health education initiatives and community outreach programs.
            </p>
          </article>
        </div>

        {/* Contact Card */}
        <div className="mx-auto mt-8 max-w-7xl rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Discover a Healthier Future</p>
              <h2 className="mt-1 text-2xl font-bold text-ink">Contact MED-ONE LAB</h2>
              <p className="mt-2 flex items-center gap-2 text-sm text-ink/80">
                <MapPin className="size-4 shrink-0 text-brand" />
                <span>24-Kamran Block, Wahdat Road, Allama Iqbal Town, Lahore</span>
              </p>
              <p className="mt-1.5 flex items-center gap-2 text-sm text-ink/80">
                <Phone className="size-4 shrink-0 text-brand" />
                <span>Cell: {lab?.phone || '0321-4790619'} · E-mail: {lab?.email || 'medonelab23@gmail.com'}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/home-health"
                className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
              >
                <Award className="size-4" />
                Book Home Sampling
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-mist"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </div>

        {/* Med One Solutions (Separate IT & Software House Division) */}
        <div className="mx-auto mt-8 max-w-7xl rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2.5">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-mist text-brand">
                  <Monitor className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">IT &amp; Software House</p>
                  <h2 className="text-2xl font-bold text-ink">Med One Solutions</h2>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink/80">
                A full-service software house building websites, apps, brand design and digital growth for businesses around the world.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['Web Development', 'Graphic Designing', 'App Development'].map((svc) => (
                  <span
                    key={svc}
                    className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink"
                  >
                    {svc}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-xs font-semibold text-ink/70">
                <span className="font-bold text-brand">Process:</span> Discover → Plan → Design → Develop → Test → Launch &amp; Support
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink/75">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="size-3.5 text-brand" />
                  +92 321 4790619
                </span>
                <span>Email: tahiryaqoob073@gmail.com</span>
                <a
                  href="https://medone234.vercel.app/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                >
                  <Globe className="size-3.5" />
                  medone234.vercel.app
                </a>
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                to="/digital-services"
                className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
              >
                Explore Digital Services
                <ArrowRight className={`size-4 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
              </Link>
              <a
                href="https://wa.me/923214790619"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-mist"
              >
                WhatsApp Team
              </a>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mx-auto mt-8 max-w-7xl">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-amber-900">{t.disclaimer}</p>
          </div>
        </div>
      </section>
    </>
  );
}
