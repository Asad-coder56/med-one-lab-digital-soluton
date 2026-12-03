import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_META = {
  '/': {
    title: 'MED-ONE LAB | Top Pathological Laboratory & Diagnostics Lahore',
    description: 'Accurate, reliable, and timely pathology & diagnostic services in Lahore with Home Sample Collection and Online Patient Portal.',
  },
  '/tests': {
    title: 'Lab Test Catalog & Prices | MED-ONE LAB',
    description: 'Browse CBC, LFT, RFT, Lipid Profile, HbA1c, Thyroid, and specialized diagnostic tests with transparent prices.',
  },
  '/lab-services': {
    title: 'Diagnostic Departments & Health Packages | MED-ONE LAB',
    description: 'Explore 15+ pathology departments, curated health checkup packages, and specialist doctors at MED-ONE LAB.',
  },
  '/doctors': {
    title: 'Specialist Doctors & Timings | MED-ONE LAB',
    description: 'Consult experienced pathologists and specialist doctors at MED-ONE LAB Lahore.',
  },
  '/home-health': {
    title: 'Home Sample Collection & Live Tracker | MED-ONE LAB',
    description: 'Book doorstep blood sample collection in Lahore and track your sample & report status live.',
  },
  '/digital-services': {
    title: 'Med One Solutions | Web Dev, App Dev & Graphic Design',
    description: 'A full-service software house building websites, mobile apps, and brand design for businesses worldwide.',
  },
  '/about': {
    title: 'About MED-ONE LAB & Med One Solutions',
    description: 'Learn about MED-ONE LAB (24-Kamran Block, Wahdat Road, Lahore) and our IT division Med One Solutions.',
  },
  '/branches': {
    title: 'Collection Centers & Branches | MED-ONE LAB',
    description: 'Find MED-ONE LAB branches and collection centers in Lahore.',
  },
  '/contact': {
    title: 'Contact Us | MED-ONE LAB',
    description: 'Call +92 321 4790619 or visit 24-Kamran Block, Wahdat Road, Allama Iqbal Town, Lahore.',
  },
};

function upsertMeta(attr, key, content) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

const GA_ID = import.meta.env.VITE_GA_ID || '';

export default function SEOMeta({ title, description }) {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!GA_ID || document.querySelector(`script[data-ga-id="${GA_ID}"]`)) return;
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
    script.dataset.gaId = GA_ID;
    document.head.appendChild(script);
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { send_page_view: false });
  }, []);

  useEffect(() => {
    const fallback = ROUTE_META[pathname] || ROUTE_META['/'];
    const finalTitle = title || fallback.title;
    const finalDesc = description || fallback.description;

    document.title = finalTitle;
    upsertMeta('name', 'description', finalDesc);
    upsertMeta('property', 'og:title', finalTitle);
    upsertMeta('property', 'og:description', finalDesc);
    upsertMeta('name', 'twitter:title', finalTitle);
    upsertMeta('name', 'twitter:description', finalDesc);

    if (typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', {
        page_path: pathname,
        page_title: finalTitle,
      });
    }
  }, [pathname, title, description]);

  return null;
}
