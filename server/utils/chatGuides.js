function hasAny(text, keywords) {
  return keywords.some((kw) => text.includes(kw));
}

const TYPO_REPLACEMENTS = [
  [/\bcloesterol\b|\bcholestrol\b|\bcolesterol\b/g, 'cholesterol'],
  [/\bthyriod\b|\bthayroid\b/g, 'thyroid'],
  [/\bdiabeties\b|\bdiabities\b|\bdiabtes\b/g, 'diabetes'],
  [/\bhepititis\b|\bhepetitis\b|\bhepatites\b/g, 'hepatitis'],
  [/\bultrasond\b|\bultrasaund\b/g, 'ultrasound'],
  [/\btyphiod\b|\btaifoid\b/g, 'typhoid'],
  [/\bdengu\b|\bdengi\b/g, 'dengue'],
  [/\bprescripion\b|\bprescrption\b/g, 'prescription'],
  [/\bapointment\b|\bappoinment\b/g, 'appointment'],
];

export function normalizeChatText(raw) {
  let out = String(raw || '').toLowerCase();
  for (const [pattern, replacement] of TYPO_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export const PACKAGE_CART_ITEMS = {
  full_body: [
    { id: 'pkg-cbc', name: 'Complete Blood Count (CBC)', price: 700, turnaround: 'Same Day' },
    { id: 'pkg-lft', name: 'Liver Function Tests (LFT)', price: 1100, turnaround: 'Same Day' },
    { id: 'pkg-rft', name: 'Renal Function Tests (RFT/KFT)', price: 1000, turnaround: 'Same Day' },
    { id: 'pkg-lipid', name: 'Lipid Profile', price: 1200, turnaround: 'Same Day' },
    { id: 'pkg-fbs', name: 'Fasting Blood Sugar + Urine R/E', price: 500, turnaround: 'Same Day' },
  ],
  diabetes: [
    { id: 'pkg-hba1c', name: 'HbA1c (3-Month Sugar Average)', price: 1400, turnaround: 'Same Day' },
    { id: 'pkg-fbs-2', name: 'Fasting Blood Glucose', price: 300, turnaround: '2 Hours' },
    { id: 'pkg-lipid-2', name: 'Lipid Profile (Cholesterol)', price: 900, turnaround: 'Same Day' },
  ],
  heart: [
    { id: 'pkg-lipid-3', name: 'Complete Lipid Profile', price: 1200, turnaround: 'Same Day' },
    { id: 'pkg-crp', name: 'hs-CRP / Cardiac Risk Marker', price: 1100, turnaround: 'Same Day' },
    { id: 'pkg-ecg', name: 'ECG + Blood Pressure Check', price: 900, turnaround: 'Instant' },
  ],
  fever: [
    { id: 'pkg-cbc-4', name: 'CBC (Platelets & TLC)', price: 700, turnaround: '4 Hours' },
    { id: 'pkg-dengue', name: 'Dengue NS1 Antigen', price: 1100, turnaround: '4 Hours' },
    { id: 'pkg-mp', name: 'Malaria Parasite (MP) + Typhoid', price: 1000, turnaround: '6 Hours' },
  ],
};

const ROLE_PATTERNS = {
  patient: [
    'patient', 'mareez', 'mariz', 'pat-', 'pat ', 'report dekh', 'sample book', 'customer', 'visitor', 'مریض',
  ],
  doctor: [
    'doctor', 'daktar', 'dr.', 'dr ', 'doc-', 'physician', 'consultant', 'specialist', 'ڈاکٹر',
  ],
  field_staff: [
    'field staff', 'field_staff', 'field rider', 'rider', 'collector', 'home sampling staff', 'fld-', 'رائڈر',
  ],
  staff: [
    'lab staff', 'reception', 'receptionist', 'technician', 'phlebotomist', 'stf-', 'employee', 'staff', 'اسٹاف',
  ],
  digital: [
    'digital team', 'it team', 'developer', 'spirit digital', 'dig-', 'designer', 'seo team', 'software team', 'آئی ٹی ٹیم',
  ],
  admin: [
    'admin', 'owner', 'administrator', 'manager', 'ایڈمن',
  ],
};

function detectRoleInMessage(msg, rawMessage = '') {
  for (const [role, markers] of Object.entries(ROLE_PATTERNS)) {
    if (hasAny(msg, markers) || hasAny(rawMessage, markers)) {
      return role;
    }
  }
  return null;
}

function buildRoleGuide(role, lang, labPhone) {
  if (role === 'patient') {
    return {
      reply:
        lang === 'ur'
          ? `**Patient / Visitor گائیڈ (مرحلہ وار):**\n1. **ٹیسٹ منتخب کریں:** \`/tests\` پر جائیں یا \`/lab-services\` سے ہیلتھ پینل کارٹ میں شامل کریں۔\n2. **بکنگ کریں:** \`/home-health\` پر گھر سے سیمپلنگ بک کریں (اختیاری پرچی/Prescription اپ لوڈ کریں) یا \`/doctors\` پر ڈاکٹر اپائنٹمنٹ لیں۔\n3. **خودکار پورٹل ID:** بکنگ سبمٹ کرتے ہی آپ کو **PAT-xxxx ID اور PIN** ملے گا (اور ای میل درج کرنے پر تصدیقی ای میل بھی آئے گی)۔\n4. **لائیو ٹریکنگ و رپورٹس:** \`/home-health\` پر 5 مراحل میں سیمپل ٹریک کریں اور \`/portal\` پر لاگ ان کر کے PDF رپورٹ یا Booking Slip ڈاؤن لوڈ کریں۔\n\nمدد کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `**New Patient / Visitor Guide (Step-by-Step):**\n1. **Tests Select Karein:** \`/tests\` par ja kar **+ Add** se tests cart mein dalein ya \`/lab-services\` se Health Package chunein.\n2. **Booking Karein:** \`/home-health\` par Home Sampling book karein (doctor ki parchi upload option bhi hai) ya \`/doctors\` par appointment slot book karein.\n3. **Auto Portal ID & PIN:** Submit karte hi aap ko **PAT-xxxx ID aur PIN** screen par mil jayega.\n4. **Live Track & PDF Report:** \`/home-health\` par apna sample live track karein aur \`/portal\` par sign in kar ke PDF report download karein (PIN bhool jayein to **Forgot PIN?** use karein).`
            : `**New Patient / Visitor Guide (Step-by-Step):**\n1. **Choose Tests:** Browse \`/tests\` and add tests to your **Test Cart**, or select a bundled panel on \`/lab-services\`.\n2. **Book Online:** Submit Home Sampling on \`/home-health\` (with optional Prescription upload) or pick a doctor time slot on \`/doctors\`.\n3. **Get Your Portal ID:** Submitting automatically generates your **PAT-xxxx User ID & PIN**.\n4. **Track & Download:** Track your sample in 5 live stages on \`/home-health\` and sign in at \`/portal\` to download lab reports & booking slips (use **Forgot PIN?** if needed).`,
      links: [
        { label: 'Browse Tests', to: '/tests' },
        { label: 'Home Sampling & Tracker', to: '/home-health' },
        { label: 'Patient Portal', to: '/portal' },
      ],
      suggestions:
        lang === 'ur'
          ? ['دستیاب لیب ٹیسٹ', 'ہیلتھ پینلز اور پیکجز', 'رپورٹ کیسے ملے گی؟']
          : ['Available lab tests', 'Health checkup packages', 'How to reset forgotten PIN?'],
    };
  }

  if (role === 'doctor') {
    return {
      reply:
        lang === 'ur'
          ? `**Doctor گائیڈ (/portal):**\n1. **اکاؤنٹ حاصل کریں:** Med One Admin پینل سے آپ کو **DOC-xxxx User ID اور PIN** جاری کرتا ہے (پبلک رجسٹریشن نہیں ہے)۔\n2. **لاگ ان:** \`/portal\` کھولیں اور اپنا \`DOC-xxxx\` ID اور PIN درج کریں۔\n3. **ڈیش بورڈ فیچرز:** مریضوں کی **Appointments** دیکھیں اور اسٹیٹس اپ ڈیٹ کریں، **Doctor Notes** لکھیں (جو اسٹاف اور مریض کو نظر آتے ہیں)، تفویض کردہ **Lab Reports** چیک کریں اور روزانہ کی **Attendance** لگائیں۔\n\nاکاؤنٹ یا PIN مدد کے لیے: ${labPhone}`
          : lang === 'roman'
            ? `**New Doctor Guide (/portal):**\n1. **ID & PIN Lein:** Med One Admin aap ka account bana kar **DOC-xxxx User ID aur PIN** issue karta hai.\n2. **Sign In:** \`/portal\` kholein aur apna \`DOC-xxxx\` ID aur PIN enter karein.\n3. **Workspace Features:**\n• **Appointments:** Patient consultations dekhein, status update karein aur Doctor Notes likhein.\n• **Lab Reports:** Apne patients ki PDF reports inspect karein.\n• **Attendance:** Check-in, breaks aur check-out record karein.`
            : `**New Doctor Guide (/portal):**\n1. **Get Credentials:** Med One Admin creates your Doctor account (**DOC-xxxx ID & PIN**) under *Users & Roles*.\n2. **Sign In:** Open \`/portal\` and sign in with your \`DOC-xxxx\` ID and PIN.\n3. **Your Workspace:** Manage patient **Appointments**, add clinical **Doctor Notes**, review assigned **Lab Reports**, and log daily **Attendance**.`,
      links: [
        { label: 'Open Portal Login', to: '/portal' },
        { label: 'View Doctors Page', to: '/doctors' },
      ],
      suggestions: ['How to reset forgotten PIN?', 'How does attendance clock work?'],
    };
  }

  if (role === 'field_staff') {
    return {
      reply:
        lang === 'ur'
          ? `**Field / Home-Sampling Rider گائیڈ (/portal):**\n1. **ID اور PIN:** Admin آپ کو **FLD-xxxx ID اور PIN** جاری کرتا ہے۔\n2. **لاگ ان:** \`/portal\` کھول کر لاگ ان کریں۔\n3. **Assigned Visits:** مریض کا نام، فون، پتہ اور ٹیسٹ کی تفصیل دیکھیں، اور فیلڈ میں لائیو اسٹیٹس اپ ڈیٹ کریں (**Mark Sample Collected** ← **Mark Completed**)۔\n4. **حاضری (Attendance):** پورٹل میں یا آفس Wi-Fi پر \`/employee/clock\` سے Check-in/Check-out کریں۔`
          : lang === 'roman'
            ? `**New Field / Home-Sampling Staff Guide (/portal):**\n1. **Credentials:** Admin se apna **FLD-xxxx User ID aur PIN** hasil karein.\n2. **Sign In:** \`/portal\` kholein.\n3. **Assigned Visits:** Patient ka address, phone aur tests dekhein, aur real time mein status update karein (**Mark Sample Collected** → **Mark Completed**).\n4. **Attendance:** Portal ya \`/employee/clock\` par check-in/out karein.`
            : `**New Field / Home-Sampling Staff Guide (/portal):**\n1. **Get Credentials:** Admin issues your **FLD-xxxx User ID & PIN**.\n2. **Sign In:** Log in at \`/portal\`.\n3. **Field Workflow:** View **Assigned Visits** (patient address, phone, tests) and update live status (**Mark Sample Collected** → **Mark Completed**), plus daily **Attendance**.`,
      links: [
        { label: 'Open Portal Login', to: '/portal' },
        { label: 'Employee Clock', to: '/employee/clock' },
      ],
      suggestions: ['How does attendance clock work?', 'How to reset forgotten PIN?'],
    };
  }

  if (role === 'staff') {
    return {
      reply:
        lang === 'ur'
          ? `**Reception & Lab Staff گائیڈ (/portal):**\n1. **ID اور PIN:** Admin آپ کو **STF-xxxx ID اور PIN** جاری کرتا ہے۔\n2. **بکنگ مینجمنٹ:** \`/portal\` پر **Bookings & Requests** میں نئی درخواستیں Field Staff یا Doctors کو assign کریں۔\n3. **رپورٹس اپ لوڈ:** **Lab Reports** ٹیب سے مریض کی PDF/PNG/JPG رپورٹ اپ لوڈ کریں۔\n4. **حاضری:** Portal کے **Attendance** ٹیب یا آفس Wi-Fi پر \`/employee/clock\` استعمال کریں۔`
          : lang === 'roman'
            ? `**New Reception & Lab Staff Guide (/portal):**\n1. **Credentials:** Admin aap ko **STF-xxxx User ID aur PIN** issue karta hai.\n2. **Requests:** \`/portal\` par incoming home sampling & appointment requests handle karein aur riders/doctors ko assign karein.\n3. **Upload Reports:** **Lab Reports** tab se patient ki PDF/PNG/JPG report upload karein.\n4. **Attendance:** Portal Attendance tab ya office Wi-Fi par \`/employee/clock\` use karein.`
            : `**New Reception & Lab Staff Guide (/portal):**\n1. **Get Credentials:** Admin issues your **STF-xxxx User ID & PIN**.\n2. **Manage Desk:** Sign in at \`/portal\` to assign incoming requests to Field Staff/Doctors and upload verified patient **Lab Reports** (PDF/PNG/JPG).\n3. **Attendance:** Log Check-in, breaks, and Check-out in the **Attendance** tab or \`/employee/clock\`.`,
      links: [
        { label: 'Open Portal Login', to: '/portal' },
        { label: 'Employee Clock', to: '/employee/clock' },
      ],
      suggestions: ['How does attendance clock work?', 'How to reset forgotten PIN?'],
    };
  }

  if (role === 'digital') {
    return {
      reply:
        lang === 'ur'
          ? `**Med One Solutions / IT Team گائیڈ:**\n• **اگر آپ کلائنٹ ہیں (پراجیکٹ بنوانا چاہتے ہیں):** \`/digital-services\` کھولیں، اپنی سروس (Web Dev / App Dev / Graphic Designing) اور ٹائم لائن منتخب کر کے فارم سبمٹ کریں، یا WhatsApp **+92 321 4790619** پر رابطہ کریں۔\n• **اگر آپ IT ٹیم ممبر ہیں:** Admin سے اپنا **DIG-xxxx ID اور PIN** حاصل کر کے \`/portal\` پر لاگ ان کریں — وہاں آپ کلائنٹ لیڈز (\`New → In Progress → Review → Done\`) اور حاضری مینج کر سکتے ہیں۔`
          : lang === 'roman'
            ? `**Med One Solutions / IT Guide:**\n• **Agar aap Client hain:** \`/digital-services\` par ja kar **Scope Builder** mein Web/App/Graphic Designing aur timeline select kar ke free quote request bhejein, ya WhatsApp **+92 321 4790619** par baat karein.\n• **Agar aap IT / Dev Team member hain:** Admin se apna **DIG-xxxx ID aur PIN** le kar \`/portal\` par sign in karein — wahan **Client Projects** pipeline aur **Attendance** manage kar sakte hain.`
            : `**Med One Solutions / IT Guide:**\n• **For Business Clients:** Open \`/digital-services\` to use our **Scope Builder** (Web Dev, App Dev, Graphic Design + timeline) or contact WhatsApp **+92 321 4790619**.\n• **For IT Team Members:** Sign in at \`/portal\` with your Admin-issued **DIG-xxxx ID & PIN** to manage client leads (\`New → In Progress → Review → Done\`) and daily attendance.`,
      links: [
        { label: 'Digital Services & Quote', to: '/digital-services' },
        { label: 'Open Portal Login', to: '/portal' },
      ],
      suggestions: ['Konsi IT services hain?', 'Web development kya hota hai?'],
    };
  }

  return {
    reply:
      lang === 'ur'
        ? `**Admin / Owner گائیڈ (/admin):**\n1. \`/admin\` پر Admin یوزرنیم اور پاس ورڈ سے سائن ان کریں۔\n2. **Users & Roles** ٹیب سے Staff، Field Riders، Doctors، Patients اور IT Team کے لیے Portal IDs اور PINs بنائیں۔\n3. ہیڈر میں موجود گھنٹی (🔔) پر لائیو بکنگ نوٹیفکیشنز دیکھیں، **Calendar** میں تاریخ وار بکنگز، **Analytics** میں اعدادوشمار، **Reviews** میں کمنٹس منظور کریں، اور **Chat Logs** میں پوچھے گئے سوالات دیکھیں۔`
        : lang === 'roman'
          ? `**Admin / Owner Guide (/admin):**\n1. \`/admin\` par apna Admin username aur password enter kar ke login karein.\n2. **Users & Roles** tab se Staff (\`STF-\`), Field Riders (\`FLD-\`), Doctors (\`DOC-\`), Patients (\`PAT-\`) aur IT Team (\`DIG-\`) ke IDs & PINs create karein.\n3. Live **SSE Bell Notifications (🔔)**, **Calendar View**, **Analytics Dashboard**, **Reviews Moderation**, **Tests/Doctors CRUD**, aur **Chat Logs** sab wahin manage karein.`
          : `**Admin / Owner Guide (/admin):**\n1. Sign in at \`/admin\` with your Admin credentials.\n2. Under **Users & Roles**, create and manage Portal IDs & PINs for Staff, Field Riders, Doctors, Patients, and IT Team.\n3. Monitor real-time **SSE Bell Notifications**, **Calendar**, **Analytics**, **Tests/Doctors Catalog**, **Reviews**, **Attendance**, and **Chat Logs**.`,
    links: [
      { label: 'Admin Console', to: '/admin' },
      { label: 'Unified Portal', to: '/portal' },
    ],
    suggestions: ['New user: Patient', 'New user: Lab Staff', 'How does attendance clock work?'],
  };
}

export function matchNewUserAndRoleGuide(msg, rawMessage, lang, labPhone) {
  const isNewUserIntent =
    hasAny(msg, [
      'new user', 'new here', 'first time', 'ma new', 'main new', 'i am new', "i'm new",
      'naya user', 'nayi id', 'new account', 'create account', 'register', 'sign up',
      'signup', 'how to use', 'guide me', 'kaam kaise', 'use kaise', 'portal kaise',
      'how to login', 'how do i login', 'login kaise', 'id kaise', 'pin kaise',
      'new patient', 'new doctor', 'new staff', 'new rider', 'new admin', 'new developer',
    ]) || hasAny(rawMessage, ['نیا یوزر', 'نیا اکاؤنٹ', 'کیسے استعمال', 'رہنمائی']);

  const detectedRole = detectRoleInMessage(msg, rawMessage);

  // Explicit role tutorial e.g. "I am a new doctor" or "ma new user hun patient"
  if (isNewUserIntent && detectedRole) {
    return buildRoleGuide(detectedRole, lang, labPhone);
  }

  // Generic new user without stating a role
  if (isNewUserIntent) {
    return {
      reply:
        lang === 'ur'
          ? `**Med One میں خوش آمدید!** آپ کا خیرمقدم ہے۔\n\n• **مریض / وزٹرز:** بغیر رجسٹریشن کے ٹیسٹ دیکھ سکتے ہیں، ہوم سیمپلنگ بک کر سکتے ہیں اور بکنگ کے بعد خودکار **PAT-xxxx ID & PIN** حاصل کرتے ہیں۔\n• **ڈاکٹرز، لیب اسٹاف، فیلڈ رائیڈرز اور IT ٹیم:** صرف Admin کی طرف سے جاری کردہ Portal ID (\`DOC-\`, \`STF-\`, \`FLD-\`, \`DIG-\`) سے \`/portal\` پر لاگ ان کرتے ہیں۔\n\n**براہِ کرم اپنا رول (Role) بتائیں** تاکہ میں آپ کو مکمل گائیڈ کر سکوں — نیچے کسی ایک بٹن پر کلک کریں یا لکھیں:`
          : lang === 'roman'
            ? `**Med One mein Khush Amdeed!** Main aap ko step-by-step guide karti hoon.\n\n• **Patients / Visitors:** Aap ko signup ki zaroorat nahi — seedha tests select karein aur \`/home-health\` ya \`/doctors\` par book karein (submit par **PAT-xxxx ID & PIN** khud mil jata hai).\n• **Doctors, Lab Staff, Field Riders & IT Team:** Aap ko **Admin** ki taraf se Portal ID & PIN milta hai jis se \`/portal\` par sign in karte hain.\n\n**Aap ka role kya hai?** Neeche apna role select karein ya likhein (maslan *"ma patient hun"* ya *"ma new doctor hun"*):`
            : `**Welcome to Med One!** I'd love to guide you.\n\n• **Patients / Visitors:** No signup needed — browse tests, book Home Sampling or a Doctor appointment, and receive an automatic **PAT-xxxx ID & PIN**.\n• **Doctors, Staff, Field Riders & IT Team:** Portal credentials are issued by Med One Admin for role-based sign-in at \`/portal\`.\n\n**Which role describes you?** Pick one below or type your role so I can give you exact steps:`,
      links: [
        { label: 'Browse Lab Tests', to: '/tests' },
        { label: 'Home Sampling', to: '/home-health' },
        { label: 'Unified Portal', to: '/portal' },
      ],
      suggestions:
        lang === 'ur'
          ? ['New user: Patient', 'New user: Doctor', 'New user: Lab Staff', 'New user: Field Rider', 'New user: IT Team', 'New user: Admin']
          : ['New user: Patient', 'New user: Doctor', 'New user: Lab Staff', 'New user: Field Rider', 'New user: IT Team', 'New user: Admin'],
    };
  }

  return null;
}

export function matchLogsAndExtendedTopics(msg, rawMessage, lang, labName, labPhone, labAddress = '24-Kamran Block, Wahdat Road, Allama Iqbal Town, Lahore') {
  // 0. Critical Medical Emergency Triage (highest safety priority; exclude lab testing inquiries)
  const isLabTestingEmergency = hasAny(msg, ['emergency lab', 'emergency test', 'emergency laboratory', 'urgent test']);
  if (
    !isLabTestingEmergency && (
      hasAny(msg, [
        'heart attack', 'severe chest pain', 'unconscious', 'behosh', 'heavy bleeding',
        'stroke', 'falij', 'saans nahi', 'cant breathe', "can't breathe", 'emergency',
      ]) ||
      hasAny(rawMessage, ['بے ہوش', 'ہنگامی', 'سانس نہیں'])
    )
  ) {
    return {
      reply:
        lang === 'ur'
          ? `🚨 **فوری طبی انتباہ:** اگر کسی کو بے ہوشی، سینے میں شدید درد، سانس لینے میں دشواری یا زیادہ خون بہنے کی علامات ہوں تو فوراً **Rescue 1122** پر کال کریں یا قریبی ہسپتال کی **Emergency** میں لے جائیں۔\n\nلیب ٹیسٹ یا ڈاکٹر رابطہ کے لیے: **${labPhone}**`
          : lang === 'roman'
            ? `🚨 **Urgent Medical Alert:** Agar kisi ko behoshi, seene mein shadeed dard, saans lene mein takleef ya zyada bleeding ho to foran **Rescue 1122** call karein ya qareebi hospital ki **Emergency** jayein.\n\nRoutine lab tests ya consultation ke liye call karein: **${labPhone}**`
            : `🚨 **Medical Emergency Notice:** If someone is unconscious, having severe chest pain, difficulty breathing, or heavy bleeding, call **Rescue 1122** or go to the nearest **Hospital Emergency** immediately.\n\nFor diagnostic lab support: **${labPhone}**`,
      externalLinks: [
        { label: '📞 Call 1122 (Emergency)', href: 'tel:1122' },
        { label: `📞 Call ${labPhone}`, href: `tel:+${labPhone.replace(/\D/g, '').replace(/^0/, '92')}` },
      ],
      links: [{ label: 'Find Nearest Branch', to: '/branches' }],
      suggestions: ['View Doctors', '📍 Navigation route'],
    };
  }

  // 0b. Navigation Route, Google Maps & Turn-by-Turn Directions
  if (
    hasAny(msg, [
      'navigation', 'navigate', 'route', 'directions', 'direction', 'google map',
      'map link', 'rasta', 'raasta', 'kaise aayein', 'kaise aaye', 'kaise pahunchein',
      'kesy aana', 'kaise aana', 'gps', 'location map', 'wahdat road', 'kamran block',
    ]) ||
    hasAny(rawMessage, ['راستہ', 'نقشہ', 'گوگل میپ', 'کیسے آئیں'])
  ) {
    const encoded = encodeURIComponent(labAddress);
    return {
      reply:
        lang === 'ur'
          ? `📍 **${labName} کا نیویگیشن روٹ اور پتہ:**\n• **پتہ:** ${labAddress}\n• **فون / واٹس ایپ:** ${labPhone}\n\nنیچے **Open Google Maps Route** پر کلک کریں تو آپ کے فون میں براہِ راست ٹرن بائی ٹرن راستہ کھل جائے گا۔`
          : lang === 'roman'
            ? `📍 **${labName} ka Navigation Route & Address:**\n• **Address:** ${labAddress}\n• **Phone / WhatsApp:** ${labPhone}\n\nNeeche **Google Maps Route** par click karein — direct GPS directions khul jayengi!`
            : `📍 **Navigation Route & Directions to ${labName}:**\n• **Address:** ${labAddress}\n• **Phone / WhatsApp:** ${labPhone}\n\nTap **Google Maps Navigation Route** below for turn-by-turn GPS directions:`,
      externalLinks: [
        { label: '📍 Google Maps Navigation Route', href: `https://www.google.com/maps/dir/?api=1&destination=${encoded}` },
        { label: '🗺 Open Location on Map', href: `https://www.google.com/maps/search/?api=1&query=${encoded}` },
      ],
      links: [
        { label: 'View All Branches & Maps', to: '/branches' },
        { label: 'Contact Page', to: '/contact' },
      ],
      suggestions: ['Lab timings & hours', 'Book home sampling'],
    };
  }

  // 0c. Child / Pediatric Fever + Vomiting (explicit empathy + specialist + panel)
  if (
    hasAny(msg, ['bety', 'beta', 'beti', 'bacha', 'bachy', 'child', 'kid', 'saal']) &&
    hasAny(msg, ['bukhar', 'fever', 'vomit', 'ultiyan', 'ulti', 'dast', 'loose motion', 'tbyt', 'tabiyat'])
  ) {
    return {
      reply:
        lang === 'ur'
          ? `بچے کو کئی دن سے بخار اور قے (vomiting) ہو تو پانی کی کمی (dehydration) سے بچنے کے لیے فوری طور پر **Child Specialist (ماہرِ امراضِ اطفال)** سے معائنہ کروائیں۔\n\n• **عام تجویز کردہ ٹیسٹ:** CBC، Dengue NS1، Malaria، Typhoid اور Stool/Urine R/E۔\n• اگر بچہ کچھ پی نہ پا رہا ہو یا بہت نڈھال ہو تو فوری قریبی ایمرجنسی لے جائیں۔\n\nگھر سے نرمی سے سیمپل لینے یا ڈاکٹر سے وقت لینے کے لیے کال کریں: **${labPhone}**`
          : lang === 'roman'
            ? `Agar bachay ko kai din se bukhar aur ultiyan (vomiting) hain to dehydration se bachne ke liye **foran Child Specialist (Pediatrician)** ko dikhayein — agar bacha pani na pi sake ya zyada nidhal ho to qareebi hospital emergency jayein.\n\n• **Doctor aksar yeh tests likhte hain:** CBC, Dengue NS1, Malaria, Typhoid aur Stool/Urine R/E (hamara **Fever, Dengue & Typhoid Panel — Rs. 2,800** available hai).\n• Bachon ke liye gentle home sampling aur doctor appointment ke liye call karein: **${labPhone}**`
            : `When a child has fever and vomiting for several days, prompt evaluation by a **Pediatrician / Child Specialist** is important to prevent dehydration (visit urgent care immediately if the child cannot keep fluids down).\n\n• **Common diagnostic panel:** CBC, Dengue NS1, Malaria, Typhoid, and Urine/Stool R/E.\n• Gentle home sampling & doctor appointments: **${labPhone}**`,
      cartTests: PACKAGE_CART_ITEMS.fever,
      links: [
        { label: 'View Child Specialists', to: '/doctors' },
        { label: 'Book Home Sampling', to: '/home-health' },
      ],
      suggestions: ['View Doctors', 'Health checkup packages'],
    };
  }

  // A. Health Profiles & Checkup Panels (addresses chat_logs: old age, pre-marital, kids, heart, basic health profile)
  if (
    hasAny(msg, [
      'health profile', 'old age', 'senior citizen', 'elderly', 'buzurg',
      'pre marital', 'pre-marital', 'premarital', 'shadi', 'marriage test', 'thalassemia',
      'kids health', 'child health', 'bachon ka checkup', 'pediatric profile',
      'heart health', 'cardiac profile', 'executive panel', 'full body', 'basic health',
      'health package', 'checkup panel',
    ]) ||
    hasAny(rawMessage, ['ہیلتھ پروفائل', 'ہیلتھ پیکج', 'شادی سے پہلے', 'بچوں کا چیک اپ', 'بزرگوں'])
  ) {
    let specificNote = '';
    let selectedCartTests = PACKAGE_CART_ITEMS.full_body;
    if (hasAny(msg, ['pre marital', 'pre-marital', 'premarital', 'shadi', 'marriage', 'thalassemia'])) {
      specificNote =
        lang === 'ur'
          ? `\n• **Pre-Marital / شادی سے قبل اسکریننگ:** CBC، Hemoglobin Electrophoresis (Thalassemia)، Blood Group، Hepatitis B & C اور HIV اسکریننگ۔`
          : lang === 'roman'
            ? `\n• **Pre-Marital Health Profile:** CBC, Hemoglobin Electrophoresis (Thalassemia), Blood Group, Hepatitis B & C aur HIV screening.`
            : `\n• **Pre-Marital Screening:** CBC, Hemoglobin Electrophoresis (Thalassemia), Blood Group, Hepatitis B & C, and HIV screening.`;
    } else if (hasAny(msg, ['old age', 'senior', 'elderly', 'buzurg'])) {
      specificNote =
        lang === 'ur'
          ? `\n• **Old Age / بزرگوں کا چیک اپ:** CBC، LFT، RFT (گردے)، Lipid Profile، Fasting Sugar + HbA1c، Thyroid (TSH)، Vitamin D اور Calcium۔`
          : lang === 'roman'
            ? `\n• **Old Age / Senior Profile:** CBC, LFT, RFT (Kidney), Lipid Profile, Fasting Sugar + HbA1c, TSH, Vitamin D, Calcium aur ECG.`
            : `\n• **Old Age / Senior Citizen Profile:** CBC, LFT, RFT, Lipid Profile, Fasting Sugar + HbA1c, Thyroid (TSH), Vitamin D, Calcium, and ECG.`;
    } else if (hasAny(msg, ['kids', 'child health', 'bachon', 'pediatric'])) {
      specificNote =
        lang === 'ur'
          ? `\n• **Kids / بچوں کی ہیلتھ پروفائل:** CBC (انیمیا)، Vitamin D، Calcium، Iron/Ferritin، Stool & Urine R/E — اور چائلڈ اسپیشلسٹ مشاورت۔`
          : lang === 'roman'
            ? `\n• **Kids Health Profile:** CBC (hemoglobin/anemia), Vitamin D, Calcium, Iron/Ferritin, Urine/Stool R/E aur Pediatric Specialist consultation.`
            : `\n• **Kids Health Profile:** CBC (anemia/infection), Vitamin D, Calcium, Iron/Ferritin, Urine & Stool R/E, plus Pediatric specialist guidance.`;
    } else if (hasAny(msg, ['heart', 'cardiac'])) {
      selectedCartTests = PACKAGE_CART_ITEMS.heart;
      specificNote =
        lang === 'ur'
          ? `\n• **Heart & Cholesterol Panel (Rs. 3,200):** Complete Lipid Profile، hs-CRP کارڈیک رسک مارکر، ECG اور بلڈ پریشر چیک۔`
          : lang === 'roman'
            ? `\n• **Heart & Cholesterol Panel (Rs. 3,200):** Complete Lipid Profile, hs-CRP Cardiac Risk Marker, ECG + Blood Pressure Check.`
            : `\n• **Heart & Cholesterol Panel (Rs. 3,200):** Complete Lipid Profile, hs-CRP Cardiac Risk Marker, and ECG + BP check.`;
    } else if (hasAny(msg, ['diabetes', 'sugar'])) {
      selectedCartTests = PACKAGE_CART_ITEMS.diabetes;
    } else if (hasAny(msg, ['fever', 'dengue', 'typhoid'])) {
      selectedCartTests = PACKAGE_CART_ITEMS.fever;
    }

    return {
      reply:
        lang === 'ur'
          ? `**${labName} — ہیلتھ پروفائلز اور پیکجز:**${specificNote}\n\n**دستیاب پینلز (\`/lab-services\`):**\n• **Full Body Executive Panel** — Rs. 4,500 (CBC, LFT, RFT, Lipid, Fasting Sugar, Urine R/E)\n• **Diabetes Care Panel** — Rs. 2,600 (HbA1c, Fasting Glucose, Lipid Profile)\n• **Heart & Cholesterol Panel** — Rs. 3,200 (Lipid Profile, hs-CRP, ECG)\n• **Fever, Dengue & Typhoid Panel** — Rs. 2,800\n\nاپنی عمر یا ضرورت کے مطابق کسٹم پروفائل کے لیے **${labPhone}** پر کال کریں یا نیچے پینل بک کریں۔`
          : lang === 'roman'
            ? `**${labName} — Health Profiles & Diagnostic Panels:**${specificNote}\n\n**Hamare Popular Panels (\`/lab-services\`):**\n• **Full Body / Basic Executive Panel** — Rs. 4,500 (CBC, LFT, RFT, Lipid Profile, Fasting Sugar + Urine R/E)\n• **Diabetes Care Panel** — Rs. 2,600 (HbA1c, Fasting Glucose, Lipid Profile)\n• **Heart & Cholesterol Panel** — Rs. 3,200 (Lipid, hs-CRP, ECG)\n• **Fever, Dengue & Typhoid Panel** — Rs. 2,800\n\n**Old Age, Kids ya Pre-Marital custom health profile** ke liye **${labPhone}** par call karein ya Home Sampling form par details likhein!`
            : `**${labName} — Health Profiles & Curated Panels:**${specificNote}\n\n**Featured Panels (\`/lab-services\`):**\n• **Full Body Executive Panel** — Rs. 4,500 (CBC, LFT, RFT, Lipid, Fasting Sugar + Urine R/E)\n• **Diabetes Care Panel** — Rs. 2,600 (HbA1c, Fasting Glucose, Lipid Profile)\n• **Heart & Cholesterol Panel** — Rs. 3,200 (Lipid Profile, hs-CRP, ECG)\n• **Fever, Dengue & Typhoid Panel** — Rs. 2,800\n\nFor custom **Old Age, Kids, or Pre-Marital Health Profiles**, call **${labPhone}** or book directly via Home Sampling.`,
      cartTests: selectedCartTests,
      links: [
        { label: 'View Health Packages', to: '/lab-services' },
        { label: 'Book Home Sampling', to: '/home-health' },
        { label: 'Browse All Tests', to: '/tests' },
      ],
      suggestions:
        lang === 'ur'
          ? ['گھر سے سیمپل کیسے بک کروں؟', 'خالی پیٹ کن ٹیسٹوں میں رہنا ہوتا ہے؟']
          : ['Ghar se sample kaise book karun?', 'Fasting / khali pet kin tests mein chahiye?'],
    };
  }

  // B. Sample Tracker & Live Status
  if (
    hasAny(msg, ['track', 'tracker', 'sample status', 'where is my sample', 'rider kab', 'kahan pahuncha', 'status check']) ||
    hasAny(rawMessage, ['ٹریک', 'اسٹیٹس'])
  ) {
    return {
      reply:
        lang === 'ur'
          ? `اپنے سیمپل کا لائیو اسٹیٹس دیکھنے کے لیے **Home Health (/home-health)** پیج کے نیچے **Live Sample Tracker** میں اپنا **PAT-xxxx Patient ID** درج کریں — آپ کو 5 مراحل (Requested ← Rider Assigned ← Sample Collected ← Lab Processing ← Report Ready) فوراً نظر آ جائیں گے۔`
          : lang === 'roman'
            ? `Apne sample ka live status check karne ke liye **Home Health (/home-health)** page par **Live Sample Tracker** mein apna **PAT-xxxx ID** likhein — 5 steps (Requested → Rider Assigned → Sample Collected → Lab Processing → Report Ready) live dikhai dein ge!`
            : `Track your sample live in 5 stages (**Requested → Rider Assigned → Sample Collected → Lab Processing → Report Ready**) using the **Live Sample Tracker** at the bottom of \`/home-health\` with your **PAT-xxxx** ID.`,
      links: [
        { label: 'Open Live Sample Tracker', to: '/home-health' },
        { label: 'Open Patient Portal', to: '/portal' },
      ],
      suggestions: ['How to get my report?', 'Home sample collection'],
    };
  }

  // C. Prescription Upload
  if (hasAny(msg, ['prescription', 'parchi', 'nuskha', 'doctor slip', 'upload']) || hasAny(rawMessage, ['پرچی', 'نسخہ'])) {
    return {
      reply:
        lang === 'ur'
          ? `آپ **Home Health (/home-health)** فارم میں اپنے ڈاکٹر کی پرچی (JPG، PNG یا PDF، زیادہ سے زیادہ 3 MB) براہِ راست اپ لوڈ کر سکتے ہیں۔ ہماری ٹیم پرچی دیکھ کر درست ٹیسٹ کنفرم کر دے گی۔`
          : lang === 'roman'
            ? `Aap **Home Health (/home-health)** form mein apne doctor ki parchi / prescription (JPG, PNG ya PDF — max 3 MB) direct upload kar sakte hain! Hamari team parchi dekh kar exact tests aur rate confirm kar degi.`
            : `You can upload your doctor's prescription (**JPG, PNG, or PDF**, up to **3 MB**) directly inside the booking form on \`/home-health\`. Our lab team will confirm the exact tests for you.`,
      links: [{ label: 'Upload & Book Home Sampling', to: '/home-health' }],
      suggestions: ['How to track my sample?', 'Available lab tests'],
    };
  }

  // D. Multi-test Cart & Printable Cost Estimate
  if (hasAny(msg, ['cart', 'estimate', 'print estimate', 'multiple test', 'ek sath']) || hasAny(rawMessage, ['کارٹ', 'تخمینہ'])) {
    return {
      reply:
        lang === 'ur'
          ? `آپ \`/tests\` پر **+ Add** بٹن دبا کر ایک سے زیادہ ٹیسٹ اپنے **Test Cart** میں شامل کر سکتے ہیں۔ اس کے بعد \`/home-health\` پر کل تخمینہ (Total) دیکھیں، **Print Estimate** کریں یا یکمشت بکنگ بھیجیں۔`
          : lang === 'roman'
            ? `Aap \`/tests\` par **+ Add** click kar ke ek sath kai tests apne **Test Cart** mein add kar sakte hain. Phir \`/home-health\` par estimated total dekhein, **Print Estimate** karein ya ek sath book karein!`
            : `Add multiple tests using **+ Add** on \`/tests\`, then open \`/home-health\` to view your combined total, **Print Estimate**, or submit one booking for all selected tests.`,
      links: [
        { label: 'Browse & Add Tests', to: '/tests' },
        { label: 'View Cart & Estimate', to: '/home-health' },
      ],
      suggestions: ['Health checkup packages', 'Book home sampling'],
    };
  }

  // E. Forgot / Reset PIN
  if (
    (hasAny(msg, ['forgot', 'reset', 'bhool', 'recover', 'change']) && hasAny(msg, ['pin', 'password', 'portal id'])) ||
    hasAny(msg, ['forgot pin', 'reset pin', 'pin bhool', 'bhool gaya', 'bhool gai', 'change pin', 'recover pin']) ||
    hasAny(rawMessage, ['پن بھول', 'پن ری سیٹ'])
  ) {
    return {
      reply:
        lang === 'ur'
          ? `اگر آپ اپنا Portal PIN بھول گئے ہیں تو \`/portal\` پر **Forgot PIN?** پر کلک کریں، اپنا User ID درج کریں اور رجسٹرڈ ای میل پر موصول ہونے والے 6 ہندسوں کے کوڈ سے نیا PIN سیٹ کریں۔ اگر ای میل رجسٹرڈ نہیں تو ${labPhone} پر رابطہ کریں۔`
          : lang === 'roman'
            ? `Agar aap Portal PIN bhool gaye hain to \`/portal\` par **Forgot PIN?** click karein — apna User ID dalein aur registered email par aane wale **6-digit code** se naya PIN set karein! Agar email registered nahi to Admin / reception (**${labPhone}**) se naya PIN lein.`
            : `If you forgot your Portal PIN, click **Forgot PIN?** on \`/portal\`, enter your User ID, and verify the **6-digit email code** to set a new PIN. If no email is on file, contact Med One Admin at **${labPhone}**.`,
      links: [
        { label: 'Reset PIN on Portal', to: '/portal' },
        { label: 'Contact Admin', to: '/contact' },
      ],
      suggestions: ['New user: Patient', 'How to get my report?'],
    };
  }

  // F. Employee Attendance / Clock-In
  if (hasAny(msg, ['attendance', 'clock in', 'check in', 'check out', 'hazri', 'office wifi', 'employee clock']) || hasAny(rawMessage, ['حاضری'])) {
    return {
      reply:
        lang === 'ur'
          ? `عملہ **Employee Clock (/employee/clock)** یا \`/portal\` کے **Attendance** ٹیب سے آفس Wi-Fi پر Check-in، بریک (Lunch/Tea/Prayer) اور Check-out کر سکتا ہے۔`
          : lang === 'roman'
            ? `Staff aur employees office Wi-Fi par \`/employee/clock\` ya \`/portal\` ke **Attendance** tab se Employee Code aur PIN ke zariye Check-in, Lunch/Tea/Prayer breaks aur Check-out kar sakte hain.`
            : `Employees can log Check-in, Lunch/Tea/Prayer breaks, and Check-out on the office Wi-Fi via \`/employee/clock\` or inside the **Attendance** tab of \`/portal\`.`,
      links: [
        { label: 'Employee Clock', to: '/employee/clock' },
        { label: 'Open Portal', to: '/portal' },
      ],
      suggestions: ['New user: Lab Staff', 'New user: Doctor'],
    };
  }

  // G. Reviews / Feedback
  if (hasAny(msg, ['review', 'reviews', 'feedback', 'testimonial', 'rating']) || hasAny(rawMessage, ['ریویو', 'رائے'])) {
    return {
      reply:
        lang === 'ur'
          ? `آپ ہمارے ہوم پیج (\`/\`) کے **Patient Reviews** سیکشن میں مریضوں کے تبصرے پڑھ سکتے ہیں اور اپنا تجربہ بھی شیئر کر سکتے ہیں۔`
          : lang === 'roman'
            ? `Aap hamare Home page (\`/\`) par **What Our Patients Say** section mein verified reviews parh sakte hain aur apna experience bhi submit kar sakte hain!`
            : `You can read verified patient & client reviews and share your own experience in the **Reviews** section on our Home page (\`/\`).`,
      links: [{ label: 'Read & Submit Reviews', to: '/' }],
      suggestions: ['Book home sampling', 'Browse lab tests'],
    };
  }

  // H. Unsatisfied / Human Escalation (from chat_logs: "ur answer not satisfied me")
  if (
    hasAny(msg, [
      'not satisfied', 'unsatisfied', 'not helpful', 'wrong answer', 'bad answer',
      'talk to human', 'real person', 'agent se baat', 'insaan se baat', 'complain',
      'complaint', 'shikayat', 'galat jawab', 'didn\'t help', 'did not help',
    ]) ||
    hasAny(rawMessage, ['مطمئن نہیں', 'شکایت', 'غلط جواب'])
  ) {
    return {
      reply:
        lang === 'ur'
          ? `معذرت چاہتی ہوں کہ آپ کو مطلوبہ جواب نہیں مل سکا۔ براہِ کرم نیچے **Send on WhatsApp** بٹن دبائیں یا براہِ راست **${labPhone}** پر کال کریں تاکہ ہماری ٹیم فوراً آپ کی مکمل رہنمائی کر سکے۔`
          : lang === 'roman'
            ? `Maazrat chahti hoon ke aap ko exact jawab nahi mil saka! Aap neeche **Send on WhatsApp** par click karein ya direct **${labPhone}** par call karein — hamari team khud aap ki poori madad karegi.`
            : `I apologize that my answer wasn't helpful enough! Please click **Send on WhatsApp** below or call **${labPhone}** so a live specialist from our team can assist you right away.`,
      whatsappPrompt: rawMessage,
      links: [{ label: 'Contact Support', to: '/contact' }],
      suggestions: ['New user / Guide me', 'Available lab tests'],
    };
  }

  // I. Short Affirmative Reply (from chat_logs: "yes", "haan", "ok", "sure")
  if (/^(yes|yeah|yep|yup|sure|ok|okay|haan|han|ji|bilkul|zaroor|connect me|theek hai|thik hai)[!.\s]*$/i.test(msg)) {
    return {
      reply:
        lang === 'ur'
          ? `جی بالکل! آپ نیچے دیے گئے لنکس سے فوراً سروس شروع کر سکتے ہیں یا **Send on WhatsApp** دبا کر ہماری ٹیم (**${labPhone}**) سے براہِ راست رابطہ کر سکتے ہیں۔`
          : lang === 'roman'
            ? `Ji bilkul! Aap neeche **Send on WhatsApp** dabakar hamari team (**${labPhone}**) se foran rabta kar sakte hain, ya Home Sampling / IT Quote form open karein:`
            : `Great! Click **Send on WhatsApp** below to connect directly with our team (**${labPhone}**), or jump straight to booking:`,
      whatsappPrompt: 'Hello Med One team, please assist me.',
      links: [
        { label: 'Book Home Sampling', to: '/home-health' },
        { label: 'Request IT Quote', to: '/digital-services' },
        { label: 'Open Portal', to: '/portal' },
      ],
      suggestions: ['New user / Guide me', 'Available lab tests'],
    };
  }

  return null;
}
