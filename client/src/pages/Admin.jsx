import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { api } from '../usecontext/api.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';
import Layout from '../components/Layout.jsx';
import OnboardingModal from '../components/OnboardingModal.jsx';
import AdminAnalytics from '../components/AdminAnalytics.jsx';
import AdminCalendar from '../components/AdminCalendar.jsx';
import { toast } from '../components/Toast.jsx';
import { useOnboarding } from '../hooks/useOnboarding.js';
import { ADMIN_STEPS } from '../data/onboardingSteps.jsx';

const SAMPLE_TYPES = ['Blood', 'Urine', 'Sputum', 'CSF', 'Stool', 'Body Fluids', 'Semen'];

const tabs = [
  { id: 'overview', title: 'Overview', description: 'Your lab at a glance' },
  { id: 'details', title: 'Lab details', description: 'Manage your public profile' },
  { id: 'services', title: 'Services', description: 'Edit what your lab offers' },
  { id: 'tests', title: 'Tests', description: 'Manage lab test catalog' },
  { id: 'doctors', title: 'Doctors', description: 'Manage specialist doctors' },
  { id: 'contacts', title: 'Contacts', description: 'Patient inquiries' },
  { id: 'requests', title: 'Requests', description: 'Home sampling and digital quotes' },
  { id: 'calendar', title: 'Calendar', description: 'Requests & appointments by date' },
  { id: 'reviews', title: 'Reviews', description: 'Patient and client reviews' },
  { id: 'attendance', title: 'Attendance', description: 'Track your team each day' },
  { id: 'users', title: 'Users & Roles', description: 'Create portal IDs & PINs' },
  { id: 'analytics', title: 'Analytics', description: 'Website interaction stats' },
  { id: 'chatLogs', title: 'Chat Logs', description: 'Unanswered chatbot questions' },
];

const inputClass = 'mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';
const buttonClass = 'inline-flex items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60';
const dangerButtonClass = 'inline-flex items-center justify-center rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60';

const iconPaths = {
  overview: ['M3 3h7v7H3z', 'M14 3h7v5h-7z', 'M14 12h7v9h-7z', 'M3 14h7v7H3z'],
  details: ['M12 3 4 7v5c0 5 3.4 8.5 8 9 4.6-.5 8-4 8-9V7l-8-4Z', 'm9 12 2 2 4-4'],
  services: ['M4 5h16v14H4z', 'M8 9h8', 'M8 13h5', 'M8 17h3'],
  tests: ['M9 3h6v4H9z', 'M7 7h10v14H7z', 'M10 11h4', 'M10 14h2'],
  doctors: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M6 20c0-3.3 2.7-6 6-6s6 2.7 6 6'],
  contacts: ['M4 5h16v14H4z', 'm4 7 8 6 8-6'],
  requests: ['M9 5H5v14h14v-4', 'M15 3l3 3-8 8H7v-3l8-8Z'],
  calendar: ['M8 2v4', 'M16 2v4', 'M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'],
  reviews: ['M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 18l-6.2 3 1.2-6.8-5-4.9 6.9-1L12 2Z'],
  attendance: ['M8 3v4', 'M16 3v4', 'M4 9h16', 'M5 5h14v16H5z', 'm9 15 2 2 4-4'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  analytics: ['M4 20V10', 'M10 20V4', 'M16 20v-8', 'M22 20v-4'],
  chatLogs: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
};

function AdminIcon({ name, className = 'size-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {iconPaths[name].map((path) => <path key={path} d={path} />)}
    </svg>
  );
}

function todayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function formatAttendanceTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-PK', {
    timeZone: 'Asia/Karachi',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(value));
}

function formatAttendanceDuration(row) {
  if (!row.check_in_at) return '—';
  const end = row.check_out_at ? new Date(row.check_out_at).getTime() : Date.now();
  const elapsedSeconds = Math.max(0, Math.floor((end - new Date(row.check_in_at).getTime()) / 1000) - Number(row.total_break_seconds || 0));
  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

/* ── Star rating display ── */
function StarRating({ rating, size = 'size-4' }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} viewBox="0 0 24 24" className={`${size} ${star <= rating ? 'fill-amber-400 text-amber-400' : 'fill-none text-ink/25'}`} stroke="currentColor" strokeWidth="1.5">
          <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 18l-6.2 3 1.2-6.8-5-4.9 6.9-1L12 2Z" />
        </svg>
      ))}
    </span>
  );
}

/* ── Clickable star input ── */
function StarInput({ value, onChange }) {
  return (
    <span className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button key={star} type="button" onClick={() => onChange(star)} className="p-0.5 hover:scale-110 transition-transform">
          <svg viewBox="0 0 24 24" className={`size-6 ${star <= value ? 'fill-amber-400 text-amber-400' : 'fill-none text-ink/30 hover:text-amber-300'}`} stroke="currentColor" strokeWidth="1.5">
            <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 18l-6.2 3 1.2-6.8-5-4.9 6.9-1L12 2Z" />
          </svg>
        </button>
      ))}
    </span>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Login Screen
   ═══════════════════════════════════════════════════════════════════════ */

function AdminLogin({ initialError, onLogin }) {
  const { lab } = useSiteContent();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError?.status === 503 ? initialError.message : '');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const session = await api('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      onLogin(session.username);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="bg-paper lg:grid lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative flex min-h-[340px] flex-col overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-dark px-6 py-7 text-white sm:px-10 sm:py-9 lg:min-h-[640px] lg:px-14 lg:py-12">
        <span aria-hidden="true" className="pointer-events-none absolute -right-20 top-24 size-80 rounded-full bg-mint/15 blur-3xl" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 size-72 rounded-full bg-white/5 blur-3xl" />
        <a href="/" aria-label="Go to public website" className="relative flex w-fit items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 shadow-lg shadow-black/10">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
            <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M9 3H5v14h14v-4M15 3l3 3-8 8H7v-3l8-8Z"/><circle cx="17" cy="5" r="2.5" fill="currentColor" stroke="none"/></svg>
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-display text-sm font-extrabold text-brand-dark">Med One</span>
            <span className="text-[9.5px] font-bold uppercase tracking-widest text-brand/60">Lab &amp; Diagnostics</span>
          </span>
        </a>

        <div className="relative my-auto max-w-xl py-10 lg:py-16">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/75">
            <span className="size-1.5 rounded-full bg-mint" />
            {lab.name} · Secure workspace
          </p>
          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
            Better care starts with a well-run lab.
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-white/70 sm:text-base">
            Manage your lab's public information, services, patient inquiries and team attendance from one place.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              ['Lab operations', 'Keep services and contact details current.'],
              ['Team attendance', 'Review secure employee check-in and breaks.'],
            ].map(([title, description], index) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                <span className="flex size-8 items-center justify-center rounded-lg bg-mint/15 text-sm font-bold text-mint">{index + 1}</span>
                <p className="mt-3 text-sm font-bold text-white">{title}</p>
                <p className="mt-1 text-xs leading-5 text-white/55">{description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-white/55">
          <span>Administrator access only</span>
          <a href="/" className="font-semibold text-white/75 transition-colors hover:text-mint">Back to public website <span aria-hidden="true">↗</span></a>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-7">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-brand">Admin portal</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-brand-dark sm:text-4xl">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-ink/60">Sign in with your administrator credentials to continue.</p>
          </div>

          <form onSubmit={submit} className="rounded-3xl border border-line bg-white p-6 shadow-xl shadow-brand-dark/5 sm:p-8">
            <p className="text-sm font-bold text-brand-dark">Administrator sign in</p>
            {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
            {initialError?.status === 503 && (
              <p className="mt-3 rounded-xl bg-mist p-3 text-xs leading-5 text-ink/70">
                Set ADMIN_USERNAME, ADMIN_PASSWORD (at least 12 characters) and ADMIN_SESSION_SECRET (at least 32 characters) in the server .env file, then restart the API.
              </p>
            )}
            <label className="mt-5 block text-sm font-semibold text-ink">
              Username
              <input autoComplete="username" required value={username} onChange={(event) => setUsername(event.target.value)} className={inputClass} />
            </label>
            <label className="mt-4 block text-sm font-semibold text-ink">
              Password
              <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
            </label>
            <button disabled={loading} className={`${buttonClass} mt-6 w-full py-3`}>
              {loading ? 'Signing in...' : 'Sign in to dashboard'}
            </button>
            <p className="mt-4 text-center text-xs text-ink/45">Your session is private and expires automatically.</p>
          </form>

          <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-line bg-white/70 p-4 text-sm sm:flex-row">
            <div>
              <p className="font-bold text-brand-dark">Staff, Doctor, Patient or IT Team?</p>
              <p className="mt-0.5 text-xs text-ink/55">Sign in with your User ID and PIN on the Unified Portal.</p>
            </div>
            <Link to="/portal" className="shrink-0 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-brand-dark">
              Open Portal
            </Link>
          </div>
        </div>
      </section>
      </div>
    </Layout>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Dashboard
   ═══════════════════════════════════════════════════════════════════════ */

function AdminDashboard({ username, onLogout }) {
  const { lab, refresh: refreshPublicSite } = useSiteContent();
  const { show: showOnboarding, dismiss: dismissOnboarding } = useOnboarding('admin');
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [site, setSite] = useState({ settings: null, services: [] });
  const [networkInfo, setNetworkInfo] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [attendanceDate, setAttendanceDate] = useState(todayString);
  const [newService, setNewService] = useState({ name: '', description: '' });
  const [newEmployee, setNewEmployee] = useState({ name: '', phone: '', job_title: '' });
  const [issuedCredential, setIssuedCredential] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [contactFilter, setContactFilter] = useState('');

  /* ── New tab state ── */
  const [tests, setTests] = useState([]);
  const [testCategories, setTestCategories] = useState([]);
  const [newTest, setNewTest] = useState({ category_id: '', category_name: '', name: '', short_name: '', price: '', sample_type: '', turnaround: '', preparation: '', description: '', is_active: true });
  const [editingTest, setEditingTest] = useState(null);

  const [doctors, setDoctors] = useState([]);
  const [newDoctor, setNewDoctor] = useState({ name: '', name_ur: '', specialty: '', specialty_ur: '', qualification: '', hospital_affiliation: '', timings: '', timings_ur: '', phone: '', is_featured: false, is_active: true, display_order: 0 });
  const [editingDoctor, setEditingDoctor] = useState(null);

  const [requests, setRequests] = useState([]);
  const [requestTypeFilter, setRequestTypeFilter] = useState('');
  const [requestStatusFilter, setRequestStatusFilter] = useState('');

  const [reviews, setReviews] = useState([]);
  const [newReview, setNewReview] = useState({ reviewer_name: '', division: 'lab', rating: 5, comment: '' });

  const [analytics, setAnalytics] = useState(null);

  const [portalUsers, setPortalUsers] = useState([]);
  const [newUser, setNewUser] = useState({ full_name: '', role: 'staff', user_code: '', phone: '', email: '', pin: '', employee_id: '' });
  const [issuedUserCred, setIssuedUserCred] = useState(null);
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [notifCount, setNotifCount] = useState(0);

  /* ── Core data loaders ── */

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [siteData, contactData, employeeData, attendanceNetwork] = await Promise.all([
        api('/admin/site'),
        api('/admin/contacts'),
        api('/admin/employees'),
        api('/admin/employees/attendance/network'),
      ]);
      setSite(siteData);
      setContacts(contactData);
      setEmployees(employeeData);
      setNetworkInfo(attendanceNetwork);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAttendance = useCallback(async () => {
    try {
      const rows = await api(`/admin/employees/attendance?date=${encodeURIComponent(attendanceDate)}`);
      setAttendance(rows.map((row) => ({
        ...row,
        status: row.status || '',
        notes: row.notes || '',
      })));
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [attendanceDate]);

  const loadTests = useCallback(async () => {
    try {
      const data = await api('/admin/tests');
      setTests(Array.isArray(data) ? data : data.items || data.tests || []);
      if (data.categories) setTestCategories(data.categories);
      else {
        try { const cats = await api('/categories'); setTestCategories(Array.isArray(cats) ? cats : cats.items || []); } catch { /* categories not available */ }
      }
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  const loadDoctors = useCallback(async () => {
    try {
      const data = await api('/admin/doctors');
      setDoctors(Array.isArray(data) ? data : data.items || data.doctors || []);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  const loadRequests = useCallback(async () => {
    try {
      const data = await api('/admin/requests');
      setRequests(Array.isArray(data) ? data : data.items || data.requests || []);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  const loadReviews = useCallback(async () => {
    try {
      const data = await api('/admin/reviews');
      setReviews(Array.isArray(data) ? data : data.items || data.reviews || []);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  const loadAnalytics = useCallback(async () => {
    try {
      const data = await api('/admin/analytics');
      setAnalytics(data);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  const loadPortalUsers = useCallback(async () => {
    try {
      const data = await api('/admin/users');
      setPortalUsers(data.items || []);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  const [chatLogs, setChatLogs] = useState([]);
  const [chatLogsFilter, setChatLogsFilter] = useState('unmatched');
  const loadChatLogs = useCallback(async (filterMode = chatLogsFilter) => {
    try {
      const q = filterMode === 'unmatched' ? '?unmatched=1' : '';
      const data = await api(`/admin/chat-logs${q}`);
      setChatLogs(data.items || []);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [chatLogsFilter]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  /* Lazy-load new tab data when switching to them */
  useEffect(() => {
    if (activeTab === 'tests' && tests.length === 0) loadTests();
    if (activeTab === 'doctors' && doctors.length === 0) loadDoctors();
    if (activeTab === 'requests' || activeTab === 'calendar') {
      if (requests.length === 0) loadRequests();
      if (activeTab === 'requests' && portalUsers.length === 0) loadPortalUsers();
    }
    if (activeTab === 'reviews' && reviews.length === 0) loadReviews();
    if (activeTab === 'users' && portalUsers.length === 0) loadPortalUsers();
    if (activeTab === 'analytics' && !analytics) loadAnalytics();
    if (activeTab === 'chatLogs') loadChatLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  /* ── Real-time SSE Live Notifications ── */
  useEffect(() => {
    if (typeof EventSource === 'undefined') return undefined;
    const es = new EventSource('/api/admin/events', { withCredentials: true });
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'new_request') {
          setNotifCount((n) => n + 1);
          const typeLabel = String(data.request_type || 'request').replace(/_/g, ' ');
          toast(`New ${typeLabel} from ${data.name}`, 'info', 6000);
          loadRequests();
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('Med One Lab — New Request', {
              body: `${typeLabel} from ${data.name}`,
              icon: '/med-one-lab-digital.png',
            });
          }
        } else if (data.type === 'new_review') {
          setNotifCount((n) => n + 1);
          toast(`New review submitted by ${data.name} (pending approval)`, 'info', 5000);
          loadReviews();
        }
      } catch {
        // Ignore malformed or heartbeat events
      }
    };
    return () => es.close();
  }, [loadRequests, loadReviews]);

  /* ── Existing helpers ── */

  const updateSettingsField = (field, value) => {
    setSite((current) => ({
      ...current,
      settings: { ...current.settings, [field]: value },
    }));
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api('/admin/site', { method: 'PUT', body: JSON.stringify(site.settings) });
      const refreshed = await refreshPublicSite();
      setNotice(refreshed
        ? 'Lab details saved and updated on the public site.'
        : 'Lab details saved, but the public site could not refresh yet.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const saveService = async (service) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api(`/admin/site/services/${service.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: service.name,
          description: service.description,
          is_active: Boolean(Number(service.is_active)),
        }),
      });
      const updated = await api('/admin/site');
      setSite(updated);
      await refreshPublicSite();
      setNotice('Service saved.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const addService = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api('/admin/site/services', { method: 'POST', body: JSON.stringify(newService) });
      setNewService({ name: '', description: '' });
      setSite(await api('/admin/site'));
      await refreshPublicSite();
      setNotice('Service added to the public site.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const addEmployee = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const credential = await api('/admin/employees', { method: 'POST', body: JSON.stringify(newEmployee) });
      setNewEmployee({ name: '', phone: '', job_title: '' });
      setIssuedCredential({ id: credential.id, pin: credential.pin });
      setEmployees(await api('/admin/employees'));
      await loadAttendance();
      setNotice('Employee added. Share the one-time PIN privately with the employee.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const saveEmployee = async (employee) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api(`/admin/employees/${employee.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: employee.name,
          phone: employee.phone || '',
          job_title: employee.job_title || '',
          is_active: Boolean(Number(employee.is_active)),
        }),
      });
      setEmployees(await api('/admin/employees'));
      await loadAttendance();
      setNotice('Employee details saved.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const resetEmployeePin = async (employee) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const credential = await api(`/admin/employees/${employee.id}/pin`, { method: 'POST' });
      setIssuedCredential(credential);
      setNotice(`A new one-time PIN was generated for ${employee.name}.`);
      setEmployees(await api('/admin/employees'));
      await loadAttendance();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  /* ── Tests CRUD ── */

  const addTest = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const numericCat = Number(newTest.category_id);
      const isCustomCat = newTest.category_id === '__new__' || (!numericCat && newTest.category_id);
      await api('/admin/tests', {
        method: 'POST',
        body: JSON.stringify({
          ...newTest,
          price: Number(newTest.price) || 0,
          category_id: !isCustomCat && numericCat > 0 ? numericCat : undefined,
          category_name: isCustomCat ? (newTest.category_name || newTest.category_id) : undefined,
          is_active: Boolean(newTest.is_active),
        }),
      });
      setNewTest({ category_id: '', category_name: '', name: '', short_name: '', price: '', sample_type: '', turnaround: '', preparation: '', description: '', is_active: true });
      await loadTests();
      setNotice('Test added successfully.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const saveTest = async (test) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const numericCat = Number(test.category_id);
      const isCustomCat = test.category_id === '__new__' || (!numericCat && test.category_id);
      await api(`/admin/tests/${test.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...test,
          price: Number(test.price) || 0,
          category_id: !isCustomCat && numericCat > 0 ? numericCat : undefined,
          category_name: isCustomCat ? (test.category_name || test.category_id) : undefined,
          is_active: Boolean(test.is_active),
        }),
      });
      setEditingTest(null);
      await loadTests();
      setNotice('Test updated.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteTest = async (test) => {
    if (!window.confirm(`Delete test "${test.name}"? This cannot be undone.`)) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api(`/admin/tests/${test.id}`, { method: 'DELETE' });
      await loadTests();
      setNotice('Test deleted.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  /* ── Doctors CRUD ── */

  const addDoctor = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api('/admin/doctors', {
        method: 'POST',
        body: JSON.stringify({
          ...newDoctor,
          display_order: Number(newDoctor.display_order) || 0,
          is_featured: Boolean(newDoctor.is_featured),
          is_active: Boolean(newDoctor.is_active),
        }),
      });
      setNewDoctor({ name: '', name_ur: '', specialty: '', specialty_ur: '', qualification: '', hospital_affiliation: '', timings: '', timings_ur: '', phone: '', is_featured: false, is_active: true, display_order: 0 });
      await loadDoctors();
      setNotice('Doctor added successfully.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const saveDoctor = async (doctor) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api(`/admin/doctors/${doctor.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...doctor,
          display_order: Number(doctor.display_order) || 0,
          is_featured: Boolean(doctor.is_featured),
          is_active: Boolean(doctor.is_active),
        }),
      });
      setEditingDoctor(null);
      await loadDoctors();
      setNotice('Doctor updated.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteDoctor = async (doctor) => {
    if (!window.confirm(`Delete doctor "${doctor.name}"? This cannot be undone.`)) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api(`/admin/doctors/${doctor.id}`, { method: 'DELETE' });
      await loadDoctors();
      setNotice('Doctor deleted.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  /* ── Requests ── */

  const updateRequestStatus = async (requestId, newStatus, assignedToUserId) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = { status: newStatus };
      if (assignedToUserId !== undefined) payload.assigned_to_user_id = assignedToUserId || null;
      await api(`/admin/requests/${requestId}/status`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      await loadRequests();
      setNotice(`Request status updated to "${newStatus}".`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  /* ── Reviews CRUD ── */

  const addReview = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api('/admin/reviews', {
        method: 'POST',
        body: JSON.stringify({
          ...newReview,
          rating: Number(newReview.rating),
        }),
      });
      setNewReview({ reviewer_name: '', division: 'lab', rating: 5, comment: '' });
      await loadReviews();
      setNotice('Review added.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleReviewPublished = async (review) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api(`/admin/reviews/${review.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_published: !review.is_published }),
      });
      await loadReviews();
      setNotice(`Review ${review.is_published ? 'unpublished' : 'published'}.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteReview = async (review) => {
    if (!window.confirm(`Delete review by "${review.reviewer_name}"? This cannot be undone.`)) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api(`/admin/reviews/${review.id}`, { method: 'DELETE' });
      await loadReviews();
      setNotice('Review deleted.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  /* ── Computed values ── */

  const activeEmployees = useMemo(() => employees.filter((employee) => Number(employee.is_active)), [employees]);
  const checkedInToday = attendance.filter((row) => row.check_in_at).length;
  const onBreakToday = attendance.filter((row) => row.active_break_started_at).length;
  const checkedOutToday = attendance.filter((row) => row.check_out_at).length;
  const visibleContacts = useMemo(() => {
    const query = contactFilter.trim().toLowerCase();
    if (!query) return contacts;
    return contacts.filter((contact) =>
      [contact.name, contact.phone, contact.email, contact.message]
        .some((value) => value?.toLowerCase().includes(query))
    );
  }, [contactFilter, contacts]);

  const filteredRequests = useMemo(() => {
    let filtered = requests;
    if (requestTypeFilter) filtered = filtered.filter((r) => (r.request_type || r.type) === requestTypeFilter);
    if (requestStatusFilter) filtered = filtered.filter((r) => r.status === requestStatusFilter);
    return filtered;
  }, [requests, requestTypeFilter, requestStatusFilter]);

  const page = tabs.find((item) => item.id === activeTab);
  const setServiceField = (id, field, value) => {
    setSite((current) => ({
      ...current,
      services: current.services.map((service) => service.id === id ? { ...service, [field]: value } : service),
    }));
  };

  /* ── Status badge helper ── */
  const statusBadge = (status) => {
    const map = {
      new: 'bg-amber-50 text-amber-800 border-amber-200',
      contacted: 'bg-sky-50 text-sky-700 border-sky-200',
      assigned: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      sample_collected: 'bg-cyan-50 text-cyan-800 border-cyan-200',
      in_progress: 'bg-purple-50 text-purple-700 border-purple-200',
      review: 'bg-amber-50 text-amber-800 border-amber-200',
      done: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      cancelled: 'bg-red-50 text-red-700 border-red-200',
    };
    return map[status] || 'bg-paper text-ink/60 border-line';
  };

  return (
    <div className="min-h-screen bg-paper">
      {/* First-visit admin onboarding */}
      {showOnboarding && (
        <OnboardingModal steps={ADMIN_STEPS} onDone={dismissOnboarding} />
      )}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close admin navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-brand-dark/50 lg:hidden"
        />
      )}
      <aside className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-[284px] flex-col overflow-hidden border-r border-white/10 bg-gradient-to-b from-brand-dark via-brand to-brand-dark text-white shadow-2xl transition-transform duration-200 lg:translate-x-0 lg:shadow-none ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[88px] shrink-0 items-center justify-between border-b border-white/10 px-5">
          <a href="/" aria-label="Go to public website" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 shadow-lg shadow-black/10">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
              <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M9 3H5v14h14v-4M15 3l3 3-8 8H7v-3l8-8Z"/><circle cx="17" cy="5" r="2.5" fill="currentColor" stroke="none"/></svg>
            </span>
            <span className="flex flex-col leading-tight min-w-0">
              <span className="font-display text-sm font-extrabold text-brand-dark truncate">Med One</span>
              <span className="text-[9.5px] font-bold uppercase tracking-widest text-brand/60">Lab &amp; Diagnostics</span>
            </span>
          </a>
          <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" className="ml-3 flex size-9 shrink-0 items-center justify-center rounded-xl text-white/65 transition-colors hover:bg-white/10 hover:text-white lg:hidden">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
          <div className="mb-3 flex items-center justify-between px-3">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/45">Admin workspace</p>
            <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-white/45">{tabs.length}</span>
          </div>
          <nav aria-label="Admin sections" className="space-y-1.5">
            {tabs.map(({ id, title, description }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setSidebarOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-all duration-150 ${
                    isActive
                      ? 'bg-white text-brand-dark shadow-lg shadow-black/10'
                      : 'text-white/70 hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  {isActive && <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-mint" />}
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    isActive ? 'bg-brand/10 text-brand' : 'bg-white/[0.07] text-white/60 group-hover:bg-white/10 group-hover:text-mint'
                  }`}>
                    <AdminIcon name={id} className="size-[19px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-extrabold leading-5">{title}</span>
                    <span className={`mt-0.5 block truncate text-[11px] leading-4 ${isActive ? 'text-ink/55' : 'text-white/45'}`}>{description}</span>
                  </span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`size-4 shrink-0 transition-all ${isActive ? 'translate-x-0 text-brand/55' : '-translate-x-1 text-transparent group-hover:translate-x-0 group-hover:text-white/35'}`} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              );
            })}
          </nav>
        </div>

      </aside>

      <div className="min-h-screen lg:pl-[284px]">
        <header className="sticky top-0 z-20 border-b border-line/80 bg-white/90 backdrop-blur-xl">
          <div className="flex min-h-[76px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-9">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open admin navigation"
                aria-expanded={sidebarOpen}
                className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-line text-brand-dark hover:bg-mist lg:hidden"
              >
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">{lab.name}</p>
                <h1 className="truncate font-display text-xl font-bold text-brand-dark sm:text-2xl">{page.title}</h1>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setNotifCount(0);
                  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                    Notification.requestPermission().catch(() => {});
                  }
                }}
                aria-label="Live notifications"
                title="Live notifications (click to clear badge & enable desktop alerts)"
                className="relative flex size-10 items-center justify-center rounded-xl border border-line text-brand-dark transition-colors hover:bg-mist"
              >
                <Bell className="size-4.5" aria-hidden="true" />
                {notifCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                    {notifCount > 9 ? '9+' : notifCount}
                  </span>
                )}
              </button>
              <Link to="/portal" className="hidden rounded-xl border border-line px-3 py-2 text-xs font-bold text-brand transition-colors hover:bg-mist sm:inline-flex">
                Open Portal
              </Link>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-bold text-brand-dark">{username}</p>
                <p className="text-[11px] text-ink/50">Administrator</p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-full bg-mist font-display font-bold uppercase text-brand" aria-hidden="true">
                {username.slice(0, 1)}
              </span>
              <button type="button" onClick={onLogout} className="rounded-xl border border-line px-3 py-2 text-xs font-bold text-brand-dark transition-colors hover:bg-mist sm:px-4 sm:text-sm">
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 sm:py-8 lg:px-9">
          <div className="mb-6 flex flex-col gap-2 rounded-2xl border border-line bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <p className="text-xs font-semibold text-ink/55">Dashboard <span className="mx-1.5 text-ink/30">/</span> <span className="font-bold text-brand">{page.title}</span></p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-brand-dark">{page.title}</h2>
            </div>
            <p className="text-sm text-ink/60">{page.description}</p>
          </div>

        {error && <p role="alert" className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{notice}</p>}
        {loading && <p role="status" className="rounded-2xl border border-line bg-white p-5 text-sm text-ink/60 shadow-sm">Loading dashboard data...</p>}

        {/* ═══════════════ OVERVIEW ═══════════════ */}
        {!loading && activeTab === 'overview' && (
          <section className="space-y-6">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-dark via-brand to-brand-dark p-6 text-white shadow-lg shadow-brand/10 sm:p-8">
              <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full bg-mint/20 blur-3xl" />
              <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/65">Your workspace</p>
                  <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Welcome back, {username}</h2>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">Here's a quick look at your lab operations for {attendanceDate}.</p>
                </div>
                <button type="button" onClick={() => setActiveTab('attendance')} className="inline-flex w-fit items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-brand-dark transition-colors hover:bg-mist">
                  Mark attendance <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ['Active employees', activeEmployees.length, 'attendance'],
                ['Patient inquiries', contacts.length, 'contacts'],
                ['Checked in today', checkedInToday, 'attendance'],
                ['Active services', site.services.filter((service) => Number(service.is_active)).length, 'services'],
              ].map(([label, count, tab]) => (
                <button key={label} type="button" onClick={() => setActiveTab(tab)} className="group rounded-2xl border border-line bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-md">
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-ink/60">{label}</span>
                    <span className="flex size-9 items-center justify-center rounded-xl bg-mist text-brand group-hover:bg-brand group-hover:text-white">
                      <AdminIcon name={tab} className="size-[18px]" />
                    </span>
                  </span>
                  <span className="mt-4 block font-display text-3xl font-bold text-brand-dark">{count}</span>
                  <span className="mt-2 block text-xs font-semibold text-brand/70">View details <span aria-hidden="true">→</span></span>
                </button>
              ))}
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-brand-dark">Latest inquiries</h3>
                    <p className="mt-1 text-xs text-ink/55">Recent messages from your website contact form</p>
                  </div>
                  <button type="button" onClick={() => setActiveTab('contacts')} className="text-xs font-bold text-brand hover:underline">View all</button>
                </div>
                {contacts.length === 0 ? (
                  <p className="mt-5 rounded-xl bg-paper p-4 text-sm text-ink/55">No inquiries yet. New contact messages will appear here.</p>
                ) : (
                  <div className="mt-4 divide-y divide-line">
                    {contacts.slice(0, 4).map((contact) => (
                      <button key={contact.id} type="button" onClick={() => setActiveTab('contacts')} className="flex w-full items-center gap-3 py-3 text-left hover:bg-paper/70">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-mist text-sm font-bold text-brand">{contact.name.slice(0, 1)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-ink">{contact.name}</span>
                          <span className="mt-0.5 block truncate text-xs text-ink/55">{contact.message}</span>
                        </span>
                        <span className="hidden shrink-0 text-[11px] text-ink/45 sm:block">{new Date(contact.created_at).toLocaleDateString()}</span>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-brand-dark">Attendance summary</h3>
                    <p className="mt-1 text-xs text-ink/55">{attendanceDate}</p>
                  </div>
                  <button type="button" onClick={() => setActiveTab('attendance')} className="text-xs font-bold text-brand hover:underline">Manage</button>
                </div>
                <div className="mt-5 space-y-4">
                  {[
                    ['Checked in', checkedInToday, 'bg-emerald-500'],
                    ['On break', onBreakToday, 'bg-amber-500'],
                    ['Checked out', checkedOutToday, 'bg-sky-500'],
                  ].map(([label, count, color]) => (
                    <div key={label}>
                      <div className="mb-1.5 flex justify-between text-xs">
                        <span className="font-semibold text-ink/70">{label}</span>
                        <span className="font-bold text-brand-dark">{count}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-mist">
                        <div className={`h-full rounded-full ${color}`} style={{ width: `${attendance.length ? Math.max((count / attendance.length) * 100, count ? 8 : 0) : 0}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                {attendance.length === 0 && <p className="mt-4 text-xs text-ink/50">Add team members and record today's attendance.</p>}
              </section>
            </div>
          </section>
        )}

        {/* ═══════════════ LAB DETAILS ═══════════════ */}
        {!loading && activeTab === 'details' && site.settings && (
          <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
            <form onSubmit={saveSettings} className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
              <div className="border-b border-line px-5 py-5 sm:px-7">
                <h2 className="font-display text-xl font-bold text-brand-dark">Public lab profile</h2>
                <p className="mt-1 text-sm text-ink/60">These details appear across your website and contact pages.</p>
              </div>
              <div className="grid gap-x-5 gap-y-4 p-5 sm:grid-cols-2 sm:p-7">
                <div className="sm:col-span-2">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand">Identity</p>
                </div>
                {[
                  ['name', 'Lab name'],
                  ['tagline', 'Tagline'],
                ].map(([field, label]) => (
                  <label key={field} className="text-sm font-semibold text-ink">
                    {label}
                    <input required value={site.settings[field] || ''} onChange={(event) => updateSettingsField(field, event.target.value)} className={inputClass} />
                  </label>
                ))}
                <div className="sm:col-span-2 mt-1 border-t border-line pt-4">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand">Contact information</p>
                </div>
                {[
                  ['phone', 'Phone'],
                  ['whatsapp', 'WhatsApp · country code + number'],
                  ['email', 'Email'],
                  ['hours', 'Opening hours'],
                  ['address', 'Full address'],
                ].map(([field, label]) => (
                  <label key={field} className={`text-sm font-semibold text-ink ${field === 'address' ? 'sm:col-span-2' : ''}`}>
                    {label}
                    <input required value={site.settings[field] || ''} onChange={(event) => updateSettingsField(field, event.target.value)} className={inputClass} />
                  </label>
                ))}
              </div>
              <div className="flex flex-col-reverse gap-3 border-t border-line bg-paper/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <p className="text-xs text-ink/55">Changes update the public site immediately after saving.</p>
                <button disabled={saving} className={buttonClass}>{saving ? 'Saving changes...' : 'Save changes'}</button>
              </div>
            </form>

            <aside className="h-fit rounded-2xl border border-line bg-white p-5 shadow-sm">
              <span className="flex size-10 items-center justify-center rounded-xl bg-mist text-brand"><AdminIcon name="details" /></span>
              <h3 className="mt-4 font-display text-lg font-bold text-brand-dark">Your public profile</h3>
              <p className="mt-1 text-sm leading-6 text-ink/60">Keep your phone, WhatsApp and location up to date so patients can reach you.</p>
              <a href="/" target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline">
                Preview website <span aria-hidden="true">↗</span>
              </a>
            </aside>
          </section>
        )}

        {/* ═══════════════ SERVICES ═══════════════ */}
        {!loading && activeTab === 'services' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-3.5 shadow-sm">
              <p className="text-sm font-semibold text-ink/70">Active services shown on your public website</p>
              <span className="w-fit rounded-full bg-mist px-3 py-1.5 text-xs font-bold text-brand">{site.services.filter((service) => Number(service.is_active)).length} visible</span>
            </div>
            {site.services.length === 0 && <p className="rounded-2xl border border-line bg-white p-6 text-sm text-ink/60">No services yet. Add your first service below.</p>}
            <div className="grid gap-4 xl:grid-cols-2">
              {site.services.map((service, index) => (
                <article key={service.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-mist text-brand"><AdminIcon name="services" className="size-[18px]" /></span>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${Number(service.is_active) ? 'bg-emerald-50 text-emerald-700' : 'bg-paper text-ink/50'}`}>
                      {Number(service.is_active) ? 'Published' : 'Hidden'}
                    </span>
                  </div>
                  <label className="block text-xs font-bold text-ink/60">
                    Service {String(index + 1).padStart(2, '0')} · Name
                    <input value={service.name} onChange={(event) => setServiceField(service.id, 'name', event.target.value)} className={inputClass} />
                  </label>
                  <label className="mt-3 block text-xs font-bold text-ink/60">
                    Short description
                    <input value={service.description} onChange={(event) => setServiceField(service.id, 'description', event.target.value)} className={inputClass} />
                  </label>
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                    <label className="flex items-center gap-2 text-xs font-semibold text-ink/70">
                      <input type="checkbox" checked={Boolean(Number(service.is_active))} onChange={(event) => setServiceField(service.id, 'is_active', event.target.checked ? 1 : 0)} />
                      Show on website
                    </label>
                    <button type="button" disabled={saving} onClick={() => saveService(service)} className={buttonClass}>{saving ? 'Saving...' : 'Save service'}</button>
                  </div>
                </article>
              ))}
            </div>
            <form onSubmit={addService} className="rounded-2xl border border-dashed border-brand/30 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h3 className="font-display text-lg font-bold text-brand-dark">Add a service</h3>
                <p className="mt-1 text-xs text-ink/55">New services are published to the public site when saved.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
                <label className="text-xs font-bold text-ink/60">Service name<input required value={newService.name} onChange={(event) => setNewService({ ...newService, name: event.target.value })} className={inputClass} /></label>
                <label className="text-xs font-bold text-ink/60">Description<input value={newService.description} onChange={(event) => setNewService({ ...newService, description: event.target.value })} className={inputClass} /></label>
                <button disabled={saving} className={buttonClass}>Add service</button>
              </div>
            </form>
          </section>
        )}

        {/* ═══════════════ TESTS ═══════════════ */}
        {!loading && activeTab === 'tests' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-3.5 shadow-sm">
              <p className="text-sm font-semibold text-ink/70">Total tests: <strong className="text-ink">{tests.length}</strong></p>
              <div className="flex items-center gap-2">
                <span className="w-fit rounded-full bg-mist px-3 py-1.5 text-xs font-bold text-brand">{tests.filter((t) => t.is_active).length} active</span>
                <button type="button" onClick={loadTests} className="rounded-xl border border-line px-3.5 py-2 text-xs font-bold text-ink/70 hover:bg-mist">Refresh</button>
              </div>
            </div>

            {/* Tests table */}
            {tests.length === 0 ? (
              <p className="rounded-2xl border border-line bg-white p-6 text-sm text-ink/60">No tests yet. Add your first test below.</p>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-sm">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-paper/70 text-left">
                      <th className="px-4 py-3 font-bold text-ink/60">Name</th>
                      <th className="px-4 py-3 font-bold text-ink/60">Category</th>
                      <th className="px-4 py-3 font-bold text-ink/60">Price</th>
                      <th className="px-4 py-3 font-bold text-ink/60">Sample</th>
                      <th className="px-4 py-3 font-bold text-ink/60">Status</th>
                      <th className="px-4 py-3 font-bold text-ink/60">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tests.map((test) => (
                      editingTest?.id === test.id ? (
                        <tr key={test.id} className="border-b border-line bg-brand/[0.03]">
                          <td className="px-4 py-3"><input value={editingTest.name} onChange={(e) => setEditingTest({ ...editingTest, name: e.target.value })} className={`${inputClass} mt-0`} /></td>
                          <td className="px-4 py-3">
                            {testCategories.length > 0 ? (
                              <select value={editingTest.category_id || ''} onChange={(e) => setEditingTest({ ...editingTest, category_id: e.target.value })} className={`${inputClass} mt-0`}>
                                <option value="">None</option>
                                {testCategories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                              </select>
                            ) : (
                              <input value={editingTest.category_id || ''} onChange={(e) => setEditingTest({ ...editingTest, category_id: e.target.value })} className={`${inputClass} mt-0`} placeholder="Category ID" />
                            )}
                          </td>
                          <td className="px-4 py-3"><input type="number" value={editingTest.price} onChange={(e) => setEditingTest({ ...editingTest, price: e.target.value })} className={`${inputClass} mt-0 w-24`} /></td>
                          <td className="px-4 py-3">
                            <select value={editingTest.sample_type || ''} onChange={(e) => setEditingTest({ ...editingTest, sample_type: e.target.value })} className={`${inputClass} mt-0`}>
                              <option value="">Select sample type</option>
                              {SAMPLE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                              {editingTest.sample_type && !SAMPLE_TYPES.includes(editingTest.sample_type) && (
                                <option value={editingTest.sample_type}>{editingTest.sample_type}</option>
                              )}
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={Boolean(editingTest.is_active)} onChange={(e) => setEditingTest({ ...editingTest, is_active: e.target.checked })} /> Active</label>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              <button type="button" disabled={saving} onClick={() => saveTest(editingTest)} className={buttonClass}>{saving ? 'Saving...' : 'Save'}</button>
                              <button type="button" onClick={() => setEditingTest(null)} className="rounded-xl border border-line px-3 py-2 text-xs font-bold text-ink/65 hover:bg-mist">Cancel</button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        <tr key={test.id} className="border-b border-line transition-colors hover:bg-paper/50 even:bg-paper/30">
                          <td className="px-4 py-3 font-semibold text-brand-dark">
                            {test.name}
                            {test.short_name && <span className="ml-1.5 text-xs text-ink/45">({test.short_name})</span>}
                          </td>
                          <td className="px-4 py-3 text-ink/70">{test.category_name || test.category || '—'}</td>
                          <td className="px-4 py-3 font-semibold text-ink">Rs. {test.price}</td>
                          <td className="px-4 py-3 text-ink/70">{test.sample_type || '—'}</td>
                          <td className="px-4 py-3">
                            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${test.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-paper text-ink/50'}`}>
                              {test.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              <button type="button" onClick={() => setEditingTest({ ...test })} className="rounded-xl border border-brand/20 px-3 py-2 text-xs font-bold text-brand hover:bg-mist">Edit</button>
                              <button type="button" disabled={saving} onClick={() => deleteTest(test)} className="rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">Delete</button>
                            </div>
                          </td>
                        </tr>
                      )
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Edit modal fields (shown below table when editing) */}
            {editingTest && (
              <div className="rounded-2xl border border-brand/20 bg-mist/50 p-5">
                <h3 className="font-display text-lg font-bold text-brand-dark">Editing: {editingTest.name}</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="text-xs font-bold text-ink/60">Short name<input value={editingTest.short_name || ''} onChange={(e) => setEditingTest({ ...editingTest, short_name: e.target.value })} className={inputClass} /></label>
                  <label className="text-xs font-bold text-ink/60">Turnaround time<input value={editingTest.turnaround || ''} onChange={(e) => setEditingTest({ ...editingTest, turnaround: e.target.value })} className={inputClass} /></label>
                  <label className="text-xs font-bold text-ink/60">Preparation<input value={editingTest.preparation || ''} onChange={(e) => setEditingTest({ ...editingTest, preparation: e.target.value })} className={inputClass} /></label>
                  <label className="text-xs font-bold text-ink/60 sm:col-span-2 lg:col-span-3">Description<textarea value={editingTest.description || ''} onChange={(e) => setEditingTest({ ...editingTest, description: e.target.value })} rows={2} className={inputClass} /></label>
                </div>
              </div>
            )}

            {/* Add test form */}
            <form onSubmit={addTest} className="rounded-2xl border border-dashed border-brand/30 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h3 className="font-display text-lg font-bold text-brand-dark">Add a test</h3>
                <p className="mt-1 text-xs text-ink/55">New tests are added to your catalog immediately.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-xs font-bold text-ink/60">
                  Test name *
                  <input required value={newTest.name} onChange={(e) => setNewTest({ ...newTest, name: e.target.value })} className={inputClass} />
                </label>
                <label className="text-xs font-bold text-ink/60">
                  Short name
                  <input value={newTest.short_name} onChange={(e) => setNewTest({ ...newTest, short_name: e.target.value })} className={inputClass} />
                </label>
                <label className="text-xs font-bold text-ink/60">
                  Category *
                  {testCategories.length > 0 ? (
                    <select required value={newTest.category_id} onChange={(e) => setNewTest({ ...newTest, category_id: e.target.value })} className={inputClass}>
                      <option value="">Select category</option>
                      {testCategories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                      <option value="__new__">+ Add new category...</option>
                    </select>
                  ) : (
                    <input required value={newTest.category_name} onChange={(e) => setNewTest({ ...newTest, category_id: '__new__', category_name: e.target.value })} className={inputClass} placeholder="e.g. Hematology" />
                  )}
                </label>
                {testCategories.length > 0 && newTest.category_id === '__new__' && (
                  <label className="text-xs font-bold text-ink/60">
                    New category name *
                    <input required value={newTest.category_name} onChange={(e) => setNewTest({ ...newTest, category_name: e.target.value })} className={inputClass} placeholder="e.g. Hematology" />
                  </label>
                )}
                <label className="text-xs font-bold text-ink/60">
                  Price (Rs.) *
                  <input type="number" required min="0" value={newTest.price} onChange={(e) => setNewTest({ ...newTest, price: e.target.value })} className={inputClass} />
                </label>
                <label className="text-xs font-bold text-ink/60">
                  Sample type
                  <select value={newTest.sample_type} onChange={(e) => setNewTest({ ...newTest, sample_type: e.target.value })} className={inputClass}>
                    <option value="">Select sample type</option>
                    {SAMPLE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                </label>
                <label className="text-xs font-bold text-ink/60">
                  Turnaround time
                  <input value={newTest.turnaround} onChange={(e) => setNewTest({ ...newTest, turnaround: e.target.value })} className={inputClass} placeholder="e.g. 24 hours" />
                </label>
                <label className="text-xs font-bold text-ink/60">
                  Preparation
                  <input value={newTest.preparation} onChange={(e) => setNewTest({ ...newTest, preparation: e.target.value })} className={inputClass} placeholder="e.g. Fasting required" />
                </label>
                <label className="text-xs font-bold text-ink/60 sm:col-span-2">
                  Description
                  <textarea value={newTest.description} onChange={(e) => setNewTest({ ...newTest, description: e.target.value })} rows={2} className={inputClass} />
                </label>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                <label className="flex items-center gap-2 text-xs font-semibold text-ink/70">
                  <input type="checkbox" checked={Boolean(newTest.is_active)} onChange={(e) => setNewTest({ ...newTest, is_active: e.target.checked })} />
                  Active
                </label>
                <button disabled={saving} className={buttonClass}>{saving ? 'Adding...' : 'Add test'}</button>
              </div>
            </form>
          </section>
        )}

        {/* ═══════════════ DOCTORS ═══════════════ */}
        {!loading && activeTab === 'doctors' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-3.5 shadow-sm">
              <p className="text-sm font-semibold text-ink/70">Total specialists: <strong className="text-ink">{doctors.length}</strong></p>
              <div className="flex items-center gap-2">
                <span className="w-fit rounded-full bg-mist px-3 py-1.5 text-xs font-bold text-brand">{doctors.filter((d) => d.is_active).length} active</span>
                <button type="button" onClick={loadDoctors} className="rounded-xl border border-line px-3.5 py-2 text-xs font-bold text-ink/70 hover:bg-mist">Refresh</button>
              </div>
            </div>

            {doctors.length === 0 ? (
              <p className="rounded-2xl border border-line bg-white p-6 text-sm text-ink/60">No doctors yet. Add your first doctor below.</p>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {doctors.map((doctor) => (
                  editingDoctor?.id === doctor.id ? (
                    <article key={doctor.id} className="rounded-2xl border border-brand/20 bg-white p-5 shadow-sm">
                      <h3 className="mb-4 font-display text-lg font-bold text-brand-dark">Editing doctor</h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-xs font-bold text-ink/60">Name *<input required value={editingDoctor.name} onChange={(e) => setEditingDoctor({ ...editingDoctor, name: e.target.value })} className={inputClass} /></label>
                        <label className="text-xs font-bold text-ink/60">Name (Urdu)<input value={editingDoctor.name_ur || ''} onChange={(e) => setEditingDoctor({ ...editingDoctor, name_ur: e.target.value })} className={inputClass} /></label>
                        <label className="text-xs font-bold text-ink/60">Specialty *<input required value={editingDoctor.specialty} onChange={(e) => setEditingDoctor({ ...editingDoctor, specialty: e.target.value })} className={inputClass} /></label>
                        <label className="text-xs font-bold text-ink/60">Specialty (Urdu)<input value={editingDoctor.specialty_ur || ''} onChange={(e) => setEditingDoctor({ ...editingDoctor, specialty_ur: e.target.value })} className={inputClass} /></label>
                        <label className="text-xs font-bold text-ink/60">Qualification<input value={editingDoctor.qualification || ''} onChange={(e) => setEditingDoctor({ ...editingDoctor, qualification: e.target.value })} className={inputClass} /></label>
                        <label className="text-xs font-bold text-ink/60">Hospital affiliation<input value={editingDoctor.hospital_affiliation || ''} onChange={(e) => setEditingDoctor({ ...editingDoctor, hospital_affiliation: e.target.value })} className={inputClass} /></label>
                        <label className="text-xs font-bold text-ink/60">Timings<input value={editingDoctor.timings || ''} onChange={(e) => setEditingDoctor({ ...editingDoctor, timings: e.target.value })} className={inputClass} /></label>
                        <label className="text-xs font-bold text-ink/60">Timings (Urdu)<input value={editingDoctor.timings_ur || ''} onChange={(e) => setEditingDoctor({ ...editingDoctor, timings_ur: e.target.value })} className={inputClass} /></label>
                        <label className="text-xs font-bold text-ink/60">Phone<input value={editingDoctor.phone || ''} onChange={(e) => setEditingDoctor({ ...editingDoctor, phone: e.target.value })} className={inputClass} /></label>
                        <label className="text-xs font-bold text-ink/60">Display order<input type="number" value={editingDoctor.display_order || 0} onChange={(e) => setEditingDoctor({ ...editingDoctor, display_order: e.target.value })} className={inputClass} /></label>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                        <div className="flex gap-4">
                          <label className="flex items-center gap-2 text-xs font-semibold text-ink/70"><input type="checkbox" checked={Boolean(editingDoctor.is_featured)} onChange={(e) => setEditingDoctor({ ...editingDoctor, is_featured: e.target.checked })} /> Featured</label>
                          <label className="flex items-center gap-2 text-xs font-semibold text-ink/70"><input type="checkbox" checked={Boolean(editingDoctor.is_active)} onChange={(e) => setEditingDoctor({ ...editingDoctor, is_active: e.target.checked })} /> Active</label>
                        </div>
                        <div className="flex gap-2">
                          <button type="button" disabled={saving} onClick={() => saveDoctor(editingDoctor)} className={buttonClass}>{saving ? 'Saving...' : 'Save'}</button>
                          <button type="button" onClick={() => setEditingDoctor(null)} className="rounded-xl border border-line px-3 py-2 text-xs font-bold text-ink/65 hover:bg-mist">Cancel</button>
                        </div>
                      </div>
                    </article>
                  ) : (
                    <article key={doctor.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mist font-display text-lg font-bold text-brand">{doctor.name.slice(0, 1)}</span>
                          <div>
                            <h3 className="font-display text-lg font-bold text-brand-dark">{doctor.name}</h3>
                            {doctor.name_ur && <p className="text-sm text-ink/55" dir="rtl">{doctor.name_ur}</p>}
                            <p className="mt-1 text-xs text-ink/60">{doctor.specialty}{doctor.qualification ? ` · ${doctor.qualification}` : ''}</p>
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          {doctor.is_featured && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">Featured</span>}
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${doctor.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-paper text-ink/50'}`}>
                            {doctor.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                      {(doctor.hospital_affiliation || doctor.timings || doctor.phone) && (
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-xs text-ink/60">
                          {doctor.hospital_affiliation && <span>{doctor.hospital_affiliation}</span>}
                          {doctor.timings && <span>🕐 {doctor.timings}</span>}
                          {doctor.phone && <a href={`tel:${doctor.phone}`} className="font-semibold text-brand hover:underline">{doctor.phone}</a>}
                        </div>
                      )}
                      <div className="mt-3 flex gap-2 border-t border-line pt-3">
                        <button type="button" onClick={() => setEditingDoctor({ ...doctor })} className="rounded-xl border border-brand/20 px-3 py-2 text-xs font-bold text-brand hover:bg-mist">Edit</button>
                        <button type="button" disabled={saving} onClick={() => deleteDoctor(doctor)} className="rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">Delete</button>
                      </div>
                    </article>
                  )
                ))}
              </div>
            )}

            {/* Add doctor form */}
            <form onSubmit={addDoctor} className="rounded-2xl border border-dashed border-brand/30 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h3 className="font-display text-lg font-bold text-brand-dark">Add a doctor</h3>
                <p className="mt-1 text-xs text-ink/55">New doctors are added to your directory immediately.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-xs font-bold text-ink/60">Name *<input required value={newDoctor.name} onChange={(e) => setNewDoctor({ ...newDoctor, name: e.target.value })} className={inputClass} /></label>
                <label className="text-xs font-bold text-ink/60">Name (Urdu)<input value={newDoctor.name_ur} onChange={(e) => setNewDoctor({ ...newDoctor, name_ur: e.target.value })} className={inputClass} /></label>
                <label className="text-xs font-bold text-ink/60">Specialty *<input required value={newDoctor.specialty} onChange={(e) => setNewDoctor({ ...newDoctor, specialty: e.target.value })} className={inputClass} /></label>
                <label className="text-xs font-bold text-ink/60">Specialty (Urdu)<input value={newDoctor.specialty_ur} onChange={(e) => setNewDoctor({ ...newDoctor, specialty_ur: e.target.value })} className={inputClass} /></label>
                <label className="text-xs font-bold text-ink/60">Qualification<input value={newDoctor.qualification} onChange={(e) => setNewDoctor({ ...newDoctor, qualification: e.target.value })} className={inputClass} /></label>
                <label className="text-xs font-bold text-ink/60">Hospital affiliation<input value={newDoctor.hospital_affiliation} onChange={(e) => setNewDoctor({ ...newDoctor, hospital_affiliation: e.target.value })} className={inputClass} /></label>
                <label className="text-xs font-bold text-ink/60">Timings<input value={newDoctor.timings} onChange={(e) => setNewDoctor({ ...newDoctor, timings: e.target.value })} className={inputClass} placeholder="e.g. Mon-Fri 5-8 PM" /></label>
                <label className="text-xs font-bold text-ink/60">Timings (Urdu)<input value={newDoctor.timings_ur} onChange={(e) => setNewDoctor({ ...newDoctor, timings_ur: e.target.value })} className={inputClass} /></label>
                <label className="text-xs font-bold text-ink/60">Phone<input value={newDoctor.phone} onChange={(e) => setNewDoctor({ ...newDoctor, phone: e.target.value })} className={inputClass} /></label>
                <label className="text-xs font-bold text-ink/60">Display order<input type="number" value={newDoctor.display_order} onChange={(e) => setNewDoctor({ ...newDoctor, display_order: e.target.value })} className={inputClass} /></label>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-xs font-semibold text-ink/70"><input type="checkbox" checked={Boolean(newDoctor.is_featured)} onChange={(e) => setNewDoctor({ ...newDoctor, is_featured: e.target.checked })} /> Featured</label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-ink/70"><input type="checkbox" checked={Boolean(newDoctor.is_active)} onChange={(e) => setNewDoctor({ ...newDoctor, is_active: e.target.checked })} /> Active</label>
                </div>
                <button disabled={saving} className={buttonClass}>{saving ? 'Adding...' : 'Add doctor'}</button>
              </div>
            </form>
          </section>
        )}

        {/* ═══════════════ CONTACTS ═══════════════ */}
        {!loading && activeTab === 'contacts' && (
          <section className="space-y-5">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
              <div>
                <h2 className="font-display text-xl font-bold text-brand-dark">Patient inquiries</h2>
                <p className="mt-1 text-sm text-ink/60">Search messages and follow up by phone, email or WhatsApp.</p>
                <p className="mt-2 text-xs font-semibold text-brand">{visibleContacts.length} of {contacts.length} messages</p>
              </div>
              <label className="relative block w-full sm:max-w-sm">
                <span className="sr-only">Search contact messages</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.8" /><path strokeLinecap="round" d="m16 16 4.5 4.5" />
                </svg>
                <input type="search" value={contactFilter} onChange={(event) => setContactFilter(event.target.value)} placeholder="Search name, phone or message" className={`${inputClass} mt-0 pl-9`} />
              </label>
            </div>
            {contacts.length === 0 ? (
              <div className="rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-sm">
                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-mist text-brand"><AdminIcon name="contacts" /></span>
                <h3 className="mt-4 font-display text-lg font-bold text-brand-dark">No inquiries yet</h3>
                <p className="mt-1 text-sm text-ink/55">Website contact form messages will appear here.</p>
              </div>
            ) : visibleContacts.length === 0 ? (
              <div className="rounded-2xl border border-line bg-white px-6 py-10 text-center shadow-sm">
                <h3 className="font-display text-lg font-bold text-brand-dark">No matching messages</h3>
                <p className="mt-1 text-sm text-ink/55">Try a different name, email, phone number or keyword.</p>
                <button type="button" onClick={() => setContactFilter('')} className="mt-4 text-sm font-bold text-brand hover:underline">Clear search</button>
              </div>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {visibleContacts.map((contact) => {
                  const rawPhoneDigits = contact.phone.replace(/\D/g, '');
                  const phoneDigits = rawPhoneDigits.startsWith('0')
                    ? `92${rawPhoneDigits.slice(1)}`
                    : rawPhoneDigits;
                  return (
                    <article key={contact.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                      <div className="flex items-start gap-3">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mist font-display text-lg font-bold text-brand">{contact.name.slice(0, 1)}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="font-display text-lg font-bold text-brand-dark">{contact.name}</h3>
                              <p className="mt-1 text-xs text-ink/50">{new Date(contact.created_at).toLocaleString()}</p>
                            </div>
                            <div className="flex gap-2">
                              <a href={`tel:${contact.phone}`} className="rounded-xl border border-line px-3 py-2 text-xs font-bold text-brand-dark hover:bg-mist">Call</a>
                              <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noreferrer" className="rounded-xl bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-700">WhatsApp</a>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-sm">
                        <a href={`tel:${contact.phone}`} className="font-semibold text-ink hover:text-brand">{contact.phone}</a>
                        {contact.email && <a href={`mailto:${contact.email}`} className="text-brand hover:underline">{contact.email}</a>}
                      </div>
                      <p className="mt-3 whitespace-pre-wrap rounded-xl bg-paper p-4 text-sm leading-6 text-ink/75">{contact.message}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ═══════════════ REQUESTS ═══════════════ */}
        {!loading && activeTab === 'requests' && (
          <section className="space-y-5">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
              <div>
                <h2 className="font-display text-xl font-bold text-brand-dark">Service requests</h2>
                <p className="mt-1 text-sm text-ink/60">Home sampling, appointment and digital quote requests from your forms.</p>
                <p className="mt-2 text-xs font-semibold text-brand">{filteredRequests.length} of {requests.length} requests</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <label className="text-xs font-bold text-ink/60">
                  Type
                  <select value={requestTypeFilter} onChange={(e) => setRequestTypeFilter(e.target.value)} className={`${inputClass} sm:w-auto`}>
                    <option value="">All types</option>
                    <option value="home_sampling">Home sampling</option>
                    <option value="appointment">Appointment</option>
                    <option value="digital_quote">Digital quote</option>
                  </select>
                </label>
                <label className="text-xs font-bold text-ink/60">
                  Status
                  <select value={requestStatusFilter} onChange={(e) => setRequestStatusFilter(e.target.value)} className={`${inputClass} sm:w-auto`}>
                    <option value="">All statuses</option>
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="done">Done</option>
                  </select>
                </label>
                <div className="flex items-end">
                  <button type="button" onClick={loadRequests} className="rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-ink/70 hover:bg-paper">Refresh</button>
                </div>
              </div>
            </div>

            {requests.length === 0 ? (
              <div className="rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-sm">
                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-mist text-brand"><AdminIcon name="requests" /></span>
                <h3 className="mt-4 font-display text-lg font-bold text-brand-dark">No requests yet</h3>
                <p className="mt-1 text-sm text-ink/55">Service request submissions will appear here.</p>
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="rounded-2xl border border-line bg-white px-6 py-10 text-center shadow-sm">
                <h3 className="font-display text-lg font-bold text-brand-dark">No matching requests</h3>
                <p className="mt-1 text-sm text-ink/55">Try changing the type or status filter.</p>
                <button type="button" onClick={() => { setRequestTypeFilter(''); setRequestStatusFilter(''); }} className="mt-4 text-sm font-bold text-brand hover:underline">Clear filters</button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRequests.map((req) => (
                  <article key={req.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mist font-display text-lg font-bold text-brand">{(req.name || '?').slice(0, 1)}</span>
                        <div>
                          <h3 className="font-display text-lg font-bold text-brand-dark">{req.name || 'Unknown'}</h3>
                          <p className="mt-1 text-xs text-ink/50">{new Date(req.created_at).toLocaleString()}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-bold text-brand capitalize">{(req.request_type || req.type || '').replace(/_/g, ' ')}</span>
                            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize ${statusBadge(req.status)}`}>{(req.status || 'new').replace(/_/g, ' ')}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Assign to Doctor or Field Staff"
                          disabled={saving}
                          value={req.assigned_to_user_id || ''}
                          onChange={(e) => updateRequestStatus(req.id, req.status === 'new' ? 'assigned' : req.status, e.target.value || null)}
                          className="rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold text-ink"
                        >
                          <option value="">Assign Doctor / Field Staff...</option>
                          {portalUsers.filter((u) => u.is_active && u.role === 'doctor').length > 0 && (
                            <optgroup label="Doctors">
                              {portalUsers.filter((u) => u.is_active && u.role === 'doctor').map((doc) => (
                                <option key={doc.id} value={doc.id}>Dr. {doc.full_name} ({doc.user_code})</option>
                              ))}
                            </optgroup>
                          )}
                          {portalUsers.filter((u) => u.is_active && u.role === 'field_staff').length > 0 && (
                            <optgroup label="Home-Sampling / Field Staff">
                              {portalUsers.filter((u) => u.is_active && u.role === 'field_staff').map((fs) => (
                                <option key={fs.id} value={fs.id}>{fs.full_name} ({fs.user_code})</option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                        {req.status !== 'contacted' && (
                          <button type="button" disabled={saving} onClick={() => updateRequestStatus(req.id, 'contacted')} className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700 hover:bg-sky-100">
                            Mark contacted
                          </button>
                        )}
                        {req.status !== 'done' && (
                          <button type="button" disabled={saving} onClick={() => updateRequestStatus(req.id, 'done')} className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100">
                            Mark done
                          </button>
                        )}
                        {req.status === 'done' && (
                          <button type="button" disabled={saving} onClick={() => updateRequestStatus(req.id, 'new')} className="rounded-xl border border-line px-3 py-2 text-xs font-bold text-ink/65 hover:bg-mist">
                            Reopen
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-3">
                      {req.phone && (
                        <div>
                          <p className="text-[11px] font-semibold text-ink/45">Phone</p>
                          <a href={`tel:${req.phone}`} className="mt-1 text-sm font-semibold text-ink hover:text-brand">{req.phone}</a>
                        </div>
                      )}
                      {req.email && (
                        <div>
                          <p className="text-[11px] font-semibold text-ink/45">Email</p>
                          <a href={`mailto:${req.email}`} className="mt-1 text-sm text-brand hover:underline">{req.email}</a>
                        </div>
                      )}
                      {req.area && (
                        <div>
                          <p className="text-[11px] font-semibold text-ink/45">Area</p>
                          <p className="mt-1 text-sm text-ink/75">{req.area}</p>
                        </div>
                      )}
                      {req.preferred_time && (
                        <div>
                          <p className="text-[11px] font-semibold text-ink/45">Preferred time</p>
                          <p className="mt-1 text-sm text-ink/75">{req.preferred_time}</p>
                        </div>
                      )}
                      {req.subject && (
                        <div>
                          <p className="text-[11px] font-semibold text-ink/45">Subject</p>
                          <p className="mt-1 text-sm text-ink/75">{req.subject}</p>
                        </div>
                      )}
                    </div>
                    {req.details && (
                      <p className="mt-3 whitespace-pre-wrap rounded-xl bg-paper p-4 text-sm leading-6 text-ink/75">{req.details}</p>
                    )}
                    {req.staff_notes && (
                      <p className="mt-2 whitespace-pre-wrap rounded-xl border border-brand/20 bg-mist/60 px-4 py-3 text-xs font-medium text-brand-dark">
                        <strong>Doctor / Staff Note:</strong> {req.staff_notes}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ═══════════════ CALENDAR ═══════════════ */}
        {!loading && activeTab === 'calendar' && (
          <AdminCalendar requests={requests} onRefresh={loadRequests} />
        )}

        {/* ═══════════════ REVIEWS ═══════════════ */}
        {!loading && activeTab === 'reviews' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-3.5 shadow-sm">
              <p className="text-sm font-semibold text-ink/70">Total reviews: <strong className="text-ink">{reviews.length}</strong></p>
              <div className="flex items-center gap-2">
                <span className="w-fit rounded-full bg-mist px-3 py-1.5 text-xs font-bold text-brand">{reviews.filter((r) => r.is_published).length} published</span>
                <button type="button" onClick={loadReviews} className="rounded-xl border border-line px-3.5 py-2 text-xs font-bold text-ink/70 hover:bg-mist">Refresh</button>
              </div>
            </div>

            {reviews.length === 0 ? (
              <p className="rounded-2xl border border-line bg-white p-6 text-sm text-ink/60">No reviews yet. Add your first review below.</p>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {reviews.map((review) => (
                  <article key={review.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mist font-display text-lg font-bold text-brand">{review.reviewer_name.slice(0, 1)}</span>
                        <div>
                          <h3 className="font-bold text-brand-dark">{review.reviewer_name}</h3>
                          <p className="mt-0.5 text-xs text-ink/50 capitalize">{review.division || 'lab'} division</p>
                          <div className="mt-1.5"><StarRating rating={review.rating} /></div>
                        </div>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${review.is_published ? 'bg-emerald-50 text-emerald-700' : 'bg-paper text-ink/50'}`}>
                        {review.is_published ? 'Published' : 'Draft'}
                      </span>
                    </div>
                    {review.comment && (
                      <p className="mt-3 whitespace-pre-wrap rounded-xl bg-paper p-4 text-sm leading-6 text-ink/75">{review.comment}</p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                      <button type="button" disabled={saving} onClick={() => toggleReviewPublished(review)} className={`rounded-xl border px-3 py-2 text-xs font-bold ${review.is_published ? 'border-amber-200 text-amber-700 hover:bg-amber-50' : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'}`}>
                        {review.is_published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button type="button" disabled={saving} onClick={() => deleteReview(review)} className="rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">Delete</button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Add review form */}
            <form onSubmit={addReview} className="rounded-2xl border border-dashed border-brand/30 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h3 className="font-display text-lg font-bold text-brand-dark">Add a review</h3>
                <p className="mt-1 text-xs text-ink/55">New reviews are saved as drafts. Publish them to show on your website.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-xs font-bold text-ink/60">
                  Reviewer name *
                  <input required value={newReview.reviewer_name} onChange={(e) => setNewReview({ ...newReview, reviewer_name: e.target.value })} className={inputClass} />
                </label>
                <label className="text-xs font-bold text-ink/60">
                  Division
                  <select value={newReview.division} onChange={(e) => setNewReview({ ...newReview, division: e.target.value })} className={inputClass}>
                    <option value="lab">Lab</option>
                    <option value="digital">Digital</option>
                  </select>
                </label>
                <div className="text-xs font-bold text-ink/60">
                  Rating
                  <div className="mt-2"><StarInput value={newReview.rating} onChange={(val) => setNewReview({ ...newReview, rating: val })} /></div>
                </div>
                <label className="text-xs font-bold text-ink/60 sm:col-span-2 lg:col-span-3">
                  Comment
                  <textarea value={newReview.comment} onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })} rows={3} className={inputClass} />
                </label>
              </div>
              <div className="mt-4 flex justify-end border-t border-line pt-4">
                <button disabled={saving} className={buttonClass}>{saving ? 'Adding...' : 'Add review'}</button>
              </div>
            </form>
          </section>
        )}

        {/* ═══════════════ ATTENDANCE ═══════════════ */}
        {!loading && activeTab === 'attendance' && (
          <section className="space-y-5">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
              <div>
                <h2 className="font-display text-xl font-bold text-brand-dark">Live team attendance</h2>
                <p className="mt-1 text-sm text-ink/60">Attendance is recorded automatically from employee check-in, breaks and check-out.</p>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-sm font-semibold text-ink">
                  Attendance date
                  <input type="date" value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} className={`${inputClass} sm:w-auto`} />
                </label>
                <button type="button" onClick={loadAttendance} className="rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-ink/70 hover:bg-paper">Refresh</button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              {[
                ['Checked in', checkedInToday, 'bg-emerald-50 text-emerald-700'],
                ['On break', onBreakToday, 'bg-amber-50 text-amber-700'],
                ['Checked out', checkedOutToday, 'bg-sky-50 text-sky-700'],
                ['Not started', Math.max(attendance.length - checkedInToday, 0), 'bg-paper text-ink/60'],
              ].map(([label, count, color]) => (
                <div key={label} className="flex items-center justify-between rounded-2xl border border-line bg-white p-4 shadow-sm">
                  <span className="text-sm font-semibold text-ink/65">{label}</span>
                  <span className={`rounded-xl px-3 py-1.5 font-display text-xl font-bold ${color}`}>{count}</span>
                </div>
              ))}
            </div>

            <div className={`rounded-2xl border p-4 sm:p-5 ${networkInfo?.configured ? 'border-emerald-200 bg-emerald-50/70' : 'border-amber-200 bg-amber-50/70'}`}>
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-bold text-brand-dark">Office Wi-Fi access</p>
                  <p className="mt-1 text-xs leading-5 text-ink/65">
                    This device is reaching the server from <span className="font-bold">{networkInfo?.client_ip || 'IP unavailable'}</span>.
                    {networkInfo?.configured
                      ? ' Employee clock access is restricted to the configured office network.'
                      : ' Configure ATTENDANCE_ALLOWED_CIDRS in the server .env before employees can clock in.'}
                  </p>
                </div>
                <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${networkInfo?.configured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                  {networkInfo?.configured ? 'Network restriction active' : 'Setup required'}
                </span>
              </div>
            </div>

            <form onSubmit={addEmployee} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h3 className="font-display text-lg font-bold text-brand-dark">Add a team member</h3>
                <p className="mt-1 text-xs text-ink/55">A unique employee code and one-time PIN are generated automatically.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
                <label className="text-xs font-bold text-ink/60">Employee name<input required value={newEmployee.name} onChange={(event) => setNewEmployee({ ...newEmployee, name: event.target.value })} className={inputClass} /></label>
                <label className="text-xs font-bold text-ink/60">Phone (optional)<input value={newEmployee.phone} onChange={(event) => setNewEmployee({ ...newEmployee, phone: event.target.value })} className={inputClass} /></label>
                <label className="text-xs font-bold text-ink/60">Job title (optional)<input value={newEmployee.job_title} onChange={(event) => setNewEmployee({ ...newEmployee, job_title: event.target.value })} className={inputClass} /></label>
                <button disabled={saving} className={buttonClass}>Add employee</button>
              </div>
            </form>

            {issuedCredential && (
              <div role="status" className="rounded-2xl border border-brand/20 bg-mist p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand">One-time credentials · share privately</p>
                    <p className="mt-2 text-sm text-ink/70">Employee code <strong className="text-brand-dark">{issuedCredential.id}</strong></p>
                    <p className="mt-1 font-mono text-2xl font-bold tracking-[0.2em] text-brand-dark">{issuedCredential.pin}</p>
                    <p className="mt-1 text-xs text-ink/55">The PIN is hashed in the database and cannot be viewed again. Reset it if it is lost.</p>
                  </div>
                  <button type="button" onClick={() => setIssuedCredential(null)} className="w-fit rounded-xl border border-brand/20 px-4 py-2 text-sm font-bold text-brand hover:bg-white">Dismiss</button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <h3 className="font-display text-lg font-bold text-brand-dark">Today's employee records</h3>
                <p className="mt-1 text-xs text-ink/55">{attendance.length} active {attendance.length === 1 ? 'employee' : 'employees'} · no manual punch editing</p>
              </div>
              {attendance.length === 0 && <p className="rounded-2xl border border-line bg-white p-5 text-sm text-ink/60">Add an active employee to start recording attendance.</p>}
              {attendance.map((row) => {
                const employee = employees.find((item) => item.id === row.employee_id);
                const currentStatus = row.check_out_at
                  ? 'Checked out'
                  : row.active_break_started_at
                    ? `On ${row.active_break_type} break`
                    : row.check_in_at
                      ? 'On shift'
                      : 'Not checked in';
                return (
                  <article key={row.employee_id} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div className="flex items-center gap-3">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mist font-display text-lg font-bold text-brand">{row.name.slice(0, 1)}</span>
                        <div>
                          <p className="font-bold text-brand-dark">{row.name}</p>
                          <p className="text-xs text-ink/55">{row.job_title || 'Employee'} · Code {row.employee_id}</p>
                          <span className={`mt-1.5 inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${row.check_in_at ? 'bg-emerald-50 text-emerald-700' : 'bg-paper text-ink/55'}`}>
                            {currentStatus}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-lg px-3 py-2 text-xs font-semibold ${row.has_pin ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                          {row.has_pin ? 'PIN ready' : 'PIN required'}
                        </span>
                        {employee && (
                          <button type="button" disabled={saving} onClick={() => resetEmployeePin(employee)} className="rounded-xl border border-brand/20 px-3 py-2 text-xs font-bold text-brand hover:bg-mist">
                            {row.has_pin ? 'Reset PIN' : 'Generate PIN'}
                          </button>
                        )}
                        {employee && (
                          <button type="button" disabled={saving} onClick={() => saveEmployee({ ...employee, is_active: 0 })} className="rounded-xl border border-line px-3 py-2 text-xs font-bold text-ink/65 hover:bg-mist">
                            Deactivate
                          </button>
                        )}
                    </div>
                    </div>
                    <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-4">
                      <div><p className="text-[11px] font-semibold text-ink/45">Check in</p><p className="mt-1 text-sm font-bold text-brand-dark">{formatAttendanceTime(row.check_in_at)}</p></div>
                      <div><p className="text-[11px] font-semibold text-ink/45">Check out</p><p className="mt-1 text-sm font-bold text-brand-dark">{formatAttendanceTime(row.check_out_at)}</p></div>
                      <div><p className="text-[11px] font-semibold text-ink/45">Break duration</p><p className="mt-1 text-sm font-bold text-brand-dark">{row.total_break_seconds ? `${Math.floor(row.total_break_seconds / 3600)}h ${Math.floor((row.total_break_seconds % 3600) / 60)}m` : '0m'}</p></div>
                      <div><p className="text-[11px] font-semibold text-ink/45">Net shift</p><p className="mt-1 text-sm font-bold text-brand-dark">{formatAttendanceDuration(row)}</p></div>
                    </div>
                    {row.events?.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                        {row.events.map((event) => (
                          <span key={event.id} title={event.source_ip ? `Network IP: ${event.source_ip}` : undefined} className="rounded-lg bg-paper px-3 py-2 text-xs text-ink/65">
                            <strong className="capitalize text-brand-dark">{event.event_type.replace('_', ' ')}</strong>
                            {event.break_type && ` · ${event.break_type}`}
                            {' · '}{formatAttendanceTime(event.occurred_at)}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
            {employees.some((employee) => !Number(employee.is_active)) && (
              <div className="mt-8">
                <h3 className="font-display text-lg font-bold text-brand-dark">Inactive employees</h3>
                <div className="mt-3 space-y-2">
                  {employees.filter((employee) => !Number(employee.is_active)).map((employee) => (
                    <div key={employee.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-4">
                      <div>
                        <p className="font-semibold text-ink">{employee.name}</p>
                        <p className="text-xs text-ink/55">{employee.job_title || 'Employee'}</p>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => saveEmployee({ ...employee, is_active: 1 })}
                        className="rounded-xl border border-brand/20 px-4 py-2 text-sm font-bold text-brand hover:bg-mist"
                      >
                        Reactivate
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ═══════════════ ANALYTICS ═══════════════ */}
        {!loading && activeTab === 'analytics' && (
          <AdminAnalytics analytics={analytics} onRefresh={loadAnalytics} />
        )}

        {/* ═══════════════ CHAT LOGS ═══════════════ */}
        {!loading && activeTab === 'chatLogs' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-5 shadow-sm">
              <div>
                <h2 className="font-display text-lg font-bold text-brand-dark">Chatbot Question Logs</h2>
                <p className="text-xs text-ink/60">Track questions visitors asked Manahil so you can expand the knowledge base.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { setChatLogsFilter('unmatched'); loadChatLogs('unmatched'); }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold ${chatLogsFilter === 'unmatched' ? 'bg-brand text-white' : 'border border-line bg-paper text-ink'}`}
                >
                  Unanswered Only
                </button>
                <button
                  type="button"
                  onClick={() => { setChatLogsFilter('all'); loadChatLogs('all'); }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold ${chatLogsFilter === 'all' ? 'bg-brand text-white' : 'border border-line bg-paper text-ink'}`}
                >
                  All Logs
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
              {chatLogs.length === 0 ? (
                <p className="text-sm text-ink/55">No chat logs recorded for this filter yet.</p>
              ) : (
                <div className="divide-y divide-line">
                  {chatLogs.map((log) => (
                    <div key={log.id} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-sm font-semibold text-ink">{log.message}</p>
                        <p className="mt-0.5 text-xs text-ink/50">
                          Language: <span className="font-mono uppercase">{log.lang}</span> ·{' '}
                          <span className={log.matched ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                            {log.matched ? 'Matched' : 'Unanswered (Fallback)'}
                          </span>
                        </p>
                      </div>
                      <span className="text-xs text-ink/45">
                        {log.created_at ? new Date(log.created_at).toLocaleString() : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ═══════════════ USERS & ROLES (RBAC) ═══════════════ */}
        {!loading && activeTab === 'users' && (
          <section className="space-y-6">
            {issuedUserCred && (
              <div role="status" className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-900">Portal Account Ready (Share with user)</p>
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {issuedUserCred.user.full_name} ({issuedUserCred.user.role}) — ID: <strong className="text-brand">{issuedUserCred.user.user_code}</strong> · PIN: <strong className="text-brand">{issuedUserCred.issued_pin}</strong>
                  </p>
                </div>
                <button type="button" onClick={() => setIssuedUserCred(null)} className="rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-bold text-ink">
                  Dismiss
                </button>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                setError('');
                setNotice('');
                try {
                  const payload = { ...newUser, employee_id: newUser.employee_id ? Number(newUser.employee_id) : null };
                  const res = await api('/admin/users', { method: 'POST', body: JSON.stringify(payload) });
                  setIssuedUserCred(res);
                  setNewUser({ full_name: '', role: 'staff', user_code: '', phone: '', email: '', pin: '', employee_id: '' });
                  setNotice(`User ${res.user.user_code} created.`);
                  await loadPortalUsers();
                } catch (err) {
                  setError(err.message);
                } finally {
                  setSaving(false);
                }
              }}
              className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"
            >
              <h3 className="font-display text-lg font-bold text-brand-dark">Create Portal User (ID & PIN)</h3>
              <p className="mt-1 text-xs text-ink/60">No public registration exists. Only Admin creates accounts for Staff, Field Team, Doctors, Patients & Spirit Digital IT Team.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-bold text-ink/70">Full Name *</label>
                  <input type="text" required value={newUser.full_name} onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })} className={inputClass} placeholder="e.g. Ali Raza" />
                </div>
                <div>
                  <label className="text-xs font-bold text-ink/70">Role *</label>
                  <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className={inputClass}>
                    <option value="staff">Reception / Lab Staff</option>
                    <option value="field_staff">Home-Sampling / Field Staff</option>
                    <option value="doctor">Doctor</option>
                    <option value="patient">Patient</option>
                    <option value="digital">Spirit Digital Solution (IT / Dev)</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-ink/70">User ID (optional, auto if empty)</label>
                  <input type="text" value={newUser.user_code} onChange={(e) => setNewUser({ ...newUser, user_code: e.target.value.toUpperCase() })} className={inputClass} placeholder="e.g. STF-101" />
                </div>
                <div>
                  <label className="text-xs font-bold text-ink/70">Phone</label>
                  <input type="text" value={newUser.phone} onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })} className={inputClass} placeholder="03XX-XXXXXXX" />
                </div>
                <div>
                  <label className="text-xs font-bold text-ink/70">Email (optional)</label>
                  <input type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className={inputClass} placeholder="user@example.com" />
                </div>
                <div>
                  <label className="text-xs font-bold text-ink/70">PIN (4-8 digits, auto if empty)</label>
                  <input type="text" inputMode="numeric" value={newUser.pin} onChange={(e) => setNewUser({ ...newUser, pin: e.target.value })} className={inputClass} placeholder="Auto-generated" />
                </div>
                {['staff', 'field_staff', 'doctor', 'digital'].includes(newUser.role) && (
                  <div className="sm:col-span-3">
                    <label className="text-xs font-bold text-ink/70">Link Existing Employee for Attendance (optional — auto-created if empty)</label>
                    <select value={newUser.employee_id} onChange={(e) => setNewUser({ ...newUser, employee_id: e.target.value })} className={inputClass}>
                      <option value="">Auto-create linked attendance profile</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>#{emp.id} — {emp.name} ({emp.job_title || 'Staff'})</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <button type="submit" disabled={saving} className={buttonClass}>
                  {saving ? 'Creating...' : 'Create User & Issue PIN'}
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-brand-dark">Portal Users ({portalUsers.length})</h3>
                <select value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)} className="rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold">
                  <option value="">All Roles</option>
                  <option value="staff">Staff</option>
                  <option value="field_staff">Field Staff</option>
                  <option value="doctor">Doctor</option>
                  <option value="patient">Patient</option>
                  <option value="digital">Spirit Digital (IT)</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="mt-4 divide-y divide-line">
                {portalUsers.filter((u) => !userRoleFilter || u.role === userRoleFilter).map((u) => (
                  <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-bold text-brand">{u.user_code}</span>
                        <span className="text-sm font-bold text-ink">{u.full_name}</span>
                        <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-bold uppercase text-ink/70">{u.role.replace('_', ' ')}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                          {u.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      {u.phone && <p className="mt-0.5 text-xs text-ink/60">{u.phone}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={async () => {
                          setSaving(true);
                          try {
                            await api(`/admin/users/${u.id}`, { method: 'PUT', body: JSON.stringify({ is_active: !u.is_active }) });
                            await loadPortalUsers();
                          } catch (err) { setError(err.message); } finally { setSaving(false); }
                        }}
                        className="rounded-xl border border-line px-3 py-1.5 text-xs font-bold text-ink hover:bg-mist"
                      >
                        {u.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={async () => {
                          setSaving(true);
                          try {
                            const res = await api(`/admin/users/${u.id}/reset-pin`, { method: 'POST', body: JSON.stringify({}) });
                            setIssuedUserCred(res);
                          } catch (err) { setError(err.message); } finally { setSaving(false); }
                        }}
                        className="rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-dark"
                      >
                        Reset PIN
                      </button>
                    </div>
                  </div>
                ))}
                {portalUsers.length === 0 && (
                  <p className="py-4 text-sm text-ink/55">No portal users created yet. Use the form above to issue IDs & PINs.</p>
                )}
              </div>
            </div>
          </section>
        )}

      </main>
    </div>
    </div>
  );
}

export default function Admin() {
  const [status, setStatus] = useState('checking');
  const [admin, setAdmin] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    api('/admin/session')
      .then((session) => {
        if (active) {
          setAdmin(session.username);
          setStatus('signed-in');
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError);
          setStatus('signed-out');
        }
      });
    return () => { active = false; };
  }, []);

  const logout = async () => {
    try {
      await api('/admin/logout', { method: 'POST' });
      setAdmin(null);
      setError(null);
      setStatus('signed-out');
    } catch (requestError) {
      setError(requestError);
      setStatus('signed-out');
    } finally {
      setAdmin(null);
    }
  };

  return (
    <div className="min-h-screen bg-paper">
      {status === 'checking' && <p role="status" className="p-8 text-center text-sm text-ink/60">Checking admin session...</p>}
      {status === 'signed-out' && <AdminLogin initialError={error} onLogin={(username) => { setAdmin(username); setError(null); setStatus('signed-in'); }} />}
      {status === 'signed-in' && <AdminDashboard username={admin} onLogout={logout} />}
    </div>
  );
}
