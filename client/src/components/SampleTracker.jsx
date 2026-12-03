import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, CheckCircle2, Clock, FlaskConical, FileCheck2, AlertCircle, Truck } from 'lucide-react';
import { api } from '../usecontext/api.js';

const STEPS = [
  { key: 'new', label: 'Requested', icon: Clock },
  { key: 'assigned', label: 'Rider Assigned', icon: Truck },
  { key: 'sample_collected', label: 'Sample Collected', icon: CheckCircle2 },
  { key: 'in_progress', label: 'Lab Processing', icon: FlaskConical },
  { key: 'done', label: 'Report Ready', icon: FileCheck2 },
];

function getStepIndex(status, reportReady) {
  if (reportReady || status === 'done') return 4;
  if (status === 'in_progress' || status === 'review') return 3;
  if (status === 'sample_collected') return 2;
  if (status === 'assigned' || status === 'contacted') return 1;
  return 0;
}

export default function SampleTracker() {
  const [patientId, setPatientId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleTrack = async (e) => {
    e.preventDefault();
    const code = patientId.trim().toUpperCase();
    if (!code) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await api(`/status/${encodeURIComponent(code)}`);
      setResult(data);
    } catch (err) {
      setError(err.message || 'Could not find status for this Patient ID');
    } finally {
      setLoading(false);
    }
  };

  const activeStep = result ? getStepIndex(result.status, result.report_ready) : -1;

  return (
    <section className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-dark">
            <FlaskConical className="size-3.5 text-brand" />
            Live Sample Tracker
          </p>
          <h2 className="mt-2 text-2xl font-bold text-ink">Track Your Sample & Report Status</h2>
          <p className="mt-1 text-sm text-ink/65">
            Enter your Patient ID (e.g., <span className="font-mono font-bold text-brand-dark">PAT-1234</span>) received after booking.
          </p>
        </div>
      </div>

      <form onSubmit={handleTrack} className="mt-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
          <input
            type="text"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            placeholder="Enter Patient ID (e.g., PAT-4821)"
            className="w-full rounded-xl border border-line bg-paper py-3 pl-10 pr-4 font-mono text-sm uppercase text-ink focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
            required
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="btn-cta min-h-[46px] shrink-0 rounded-xl px-6 py-2.5 text-sm font-bold shadow-sm transition hover:opacity-95 disabled:opacity-60"
        >
          {loading ? 'Checking…' : 'Track Status'}
        </button>
      </form>

      {error && (
        <div role="alert" className="mt-4 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <AlertCircle className="size-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="mt-6 rounded-2xl border border-line bg-paper p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/55">Patient ID</p>
              <p className="font-mono text-lg font-extrabold text-brand-dark">{result.user_code}</p>
            </div>
            {result.status === 'cancelled' ? (
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">Cancelled</span>
            ) : (
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                {STEPS[activeStep]?.label || result.status}
              </span>
            )}
          </div>

          {result.status !== 'cancelled' && (
            <div className="mt-5 grid gap-3 sm:grid-cols-5">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                const done = idx <= activeStep;
                const current = idx === activeStep;
                return (
                  <div
                    key={step.key}
                    className={`flex items-center gap-2.5 rounded-xl border p-3 sm:flex-col sm:text-center ${
                      done
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : 'border-line bg-white text-ink/45'
                    } ${current ? 'ring-2 ring-emerald-500/30' : ''}`}
                  >
                    <Icon className={`size-5 shrink-0 ${done ? 'text-emerald-600' : 'text-ink/35'}`} />
                    <span className="text-xs font-bold">{step.label}</span>
                  </div>
                );
              })}
            </div>
          )}

          {result.report_ready && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3.5 text-sm text-emerald-900">
              <span className="font-semibold">Your lab report is ready to download!</span>
              <Link to="/portal" className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">
                Download on Portal
              </Link>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
