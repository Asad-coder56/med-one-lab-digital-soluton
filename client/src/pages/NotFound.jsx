import { Link } from 'react-router-dom';
import { Home, FlaskConical, Phone } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="rounded-full bg-mist px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-brand-dark">
        Error 404
      </p>
      <h1 className="mt-4 font-display text-4xl font-extrabold text-ink sm:text-5xl">
        Page Not Found
      </h1>
      <p className="mt-3 text-base text-ink/65">
        The page you are looking for might have been moved or doesn’t exist. Explore our lab tests, home sampling, or contact us directly.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="btn-cta inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-sm transition hover:opacity-95"
        >
          <Home className="size-4" />
          Back to Home
        </Link>
        <Link
          to="/tests"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-white px-6 py-2.5 text-sm font-bold text-brand-dark transition hover:bg-mist"
        >
          <FlaskConical className="size-4" />
          Browse Tests
        </Link>
        <Link
          to="/contact"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-white px-6 py-2.5 text-sm font-bold text-ink transition hover:bg-mist"
        >
          <Phone className="size-4" />
          Contact Us
        </Link>
      </div>
    </div>
  );
}
