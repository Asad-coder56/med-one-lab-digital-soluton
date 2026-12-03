/**
 * Onboarding step definitions for every role using clean Lucide React icons.
 * Each step: { icon: ReactNode, badge?: string, title: string, body: string | ReactNode, cta?: string }
 */
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Code2,
  Dna,
  Droplets,
  FileText,
  FlaskConical,
  FolderKanban,
  HeartPulse,
  Home,
  Inbox,
  Info,
  Lock,
  MapPin,
  Microscope,
  Settings,
  Shield,
  Smartphone,
  Stethoscope,
  Truck,
  UserCheck,
  Users,
} from 'lucide-react';

/* ── PUBLIC VISITOR (Home page) ── */
export const VISITOR_STEPS = [
  {
    icon: <Building2 className="size-8" />,
    badge: 'Welcome to Med One',
    title: "Pakistan's Trusted Diagnostic Lab",
    body: (
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {[
          { Icon: FlaskConical, text: 'Full-range blood, urine & diagnostic tests' },
          { Icon: Home, text: 'Home sample collection at your doorstep' },
          { Icon: FileText, text: 'Digital reports delivered instantly' },
          { Icon: Stethoscope, text: 'Specialist doctor consultations available' },
        ].map(({ Icon, text }) => (
          <li key={text} className="flex items-start gap-2.5 text-sm text-ink/80">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-mist text-brand">
              <Icon className="size-3.5" />
            </span>
            <span className="leading-relaxed">{text}</span>
          </li>
        ))}
      </ul>
    ),
  },
  {
    icon: <ClipboardList className="size-8" />,
    badge: 'Step 2 of 3',
    title: 'Find Your Test in Seconds',
    body: (
      <div className="flex flex-col gap-3">
        <p className="m-0 text-sm text-ink/70">
          Browse our complete test catalog, check prices, sample requirements and turnaround times — all in one place.
        </p>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {[
            { Icon: Droplets, label: 'Blood Panel' },
            { Icon: Dna, label: 'Genomics' },
            { Icon: HeartPulse, label: 'Cardiac Tests' },
            { Icon: Microscope, label: 'Microbiology' },
          ].map(({ Icon, label }) => (
            <div key={label} className="flex items-center gap-2 rounded-xl bg-mist px-3 py-2 text-xs font-semibold text-brand-dark">
              <Icon className="size-4 shrink-0 text-brand" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    icon: <Smartphone className="size-8" />,
    badge: 'Step 3 of 3',
    title: 'Book a Home Sample Collection',
    body: (
      <div className="flex flex-col gap-2.5 text-sm text-ink/80">
        <p className="m-0">Need a test at home? Here&apos;s how easy it is:</p>
        {[
          'Click "Request Home Sampling" on any test page',
          'Enter your name, phone & preferred time',
          'Our team arrives & sends your digital report',
        ].map((text, idx) => (
          <div key={text} className="flex items-start gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-extrabold text-white">
              {idx + 1}
            </span>
            <span className="leading-relaxed">{text}</span>
          </div>
        ))}
      </div>
    ),
    cta: 'Explore Med One',
  },
];

/* ── ADMIN DASHBOARD ── */
export const ADMIN_STEPS = [
  {
    icon: <Settings className="size-8" />,
    badge: 'Admin Console',
    title: 'Welcome to Your Dashboard',
    body: (
      <div className="flex flex-col gap-2.5 text-sm text-ink/80">
        <p className="m-0">This is your complete lab management hub. Here&apos;s what you can control:</p>
        {[
          { Icon: Building2, title: 'Lab Details', desc: 'Name, address, phone & public info' },
          { Icon: FlaskConical, title: 'Tests & Services', desc: 'Full test catalog with pricing' },
          { Icon: Stethoscope, title: 'Doctors', desc: 'Specialist profiles and timings' },
          { Icon: BarChart3, title: 'Analytics', desc: 'Visitor & engagement stats' },
        ].map(({ Icon, title, desc }) => (
          <div key={title} className="flex items-start gap-2.5 rounded-xl bg-mist/70 px-3 py-2">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-brand shadow-sm">
              <Icon className="size-4" />
            </span>
            <div>
              <strong className="text-xs font-bold text-brand-dark">{title}</strong>
              <p className="m-0 text-xs text-ink/60">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    ),
  },
  {
    icon: <Users className="size-8" />,
    badge: 'Team & Access',
    title: 'Manage Users & Roles',
    body: (
      <div className="flex flex-col gap-2.5 text-sm text-ink/80">
        <p className="m-0">Issue secure Portal IDs to your team members. Each role gets a tailored workspace:</p>
        {[
          { Icon: Shield, text: 'Admin/Owner – Full access to everything' },
          { Icon: ClipboardList, text: 'Reception/Lab Staff – Requests & reports' },
          { Icon: Truck, text: 'Field Staff – Home sampling assignments' },
          { Icon: Stethoscope, text: 'Doctors – Patient results & appointments' },
          { Icon: UserCheck, text: 'Patients – Their own reports & bookings' },
        ].map(({ Icon, text }) => (
          <div key={text} className="flex items-start gap-2.5">
            <Icon className="mt-0.5 size-4 shrink-0 text-brand" />
            <span className="leading-relaxed">{text}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    icon: <Inbox className="size-8" />,
    badge: 'Patient Flow',
    title: 'Requests & Contacts',
    body: (
      <div className="flex flex-col gap-2.5 text-sm text-ink/80">
        <p className="m-0">Incoming patient requests land in real-time under <strong>Requests</strong>. You can:</p>
        {[
          'Assign to a field-staff member or doctor',
          'Update status (New → Contacted → Done)',
          'Add notes and track progress',
          'Upload lab reports for patients to download',
        ].map((text) => (
          <div key={text} className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" />
            <span className="leading-relaxed">{text}</span>
          </div>
        ))}
      </div>
    ),
    cta: 'Open Dashboard',
  },
];

/* ── PORTAL (Staff / Doctor / Patient / Client) ── */
export const PORTAL_STEPS = {
  default: [
    {
      icon: <Lock className="size-8" />,
      badge: 'Portal Welcome',
      title: 'Your Role-Based Workspace',
      body: 'Your account has been set up by Med One Admin. Everything you see here is tailored to your role and permissions.',
    },
    {
      icon: <FolderKanban className="size-8" />,
      badge: 'Your Tabs',
      title: 'Navigate Your Workspace',
      body: (
        <div className="flex flex-col gap-2.5 text-sm text-ink/80">
          <p className="m-0">Use the sidebar to switch between sections. Your available tabs depend on your role.</p>
          <div className="flex items-start gap-2.5 rounded-xl bg-mist px-3.5 py-2.5 text-xs text-brand-dark">
            <Info className="mt-0.5 size-4 shrink-0 text-brand" />
            <span className="leading-relaxed">
              <strong>Tip:</strong> Click the Refresh button in the top bar to load the latest data at any time.
            </span>
          </div>
        </div>
      ),
      cta: 'Get Started',
    },
  ],

  patient: [
    {
      icon: <UserCheck className="size-8" />,
      badge: 'Patient Portal',
      title: 'Welcome to Your Health Portal',
      body: 'View your lab reports, track your test bookings and manage your health records — all in one secure place.',
    },
    {
      icon: <FileText className="size-8" />,
      badge: 'Lab Reports',
      title: 'Download Your Lab Reports',
      body: (
        <div className="flex flex-col gap-2.5 text-sm text-ink/80">
          <p className="m-0">Your test results are uploaded here as soon as they&apos;re ready. You can:</p>
          {[
            'Download PDF reports instantly',
            'View report date and test name',
            'Share with your doctor securely',
          ].map((text) => (
            <div key={text} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <span className="leading-relaxed">{text}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: <ClipboardList className="size-8" />,
      badge: 'Bookings',
      title: 'Track Your Test Bookings',
      body: (
        <div className="flex flex-col gap-2.5 text-sm text-ink/80">
          <p className="m-0">Under &ldquo;My Bookings&rdquo; you&apos;ll see the full status of every request you&apos;ve made:</p>
          {[
            { dot: 'bg-amber-400', text: 'New – Request received' },
            { dot: 'bg-indigo-500', text: 'Assigned – Staff allocated' },
            { dot: 'bg-emerald-500', text: 'Done – Report ready' },
            { dot: 'bg-red-500', text: 'Cancelled – Contact us for help' },
          ].map(({ dot, text }) => (
            <div key={text} className="flex items-center gap-2.5">
              <span className={`size-2.5 shrink-0 rounded-full ${dot}`} />
              <span className="leading-relaxed">{text}</span>
            </div>
          ))}
        </div>
      ),
      cta: 'Open My Portal',
    },
  ],

  staff: [
    {
      icon: <ClipboardList className="size-8" />,
      badge: 'Staff Portal',
      title: 'Lab Desk – Your Daily Hub',
      body: 'Manage incoming bookings, update request statuses, upload patient reports and mark your attendance — all from one screen.',
    },
    {
      icon: <Clock className="size-8" />,
      badge: 'Attendance',
      title: 'Mark Your Attendance',
      body: (
        <div className="flex flex-col gap-2.5 text-sm text-ink/80">
          <p className="m-0">Use the <strong>Employee Time Clock</strong> (on the office Wi-Fi) to:</p>
          {[
            'Clock in at the start of your shift',
            'Start/end breaks',
            'Clock out at the end of day',
          ].map((text) => (
            <div key={text} className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 size-4 shrink-0 text-brand" />
              <span className="leading-relaxed">{text}</span>
            </div>
          ))}
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
            <span>Your Portal User ID and PIN work for both this portal and the time clock.</span>
          </div>
        </div>
      ),
      cta: 'Start Working',
    },
  ],

  field_staff: [
    {
      icon: <Truck className="size-8" />,
      badge: 'Field Staff Portal',
      title: 'Home Sampling – Your Assignments',
      body: "View your daily home-sampling visits, update statuses and mark attendance. Tap 'Assigned Visits' to see today's schedule.",
    },
    {
      icon: <MapPin className="size-8" />,
      badge: 'Visit Workflow',
      title: 'How to Handle a Visit',
      body: (
        <div className="flex flex-col gap-2.5 text-sm text-ink/80">
          {[
            'Check your assigned visits list',
            'Tap to update status (Contacted / Collected)',
            'Mark attendance at start & end of day',
          ].map((text, idx) => (
            <div key={text} className="flex items-start gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-extrabold text-white">
                {idx + 1}
              </span>
              <span className="leading-relaxed">{text}</span>
            </div>
          ))}
        </div>
      ),
      cta: 'View My Visits',
    },
  ],

  doctor: [
    {
      icon: <Stethoscope className="size-8" />,
      badge: 'Doctor Portal',
      title: 'Your Clinic Dashboard',
      body: "Access patient lab reports assigned to you, view appointments and manage your clinic schedule — integrated with Med One's lab system.",
    },
    {
      icon: <Activity className="size-8" />,
      badge: 'Reports',
      title: 'Patient Lab Results',
      body: 'Under "Lab Reports" you\'ll find all results linked to your patients. You can review, download and add clinical notes directly in the portal.',
      cta: 'Open My Portal',
    },
  ],

  digital: [
    {
      icon: <Code2 className="size-8" />,
      badge: 'Spirit Digital',
      title: 'Digital Solutions Workspace',
      body: "Track your active client projects, SEO tasks, IT tickets and development milestones — linked directly to Med One's operational system.",
    },
    {
      icon: <FolderKanban className="size-8" />,
      badge: 'Projects',
      title: 'Client Projects & Tasks',
      body: 'Under "Client Projects" you\'ll find all active deliverables. Update status, add notes and coordinate with the Med One team in real time.',
      cta: 'Open Workspace',
    },
  ],
};
