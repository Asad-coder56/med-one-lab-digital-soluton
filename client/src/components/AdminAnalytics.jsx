import { Activity, Calendar, Phone, MessageCircle, FileCheck2, TrendingUp } from 'lucide-react';

export default function AdminAnalytics({ analytics, onRefresh }) {
  if (!analytics) {
    return <p className="rounded-2xl border border-line bg-white p-6 text-sm text-ink/60">Loading analytics data...</p>;
  }

  const callClicks = analytics.total_call_clicks ?? analytics.summary?.call_click ?? 0;
  const waClicks = analytics.total_whatsapp_clicks ?? analytics.summary?.whatsapp_click ?? 0;
  const formSubmits = analytics.total_form_submissions ?? analytics.summary?.form_submit ?? 0;
  const totalRequests = analytics.total_requests ?? 0;
  const todayRequests = analytics.today_requests ?? 0;

  const daily = (analytics.requests_by_day || []).slice(-14);
  const maxDayCount = Math.max(...daily.map((d) => Number(d.count || 0)), 1);
  const byType = analytics.by_type || [];
  const totalByType = byType.reduce((acc, item) => acc + Number(item.count || 0), 0);
  const topSubjects = analytics.top_subjects || [];
  const recentEvents = analytics.recent_events || [];

  const kpis = [
    { label: 'Total Requests', value: totalRequests, icon: Activity, cls: 'bg-brand text-white' },
    { label: "Today's Requests", value: todayRequests, icon: Calendar, cls: 'bg-brand-dark text-white' },
    { label: 'Call Clicks', value: callClicks, icon: Phone, cls: 'bg-sky-600 text-white' },
    { label: 'WhatsApp Clicks', value: waClicks, icon: MessageCircle, cls: 'bg-emerald-600 text-white' },
    { label: 'Form Submits', value: formSubmits, icon: FileCheck2, cls: 'bg-amber-600 text-white' },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-xl font-bold text-brand-dark">Analytics &amp; Conversion Insights</h2>
          <p className="mt-1 text-sm text-ink/60">Requests, bookings, and visitor interaction metrics.</p>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="w-fit rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-ink/70 hover:bg-mist"
          >
            Refresh
          </button>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {kpis.map(({ label, value, icon: Icon, cls }) => (
          <div key={label} className={`flex flex-col justify-between gap-2 rounded-2xl p-5 shadow-sm ${cls}`}>
            <Icon className="size-5 opacity-80" aria-hidden="true" />
            <div>
              <p className="font-display text-3xl font-bold">{value}</p>
              <p className="mt-0.5 text-xs font-semibold opacity-85">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 14-Day Requests Bar Chart */}
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-brand-dark">
              <TrendingUp className="size-4 text-brand" aria-hidden="true" />
              Service Requests (Last 14 Days)
            </h3>
            <p className="text-xs text-ink/55">Daily home sampling, doctor appointments, and digital inquiries</p>
          </div>
        </div>
        {daily.length === 0 ? (
          <p className="rounded-xl bg-paper p-4 text-sm text-ink/55">No requests recorded in the last 14 days yet.</p>
        ) : (
          <div className="flex h-40 items-end gap-2 pt-6">
            {daily.map((row) => {
              const count = Number(row.count || 0);
              const pct = Math.max(8, Math.round((count / maxDayCount) * 100));
              return (
                <div key={row.day} className="group relative flex flex-1 flex-col items-center">
                  <span className="pointer-events-none absolute -top-6 rounded bg-brand-dark px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100">
                    {count}
                  </span>
                  <div
                    className="w-full rounded-t-lg bg-brand transition-all duration-300 group-hover:bg-mint"
                    style={{ height: `${pct}%`, minHeight: '6px' }}
                    title={`${row.day}: ${count}`}
                  />
                  <span className="mt-1.5 text-[10px] font-semibold text-ink/50">{String(row.day).slice(5)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Breakdown & Top Services */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <h3 className="font-display text-base font-bold text-brand-dark">Requests by Category</h3>
          <div className="mt-4 space-y-3">
            {byType.length === 0 ? (
              <p className="text-sm text-ink/55">No service requests yet.</p>
            ) : (
              byType.map((item) => {
                const count = Number(item.count || 0);
                const pct = totalByType ? Math.round((count / totalByType) * 100) : 0;
                return (
                  <div key={item.request_type} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="capitalize text-ink">{String(item.request_type || '').replace(/_/g, ' ')}</span>
                      <span className="text-brand">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-mist">
                      <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <h3 className="font-display text-base font-bold text-brand-dark">Most Requested Subjects / Appointments</h3>
          <div className="mt-4 space-y-2.5">
            {topSubjects.length === 0 ? (
              <p className="text-sm text-ink/55">No subject data recorded yet.</p>
            ) : (
              topSubjects.map((item, idx) => (
                <div key={item.subject} className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3.5 py-2.5 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-mist text-xs font-bold text-brand">
                      {idx + 1}
                    </span>
                    <span className="truncate font-semibold text-ink">{item.subject}</span>
                  </div>
                  <span className="shrink-0 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand">
                    {item.count}x
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Website Interaction Events */}
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h3 className="font-display text-base font-bold text-brand-dark">Recent Visitor Interactions</h3>
        {recentEvents.length === 0 ? (
          <p className="mt-3 text-sm text-ink/55">No recent interaction events logged yet.</p>
        ) : (
          <div className="mt-3 divide-y divide-line">
            {recentEvents.map((ev, index) => (
              <div key={index} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-bold capitalize text-brand">
                    {String(ev.event_type || '').replace(/_/g, ' ')}
                  </span>
                  {ev.label && <span className="font-medium text-ink">{ev.label}</span>}
                  {ev.page && <span className="text-xs text-ink/50">{ev.page}</span>}
                </div>
                <span className="text-xs text-ink/45">
                  {ev.created_at ? new Date(ev.created_at).toLocaleString() : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
