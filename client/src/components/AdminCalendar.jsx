import { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Phone } from 'lucide-react';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function AdminCalendar({ requests = [], onRefresh }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState(today.getDate());

  const byDate = useMemo(() => {
    const map = {};
    for (const req of requests) {
      const dateStr = req.created_at ? String(req.created_at).slice(0, 10) : '';
      if (!dateStr) continue;
      if (!map[dateStr]) map[dateStr] = [];
      map[dateStr].push(req);
    }
    return map;
  }, [requests]);

  const totalDays = new Date(year, month + 1, 0).getDate();
  const offset = new Date(year, month, 1).getDay();

  const prevMonth = () => {
    setSelectedDay(null);
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    setSelectedDay(null);
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const selectedKey = selectedDay
    ? `${year}-${String(month + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`
    : null;
  const selectedItems = selectedKey ? (byDate[selectedKey] || []) : [];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Previous month"
            className="rounded-xl border border-line p-2 text-ink/70 hover:bg-mist"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2 px-2 font-display text-base font-bold text-brand-dark sm:text-lg">
            <Calendar className="size-5 text-brand" aria-hidden="true" />
            <span>{MONTHS[month]} {year}</span>
          </div>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Next month"
            className="rounded-xl border border-line p-2 text-ink/70 hover:bg-mist"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-xl border border-line px-3.5 py-2 text-xs font-bold text-ink/70 hover:bg-mist"
          >
            Refresh
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        <div className="grid grid-cols-7 border-b border-line bg-paper">
          {WEEKDAYS.map((day) => (
            <div key={day} className="p-2.5 text-center text-xs font-bold uppercase tracking-wider text-ink/55">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: offset }).map((_, idx) => (
            <div key={`empty-${idx}`} className="min-h-[68px] border-b border-r border-line/50 bg-paper/40" />
          ))}
          {Array.from({ length: totalDays }).map((_, idx) => {
            const day = idx + 1;
            const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const items = byDate[key] || [];
            const isToday = year === today.getFullYear() && month === today.getMonth() && day === today.getDate();
            const isSelected = selectedDay === day;

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(isSelected ? null : day)}
                className={`flex min-h-[68px] flex-col items-start justify-between border-b border-r border-line/50 p-2 text-left transition-colors ${
                  isSelected ? 'bg-brand/10 ring-1 ring-inset ring-brand' : 'hover:bg-mist/50'
                }`}
              >
                <span
                  className={`flex size-6 items-center justify-center rounded-full text-xs font-bold ${
                    isToday ? 'bg-brand text-white' : isSelected ? 'bg-brand/20 text-brand' : 'text-ink/75'
                  }`}
                >
                  {day}
                </span>
                {items.length > 0 && (
                  <span className="mt-1 inline-block max-w-full truncate rounded-md bg-brand px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {items.length} req{items.length > 1 ? 's' : ''}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {selectedDay && (
        <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <h3 className="font-display text-base font-bold text-brand-dark">
            {MONTHS[month]} {selectedDay}, {year} · {selectedItems.length} request{selectedItems.length === 1 ? '' : 's'}
          </h3>
          {selectedItems.length === 0 ? (
            <p className="mt-2 text-sm text-ink/55">No requests or appointments logged on this date.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {selectedItems.map((req) => (
                <div key={req.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-paper p-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-mist px-2.5 py-0.5 text-[10px] font-bold uppercase text-brand">
                        {String(req.request_type || '').replace(/_/g, ' ')}
                      </span>
                      <span className="rounded-full border border-line bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase text-ink/70">
                        {String(req.status || 'new').replace(/_/g, ' ')}
                      </span>
                      <span className="text-sm font-bold text-ink">{req.name}</span>
                    </div>
                    <p className="mt-1 truncate text-xs text-ink/65">{req.subject || req.details}</p>
                  </div>
                  {req.phone && (
                    <a href={`tel:${req.phone}`} className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
                      <Phone className="size-3.5" aria-hidden="true" />
                      {req.phone}
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
