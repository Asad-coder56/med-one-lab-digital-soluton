import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Activity, HeartPulse, Thermometer, CheckCircle2, ShoppingCart } from 'lucide-react';
import { useTestCart } from '../usecontext/TestCartContext.jsx';
import { rs } from '../usecontext/api.js';

const PACKAGES = [
  {
    id: 'pkg-full-body',
    title: 'Full Body Executive Panel',
    badge: 'Most Popular',
    icon: ShieldCheck,
    accent: 'text-brand',
    bg: 'bg-brand/10',
    price: 4500,
    turnaround: 'Same Day',
    tests: [
      { id: 'pkg-cbc', name: 'Complete Blood Count (CBC)', price: 700, turnaround: 'Same Day' },
      { id: 'pkg-lft', name: 'Liver Function Tests (LFT)', price: 1100, turnaround: 'Same Day' },
      { id: 'pkg-rft', name: 'Renal Function Tests (RFT/KFT)', price: 1000, turnaround: 'Same Day' },
      { id: 'pkg-lipid', name: 'Lipid Profile', price: 1200, turnaround: 'Same Day' },
      { id: 'pkg-fbs', name: 'Fasting Blood Sugar + Urine R/E', price: 500, turnaround: 'Same Day' },
    ],
  },
  {
    id: 'pkg-diabetes',
    title: 'Diabetes Care Panel',
    badge: 'Fasting Recommended',
    icon: Activity,
    accent: 'text-emerald-600',
    bg: 'bg-emerald-50',
    price: 2600,
    turnaround: 'Same Day',
    tests: [
      { id: 'pkg-hba1c', name: 'HbA1c (3-Month Sugar Average)', price: 1400, turnaround: 'Same Day' },
      { id: 'pkg-fbs-2', name: 'Fasting Blood Glucose', price: 300, turnaround: '2 Hours' },
      { id: 'pkg-lipid-2', name: 'Lipid Profile (Cholesterol)', price: 900, turnaround: 'Same Day' },
    ],
  },
  {
    id: 'pkg-heart',
    title: 'Heart & Cholesterol Panel',
    badge: 'Cardiac Check',
    icon: HeartPulse,
    accent: 'text-rose-600',
    bg: 'bg-rose-50',
    price: 3200,
    turnaround: 'Same Day',
    tests: [
      { id: 'pkg-lipid-3', name: 'Complete Lipid Profile', price: 1200, turnaround: 'Same Day' },
      { id: 'pkg-crp', name: 'hs-CRP / Cardiac Risk Marker', price: 1100, turnaround: 'Same Day' },
      { id: 'pkg-ecg', name: 'ECG + Blood Pressure Check', price: 900, turnaround: 'Instant' },
    ],
  },
  {
    id: 'pkg-fever',
    title: 'Fever, Dengue & Typhoid Panel',
    badge: 'Fast Report',
    icon: Thermometer,
    accent: 'text-amber-600',
    bg: 'bg-amber-50',
    price: 2800,
    turnaround: '4–6 Hours',
    tests: [
      { id: 'pkg-cbc-4', name: 'CBC (Platelets & TLC)', price: 700, turnaround: '4 Hours' },
      { id: 'pkg-dengue', name: 'Dengue NS1 Antigen', price: 1100, turnaround: '4 Hours' },
      { id: 'pkg-mp', name: 'Malaria Parasite (MP) + Typhoid', price: 1000, turnaround: '6 Hours' },
    ],
  },
];

export default function HealthPackages() {
  const { addManyToCart } = useTestCart();
  const navigate = useNavigate();

  const handleBookPackage = (pkg) => {
    addManyToCart(pkg.tests);
    navigate('/home-health#booking-form');
  };

  return (
    <section className="bg-paper px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-dark">
              <span className="size-2 rounded-full bg-mint" aria-hidden="true" />
              Health Checkup Packages
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
              Curated Diagnostic Panels
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-ink/70 sm:text-base">
              Save time with bundled health panels. Click any package to pre-fill your home sampling or lab visit booking.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PACKAGES.map((pkg) => {
            const Icon = pkg.icon;
            return (
              <article
                key={pkg.id}
                className="flex flex-col justify-between rounded-2xl border border-line bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex size-11 items-center justify-center rounded-xl ${pkg.bg} ${pkg.accent}`}>
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-bold text-brand-dark">
                      {pkg.badge}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-lg font-bold text-ink">{pkg.title}</h3>
                  <p className="mt-1 font-display text-2xl font-extrabold text-brand-dark">
                    {rs(pkg.price, 'Call for rate')}
                  </p>
                  <p className="text-xs font-medium text-ink/55">Report: {pkg.turnaround}</p>

                  <ul className="mt-4 space-y-2 border-t border-line pt-4 text-xs text-ink/80">
                    {pkg.tests.map((item) => (
                      <li key={item.id} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                        <span>{item.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handleBookPackage(pkg)}
                  className="btn-cta mt-6 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-sm transition hover:opacity-95"
                >
                  <ShoppingCart className="size-3.5" aria-hidden="true" />
                  Book Package
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
