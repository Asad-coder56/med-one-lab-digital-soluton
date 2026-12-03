import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  LogOut,
  FileText,
  Upload,
  Download,
  ClipboardList,
  Stethoscope,
  Truck,
  Code2,
  UserCheck,
  Lock,
  Clock,
  CheckCircle2,
  AlertCircle,
  LayoutDashboard,
  Menu,
  X,
  Calendar,
  Phone,
  Search,
  RefreshCw,
  MapPin,
  ArrowRight,
} from 'lucide-react';
import { api } from '../usecontext/api.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';
import Layout from '../components/Layout.jsx';
import OnboardingModal from '../components/OnboardingModal.jsx';
import ReportDownload from '../components/ReportDownload.jsx';
import { toast } from '../components/Toast.jsx';
import { useOnboarding } from '../hooks/useOnboarding.js';
import { PORTAL_STEPS } from '../data/onboardingSteps.jsx';

const ROLE_META = {
  admin: { label: 'Admin / Owner', icon: Shield },
  staff: { label: 'Reception & Lab Staff', icon: ClipboardList },
  field_staff: { label: 'Home-Sampling Staff', icon: Truck },
  doctor: { label: 'Doctor Portal', icon: Stethoscope },
  patient: { label: 'Patient Portal', icon: UserCheck },
  digital: { label: 'Spirit Digital Solution', icon: Code2 },
};

const ROLE_TABS = {
  admin: [
    { id: 'overview', title: 'Overview', desc: 'Workspace summary', icon: LayoutDashboard },
    { id: 'requests', title: 'All Requests', desc: 'Bookings & quotes', icon: ClipboardList },
    { id: 'reports', title: 'Lab Reports', desc: 'Upload & manage PDFs', icon: FileText },
  ],
  staff: [
    { id: 'overview', title: 'Overview', desc: 'Lab desk summary', icon: LayoutDashboard },
    { id: 'requests', title: 'Bookings & Requests', desc: 'Assign & update status', icon: ClipboardList },
    { id: 'reports', title: 'Lab Reports', desc: 'Upload patient PDFs', icon: Upload },
    { id: 'attendance', title: 'Attendance', desc: 'Check-in, breaks & check-out', icon: Clock },
  ],
  field_staff: [
    { id: 'overview', title: 'Overview', desc: 'Today’s field summary', icon: LayoutDashboard },
    { id: 'visits', title: 'Assigned Visits', desc: 'Home sample collection', icon: Truck },
    { id: 'attendance', title: 'Attendance', desc: 'Check-in, breaks & check-out', icon: Clock },
  ],
  doctor: [
    { id: 'overview', title: 'Overview', desc: 'Clinic & report summary', icon: LayoutDashboard },
    { id: 'appointments', title: 'Appointments', desc: 'Patient consultations', icon: Calendar },
    { id: 'reports', title: 'Lab Reports', desc: 'Assigned patient results', icon: FileText },
    { id: 'attendance', title: 'Attendance', desc: 'Check-in, breaks & check-out', icon: Clock },
  ],
  patient: [
    { id: 'overview', title: 'Overview', desc: 'Health portal summary', icon: LayoutDashboard },
    { id: 'reports', title: 'My Lab Reports', desc: 'Download test results', icon: FileText },
    { id: 'bookings', title: 'My Bookings', desc: 'Track request status', icon: ClipboardList },
  ],
  digital: [
    { id: 'overview', title: 'Overview', desc: 'IT & Dev pipeline', icon: LayoutDashboard },
    { id: 'projects', title: 'Client Projects', desc: 'Web, SEO & IT tasks', icon: Code2 },
    { id: 'attendance', title: 'Attendance', desc: 'Check-in, breaks & check-out', icon: Clock },
  ],
};

const STATUS_STYLE = {
  new: 'bg-amber-50 text-amber-800 border-amber-200',
  contacted: 'bg-sky-50 text-sky-700 border-sky-200',
  assigned: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  sample_collected: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  in_progress: 'bg-purple-50 text-purple-700 border-purple-200',
  review: 'bg-amber-50 text-amber-800 border-amber-200',
  done: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

const inputCls = 'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function formatClockTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-PK', {
    timeZone: 'Asia/Karachi',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(value));
}

function formatClockDuration(seconds = 0) {
  const minutes = Math.floor(Number(seconds) / 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function getNetShiftDuration(att) {
  if (!att?.check_in_at) return '—';
  const end = att.check_out_at ? new Date(att.check_out_at).getTime() : Date.now();
  const secs = Math.max(0, Math.floor((end - new Date(att.check_in_at).getTime()) / 1000) - Number(att.total_break_seconds || 0));
  return formatClockDuration(secs);
}

function StatCard({ label, value, icon: Icon, hint, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-start justify-between gap-4 rounded-2xl border border-line bg-white p-5 text-left shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-brand/35 hover:shadow-md"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-ink/55">{label}</p>
        <p className="mt-2 font-display text-3xl font-bold text-brand-dark">{value}</p>
        {hint && <p className="mt-1 text-xs text-ink/55">{hint}</p>}
      </div>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-mist text-brand transition-colors group-hover:bg-brand group-hover:text-white">
        <Icon className="size-5" />
      </span>
    </button>
  );
}

function EmptyState({ icon: Icon, title, subtitle }) {
  return (
    <div className="rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-sm">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-mist text-brand">
        <Icon className="size-6" />
      </span>
      <h3 className="mt-4 font-display text-lg font-bold text-brand-dark">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-ink/60">{subtitle}</p>
    </div>
  );
}

export default function Portal() {
  const { lab } = useSiteContent();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [userCode, setUserCode] = useState('');
  const [pin, setPin] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Forgot PIN recovery state
  const [forgotMode, setForgotMode] = useState(false);
  const [resetStep, setResetStep] = useState('request'); // 'request' | 'confirm'
  const [resetCode, setResetCode] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [newPin, setNewPin] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [resetErr, setResetErr] = useState('');
  const [resetBusy, setResetBusy] = useState(false);

  /* ── Onboarding: key is role-specific, so each role sees it once ── */
  const portalOnboardingKey = user ? `portal_${user.role}` : 'portal_anon';
  const { show: showOnboarding, dismiss: dismissOnboarding } = useOnboarding(portalOnboardingKey);
  const portalSteps = user
    ? (PORTAL_STEPS[user.role] || PORTAL_STEPS.default)
    : PORTAL_STEPS.default;

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState({ requests: [], reports: [], directory: {} });
  const [attendanceData, setAttendanceData] = useState(null);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [noteDrafts, setNoteDrafts] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [reportForm, setReportForm] = useState({
    patient_user_id: '',
    patient_name: '',
    patient_phone: '',
    test_name: '',
    doctor_user_id: '',
    notes: '',
  });
  const [reportFile, setReportFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const loadOverview = async () => {
    setLoadingData(true);
    try {
      const data = await api('/portal/overview');
      setOverview({
        requests: data.requests || [],
        reports: data.reports || [],
        directory: data.directory || {},
      });
      if (data.user) setUser(data.user);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoadingData(false);
    }
  };

  const loadMyAttendance = async () => {
    setLoadingAttendance(true);
    try {
      const data = await api('/portal/my-attendance');
      setAttendanceData(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoadingAttendance(false);
    }
  };

  useEffect(() => {
    if (user && activeTab === 'attendance') {
      loadMyAttendance();
    }
  }, [user, activeTab]);

  useEffect(() => {
    let active = true;
    api('/portal/session')
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        setActiveTab('overview');
        loadOverview();
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => { active = false; };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await api('/portal/login', {
        method: 'POST',
        body: JSON.stringify({ user_code: userCode.trim(), pin: pin.trim() }),
      });
      setUser(res.user);
      setActiveTab('overview');
      setPin('');
      await loadOverview();
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await api('/portal/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setOverview({ requests: [], reports: [], directory: {} });
    setNotice('');
    setErrorMsg('');
  };

  const handleRequestPinReset = async (e) => {
    e.preventDefault();
    setResetErr('');
    setResetMsg('');
    setResetBusy(true);
    try {
      const res = await api('/portal/forgot-pin', {
        method: 'POST',
        body: JSON.stringify({ user_code: resetCode.trim() }),
      });
      setResetMsg(res.message || 'Verification code sent if email is registered.');
      setResetStep('confirm');
      toast('Reset code requested.', 'info');
    } catch (err) {
      setResetErr(err.message);
    } finally {
      setResetBusy(false);
    }
  };

  const handleConfirmPinReset = async (e) => {
    e.preventDefault();
    setResetErr('');
    setResetMsg('');
    setResetBusy(true);
    try {
      const res = await api('/portal/reset-pin', {
        method: 'POST',
        body: JSON.stringify({
          user_code: resetCode.trim(),
          otp: resetOtp.trim(),
          new_pin: newPin.trim(),
        }),
      });
      toast(res.message || 'PIN updated! Please sign in.', 'success');
      setUserCode(resetCode.trim().toUpperCase());
      setForgotMode(false);
      setResetStep('request');
      setResetOtp('');
      setNewPin('');
      setLoginError('');
    } catch (err) {
      setResetErr(err.message);
    } finally {
      setResetBusy(false);
    }
  };

  const handleRequestUpdate = async (id, patch) => {
    setSavingId(id);
    setErrorMsg('');
    setNotice('');
    try {
      await api(`/portal/requests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setNotice('Status updated successfully.');
      await loadOverview();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const handlePatientSelect = (selectedValue) => {
    if (selectedValue.startsWith('req:')) {
      const reqId = selectedValue.slice(4);
      const foundReq = requests.find((r) => String(r.id) === reqId);
      setReportForm((prev) => ({
        ...prev,
        patient_user_id: foundReq?.patient_user_id ? String(foundReq.patient_user_id) : '',
        patient_name: foundReq ? foundReq.name : prev.patient_name,
        patient_phone: foundReq ? foundReq.phone : prev.patient_phone,
      }));
      return;
    }
    const found = (overview.directory?.patients || []).find((p) => String(p.id) === String(selectedValue));
    setReportForm((prev) => ({
      ...prev,
      patient_user_id: selectedValue,
      patient_name: found ? found.full_name : prev.patient_name,
      patient_phone: found ? found.phone : prev.patient_phone,
    }));
  };

  const handleReportUpload = async (e) => {
    e.preventDefault();
    if (!reportFile) {
      setErrorMsg('Please select a PDF, PNG, or JPG report file.');
      return;
    }
    setUploading(true);
    setErrorMsg('');
    setNotice('');
    try {
      const fileBase64 = await readFileAsBase64(reportFile);
      const res = await api('/portal/reports', {
        method: 'POST',
        body: JSON.stringify({
          ...reportForm,
          patient_user_id: reportForm.patient_user_id || null,
          doctor_user_id: reportForm.doctor_user_id || null,
          file_name: reportFile.name,
          mime_type: reportFile.type,
          file_base64: fileBase64,
        }),
      });
      setNotice(`Report ${res.report_code} uploaded and published.`);
      setReportForm({
        patient_user_id: '',
        patient_name: '',
        patient_phone: '',
        test_name: '',
        doctor_user_id: '',
        notes: '',
      });
      setReportFile(null);
      await loadOverview();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setUploading(false);
    }
  };

  const requests = overview.requests || [];
  const reports = overview.reports || [];
  const fieldStaff = overview.directory?.field_staff || [];
  const patients = overview.directory?.patients || [];
  const doctors = overview.directory?.doctors || [];

  const filteredReports = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter((r) =>
      [r.report_code, r.patient_name, r.test_name, r.patient_phone].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    );
  }, [reports, searchTerm]);

  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (!q) return true;
      return [r.name, r.phone, r.subject, r.details, r.area, r.request_type].some((v) =>
        String(v || '').toLowerCase().includes(q)
      );
    });
  }, [requests, searchTerm, statusFilter]);

  if (checking) {
    return (
      <Layout>
        <div className="flex min-h-[60vh] items-center justify-center bg-paper p-6 text-ink">
          <p className="text-sm font-semibold text-ink/70">Checking portal session...</p>
        </div>
      </Layout>
    );
  }

  /* ═══════════════ SIGNED-OUT LOGIN VIEW (WITH SITE HEADER & FOOTER) ═══════════════ */
  if (!user) {
    return (
      <Layout>
        <section className="relative overflow-hidden bg-paper px-4 py-12 sm:px-6 sm:py-16">
          <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-line bg-white shadow-xl lg:grid-cols-12">
            <div className="relative flex flex-col justify-between bg-gradient-to-br from-brand-dark via-brand to-brand-dark p-7 text-white sm:p-10 lg:col-span-5">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-white">
                  <Lock className="size-3.5 text-mint" />
                  Unified Role Portal
                </span>
                <h1 className="mt-5 font-display text-3xl font-bold leading-tight text-white">
                  Med One & Spirit Digital Portal
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-white/80">
                  Sign in with your Admin-issued User ID and PIN to open your role-specific dashboard.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-2.5 text-xs">
                {Object.entries(ROLE_META).map(([key, item]) => {
                  const Icon = item.icon;
                  return (
                    <div key={key} className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-white/90">
                      <Icon className="size-3.5 shrink-0 text-mint" />
                      <span className="truncate font-semibold">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-7 sm:p-10 lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">{lab.name}</p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-brand-dark">
                {forgotMode ? 'Reset Portal PIN' : 'Sign in with ID & PIN'}
              </h2>
              <p className="mt-1.5 text-sm text-ink/65">
                {forgotMode
                  ? 'Enter your User ID to receive a 6-digit verification code on your registered email.'
                  : 'No public registration — accounts are issued exclusively by Med One Admin.'}
              </p>

              {!forgotMode ? (
                <form onSubmit={handleLogin} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="portal-user-code" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink/70">
                      User ID
                    </label>
                    <input
                      id="portal-user-code"
                      type="text"
                      required
                      autoComplete="username"
                      placeholder="e.g. DOC-1001, STF-1001, PAT-1001, DIG-1001"
                      value={userCode}
                      onChange={(e) => setUserCode(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="portal-pin" className="block text-xs font-bold uppercase tracking-wider text-ink/70">
                        PIN
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotMode(true);
                          setResetCode(userCode);
                          setResetStep('request');
                          setResetErr('');
                          setResetMsg('');
                        }}
                        className="text-xs font-bold text-brand hover:underline"
                      >
                        Forgot PIN?
                      </button>
                    </div>
                    <input
                      id="portal-pin"
                      type="password"
                      inputMode="numeric"
                      required
                      autoComplete="current-password"
                      placeholder="Enter your 4-8 digit PIN"
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  {loginError && (
                    <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                      <AlertCircle className="size-4 shrink-0" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loggingIn}
                    className="btn-cta w-full rounded-xl px-5 py-3.5 text-sm font-bold shadow-sm transition hover:opacity-95 disabled:opacity-60"
                  >
                    {loggingIn ? 'Signing in...' : 'Sign In to Workspace'}
                  </button>
                </form>
              ) : (
                <form onSubmit={resetStep === 'request' ? handleRequestPinReset : handleConfirmPinReset} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="reset-user-code" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink/70">
                      User ID
                    </label>
                    <input
                      id="reset-user-code"
                      type="text"
                      required
                      placeholder="e.g. PAT-1001"
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  {resetStep === 'confirm' && (
                    <>
                      <div>
                        <label htmlFor="reset-otp" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink/70">
                          6-Digit Email Code
                        </label>
                        <input
                          id="reset-otp"
                          type="text"
                          inputMode="numeric"
                          required
                          placeholder="Enter 6-digit code"
                          value={resetOtp}
                          onChange={(e) => setResetOtp(e.target.value)}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label htmlFor="reset-new-pin" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink/70">
                          New PIN (4-8 digits)
                        </label>
                        <input
                          id="reset-new-pin"
                          type="password"
                          inputMode="numeric"
                          required
                          pattern="\d{4,8}"
                          placeholder="Enter new 4-8 digit PIN"
                          value={newPin}
                          onChange={(e) => setNewPin(e.target.value)}
                          className={inputCls}
                        />
                      </div>
                    </>
                  )}

                  {resetMsg && (
                    <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                      {resetMsg}
                    </p>
                  )}
                  {resetErr && (
                    <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                      <AlertCircle className="size-4 shrink-0" />
                      <span>{resetErr}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={resetBusy}
                      className="btn-cta flex-1 rounded-xl px-5 py-3 text-sm font-bold shadow-sm transition hover:opacity-95 disabled:opacity-60"
                    >
                      {resetBusy ? 'Processing...' : resetStep === 'request' ? 'Send Verification Code' : 'Update PIN'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setForgotMode(false); setResetErr(''); setResetMsg(''); }}
                      className="rounded-xl border border-line px-4 py-3 text-sm font-bold text-ink/70 hover:bg-mist"
                    >
                      Back to Sign In
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-xs text-ink/60">
                <Link to="/admin" className="font-bold text-brand hover:underline">Admin Console →</Link>
                <Link to="/" className="font-bold text-brand hover:underline">Back to Website →</Link>
              </div>
            </div>
          </div>
        </section>
      </Layout>
    );
  }

  /* ═══════════════ SIGNED-IN ADMIN-STYLE SIDEBAR WORKSPACE ═══════════════ */
  const meta = ROLE_META[user.role] || ROLE_META.staff;
  const RoleIcon = meta.icon;
  const tabs = ROLE_TABS[user.role] || ROLE_TABS.staff;
  const currentTab = tabs.find((t) => t.id === activeTab) || tabs[0];

  const switchTab = (id) => {
    setActiveTab(id);
    setSearchTerm('');
    setStatusFilter('');
    setSidebarOpen(false);
  };

  const renderFilterBar = (placeholder, countLabel, showStatus = false) => (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-3.5 shadow-sm">
      <div className="flex flex-1 flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/45" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-xl border border-line bg-paper py-2 pl-9 pr-3 text-sm text-ink focus:border-brand focus:outline-none"
          />
        </div>
        {showStatus && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold text-ink"
          >
            <option value="">All Statuses</option>
            {['new', 'contacted', 'assigned', 'sample_collected', 'in_progress', 'review', 'done', 'cancelled'].map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        )}
      </div>
      <span className="rounded-full bg-mist px-3 py-1.5 text-xs font-bold text-brand">{countLabel}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* First-visit role onboarding */}
      {showOnboarding && user && (
        <OnboardingModal steps={portalSteps} onDone={dismissOnboarding} />
      )}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close portal navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-brand-dark/50 lg:hidden"
        />
      )}

      {/* Fixed Gradient Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-[284px] flex-col overflow-hidden border-r border-white/10 bg-gradient-to-b from-brand-dark via-brand to-brand-dark text-white shadow-2xl transition-transform duration-200 lg:translate-x-0 lg:shadow-none ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[88px] shrink-0 items-center justify-between border-b border-white/10 px-5">
          <Link to="/" aria-label="Go to public website" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 shadow-lg shadow-black/10">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
              <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M9 3H5v14h14v-4M15 3l3 3-8 8H7v-3l8-8Z"/><circle cx="17" cy="5" r="2.5" fill="currentColor" stroke="none"/></svg>
            </span>
            <span className="flex flex-col leading-tight min-w-0">
              <span className="font-display text-sm font-extrabold text-brand-dark truncate">Med One</span>
              <span className="text-[9.5px] font-bold uppercase tracking-widest text-brand/60">Lab &amp; Diagnostics</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="ml-3 flex size-9 shrink-0 items-center justify-center rounded-xl text-white/65 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
          <div className="mb-5 rounded-2xl border border-white/15 bg-white/10 p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-mint/20 text-mint">
                <RoleIcon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-white">{meta.label}</p>
                <p className="truncate text-[11px] text-white/70">{user.user_code}</p>
              </div>
            </div>
          </div>

          <div className="mb-2.5 flex items-center justify-between px-3">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/45">Workspace</p>
            <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-white/45">{tabs.length}</span>
          </div>

          <nav aria-label="Portal sections" className="space-y-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentTab.id === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-all duration-150 ${
                    isActive
                      ? 'bg-white text-brand-dark shadow-lg shadow-black/10'
                      : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  {isActive && <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-mint" />}
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    isActive ? 'bg-brand/10 text-brand' : 'bg-white/[0.08] text-white/70 group-hover:bg-white/15 group-hover:text-mint'
                  }`}>
                    <Icon className="size-[19px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-extrabold leading-5">{tab.title}</span>
                    <span className={`mt-0.5 block truncate text-[11px] leading-4 ${isActive ? 'text-ink/55' : 'text-white/50'}`}>{tab.desc}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-white/10 p-4">
          {user.role === 'admin' && (
            <Link to="/admin" className="btn-cta flex w-full items-center justify-center rounded-xl px-3 py-2.5 text-xs font-bold">
              Open Full Admin Console
            </Link>
          )}
          <Link to="/" className="flex w-full items-center justify-center rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white">
            Back to Public Website
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-h-screen lg:pl-[284px]">
        <header className="sticky top-0 z-20 border-b border-line/80 bg-white/90 backdrop-blur-xl">
          <div className="flex min-h-[76px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-9">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open portal navigation"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-line text-brand-dark hover:bg-mist lg:hidden"
              >
                <Menu className="size-5" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">{meta.label}</p>
                <h1 className="truncate font-display text-xl font-bold text-brand-dark sm:text-2xl">{currentTab.title}</h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={loadOverview}
                className="hidden items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-bold text-ink/75 hover:bg-mist sm:inline-flex"
              >
                <RefreshCw className="size-3.5" />
                Refresh
              </button>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-bold text-brand-dark">{user.full_name}</p>
                <p className="text-[11px] text-ink/55">{user.user_code}</p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-full bg-mist font-display font-bold uppercase text-brand">
                {user.full_name.slice(0, 1)}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-bold text-brand-dark transition-colors hover:bg-mist"
              >
                <LogOut className="size-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-9">
          {/* Unified Breadcrumb Header Card */}
          <div className="flex flex-col gap-2 rounded-2xl border border-line bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <p className="text-xs font-semibold text-ink/55">
                {meta.label} <span className="mx-1.5 text-ink/30">/</span> <span className="font-bold text-brand">{currentTab.title}</span>
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-brand-dark">{currentTab.title}</h2>
            </div>
            <p className="text-sm text-ink/60">{currentTab.desc}</p>
          </div>

          {notice && (
            <div role="status" className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}
          {errorMsg && (
            <div role="alert" className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          {loadingData && (
            <p className="rounded-2xl border border-line bg-white p-5 text-sm text-ink/65 shadow-sm">Loading workspace data...</p>
          )}

          {/* ═══════════════ MY ATTENDANCE DETAILS TAB ═══════════════ */}
          {currentTab.id === 'attendance' && (
            <section className="space-y-6">
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-dark via-brand to-brand-dark p-6 text-white shadow-lg sm:p-8">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-mint">Unified Attendance</p>
                    <h3 className="mt-2 font-display text-3xl font-bold sm:text-4xl">My Shift & Attendance</h3>
                    <p className="mt-2 max-w-2xl text-sm text-white/80">
                      Mark your attendance on the office Wi-Fi clock using your same Portal User ID (<strong className="text-mint">{user.user_code}</strong>) and PIN.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={loadMyAttendance}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
                    >
                      <RefreshCw className="size-3.5" />
                      Refresh
                    </button>
                    <Link
                      to="/employee/clock"
                      className="btn-cta inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
                    >
                      Open Time Clock <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>
              </div>

              {loadingAttendance && (
                <p className="rounded-2xl border border-line bg-white p-5 text-sm text-ink/65 shadow-sm">Loading attendance details...</p>
              )}

              {!loadingAttendance && attendanceData && !attendanceData.linked && (
                <EmptyState
                  icon={Clock}
                  title="Attendance clock will link on your first punch"
                  subtitle={`Visit the Employee Time Clock and sign in with User ID ${user.user_code} and your Portal PIN to start recording attendance.`}
                />
              )}

              {!loadingAttendance && attendanceData?.linked && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                      label="Today Status"
                      value={
                        !attendanceData.attendance?.check_in_at
                          ? 'Not Checked In'
                          : attendanceData.attendance?.check_out_at
                            ? 'Shift Complete'
                            : attendanceData.attendance?.active_break_started_at
                              ? 'On Break'
                              : 'On Shift'
                      }
                      icon={Clock}
                      hint={attendanceData.date}
                    />
                    <StatCard label="Check-In" value={formatClockTime(attendanceData.attendance?.check_in_at)} icon={CheckCircle2} hint="Pakistan Standard Time" />
                    <StatCard label="Check-Out" value={formatClockTime(attendanceData.attendance?.check_out_at)} icon={LogOut} hint={`Break: ${formatClockDuration(attendanceData.attendance?.total_break_seconds || 0)}`} />
                    <StatCard label="Net Hours" value={getNetShiftDuration(attendanceData.attendance)} icon={Calendar} hint="Today's worked time" />
                  </div>

                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6 lg:col-span-5">
                      <h3 className="font-display text-lg font-bold text-brand-dark">Today&apos;s Clock Activity</h3>
                      {(!attendanceData.events || attendanceData.events.length === 0) ? (
                        <p className="mt-4 rounded-xl bg-paper p-4 text-sm text-ink/60">No punches recorded today yet.</p>
                      ) : (
                        <ol className="mt-4 space-y-2.5">
                          {attendanceData.events.map((ev, idx) => (
                            <li key={idx} className="flex items-center justify-between rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm">
                              <div>
                                <span className="font-bold capitalize text-brand-dark">{ev.event_type.replace('_', ' ')}</span>
                                {ev.break_type && <span className="ml-2 text-xs capitalize text-ink/55">({ev.break_type})</span>}
                              </div>
                              <span className="text-xs font-semibold text-ink/65">{formatClockTime(ev.occurred_at)}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>

                    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6 lg:col-span-7">
                      <h3 className="font-display text-lg font-bold text-brand-dark">Recent Attendance History (Last 14 Days)</h3>
                      {(!attendanceData.history || attendanceData.history.length === 0) ? (
                        <p className="mt-4 rounded-xl bg-paper p-4 text-sm text-ink/60">No attendance history recorded yet.</p>
                      ) : (
                        <div className="mt-4 overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-line bg-paper text-left text-xs font-bold uppercase text-ink/60">
                                <th className="px-3 py-2.5">Date</th>
                                <th className="px-3 py-2.5">Status</th>
                                <th className="px-3 py-2.5">In</th>
                                <th className="px-3 py-2.5">Out</th>
                                <th className="px-3 py-2.5 text-right">Net</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                              {attendanceData.history.map((row) => (
                                <tr key={row.attendance_date} className="hover:bg-paper/60">
                                  <td className="px-3 py-2.5 font-semibold text-ink">{row.attendance_date}</td>
                                  <td className="px-3 py-2.5">
                                    <span className="rounded-full bg-mist px-2.5 py-0.5 text-[11px] font-bold uppercase text-brand">{row.status}</span>
                                  </td>
                                  <td className="px-3 py-2.5 text-ink/75">{formatClockTime(row.check_in_at)}</td>
                                  <td className="px-3 py-2.5 text-ink/75">{formatClockTime(row.check_out_at)}</td>
                                  <td className="px-3 py-2.5 text-right font-bold text-brand-dark">{getNetShiftDuration(row)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </section>
          )}

          {/* ═══════════════ DOCTOR DASHBOARD ═══════════════ */}
          {user.role === 'doctor' && (
            <>
              {currentTab.id === 'overview' && (
                <section className="space-y-6">
                  <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-dark via-brand to-brand-dark p-6 text-white shadow-lg sm:p-8">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-mint">Doctor Workspace</p>
                        <h3 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Welcome, {user.full_name}</h3>
                        <p className="mt-2 max-w-2xl text-sm text-white/80">
                          Review scheduled patient consultations and inspect lab reports assigned to your clinic.
                        </p>
                      </div>
                      <button type="button" onClick={() => switchTab('appointments')} className="btn-cta inline-flex w-fit items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold">
                        View Appointments <ArrowRight className="size-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard label="Total Appointments" value={requests.length} icon={Calendar} hint="Scheduled consultations" onClick={() => switchTab('appointments')} />
                    <StatCard label="New / Pending" value={requests.filter((r) => r.status === 'new').length} icon={Clock} hint="Awaiting review" onClick={() => switchTab('appointments')} />
                    <StatCard label="Assigned Reports" value={reports.length} icon={FileText} hint="Linked to your clinic" onClick={() => switchTab('reports')} />
                    <StatCard label="Ready Reports" value={reports.filter((r) => r.status === 'ready').length} icon={CheckCircle2} hint="Available for download" onClick={() => switchTab('reports')} />
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-lg font-bold text-brand-dark">Recent Appointments</h3>
                        <button type="button" onClick={() => switchTab('appointments')} className="text-xs font-bold text-brand hover:underline">View all →</button>
                      </div>
                      <div className="mt-4 space-y-3">
                        {requests.slice(0, 4).map((req) => (
                          <div key={req.id} className="rounded-xl border border-line bg-paper p-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-bold text-ink">{req.name}</p>
                              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${STATUS_STYLE[req.status] || ''}`}>{req.status}</span>
                            </div>
                            <p className="mt-1 text-xs text-ink/60">{req.phone} · {req.preferred_time || 'Flexible timing'}</p>
                          </div>
                        ))}
                        {requests.length === 0 && <p className="text-sm text-ink/55">No appointments scheduled yet.</p>}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-lg font-bold text-brand-dark">Recent Lab Reports</h3>
                        <button type="button" onClick={() => switchTab('reports')} className="text-xs font-bold text-brand hover:underline">View all →</button>
                      </div>
                      <div className="mt-4 space-y-3">
                        {reports.slice(0, 4).map((rpt) => (
                          <div key={rpt.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-paper p-3.5">
                            <div>
                              <p className="text-xs font-bold text-brand">{rpt.report_code}</p>
                              <p className="font-bold text-ink">{rpt.test_name}</p>
                              <p className="text-xs text-ink/60">Patient: {rpt.patient_name}</p>
                            </div>
                            <a href={`/api/portal/reports/${rpt.id}/file`} target="_blank" rel="noreferrer" className="rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white hover:bg-brand-dark">
                              View PDF
                            </a>
                          </div>
                        ))}
                        {reports.length === 0 && <p className="text-sm text-ink/55">No lab reports assigned to you yet.</p>}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {currentTab.id === 'appointments' && (
                <section className="space-y-4">
                  {renderFilterBar('Search patient or phone...', `${filteredRequests.length} appointments`, true)}
                  {filteredRequests.length === 0 ? (
                    <EmptyState icon={Calendar} title="No appointments found" subtitle="Patient appointment requests will appear here." />
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {filteredRequests.map((req) => (
                        <article key={req.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="font-display text-lg font-bold text-brand-dark">{req.name}</h3>
                              <a href={`tel:${req.phone}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                                <Phone className="size-3.5" />
                                {req.phone}
                              </a>
                            </div>
                            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase ${STATUS_STYLE[req.status] || ''}`}>
                              {req.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="mt-3 rounded-xl bg-paper p-3 text-sm text-ink/80">{req.details}</p>
                          <p className="mt-2 text-xs text-ink/55">Preferred time: {req.preferred_time || 'Not specified'}</p>
                          <div className="mt-4 space-y-3 border-t border-line pt-4">
                            <div>
                              <label className="mb-1 block text-xs font-bold text-ink/70">Doctor Notes / Next Steps (visible to Admin, Staff &amp; Patient)</label>
                              <textarea
                                rows={2}
                                value={noteDrafts[req.id] ?? req.staff_notes ?? ''}
                                onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))}
                                placeholder="e.g. Patient contacted on call. Recommended CBC &amp; LFT tests; follow up after report."
                                className={inputCls}
                              />
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={savingId === req.id}
                                onClick={() => handleRequestUpdate(req.id, { status: 'contacted', staff_notes: noteDrafts[req.id] ?? req.staff_notes ?? '' })}
                                className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100"
                              >
                                Mark Contacted
                              </button>
                              <button
                                type="button"
                                disabled={savingId === req.id}
                                onClick={() => handleRequestUpdate(req.id, { status: 'in_progress', staff_notes: noteDrafts[req.id] ?? req.staff_notes ?? '' })}
                                className="rounded-xl border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-700 hover:bg-purple-100"
                              >
                                In Progress
                              </button>
                              <button
                                type="button"
                                disabled={savingId === req.id}
                                onClick={() => handleRequestUpdate(req.id, { status: 'done', staff_notes: noteDrafts[req.id] ?? req.staff_notes ?? '' })}
                                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                              >
                                Mark Done
                              </button>
                              <button
                                type="button"
                                disabled={savingId === req.id}
                                onClick={() => handleRequestUpdate(req.id, { status: req.status, staff_notes: noteDrafts[req.id] ?? req.staff_notes ?? '' })}
                                className="btn-cta ml-auto rounded-xl px-3.5 py-1.5 text-xs font-bold"
                              >
                                Save Note
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {currentTab.id === 'reports' && (
                <section className="space-y-4">
                  {renderFilterBar('Search report code, patient, test...', `${filteredReports.length} reports`)}
                  {filteredReports.length === 0 ? (
                    <EmptyState icon={FileText} title="No lab reports assigned" subtitle="When the lab assigns a patient report to you, it will appear here." />
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredReports.map((rpt) => (
                        <article key={rpt.id} className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-sm">
                          <div>
                            <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-bold text-brand">{rpt.report_code}</span>
                            <h3 className="mt-3 font-display text-lg font-bold text-ink">{rpt.test_name}</h3>
                            <p className="mt-1 text-sm text-ink/75">Patient: <strong>{rpt.patient_name}</strong></p>
                            {rpt.notes && <p className="mt-2 rounded-xl bg-paper p-2.5 text-xs text-ink/65">{rpt.notes}</p>}
                          </div>
                          <a href={`/api/portal/reports/${rpt.id}/file`} target="_blank" rel="noreferrer" className="btn-cta mt-4 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold">
                            <Download className="size-4" />
                            View / Download Report
                          </a>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          )}

          {/* ═══════════════ STAFF & ADMIN PORTAL ═══════════════ */}
          {(user.role === 'staff' || user.role === 'admin') && (
            <>
              {currentTab.id === 'overview' && (
                <section className="space-y-6">
                  <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-dark via-brand to-brand-dark p-6 text-white shadow-lg sm:p-8">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-mint">{meta.label}</p>
                        <h3 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Welcome, {user.full_name}</h3>
                        <p className="mt-2 max-w-2xl text-sm text-white/80">Manage patient bookings, assign home-sampling riders, and publish lab reports.</p>
                      </div>
                      <button type="button" onClick={() => switchTab('reports')} className="btn-cta inline-flex w-fit items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold">
                        Upload Report <Upload className="size-4" />
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard label="Total Requests" value={requests.length} icon={ClipboardList} hint="All bookings & quotes" onClick={() => switchTab('requests')} />
                    <StatCard label="New / Pending" value={requests.filter((r) => r.status === 'new').length} icon={Clock} hint="Needs assignment" onClick={() => switchTab('requests')} />
                    <StatCard label="Uploaded Reports" value={reports.length} icon={FileText} hint="Published PDFs" onClick={() => switchTab('reports')} />
                    <StatCard label="Field Staff Active" value={fieldStaff.length} icon={Truck} hint="Available for visits" onClick={() => switchTab('requests')} />
                  </div>
                </section>
              )}

              {currentTab.id === 'requests' && (
                <section className="space-y-4">
                  {renderFilterBar('Search name, phone, area...', `${filteredRequests.length} requests`, true)}
                  {filteredRequests.length === 0 ? (
                    <EmptyState icon={ClipboardList} title="No matching requests" subtitle="Bookings from Home Health, Appointments, and Digital Services appear here." />
                  ) : (
                    <div className="grid gap-4">
                      {filteredRequests.map((req) => (
                        <article key={req.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <span className="rounded-full bg-mist px-2.5 py-0.5 text-[11px] font-bold uppercase text-brand">{req.request_type.replace('_', ' ')}</span>
                              <h3 className="mt-2 text-lg font-bold text-ink">{req.name} · <span className="text-brand">{req.phone}</span></h3>
                              <p className="mt-1 text-sm text-ink/70">{req.details}</p>
                              {req.staff_notes && (
                                <p className="mt-2 rounded-xl border border-brand/20 bg-mist/70 px-3 py-2 text-xs font-medium text-brand-dark">
                                  <strong>Doctor / Staff Note:</strong> {req.staff_notes}
                                </p>
                              )}
                              {(req.area || req.preferred_time) && <p className="mt-1 text-xs text-ink/55">Area: {req.area || '—'} · Time: {req.preferred_time || '—'}</p>}
                            </div>
                            <span className={`rounded-full border px-3 py-1 text-xs font-bold uppercase ${STATUS_STYLE[req.status] || ''}`}>{req.status.replace('_', ' ')}</span>
                          </div>
                          <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
                            <select
                              aria-label="Assign to Doctor or Field Staff"
                              value={req.assigned_to_user_id || ''}
                              onChange={(e) => handleRequestUpdate(req.id, { status: req.status === 'new' ? 'assigned' : req.status, assigned_to_user_id: e.target.value || null })}
                              className="rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold"
                            >
                              <option value="">
                                {doctors.length === 0 && fieldStaff.length === 0
                                  ? 'No Doctors / Field Staff created yet'
                                  : 'Assign to Doctor / Field Staff...'}
                              </option>
                              {doctors.length > 0 && (
                                <optgroup label="Doctors">
                                  {doctors.map((doc) => (
                                    <option key={doc.id} value={doc.id}>Dr. {doc.full_name} ({doc.user_code})</option>
                                  ))}
                                </optgroup>
                              )}
                              {fieldStaff.length > 0 && (
                                <optgroup label="Home-Sampling / Field Staff">
                                  {fieldStaff.map((fs) => (
                                    <option key={fs.id} value={fs.id}>{fs.full_name} ({fs.user_code})</option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                            <select
                              aria-label="Update status"
                              value={req.status}
                              disabled={savingId === req.id}
                              onChange={(e) => handleRequestUpdate(req.id, { status: e.target.value })}
                              className="rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold"
                            >
                              {['new', 'contacted', 'assigned', 'sample_collected', 'in_progress', 'review', 'done', 'cancelled'].map((s) => (
                                <option key={s} value={s}>{s.replace('_', ' ')}</option>
                              ))}
                            </select>
                            <p className="self-center text-xs text-ink/60">Assigned: <strong className="text-ink">{req.assigned_to_name || 'Unassigned'}</strong></p>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {currentTab.id === 'reports' && (
                <section className="grid gap-6 lg:grid-cols-12">
                  <form onSubmit={handleReportUpload} className="space-y-4 rounded-2xl border border-line bg-white p-6 shadow-sm lg:col-span-5">
                    <div className="flex items-center gap-2">
                      <Upload className="size-5 text-brand" />
                      <h3 className="font-display text-lg font-bold text-brand-dark">Upload Patient Report</h3>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-ink/70">Select Patient Account or Booking (Optional)</label>
                      <select
                        value={reportForm.patient_user_id || ''}
                        onChange={(e) => handlePatientSelect(e.target.value)}
                        className={inputCls}
                      >
                        <option value="">-- Select Patient or Enter Manually Below --</option>
                        {patients.length > 0 && (
                          <optgroup label="Registered Patient Accounts (PAT-...)">
                            {patients.map((p) => <option key={p.id} value={p.id}>{p.full_name} ({p.user_code})</option>)}
                          </optgroup>
                        )}
                        {requests.length > 0 && (
                          <optgroup label="Recent Bookings / Requests">
                            {requests.map((r) => (
                              <option key={`req-${r.id}`} value={`req:${r.id}`}>
                                {r.name} · {r.phone} ({r.request_type.replace('_', ' ')})
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input type="text" required placeholder="Patient Name *" value={reportForm.patient_name} onChange={(e) => setReportForm({ ...reportForm, patient_name: e.target.value })} className={inputCls} />
                      <input type="text" placeholder="Patient Phone" value={reportForm.patient_phone} onChange={(e) => setReportForm({ ...reportForm, patient_phone: e.target.value })} className={inputCls} />
                    </div>
                    <input type="text" required placeholder="Test Name (e.g. CBC, Lipid Profile) *" value={reportForm.test_name} onChange={(e) => setReportForm({ ...reportForm, test_name: e.target.value })} className={inputCls} />
                    <select value={reportForm.doctor_user_id} onChange={(e) => setReportForm({ ...reportForm, doctor_user_id: e.target.value })} className={inputCls}>
                      <option value="">-- Reviewing Doctor (Optional) --</option>
                      {doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name} ({d.user_code})</option>)}
                    </select>
                    <input type="file" accept="application/pdf,image/png,image/jpeg" required onChange={(e) => setReportFile(e.target.files?.[0] || null)} className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs" />
                    <textarea rows={2} placeholder="Lab notes (optional)" value={reportForm.notes} onChange={(e) => setReportForm({ ...reportForm, notes: e.target.value })} className={inputCls} />
                    <button type="submit" disabled={uploading} className="btn-cta w-full rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-60">
                      {uploading ? 'Uploading...' : 'Upload & Publish Report'}
                    </button>
                  </form>

                  <div className="space-y-4 lg:col-span-7">
                    {renderFilterBar('Search uploaded reports...', `${filteredReports.length} reports`)}
                    {filteredReports.length === 0 ? (
                      <EmptyState icon={FileText} title="No reports uploaded yet" subtitle="Uploaded patient reports will appear here for instant access." />
                    ) : (
                      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-sm">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-line bg-paper text-left text-xs font-bold uppercase text-ink/60">
                              <th className="px-4 py-3">Code</th>
                              <th className="px-4 py-3">Test</th>
                              <th className="px-4 py-3">Patient</th>
                              <th className="px-4 py-3 text-right">File</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {filteredReports.map((rpt) => (
                              <tr key={rpt.id} className="hover:bg-paper/60">
                                <td className="px-4 py-3 font-bold text-brand">{rpt.report_code}</td>
                                <td className="px-4 py-3 font-semibold text-ink">{rpt.test_name}</td>
                                <td className="px-4 py-3 text-ink/75">{rpt.patient_name}</td>
                                <td className="px-4 py-3 text-right">
                                  <a href={`/api/portal/reports/${rpt.id}/file`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-dark">
                                    <Download className="size-3.5" /> PDF
                                  </a>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </section>
              )}
            </>
          )}

          {/* ═══════════════ FIELD STAFF DASHBOARD ═══════════════ */}
          {user.role === 'field_staff' && (
            <section className="space-y-6">
              {currentTab.id === 'overview' && (
                <>
                  <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-dark via-brand to-brand-dark p-6 text-white shadow-lg sm:p-8">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-mint">Field Operations</p>
                    <h3 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Welcome, {user.full_name}</h3>
                    <p className="mt-2 max-w-2xl text-sm text-white/80">View your assigned home-sampling visits and update collection status in real time.</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard label="Assigned Visits" value={requests.length} icon={Truck} hint="Total assigned" onClick={() => switchTab('visits')} />
                    <StatCard label="Samples Collected" value={requests.filter((r) => r.status === 'sample_collected').length} icon={Clock} hint="In transit to lab" onClick={() => switchTab('visits')} />
                    <StatCard label="Completed" value={requests.filter((r) => r.status === 'done').length} icon={CheckCircle2} hint="Finished visits" onClick={() => switchTab('visits')} />
                  </div>
                </>
              )}

              {requests.length === 0 ? (
                <EmptyState icon={Truck} title="No visits assigned yet" subtitle="When Reception assigns a home-sampling visit to you, it will appear here." />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {requests.map((req) => (
                    <article key={req.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-bold text-brand">{req.request_type.replace('_', ' ')}</span>
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase ${STATUS_STYLE[req.status] || ''}`}>{req.status.replace('_', ' ')}</span>
                      </div>
                      <h3 className="mt-3 font-display text-lg font-bold text-ink">{req.name}</h3>
                      <a href={`tel:${req.phone}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                        <Phone className="size-3.5" /> {req.phone}
                      </a>
                      <p className="mt-2 rounded-xl bg-paper p-3 text-sm text-ink/75">{req.details}</p>
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink/60">
                        <MapPin className="size-3.5 text-mint" /> {req.area || 'Lahore'} · {req.preferred_time || 'Flexible'}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                        <button type="button" disabled={savingId === req.id} onClick={() => handleRequestUpdate(req.id, { status: 'sample_collected' })} className="rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-dark">Mark Sample Collected</button>
                        <button type="button" disabled={savingId === req.id} onClick={() => handleRequestUpdate(req.id, { status: 'done' })} className="btn-cta rounded-xl px-3.5 py-2 text-xs font-bold">Mark Completed</button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ═══════════════ PATIENT PORTAL ═══════════════ */}
          {user.role === 'patient' && (
            <section className="space-y-6">
              {currentTab.id === 'overview' && (
                <>
                  <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-dark via-brand to-brand-dark p-6 text-white shadow-lg sm:p-8">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-mint">Patient Health Portal</p>
                    <h3 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Welcome, {user.full_name}</h3>
                    <p className="mt-2 max-w-2xl text-sm text-white/80">Access your verified lab test reports and track your home-sampling or appointment bookings.</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <StatCard label="My Lab Reports" value={reports.length} icon={FileText} hint="Ready to view & download" onClick={() => switchTab('reports')} />
                    <StatCard label="My Bookings" value={requests.length} icon={ClipboardList} hint="Active & past requests" onClick={() => switchTab('bookings')} />
                  </div>
                </>
              )}

              {(currentTab.id === 'overview' || currentTab.id === 'reports') && (
                <div className="space-y-4">
                  <h3 className="font-display text-lg font-bold text-brand-dark">My Lab Reports ({reports.length})</h3>
                  {reports.length === 0 ? (
                    <EmptyState icon={FileText} title="No lab reports available yet" subtitle="When Med One Lab publishes your report, you can download the PDF right here." />
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {reports.map((rpt) => (
                        <article key={rpt.id} className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-sm">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-bold text-brand">{rpt.report_code}</span>
                              <FileText className="size-4 text-mint" />
                            </div>
                            <h4 className="mt-3 font-display text-lg font-bold text-ink">{rpt.test_name}</h4>
                            {rpt.notes && <p className="mt-1 text-xs text-ink/65">{rpt.notes}</p>}
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <a href={`/api/portal/reports/${rpt.id}/file`} target="_blank" rel="noreferrer" className="btn-cta inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold">
                              <Download className="size-4" />
                              Download Report
                            </a>
                            <ReportDownload
                              reportCode={rpt.report_code}
                              patientName={rpt.patient_name || user.full_name}
                              testName={rpt.test_name}
                              doctorName={rpt.doctor_name}
                              notes={rpt.notes}
                              status={rpt.status}
                              date={rpt.created_at}
                            />
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {(currentTab.id === 'overview' || currentTab.id === 'bookings') && (
                <div className="space-y-4">
                  <h3 className="font-display text-lg font-bold text-brand-dark">My Bookings & Requests ({requests.length})</h3>
                  {requests.length === 0 ? (
                    <EmptyState icon={ClipboardList} title="No bookings linked" subtitle="Your home-sampling and doctor appointment requests will appear here." />
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {requests.map((req) => (
                        <article key={req.id} className="rounded-2xl border border-line bg-white p-4 shadow-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase text-brand">{req.request_type.replace('_', ' ')}</span>
                            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase ${STATUS_STYLE[req.status] || ''}`}>{req.status.replace('_', ' ')}</span>
                          </div>
                          <p className="mt-2 text-sm text-ink/80">{req.details}</p>
                          {req.staff_notes && (
                            <p className="mt-2 rounded-xl border border-brand/20 bg-mist/70 px-3 py-2 text-xs font-medium text-brand-dark">
                              <strong>Doctor / Lab Note:</strong> {req.staff_notes}
                            </p>
                          )}
                          <div className="mt-3 flex justify-end border-t border-line pt-3">
                            <ReportDownload
                              reportCode={user.user_code}
                              patientName={req.name || user.full_name}
                              testName={req.subject || req.request_type.replace('_', ' ')}
                              notes={[req.details, req.staff_notes ? `Note: ${req.staff_notes}` : ''].filter(Boolean).join('\n\n')}
                              status={req.status}
                              date={req.created_at}
                              label="Booking Slip PDF"
                            />
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* ═══════════════ SPIRIT DIGITAL SOLUTION (IT / DEVELOPER) ═══════════════ */}
          {user.role === 'digital' && (
            <section className="space-y-6">
              {currentTab.id === 'overview' && (
                <>
                  <div className="rounded-3xl bg-gradient-to-br from-brand-dark via-brand to-brand-dark p-6 text-white shadow-lg sm:p-8">
                    <p className="text-xs font-bold uppercase tracking-widest text-mint">Spirit Digital Solution</p>
                    <h3 className="mt-1 font-display text-3xl font-bold sm:text-4xl">IT & Developer Workspace</h3>
                    <p className="mt-2 max-w-2xl text-sm text-white/80">Manage website, SEO, Google Ads, graphic design, and software client projects.</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard label="New Leads" value={requests.filter((r) => r.status === 'new').length} icon={ClipboardList} onClick={() => switchTab('projects')} />
                    <StatCard label="In Progress" value={requests.filter((r) => r.status === 'in_progress').length} icon={Code2} onClick={() => switchTab('projects')} />
                    <StatCard label="In Review" value={requests.filter((r) => r.status === 'review').length} icon={Clock} onClick={() => switchTab('projects')} />
                    <StatCard label="Completed" value={requests.filter((r) => r.status === 'done').length} icon={CheckCircle2} onClick={() => switchTab('projects')} />
                  </div>
                </>
              )}

              {renderFilterBar('Search client, service, phone...', `${filteredRequests.length} projects`, true)}

              {filteredRequests.length === 0 ? (
                <EmptyState icon={Code2} title="No IT / Digital projects found" subtitle="Client requests submitted on the Digital Services page will appear here." />
              ) : (
                <div className="grid gap-4">
                  {filteredRequests.map((req) => (
                    <article key={req.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-bold text-brand">{req.subject || 'Digital Project'}</span>
                          <h4 className="mt-2 font-display text-lg font-bold text-ink">{req.name} · <span className="text-brand">{req.phone}</span></h4>
                          {req.email && <p className="text-xs text-ink/55">{req.email}</p>}
                          <p className="mt-2 rounded-xl bg-paper p-3 text-sm text-ink/75">{req.details}</p>
                        </div>
                        <span className={`rounded-full border px-3 py-1 text-xs font-bold uppercase ${STATUS_STYLE[req.status] || ''}`}>{req.status.replace('_', ' ')}</span>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                        {['new', 'in_progress', 'review', 'done'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={savingId === req.id}
                            onClick={() => handleRequestUpdate(req.id, { status: st })}
                            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${req.status === st ? 'bg-brand text-white' : 'border border-line bg-paper text-ink hover:border-brand'}`}
                          >
                            {st.replace('_', ' ')}
                          </button>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
