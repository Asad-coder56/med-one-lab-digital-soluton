import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import TestRow from '../components/TestRow.jsx';
import { api } from '../usecontext/api.js';
import { waLink } from '../config.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';
import { useI18n } from '../i18n/index.js';
import { useAnalytics } from '../hooks/useAnalytics.js';

const PAGE_SIZE = 12;
const EMPTY_DATA = { items: [], total: 0, pages: 0 };

export default function Tests() {
  const { lab } = useSiteContent();
  const { t, isRTL } = useI18n();
  const { trackCall, trackWhatsApp } = useAnalytics();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const category = params.get('category') || '';
  const [input, setInput] = useState(search);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [data, setData] = useState(EMPTY_DATA);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    setInput(search);
  }, [search]);

  useEffect(() => {
    const value = input.trim();
    if (value === search) return undefined;

    const timeout = setTimeout(() => {
      setParams((current) => {
        const next = new URLSearchParams(current);
        if (value) next.set('search', value);
        else next.delete('search');
        return next;
      }, { replace: true });
    }, 350);

    return () => clearTimeout(timeout);
  }, [input, search, setParams]);

  useEffect(() => {
    setPage(1);
  }, [search, category]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setCategoriesLoading(true);
    setCategoriesError('');

    api('/categories', { signal: controller.signal })
      .then((items) => {
        if (active) setCategories(items);
      })
      .catch((requestError) => {
        if (active && requestError.name !== 'AbortError') {
          setCategoriesError(requestError.message);
        }
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryKey]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const query = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (search) query.set('search', search);
    if (category) query.set('category', category);

    setLoading(true);
    setError('');
    if (page === 1) setData(EMPTY_DATA);

    api(`/tests?${query.toString()}`, { signal: controller.signal })
      .then((result) => {
        if (!active) return;
        setData((current) => page === 1
          ? result
          : { ...result, items: [...current.items, ...result.items] });
      })
      .catch((requestError) => {
        if (active && requestError.name !== 'AbortError') {
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [search, category, page, retryKey]);

  const selectCategory = (id) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set('category', String(id));
      else next.delete('category');
      return next;
    }, { replace: true });
  };

  const clearFilters = () => {
    setInput('');
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('search');
      next.delete('category');
      return next;
    }, { replace: true });
  };

  const retry = () => {
    setPage(1);
    setRetryKey((current) => current + 1);
  };

  const hasFilters = Boolean(search || category);

  return (
    <div className="min-h-screen bg-paper">
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-dark text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-mint/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-white/90">
                <span className="h-2 w-2 rounded-full bg-mint" />
                {t.testListTitle}
              </p>
              <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
                {t.testListTitle}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-white/80 sm:text-lg">
                {t.testListSubtitle}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <a
                href={`tel:+${lab.whatsapp}`}
                onClick={() => trackCall('tests_hero')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/35 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-white/10"
              >
                {t.callOurLab}
              </a>
              <a
                href={waLink(`Hello ${lab.name}, I need help choosing a test.`, lab.whatsapp)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackWhatsApp('tests_hero')}
                className="btn-cta inline-flex min-h-[44px] items-center justify-center rounded-full px-5 py-3 text-sm font-bold transition hover:opacity-95"
              >
                {t.whatsappUs}
              </a>
            </div>
          </div>

          <div className="mt-8 max-w-4xl">
            <label htmlFor="test-search" className="mb-2 block text-sm font-semibold text-white/90">
              {t.testSearchPlaceholder}
            </label>
            <div className="relative">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={`pointer-events-none absolute top-1/2 h-5 w-5 -translate-y-1/2 text-ink/50 ${isRTL ? 'right-4' : 'left-4'}`}>
                <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
                <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input
                id="test-search"
                type="search"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={t.testSearchPlaceholder}
                className={`w-full rounded-2xl border border-line bg-white py-4 text-base text-ink shadow-xl shadow-brand-dark/15 placeholder:text-ink/45 focus:border-mint focus:outline-none focus:ring-4 focus:ring-mint/25 ${isRTL ? 'pr-12 pl-24' : 'pl-12 pr-24'}`}
              />
              {input && (
                <button
                  type="button"
                  onClick={() => setInput('')}
                  className={`absolute top-1/2 -translate-y-1/2 rounded-lg px-3 py-2 text-sm font-bold text-brand hover:bg-mist ${isRTL ? 'left-3' : 'right-3'}`}
                >
                  {t.clear}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">{t.testCatalogue}</p>
            <h2 className="mt-2 text-3xl font-bold text-brand-dark sm:text-4xl">{t.browseLabTests}</h2>
          </div>
          <p className="text-sm font-semibold text-ink/65" aria-live="polite">
            {loading
              ? t.loading
              : error ? '' : `${data.total} ${t.testsFound}`}
          </p>
        </div>

        <section aria-label={t.filterByCategory} className="mt-6 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-bold text-brand-dark">{t.filterByCategory}</p>
            {categoriesLoading && <p className="text-xs text-ink/55">{t.loading}</p>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={!category}
              onClick={() => selectCategory('')}
              className={`min-h-[40px] rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                !category ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:border-brand hover:text-brand'
              }`}
            >
              {t.allTests}
            </button>
            {categories.map((item) => {
              const selected = category === String(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectCategory(item.id)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                    selected ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:border-brand hover:text-brand'
                  }`}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
          {categoriesError && (
            <p role="status" className="mt-3 text-sm text-red-700">
              Categories could not be loaded: {categoriesError}
            </p>
          )}
        </section>

        {error && (
          <section role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-xl font-bold text-brand-dark">{t.testErrorTitle}</h3>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/70">
                  {t.testErrorDesc}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={retry}
                  className="min-h-[44px] rounded-full bg-brand px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
                >
                  {t.tryAgain}
                </button>
                <a
                  href={waLink(`Hello ${lab.name}, I need information about your tests.`, lab.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] rounded-full border border-brand/20 bg-white px-5 py-3 text-sm font-bold text-brand transition-colors hover:bg-mist"
                >
                  {t.whatsappUs}
                </a>
              </div>
            </div>
          </section>
        )}

        {loading && data.items.length === 0 && (
          <div role="status" aria-label="Loading tests" className="mt-6 grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <div className="h-3 w-24 rounded bg-mist" />
                <div className="mt-4 h-5 w-2/3 rounded bg-mist" />
                <div className="mt-3 h-3 w-5/6 rounded bg-mist" />
              </div>
            ))}
          </div>
        )}

        {data.items.length > 0 && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {data.items.map((test) => <TestRow key={test.id} t={test} />)}
          </div>
        )}

        {!loading && !error && data.items.length === 0 && (
          <section className="mt-6 rounded-2xl border border-line bg-white px-5 py-10 text-center shadow-sm sm:py-14">
            <div aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-mist text-brand">
              <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
                <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
                <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="mt-4 text-xl font-bold text-brand-dark">
              {t.testNoResults}
            </h3>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[44px] rounded-full bg-brand px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
                >
                  {t.resetFilters}
                </button>
              )}
              <a
                href={`tel:+${lab.whatsapp}`}
                onClick={() => trackCall('tests_empty')}
                className="min-h-[44px] rounded-full border border-line px-5 py-3 text-sm font-bold text-brand transition-colors hover:bg-mist"
              >
                {t.callNow} · {lab.phone}
              </a>
            </div>
          </section>
        )}

        {!error && data.items.length > 0 && page < data.pages && (
          <div className="mt-8 text-center">
            <button
              type="button"
              disabled={loading}
              onClick={() => setPage((current) => current + 1)}
              className="min-h-[44px] rounded-full border border-brand px-6 py-3 text-sm font-bold text-brand transition-colors hover:bg-brand hover:text-white disabled:cursor-wait disabled:opacity-60"
            >
              {loading ? t.loading : t.loadMore}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
