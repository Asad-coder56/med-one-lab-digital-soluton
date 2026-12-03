import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

const STYLES = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  error: 'border-red-200 bg-red-50 text-red-900',
  info: 'border-brand/25 bg-white text-brand-dark',
};

let addToastHandler = null;

export function toast(message, type = 'info', duration = 4200) {
  if (!message) return;
  addToastHandler?.({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    message,
    type,
    duration,
  });
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    addToastHandler = (entry) => {
      setToasts((prev) => [...prev.slice(-4), entry]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== entry.id));
      }, entry.duration);
    };
    return () => {
      addToastHandler = null;
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-24 right-4 z-[9998] flex flex-col gap-2 sm:bottom-6"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((item) => {
        const Icon = ICONS[item.type] || Info;
        return (
          <div
            key={item.id}
            role="status"
            className={`animate-slide-up pointer-events-auto flex max-w-xs items-start gap-2.5 rounded-2xl border px-4 py-3 shadow-xl sm:max-w-sm ${STYLES[item.type] || STYLES.info}`}
          >
            <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p className="flex-1 text-sm font-semibold leading-snug">{item.message}</p>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== item.id))}
              aria-label="Dismiss notification"
              className="shrink-0 rounded p-0.5 opacity-60 transition hover:opacity-100"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
