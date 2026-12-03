import { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Phone, Globe, Moon, Sun, Menu, X, MapPin, Clock, Lock, ShoppingCart } from 'lucide-react';
import { waLink } from '../config.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';
import { useTestCart } from '../usecontext/TestCartContext.jsx';
import { useI18n } from '../i18n/index.js';
import { useAnalytics } from '../hooks/useAnalytics.js';
import Logo from './Logo.jsx';
import WhatsAppFloat from './WhatsAppFloat.jsx';
import ChatWidget from './ChatWidget.jsx';
import MobileBottomBar from './MobileBottomBar.jsx';
import SEOMeta from './SEOMeta.jsx';
import OfflineBanner from './OfflineBanner.jsx';

const THEMES = [
  { id: 'corporate-blue', label: 'Corporate Blue', swatch: '#0A2463' },
  { id: 'dark-teal', label: 'Dark Teal', swatch: '#0F524C' },
  { id: 'editorial-cream', label: 'Editorial Cream', swatch: '#D97706' },
  { id: 'bold-indigo', label: 'Bold Indigo', swatch: '#4F46E5' },
];

export default function Layout({ children }) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('medone_palette') || 'corporate-blue';
    } catch {
      return 'corporate-blue';
    }
  });
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('medone_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const { pathname } = useLocation();
  const { lab } = useSiteContent();
  const { count } = useTestCart();
  const { t, toggleLang } = useI18n();
  const { trackCall } = useAnalytics();

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    try { localStorage.setItem('medone_palette', theme); } catch {}
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
      try { localStorage.setItem('medone_theme', 'dark'); } catch {}
    } else {
      root.classList.remove('dark');
      try { localStorage.setItem('medone_theme', 'light'); } catch {}
    }
  }, [dark]);

  const links = [
    ['/', t.navHome],
    ['/lab-services', t.navLabServices],
    ['/tests', t.navTestList],
    ['/doctors', t.navDoctors],
    ['/home-health', t.navHomeHealth],
    ['/digital-services', t.navDigital],
    ['/about', t.navAbout],
    ['/contact', t.navContact],
  ];

  const navClass = (mobile = false) => ({ isActive }) =>
    `whitespace-nowrap rounded-lg text-[13px] font-semibold transition-all ${
      mobile ? 'block w-full px-4 py-3 text-sm' : 'px-3 py-2'
    } ${
      isActive
        ? 'bg-mist text-brand dark:text-white'
        : 'text-ink/75 hover:bg-mist/70 hover:text-brand dark:hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:left-4 focus:top-4 focus:z-[9999] focus:rounded-xl focus:bg-brand focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-xl"
      >
        Skip to main content
      </a>
      <SEOMeta />
      <OfflineBanner />
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 shadow-sm backdrop-blur-md">
        {/* Top Utility Bar */}
        <div className="bg-brand-dark text-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 text-[11px] sm:text-xs">
            <div className="flex min-w-0 items-center gap-4">
              <span className="hidden items-center gap-1.5 truncate text-white/85 md:inline-flex">
                <MapPin className="size-3.5 shrink-0 text-mint" aria-hidden="true" />
                {t.labAddressLocalized || lab.address}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-white/90">
                <Clock className="size-3.5 shrink-0 text-mint" aria-hidden="true" />
                {lab.hours}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-1" role="group" aria-label="Color theme">
                {THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    aria-pressed={theme === item.id}
                    className={`size-3.5 rounded-full transition-transform ${
                      theme === item.id ? 'scale-125 ring-2 ring-white' : 'opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: item.swatch }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => setDark((d) => !d)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-white/85 transition hover:bg-white/10 hover:text-white"
                aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                <span className="hidden sm:inline">{dark ? t.lightMode : t.darkMode}</span>
              </button>

              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 font-bold text-white transition hover:bg-white/20"
                aria-label="Switch language"
              >
                <Globe className="size-3.5 text-mint" aria-hidden="true" />
                {t.langToggle}
              </button>

              <Link
                to="/portal"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-white/85 transition hover:bg-white/10 hover:text-white"
              >
                <Lock className="size-3" aria-hidden="true" />
                Portal
              </Link>

              <Link
                to="/admin"
                className="hidden items-center gap-1 rounded-md px-2 py-1 text-white/75 transition hover:bg-white/10 hover:text-white sm:inline-flex"
              >
                <Lock className="size-3" aria-hidden="true" />
                {t.adminLogin}
              </Link>
            </div>
          </div>
        </div>

        {/* Main Navigation Row */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5">
          <Link to="/" className="shrink-0" aria-label={lab.name}>
            <Logo />
          </Link>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'} className={navClass()}>
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {count > 0 && (
              <Link
                to="/home-health"
                className="relative inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-brand/25 bg-mist px-3 py-1.5 text-xs font-bold text-brand-dark shadow-sm transition hover:bg-brand hover:text-white"
                title="View Selected Tests & Book Home Sampling"
              >
                <ShoppingCart className="size-3.5" aria-hidden="true" />
                <span>{count}</span>
              </Link>
            )}
            <a
              href={`tel:+${lab.whatsapp}`}
              onClick={() => trackCall('header')}
              className="btn-cta hidden min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-xs font-bold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:inline-flex"
            >
              <Phone className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{t.callNow}: {lab.phone}</span>
            </a>

            <button
              type="button"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-line text-brand-dark transition-colors hover:bg-mist lg:hidden"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              aria-label={open ? 'Close menu' : 'Open menu'}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {open && (
          <nav id="mobile-navigation" className="border-t border-line bg-white px-4 py-3 shadow-xl lg:hidden" aria-label="Mobile">
            <div className="mx-auto flex max-w-7xl flex-col gap-1">
              {links.map(([to, label]) => (
                <NavLink key={to} to={to} end={to === '/'} className={navClass(true)}>
                  {label}
                </NavLink>
              ))}
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
                <Link
                  to="/admin"
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-bold text-ink/80 hover:bg-mist"
                >
                  <Lock className="size-3.5" />
                  {t.adminLogin}
                </Link>
                <a
                  href={`tel:+${lab.whatsapp}`}
                  onClick={() => trackCall('mobile_menu')}
                  className="btn-cta flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
                >
                  <Phone className="size-3.5" />
                  {t.callNow}
                </a>
              </div>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children || <Outlet />}
      </main>

      <footer className="border-t border-white/10 bg-brand-dark text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Logo dark />
            <p className="text-sm leading-relaxed text-white/75">{t.labTaglineLocalized || lab.tagline}</p>
            <p className="text-xs leading-relaxed text-white/60">{t.labAddressLocalized || lab.address}</p>
            <div className="flex items-center gap-2 pt-1">
              <a
                href={`tel:+${lab.whatsapp}`}
                onClick={() => trackCall('footer')}
                className="btn-cta inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
              >
                <Phone className="size-3.5" />
                {lab.phone}
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-mint">{t.footerQuickLinks}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li><Link to="/" className="hover:text-white">{t.navHome}</Link></li>
              <li><Link to="/lab-services" className="hover:text-white">{t.navLabServices}</Link></li>
              <li><Link to="/tests" className="hover:text-white">{t.navTestList}</Link></li>
              <li><Link to="/doctors" className="hover:text-white">{t.navDoctors}</Link></li>
              <li><Link to="/home-health" className="hover:text-white">{t.navHomeHealth}</Link></li>
              <li><Link to="/digital-services" className="hover:text-white">{t.navDigital}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-mint">{t.footerServices}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li><Link to="/about" className="hover:text-white">{t.navAbout}</Link></li>
              <li><Link to="/contact" className="hover:text-white">{t.navContact}</Link></li>
              <li><Link to="/privacy" className="hover:text-white">{t.privacyPolicy}</Link></li>
              <li><Link to="/admin" className="hover:text-white">{t.adminLogin}</Link></li>
              <li><Link to="/portal" className="hover:text-white">Portal Login</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-mint">{t.footerContact}</h3>
            <dl className="mt-4 space-y-2.5 text-sm text-white/80">
              <div>
                <dt className="text-xs text-white/50">{t.contactPhone}</dt>
                <dd className="font-semibold text-white">{lab.phone}</dd>
              </div>
              <div>
                <dt className="text-xs text-white/50">{t.contactEmail}</dt>
                <dd className="break-all">{lab.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-white/50">{t.contactHours}</dt>
                <dd>{lab.hours}</dd>
              </div>
            </dl>
            <div className="mt-4 flex gap-2">
              <a
                href={waLink('Hello Med One, I have a question.', lab.whatsapp)}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
              >
                WhatsApp
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
              >
                Facebook
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
              >
                Instagram
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 bg-black/25 px-4 py-4">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 text-center text-xs text-white/65 sm:flex-row sm:items-center sm:justify-between sm:text-start">
            <p>{t.copyright}</p>
            <p className="max-w-xl text-white/55">{t.disclaimer}</p>
          </div>
        </div>
      </footer>

      <ChatWidget />
      <WhatsAppFloat />
      <MobileBottomBar />
    </div>
  );
}
