import { useEffect, useState } from 'react';
import { api } from '../usecontext/api.js';

const inputClass = 'mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';
const actionClass = 'inline-flex min-h-12 items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50';
const timezone = 'Asia/Karachi';

function formatTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-PK', {
    timeZone: timezone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(value));
}

function formatDate(value) {
  if (!value) return 'Today';
  return new Intl.DateTimeFormat('en-PK', {
    timeZone: timezone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00Z`));
}

function formatDuration(seconds = 0) {
  const minutes = Math.floor(Number(seconds) / 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function getNetDuration(attendance) {
  if (!attendance?.check_in_at) return '—';
  const end = attendance.check_out_at ? new Date(attendance.check_out_at).getTime() : Date.now();
  const shiftSeconds = Math.max(
    0,
    Math.floor((end - new Date(attendance.check_in_at).getTime()) / 1000)
      - Number(attendance.total_break_seconds || 0),
  );
  return formatDuration(shiftSeconds);
}

function getCurrentStatus(attendance) {
  if (!attendance?.check_in_at) return 'Not checked in';
  if (attendance.check_out_at) return 'Shift complete';
  if (attendance.active_break_started_at) return `On ${attendance.active_break_type || ''} break`.trim();
  return 'On shift';
}

function getEventLabel(event) {
  const labels = {
    check_in: 'Checked in',
    break_start: 'Break started',
    break_end: 'Break ended',
    check_out: 'Checked out',
  };
  return labels[event.event_type] || event.event_type;
}

export default function EmployeeClock({ embedded = false }) {
  const [accessChecked, setAccessChecked] = useState(false);
  const [accessError, setAccessError] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [pin, setPin] = useState('');
  const [credentials, setCredentials] = useState(null);
  const [clockState, setClockState] = useState(null);
  const [breakType, setBreakType] = useState('lunch');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    api('/employee/clock/access')
      .then(() => {
        if (active) setAccessChecked(true);
      })
      .catch((requestError) => {
        if (active) {
          setAccessError(requestError.message);
          setAccessChecked(true);
        }
      });
    return () => { active = false; };
  }, []);

  const verifyEmployee = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const enteredCredentials = { employee_id: employeeCode, pin };
    try {
      const state = await api('/employee/clock/status', {
        method: 'POST',
        body: JSON.stringify(enteredCredentials),
      });
      setCredentials(enteredCredentials);
      setClockState(state);
      setPin('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const punch = async (action, selectedBreakType = '') => {
    if (!credentials) return;
    if (action === 'check_out' && !window.confirm('Are you sure you want to check out for today?')) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const state = await api('/employee/clock/punch', {
        method: 'POST',
        body: JSON.stringify({ ...credentials, action, break_type: selectedBreakType }),
      });
      setClockState(state);
      const messages = {
        check_in: 'Check-in recorded successfully.',
        break_start: 'Your break has started.',
        break_end: 'Your break has ended.',
        check_out: 'Check-out recorded successfully.',
      };
      setNotice(messages[action]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const switchEmployee = () => {
    setCredentials(null);
    setClockState(null);
    setEmployeeCode('');
    setPin('');
    setError('');
    setNotice('');
  };

  const attendance = clockState?.attendance;
  const onBreak = Boolean(attendance?.active_break_started_at);
  const checkedIn = Boolean(attendance?.check_in_at);
  const checkedOut = Boolean(attendance?.check_out_at);
  const statusClass = checkedOut
    ? 'bg-emerald-50 text-emerald-700'
    : onBreak
      ? 'bg-sky-50 text-sky-700'
      : checkedIn
        ? 'bg-mint/10 text-brand'
        : 'bg-amber-50 text-amber-800';

  return (
    <main className={embedded ? '' : 'min-h-screen bg-paper px-4 py-5 sm:px-6 sm:py-8'}>
      <div className={embedded ? 'w-full' : 'mx-auto max-w-6xl'}>
        {!embedded && (
          <header className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-line/80 bg-white px-4 py-3 shadow-sm sm:px-5">
            <a href="/" aria-label="Med One Lab homepage" className="flex items-center gap-3">
              <span className="flex items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
                  <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M9 3H5v14h14v-4M15 3l3 3-8 8H7v-3l8-8Z"/><circle cx="17" cy="5" r="2.5" fill="currentColor" stroke="none"/></svg>
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="font-display text-sm font-extrabold text-brand-dark">Med One Lab</span>
                  <span className="text-[9.5px] font-bold uppercase tracking-widest text-ink/45">Diagnostics</span>
                </span>
              </span>
              <span className="hidden h-8 w-px bg-line sm:block" />
              <span className="hidden text-xs font-bold uppercase tracking-[0.12em] text-ink/50 sm:block">Staff portal</span>
            </a>
            <div className="flex items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink/65">
              <span className={`size-2 rounded-full ${accessError ? 'bg-amber-500' : accessChecked ? 'bg-emerald-500' : 'animate-pulse bg-amber-400'}`} />
              <span className="hidden sm:inline">{accessError ? 'Access restricted' : accessChecked ? 'Office network' : 'Checking network'}</span>
              <span className="sm:hidden">{accessError ? 'Restricted' : accessChecked ? 'Office Wi-Fi' : 'Checking'}</span>
            </div>
          </header>
        )}

        {!credentials ? (
          <section className="grid overflow-hidden rounded-[28px] border border-line bg-white shadow-xl shadow-brand-dark/5 lg:min-h-[650px] lg:grid-cols-[1.05fr_.95fr]">
            <div className="relative flex flex-col overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-dark px-6 py-7 text-white sm:px-10 sm:py-10 lg:px-12 lg:py-12">
              <span aria-hidden="true" className="pointer-events-none absolute -right-20 top-28 size-72 rounded-full bg-mint/15 blur-3xl" />
              <div className="relative">
                <p className="text-xs font-bold uppercase tracking-[0.17em] text-white/55">Med One Lab · Team</p>
                <h1 className="mt-4 max-w-lg font-display text-3xl font-bold leading-tight sm:text-4xl">
                  Your shift, recorded clearly.
                </h1>
                <p className="mt-3 max-w-lg text-sm leading-6 text-white/70">
                  Use the staff time clock to record your attendance and breaks while connected to the office Wi-Fi.
                </p>
              </div>

              <div className="relative mt-7 grid gap-3 sm:grid-cols-3 lg:mt-auto lg:pt-12">
                {[
                  ['01', 'Check in', 'Start your shift'],
                  ['02', 'Take breaks', 'Record each break'],
                  ['03', 'Check out', 'Finish your shift'],
                ].map(([number, title, description]) => (
                  <div key={number} className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                    <p className="text-[11px] font-extrabold tracking-[0.12em] text-mint">{number}</p>
                    <p className="mt-3 text-sm font-bold text-white">{title}</p>
                    <p className="mt-1 text-[11px] text-white/55">{description}</p>
                  </div>
                ))}
              </div>

              <p className="relative mt-6 border-t border-white/10 pt-4 text-xs leading-5 text-white/50">
                Each clock action is time-stamped by the server and protected by your employee code and PIN.
              </p>
            </div>

            <div className="flex items-center justify-center px-5 py-8 sm:px-10 lg:px-12">
              <div className="w-full max-w-md">
                {!accessChecked ? (
                  <div role="status" className="rounded-2xl border border-line bg-paper p-5 text-sm text-ink/65">
                    Checking office access…
                  </div>
                ) : accessError ? (
                  <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800" aria-hidden="true">!</span>
                    <h2 className="mt-4 font-display text-xl font-bold text-brand-dark">Clock access unavailable</h2>
                    <p className="mt-2 text-sm leading-6 text-ink/65">{accessError}</p>
                  </div>
                ) : (
                  <>
                    <div className="mb-7">
                      <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-brand">Employee sign in</p>
                      <h2 className="mt-2 font-display text-3xl font-bold text-brand-dark">Welcome to work</h2>
                      <p className="mt-2 text-sm leading-6 text-ink/60">Enter your Portal User ID (e.g. STF-1001) or employee code and your PIN.</p>
                    </div>

                    {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

                    <form onSubmit={verifyEmployee} className="space-y-4">
                      <label className="block text-sm font-bold text-ink">
                        User ID or Employee code
                        <input
                          type="text"
                          autoComplete="username"
                          required
                          value={employeeCode}
                          onChange={(event) => setEmployeeCode(event.target.value.replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase().slice(0, 40))}
                          className={inputClass}
                          placeholder="e.g. STF-1001 or 4"
                        />
                      </label>
                      <label className="block text-sm font-bold text-ink">
                        PIN
                        <input
                          type="password"
                          inputMode="numeric"
                          autoComplete="current-password"
                          pattern="[0-9]{4,8}"
                          maxLength={8}
                          required
                          value={pin}
                          onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 8))}
                          className={inputClass}
                          placeholder="Enter your 4-8 digit PIN"
                        />
                      </label>
                      <button disabled={busy} className={`${actionClass} mt-2 w-full`}>
                        {busy ? 'Verifying details…' : 'Continue to attendance'}
                        {!busy && <span aria-hidden="true" className="ml-2">→</span>}
                      </button>
                    </form>

                    <div className="mt-5 flex gap-3 rounded-xl bg-mist p-4">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-[11px] font-bold text-brand" aria-hidden="true">i</span>
                      <p className="text-xs leading-5 text-ink/60">Your PIN is private. The clock is available only from the configured office Wi-Fi network.</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>
        ) : (
          <div className="space-y-5">
            <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-brand-dark via-brand to-brand-dark px-5 py-6 text-white shadow-lg shadow-brand/10 sm:px-8 sm:py-8">
              <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full bg-mint/15 blur-3xl" />
              <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/55">Employee time clock</p>
                  <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Welcome, {clockState.employee.name}</h1>
                  <p className="mt-2 text-sm text-white/65">
                    {clockState.employee.job_title || 'Team member'}
                    <span className="mx-1.5 text-white/30">·</span>
                    {clockState.employee.user_code ? `User ID ${clockState.employee.user_code}` : `Employee code ${clockState.employee.id}`}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <p className="text-sm font-semibold text-white/70">{formatDate(clockState.date)}</p>
                  <button type="button" onClick={switchEmployee} className="rounded-xl border border-white/20 px-3.5 py-2 text-xs font-bold text-white/80 transition-colors hover:bg-white/10 hover:text-white">
                    Switch employee
                  </button>
                </div>
              </div>
            </section>

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
            {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

            <div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
              <section className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.13em] text-ink/45">Your shift</p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-brand-dark">{getCurrentStatus(attendance)}</h2>
                  </div>
                  <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusClass}`}>{getCurrentStatus(attendance)}</span>
                </div>

                <div className="mt-6 rounded-2xl bg-paper p-4 sm:p-5">
                  {!checkedIn ? (
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <p className="font-bold text-brand-dark">Ready to start your shift?</p>
                        <p className="mt-1 text-xs leading-5 text-ink/55">Your check-in time will be recorded automatically.</p>
                      </div>
                      <button type="button" disabled={busy} onClick={() => punch('check_in')} className={`${actionClass} w-full sm:w-auto sm:min-w-44`}>
                        {busy ? 'Recording…' : 'Check in'}
                      </button>
                    </div>
                  ) : checkedOut ? (
                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700" aria-hidden="true">✓</span>
                      <div>
                        <p className="font-bold text-brand-dark">Your shift is complete</p>
                        <p className="mt-1 text-sm text-ink/60">Checked out at {formatTime(attendance.check_out_at)}. Your attendance has been recorded.</p>
                      </div>
                    </div>
                  ) : onBreak ? (
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <p className="font-bold capitalize text-brand-dark">{attendance.active_break_type} break in progress</p>
                        <p className="mt-1 text-xs text-ink/55">Started at {formatTime(attendance.active_break_started_at)}.</p>
                      </div>
                      <button type="button" disabled={busy} onClick={() => punch('break_end')} className={`${actionClass} w-full sm:w-auto sm:min-w-44`}>
                        {busy ? 'Recording…' : 'End break'}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                        <label className="text-sm font-bold text-ink">
                          Break type
                          <select value={breakType} onChange={(event) => setBreakType(event.target.value)} className={inputClass}>
                            <option value="lunch">Lunch</option>
                            <option value="tea">Tea</option>
                            <option value="prayer">Prayer</option>
                            <option value="other">Other</option>
                          </select>
                        </label>
                        <button type="button" disabled={busy} onClick={() => punch('break_start', breakType)} className={`${actionClass} w-full sm:w-auto`}>
                          {busy ? 'Recording…' : 'Start break'}
                        </button>
                      </div>
                      <div className="mt-5 flex flex-col justify-between gap-3 border-t border-line pt-4 sm:flex-row sm:items-center">
                        <p className="text-xs text-ink/50">Remember to end any active break before checking out.</p>
                        <button type="button" disabled={busy} onClick={() => punch('check_out')} className="w-full rounded-xl border border-line px-4 py-3 text-sm font-bold text-ink/70 transition-colors hover:border-brand/25 hover:bg-white hover:text-brand disabled:opacity-50 sm:w-auto">
                          {busy ? 'Recording…' : 'Check out'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.13em] text-ink/45">Today at a glance</p>
                    <h2 className="mt-1 font-display text-xl font-bold text-brand-dark">Shift summary</h2>
                  </div>
                  <span className="flex size-10 items-center justify-center rounded-xl bg-mist text-brand" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 3v3m8-3v3M4 9h16M5 5h14v16H5z" />
                    </svg>
                  </span>
                </div>
                <div className="mt-5 divide-y divide-line">
                  {[
                    ['Check-in', formatTime(attendance?.check_in_at)],
                    ['Check-out', formatTime(attendance?.check_out_at)],
                    ['Break time', formatDuration(attendance?.total_break_seconds)],
                    ['Net hours', getNetDuration(attendance)],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="text-sm text-ink/55">{label}</span>
                      <span className="text-sm font-bold text-brand-dark">{value}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.13em] text-ink/45">Your record</p>
                  <h2 className="mt-1 font-display text-xl font-bold text-brand-dark">Today’s activity</h2>
                </div>
                <p className="text-xs text-ink/45">Times shown in Pakistan Standard Time</p>
              </div>

              {clockState.events.length === 0 ? (
                <p className="mt-5 rounded-2xl bg-paper p-4 text-sm text-ink/55">No clock activity yet. Check in to start your shift.</p>
              ) : (
                <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {clockState.events.map((event) => (
                    <li key={event.id} className="flex items-start gap-3 rounded-2xl bg-paper p-4">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-brand shadow-sm" aria-hidden="true">✓</span>
                      <span>
                        <span className="block text-sm font-bold text-brand-dark">{getEventLabel(event)}</span>
                        {event.break_type && <span className="mt-0.5 block text-xs capitalize text-ink/55">{event.break_type} break</span>}
                        <time className="mt-1 block text-xs text-ink/45">{formatTime(event.occurred_at)}</time>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        )}

        {!embedded && (
          <footer className="mt-6 flex flex-col justify-between gap-2 px-1 text-xs text-ink/40 sm:flex-row">
            <span>Med One Lab · Employee time clock</span>
            <span>Use only on the office Wi-Fi</span>
          </footer>
        )}
      </div>
    </main>
  );
}
