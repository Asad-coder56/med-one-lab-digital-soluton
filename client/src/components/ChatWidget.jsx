import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  MapPin,
  MessageCircle,
  Mic,
  MicOff,
  Phone,
  RotateCcw,
  Send,
  ShoppingCart,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { api } from '../usecontext/api.js';
import { waLink } from '../config.js';
import { useSiteContent } from '../usecontext/SiteContentContext.jsx';
import { useTestCart } from '../usecontext/TestCartContext.jsx';
import { DEFAULT_DOCTORS } from '../data/defaults.js';
import {
  formatTextForSpeech,
  pickBestVoice,
  splitSpeechChunks,
  transliterateUrduForSpeech,
} from '../utils/speechHelper.js';
import { toast } from './Toast.jsx';

const STARTER_QUESTIONS = {
  en: [
    '📍 Med One navigation route',
    'I am a new user / Guide me',
    'Book doctor appointment',
    'Health checkup packages',
    'How to book Home Sampling?',
    'Which IT services do you offer?',
  ],
  roman: [
    '📍 Med One navigation route',
    'Ma new user hun / Guide karein',
    'Book doctor appointment',
    'Health checkup packages',
    'Ghar se sample kaise book karun?',
    'Konsi IT services hain?',
  ],
  ur: [
    '📍 میڈ ون نیویگیشن روٹ',
    'میں نیا یوزر ہوں / رہنمائی کریں',
    'ڈاکٹر اپائنٹمنٹ بک کریں',
    'ہیلتھ پینلز اور پیکجز',
    'گھر سے سیمپل کیسے بک کروں؟',
    'کون سی آئی ٹی سروسز ہیں؟',
  ],
};

const LANG_OPTIONS = [
  { id: '', label: 'Auto' },
  { id: 'en', label: 'EN' },
  { id: 'roman', label: 'Roman' },
  { id: 'ur', label: 'اردو' },
];

const ROMAN_MARKERS = [
  'kya', 'kia', 'hai', 'hain', 'kaise', 'kesy', 'kese', 'kitne', 'kitni', 'kitna',
  'batao', 'bataen', 'btayen', 'btao', 'chahiye', 'ghar', 'ghr', 'kahan', 'kidhar',
  'waqt', 'qeemat', 'keemat', 'kharcha', 'daktar', 'mareez', 'shukriya', 'salam',
  'aoa', 'assalam', 'rabta', 'pata', 'shakh', 'khula', 'band', 'karna', 'krna',
  'karwana', 'karwani', 'hoty', 'hota', 'hoti', 'mujhe', 'milega', 'milegi', 'bary',
  'jigar', 'khoon', 'peshab', 'gurda', 'kuch', 'koi', 'khali', 'pet', 'subah',
];

const TEST_SYNONYMS = {
  jigar: ['liver', 'lft'],
  liver: ['liver', 'lft'],
  khoon: ['blood', 'cbc'],
  blood: ['blood', 'cbc'],
  peshab: ['urine'],
  urine: ['urine'],
  sugar: ['glucose', 'sugar', 'hba1c'],
  diabetes: ['glucose', 'hba1c'],
  gurda: ['renal', 'rft', 'kidney'],
  kidney: ['renal', 'rft', 'kidney'],
  cholesterol: ['lipid'],
};

const STOP_WORDS = new Set([
  'the', 'is', 'are', 'a', 'an', 'of', 'for', 'to', 'in', 'on', 'at', 'what', 'which',
  'how', 'much', 'price', 'cost', 'rate', 'fees', 'fee', 'test', 'tests', 'lab', 'list',
  'show', 'give', 'please', 'tell', 'me', 'about', 'can', 'i', 'get', 'do', 'you', 'have',
  'available', 'avaible', 'kya', 'kia', 'hai', 'hain', 'ka', 'ki', 'ke', 'ko', 'se', 'mein',
  'main', 'kitne', 'kitni', 'qeemat', 'keemat', 'batao', 'bataen', 'btayen', 'chahiye',
  'mujhe', 'mujy', 'mjhe', 'bary', 'bare', 'is', 'or', 'aur', 'konsy', 'kaunse',
]);

function detectClientLang(raw, forcedLang) {
  if (forcedLang && ['en', 'roman', 'ur'].includes(forcedLang)) return forcedLang;
  if (/[\u0600-\u06FF]/.test(raw)) return 'ur';
  const words = raw.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/);
  if (words.some((w) => ROMAN_MARKERS.includes(w))) return 'roman';
  return 'en';
}

function hasAny(text, keywords) {
  return keywords.some((kw) => text.includes(kw));
}

function renderFormattedText(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx} className="font-bold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          style={{
            fontFamily: 'inherit',
            fontWeight: 700,
            padding: '1px 5px',
            borderRadius: '6px',
            background: 'color-mix(in srgb, var(--theme-brand, #0A2463) 10%, transparent)',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function matchClientKnowledgeTopic(msg, lang, lab, services, rawMessage = msg) {
  const labName = lab?.name || 'Med One Lab';
  const labTagline = lab?.tagline || 'Healthcare & Digital Solutions Under One Roof';
  const labAddress = lab?.address || 'Lahore, Pakistan';
  const labPhone = lab?.phone || '0321 4790619';

  if (
    hasAny(msg, ['navigation', 'navigate', 'route', 'directions', 'google map', 'rasta', 'raasta', 'kaise aayein', 'kaise pahunchein', 'gps']) ||
    hasAny(rawMessage, ['راستہ', 'نقشہ', 'گوگل میپ', 'نیویگیشن'])
  ) {
    const encoded = encodeURIComponent(labAddress);
    return {
      reply: `📍 **${labName} Navigation Route:**\n• **Address:** ${labAddress}\n• **Phone:** ${labPhone}\n\nTap **Google Maps Route** below for turn-by-turn GPS directions:`,
      externalLinks: [
        { label: '📍 Google Maps Navigation Route', href: `https://www.google.com/maps/dir/?api=1&destination=${encoded}` },
      ],
      links: [{ label: 'View Branches', to: '/branches' }, { label: 'Contact Us', to: '/contact' }],
      suggestions: ['Book home sampling', 'Available doctors'],
    };
  }

  const isLabTestingEmergency = hasAny(msg, ['emergency lab', 'emergency test', 'emergency laboratory', 'urgent test']);
  if (
    !isLabTestingEmergency && (
      hasAny(msg, ['heart attack', 'severe chest pain', 'unconscious', 'behosh', 'heavy bleeding', 'stroke', 'emergency', 'saans nahi']) ||
      hasAny(rawMessage, ['بے ہوش', 'ہنگامی'])
    )
  ) {
    return {
      reply: `🚨 **Emergency Notice:** If someone is unconscious, having severe chest pain, or heavy bleeding, call **Rescue 1122** or go to the nearest **Hospital Emergency** immediately. Lab reception: **${labPhone}**.`,
      externalLinks: [{ label: '📞 Call 1122', href: 'tel:1122' }],
      links: [{ label: 'Find Nearest Branch', to: '/branches' }],
      suggestions: ['View Doctors'],
    };
  }

  if (
    hasAny(msg, ['new user', 'new here', 'first time', 'ma new', 'main new', 'i am new', 'naya user', 'nayi id', 'how to use', 'guide me', 'new patient', 'new doctor', 'new staff', 'new rider', 'new admin', 'new developer']) ||
    hasAny(rawMessage, ['نیا یوزر', 'رہنمائی'])
  ) {
    if (hasAny(msg, ['doctor', 'daktar', 'doc-'])) {
      return {
        reply: `**Doctor Guide (/portal):** Sign in at \`/portal\` with your Admin-issued **DOC-xxxx ID & PIN** to manage Appointments, Doctor Notes, Lab Reports, and daily Attendance.`,
        links: [{ label: 'Open Portal Login', to: '/portal' }],
        suggestions: ['New user: Patient', 'Available doctors'],
      };
    }
    if (hasAny(msg, ['field', 'rider', 'collector', 'fld-'])) {
      return {
        reply: `**Field Rider Guide (/portal):** Sign in at \`/portal\` with your **FLD-xxxx ID & PIN** to view Assigned Visits, mark Sample Collected / Completed, and log Attendance.`,
        links: [{ label: 'Open Portal Login', to: '/portal' }, { label: 'Employee Clock', to: '/employee/clock' }],
        suggestions: ['New user: Patient', 'New user: Lab Staff'],
      };
    }
    if (hasAny(msg, ['staff', 'reception', 'stf-', 'employee'])) {
      return {
        reply: `**Lab Staff Guide (/portal):** Sign in at \`/portal\` with your **STF-xxxx ID & PIN** to assign bookings, upload patient PDF reports, and log Attendance (or use \`/employee/clock\`).`,
        links: [{ label: 'Open Portal Login', to: '/portal' }, { label: 'Employee Clock', to: '/employee/clock' }],
        suggestions: ['New user: Doctor', 'New user: Field Rider'],
      };
    }
    if (hasAny(msg, ['digital', 'developer', 'it team', 'dig-', 'designer'])) {
      return {
        reply: `**Med One Solutions Guide:** IT Clients can request quotes via the Scope Builder at \`/digital-services\`. IT Team members sign in at \`/portal\` using their **DIG-xxxx ID & PIN**.`,
        links: [{ label: 'Digital Services', to: '/digital-services' }, { label: 'Open Portal', to: '/portal' }],
        suggestions: ['Konsi IT services hain?'],
      };
    }
    if (hasAny(msg, ['admin', 'owner'])) {
      return {
        reply: `**Admin Guide (/admin):** Sign in at \`/admin\` to manage tests, doctors, requests, Calendar, Reviews, Analytics, Chat Logs, live SSE notifications, and Portal User IDs.`,
        links: [{ label: 'Admin Console', to: '/admin' }],
        suggestions: ['New user: Patient', 'New user: Lab Staff'],
      };
    }
    if (hasAny(msg, ['patient', 'mareez', 'visitor', 'pat-'])) {
      return {
        reply: `**New Patient Guide:** Browse \`/tests\` -> add tests to Cart -> book on \`/home-health\` (or book a doctor slot on \`/doctors\`). You automatically get a **PAT-xxxx ID & PIN** to track samples and download PDF reports on \`/portal\`!`,
        links: [{ label: 'Browse Tests', to: '/tests' }, { label: 'Home Sampling', to: '/home-health' }, { label: 'Patient Portal', to: '/portal' }],
        suggestions: ['Available lab tests', 'Health checkup packages'],
      };
    }
    return {
      reply: `**Welcome to Med One!** Patients can browse tests and book Home Sampling without signup (auto **PAT-xxxx** ID generated). Doctors, Staff, Field Riders & IT Team sign in at \`/portal\` with Admin-issued IDs.\n\n**Which role are you?** Pick one below:`,
      links: [{ label: 'Browse Tests', to: '/tests' }, { label: 'Open Portal', to: '/portal' }],
      suggestions: ['New user: Patient', 'New user: Doctor', 'New user: Lab Staff', 'New user: Field Rider', 'New user: IT Team'],
    };
  }

  if (hasAny(msg, ['health profile', 'old age', 'pre marital', 'pre-marital', 'kids health', 'heart health', 'basic health', 'health package', 'checkup panel'])) {
    return {
      reply: `**Curated Health Panels (\`/lab-services\`):** Full Body Executive (Rs. 4,500), Diabetes Care (Rs. 2,600), Heart & Cholesterol (Rs. 3,200), Fever/Dengue/Typhoid (Rs. 2,800) — plus custom Old Age, Kids & Pre-Marital screenings! Call **${labPhone}**.`,
      links: [{ label: 'Health Packages', to: '/lab-services' }, { label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: ['Ghar se sample kaise book karun?', 'Available lab tests'],
    };
  }

  if (hasAny(msg, ['not satisfied', 'unsatisfied', 'not helpful', 'wrong answer']) || /^(yes|haan|han|ji|ok|okay|sure)[!.\s]*$/i.test(msg)) {
    return {
      reply: `Let's connect you directly with our live team (**${labPhone}**) via **WhatsApp** below, or jump straight to Home Sampling / IT Quote:`,
      whatsappPrompt: rawMessage,
      links: [{ label: 'Book Home Sampling', to: '/home-health' }, { label: 'Contact Support', to: '/contact' }],
      suggestions: ['I am a new user / Guide me'],
    };
  }

  if (hasAny(msg, ['med one kya', 'medone kya', 'med one kia', 'what is med one', 'what is medone', 'who are you', 'about med one', 'med one ke bare', 'med one k bary']) || hasAny(msg, ['میڈ ون کیا'])) {
    return {
      reply:
        lang === 'ur'
          ? `**MED-ONE LAB** پاکستان کی ایک نمایاں پیتھالوجی اور ڈائیگناسٹک لیبارٹری ہے جو درست، قابلِ اعتماد اور بروقت ٹیسٹ رپورٹس فراہم کرتی ہے۔\n\n• **شعبہ جات:** کیمیکل پیتھالوجی، ہیماٹولوجی، بائیو کیمسٹری، سیرولوجی، امیونولوجی، مائیکرو بائیولوجی، ہسٹوپیتھالوجی، سائٹولوجی، مالیکیولر ڈائیگناسٹکس (DNA Sequencing & PCR)، اینڈوکرائنولوجی، ٹیومر/کینسر مارکرز اور آٹو امیون ٹیسٹ۔\n• **سہولیات:** جدید خودکار مشینری، کوالٹی اشورینس، گھر سے سیمپلنگ اور آن لائن پورٹل رپورٹس۔\n\nپتہ: 24-Kamran Block, Wahdat Road, Allama Iqbal Town, Lahore\nفون: ${labPhone} | ای میل: medonelab23@gmail.com`
          : lang === 'roman'
            ? `**MED-ONE LAB** Pakistan ki top-rated Pathological & Diagnostic Laboratory hai jo accurate, reliable aur timely test results faraham karti hai.\n\n• **Departments:** Chemical Pathology, Hematology, Biochemistry, Serology, Immunology, Microbiology, Histopathology, Cytology, Molecular Diagnostics (DNA Sequencing & PCR), Endocrinology, Tumour/Viral Markers aur Autoimmune Diseases.\n• **Facilities:** Automated technology, Quality Assurance, Home Sampling, Specialist Doctors aur Online Portal Reports.\n\nAddress: 24-Kamran Block, Wahdat Road, Allama Iqbal Town, Lahore\nPhone: ${labPhone} | Email: medonelab23@gmail.com`
            : `**MED-ONE LAB** is a leading pathology & diagnostic laboratory in Pakistan dedicated to accurate, reliable, and timely results.\n\n• **Departments:** Chemical Pathology, Hematology, Biochemistry, Serology, Immunology, Microbiology, Histopathology, Cytology, Molecular Diagnostics (DNA Sequencing & PCR), Endocrinology, Tumour & Viral Markers, and Autoimmune Diseases.\n• **Facilities:** Automated systems, strict Quality Assurance, Home Sampling, Specialist Clinics, and Online Portal Reports.\n\nAddress: 24-Kamran Block, Wahdat Road, Allama Iqbal Town, Lahore\nCell: ${labPhone} | Email: medonelab23@gmail.com`,
      links: [
        { label: 'About Med One Lab', to: '/about' },
        { label: 'Lab Services', to: '/lab-services' },
        { label: 'Browse Tests', to: '/tests' },
      ],
      suggestions:
        lang === 'ur'
          ? ['کون سی میڈیکل سروسز ہیں؟', 'کوالٹی اور جدید مشینری', 'CBC ٹیسٹ کیا ہوتا ہے؟']
          : ['Konsi medical services hain?', 'Quality assurance & pathology', 'CBC kya hota hai?'],
    };
  }

  if (hasAny(msg, ['pathology', 'histopathology', 'cytology', 'biochemistry', 'serology', 'immunology', 'microbiology', 'molecular', 'dna sequencing', 'pcr', 'tumour', 'tumor', 'cancer marker', 'autoimmune', 'quality assurance', 'endocrinology', 'technology']) || hasAny(msg, ['پیتھالوجی', 'کوالٹی', 'کینسر'])) {
    return {
      reply:
        lang === 'ur'
          ? `**MED-ONE LAB** جدید خودکار سسٹمز اور سخت **Quality Assurance** پروٹوکولز کے تحت کام کرتی ہے۔\n\n• **خصوصی ٹیسٹنگ:** ہارمون اسیس (Endocrinology)، کینسر/ٹیومر مارکرز، وائرل مارکرز، آٹو امیون بیماریاں، PCR اور DNA Sequencing، ہسٹوپیتھالوجی، سائٹولوجی، ڈینگی و ملیریا اسکریننگ۔\n• **ٹیم:** تجربہ کار پیتھالوجسٹس اور میڈیکل ٹیکنالوجسٹس۔`
          : lang === 'roman'
            ? `**MED-ONE LAB** cutting-edge automated systems aur strict **Quality Assurance** (external quality programs) ke sath kaam karti hai.\n\n• **Specialized Testing:** Hormone Assays (Endocrinology), Cancer / Tumour Markers, Viral Markers, Autoimmune Diseases, Molecular Diagnostics (DNA Sequencing & PCR), Histopathology, Cytology, Microbiology aur Serology.\n• **Team:** Qualified Pathologists aur Medical Technologists.`
            : `**MED-ONE LAB** operates with automated systems, external **Quality Assurance** programs, and experienced Pathologists & Medical Technologists.\n\n• **Specialized Testing:** Chemical Pathology, Hematology, Biochemistry, Serology, Immunology, Microbiology, Histopathology, Cytology, Molecular Diagnostics (DNA Sequencing & PCR), Endocrinology, Tumour/Cancer Markers, Viral Markers, and Autoimmune Diseases.`,
      links: [
        { label: 'About Med One Lab', to: '/about' },
        { label: 'Browse Lab Tests', to: '/tests' },
      ],
      suggestions:
        lang === 'ur'
          ? ['گھر سے سیمپل کیسے بک کروں؟', 'دستیاب لیب ٹیسٹ']
          : ['Ghar se sample kaise book karun?', 'Available lab tests'],
    };
  }

  if (hasAny(msg, ['cbc', 'cbs', 'complete blood count']) || hasAny(msg, ['سی بی سی'])) {
    return {
      reply:
        lang === 'ur'
          ? `**CBC (Complete Blood Count)** خون کا بنیادی ٹیسٹ ہے جس سے:\n• **ہیموگلوبن** (خون کی کمی / انیمیا)\n• **وائٹ بلڈ سیلز (WBC)** (انفیکشن یا قوتِ مدافعت)\n• **پلیٹلیٹس** (ڈینگی یا خون جمنے کی صلاحیت)\n• **ریڈ بلڈ سیلز (RBC)**\nچیک کیے جاتے ہیں۔\n\nریٹ اور ہوم سیمپلنگ کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `**CBC (Complete Blood Count)** ek basic aur sab se aham khoon (blood) ka test hai. Is se:\n• **Hemoglobin** (khoon ki kami / anemia)\n• **White Blood Cells / WBC** (infection ya immunity)\n• **Platelets** (dengue ya clotting)\n• **Red Blood Cells (RBC)**\ncheck kiye jate hain.\n\nRate aur home sampling ke liye call karein: ${labPhone}`
            : `**CBC (Complete Blood Count)** evaluates overall health and detects anemia, infection, and platelet disorders by measuring RBC, Hemoglobin, WBC, and Platelets.\n\nBook at our lab or via Home Sampling (${labPhone}).`,
      links: [
        { label: 'Browse Lab Tests', to: '/tests' },
        { label: 'Book Home Sampling', to: '/home-health' },
      ],
      suggestions:
        lang === 'ur'
          ? ['دستیاب لیب ٹیسٹ', 'خالی پیٹ کن ٹیسٹوں میں رہنا ہوتا ہے؟']
          : ['Available lab tests', 'Fasting kin tests mein chahiye?'],
    };
  }

  if (hasAny(msg, ['lft kya', 'lft kia', 'liver function', 'jigar ka test', 'what is lft']) || hasAny(msg, ['جگر', 'ایل ایف ٹی'])) {
    return {
      reply:
        lang === 'ur'
          ? `**LFT (Liver Function Test)** جگر کی صحت چیک کرنے کے لیے کیا جاتا ہے۔ اس میں بلیروبن، ALT (SGPT)، AST (SGOT) اور الکلائن فاسفیٹیس چیک کیے جاتے ہیں۔\n\nہماری لیب میں LFT دستیاب ہے (رپورٹ: 12 گھنٹے)۔`
          : lang === 'roman'
            ? `**LFT (Liver Function Test)** jigar (liver) ki sehat check karne ke liye hota hai. Is mein Bilirubin, ALT (SGPT), AST (SGOT) aur Alkaline Phosphatase check kiye jate hain.\n\nHamari lab mein LFT available hai (Report: 12 Hours).`
            : `**LFT (Liver Function Test)** checks liver health by measuring Bilirubin, ALT, AST, and Alkaline Phosphatase.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }, { label: 'Book Home Sampling', to: '/home-health' }],
      suggestions:
        lang === 'ur'
          ? ['گردوں کا ٹیسٹ (RFT) کیا ہوتا ہے؟', 'CBC ٹیسٹ کیا ہوتا ہے؟']
          : ['RFT / Kidney test kya hota hai?', 'CBC kya hota hai?'],
    };
  }

  if (hasAny(msg, ['rft', 'kft', 'renal', 'kidney test', 'gurda']) || hasAny(msg, ['گردے', 'گردوں', 'آر ایف ٹی'])) {
    return {
      reply:
        lang === 'ur'
          ? `**RFT / KFT (Renal / Kidney Function Test)** گردوں کی کارکردگی چیک کرنے کے لیے ہوتا ہے (بلڈ یوریا، سیرم کریٹینائن، الیکٹرولائٹس)۔ کال: ${labPhone}`
          : lang === 'roman'
            ? `**RFT / KFT (Renal / Kidney Function Test)** gurdoun (kidneys) ki kar-kardagi check karne ke liye hota hai (Blood Urea, Serum Creatinine, Electrolytes). Call: ${labPhone}`
            : `**RFT / KFT (Renal Function Test)** measures Urea, Creatinine, and Electrolytes to evaluate kidney function. Call ${labPhone}.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }],
      suggestions:
        lang === 'ur'
          ? ['لپڈ پروفائل کیا ہوتا ہے؟', 'شوگر / HbA1c ٹیسٹ']
          : ['Lipid profile kya hota hai?', 'Sugar / HbA1c test'],
    };
  }

  if (hasAny(msg, ['lipid', 'cholesterol', 'triglyceride']) || hasAny(msg, ['کولیسٹرول', 'لپڈ'])) {
    return {
      reply:
        lang === 'ur'
          ? `**Lipid Profile** دل اور خون کی نالیوں کی صحت کے لیے ہوتا ہے (ٹوٹل کولیسٹرول، HDL، LDL، ٹرائی گلیسرائیڈز)۔\n\n**نوٹ:** اس کے لیے **10 سے 12 گھنٹے خالی پیٹ** رہنا ضروری ہوتا ہے۔`
          : lang === 'roman'
            ? `**Lipid Profile** dil aur blood vessels ki sehat ke liye hota hai (Total Cholesterol, HDL, LDL, Triglycerides).\n\n**Note:** Is ke liye **10–12 ghante khali pet (fasting)** rehna zaroori hota hai.`
            : `**Lipid Profile** measures Total Cholesterol, HDL, LDL, and Triglycerides.\n\n**Preparation:** Requires **10–12 hours of fasting**.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }],
      suggestions:
        lang === 'ur'
          ? ['خالی پیٹ کن ٹیسٹوں میں رہنا ہوتا ہے؟', 'گھر سے سیمپل کیسے بک کروں؟']
          : ['Fasting kin tests mein chahiye?', 'Ghar se sample kaise book karun?'],
    };
  }

  if (hasAny(msg, ['hba1c', 'sugar test', 'blood sugar', 'diabetes', 'glucose']) || hasAny(msg, ['شوگر', 'ذیابیطس'])) {
    return {
      reply:
        lang === 'ur'
          ? `**بلڈ شوگر اور HbA1c:**\n• **فاسٹنگ شوگر:** 8 سے 10 گھنٹے خالی پیٹ۔\n• **رینڈم شوگر:** کسی بھی وقت۔\n• **HbA1c:** پچھلے 3 مہینے کی اوسط شوگر (خالی پیٹ ضروری نہیں)۔`
          : lang === 'roman'
            ? `**Blood Sugar & HbA1c:**\n• **Fasting Sugar:** 8–10 ghante khali pet.\n• **Random Sugar:** Kisi bhi waqt.\n• **HbA1c:** Pichle 3 mahine ki average sugar (fasting zaroori nahi).`
            : `**Blood Sugar & HbA1c:** Fasting Glucose (8–10h fasting), Random Glucose (anytime), and HbA1c (3-month average, no fasting needed).`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }],
      suggestions: lang === 'ur' ? ['دستیاب لیب ٹیسٹ', 'گھر سے سیمپل بکنگ'] : ['Available lab tests', 'Ghar se sample kaise book karun?'],
    };
  }

  if (hasAny(msg, ['thyroid', 'tsh', 't3', 't4']) || hasAny(msg, ['تھائیرائیڈ'])) {
    return {
      reply:
        lang === 'ur'
          ? `**Thyroid Profile (TSH, T3, T4)** گلے کے تھائیرائیڈ گلینڈ کے ہارمونز چیک کرنے کے لیے ہوتا ہے۔ ریٹ کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `**Thyroid Profile (TSH, T3, T4)** gale ke thyroid gland ke hormones check karne ke liye hota hai. Rate ke liye call karein: ${labPhone}`
            : `**Thyroid Profile (TSH, T3, T4)** checks thyroid hormone levels. Call ${labPhone} for rate and home sampling.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }],
      suggestions: lang === 'ur' ? ['دستیاب ڈاکٹرز', 'گھر سے سیمپل بکنگ'] : ['Available doctors', 'Ghar se sample kaise book karun?'],
    };
  }

  if (hasAny(msg, ['dengue', 'malaria', 'typhoid', 'widal', 'hepatitis']) || hasAny(msg, ['ڈینگی', 'ملیریا', 'ٹائیفائیڈ', 'ہیپاٹائٹس'])) {
    return {
      reply:
        lang === 'ur'
          ? `ہماری لیب میں **ڈینگی (NS1 / IgG / IgM)، ملیریا، ٹائیفائیڈ، اور ہیپاٹائٹس B و C** کے ٹیسٹ مکمل درستگی کے ساتھ کیے جاتے ہیں۔ کال: ${labPhone}`
          : lang === 'roman'
            ? `Hamari lab mein **Dengue (NS1 / IgG / IgM), Malaria, Typhoid, aur Hepatitis B & C** ke tests mukammal accuracy ke sath kiye jate hain. Call: ${labPhone}`
            : `We perform **Dengue (NS1/IgG/IgM), Malaria, Typhoid, and Hepatitis B & C** tests with home collection available. Call ${labPhone}.`,
      links: [{ label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: lang === 'ur' ? ['CBC ٹیسٹ کیا ہوتا ہے؟', 'رپورٹ کیسے ملے گی؟'] : ['CBC kya hota hai?', 'Report kaise milegi?'],
    };
  }

  if (hasAny(msg, ['fasting', 'khali pet', 'khali pait', 'preparation', 'tayari', 'subah']) || hasAny(msg, ['خالی پیٹ', 'تیاری'])) {
    return {
      reply:
        lang === 'ur'
          ? `**ٹیسٹ کی تیاری (خالی پیٹ / Fasting):**\n• **فاسٹنگ بلڈ شوگر:** 8 سے 10 گھنٹے خالی پیٹ (سادہ پانی پی سکتے ہیں)۔\n• **لپڈ پروفائل:** 10 سے 12 گھنٹے خالی پیٹ۔\n• **CBC، LFT، RFT، HbA1c، تھائیرائیڈ:** خالی پیٹ ضروری نہیں۔`
          : lang === 'roman'
            ? `**Test Preparation (Khali Pet / Fasting):**\n• **Fasting Blood Sugar:** 8–10 ghante khali pet (sada pani pee sakte hain).\n• **Lipid Profile:** 10–12 ghante khali pet.\n• **CBC, LFT, RFT, HbA1c, Thyroid:** Fasting zaroori nahi.`
            : `**Test Preparation:** Fasting Sugar (8–10h fasting), Lipid Profile (10–12h fasting). CBC, LFT, RFT, HbA1c, and Thyroid usually need no fasting.`,
      links: [{ label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: lang === 'ur' ? ['دستیاب لیب ٹیسٹ', 'گھر سے سیمپل بکنگ'] : ['Available lab tests', 'Ghar se sample kaise book karun?'],
    };
  }

  if (hasAny(msg, ['web development', 'web devleopment', 'website kya', 'website banwani', 'ecommerce', 'e-commerce']) || hasAny(msg, ['ویب ڈویلپمنٹ', 'ویب سائٹ'])) {
    return {
      reply:
        lang === 'ur'
          ? `**ویب ڈویلپمنٹ** کا مطلب بزنس ویب سائٹس، ای کامرس اسٹورز، بکنگ پورٹلز اور کسٹم ڈیش بورڈز بنانا ہے (Frontend + Backend + Database)۔\n\nمیڈ ون کا آئی ٹی ونگ **Spirit Digital Solutions** تیز، جدید اور موبائل فرینڈلی ویب سائٹس اور پورٹلز بناتا ہے۔`
          : lang === 'roman'
            ? `**Web Development** ka matlab business websites, e-commerce stores, booking portals, aur custom dashboards banana hai (Frontend + Backend + Database).\n\nMed One ki IT wing **Spirit Digital Solutions** modern, fast aur mobile-friendly websites aur portals banati hai.`
            : `**Web Development** covers building websites, e-commerce stores, booking portals, and custom web apps.\n\n**Spirit Digital Solutions** (Med One's IT wing) builds responsive websites and portals.`,
      links: [{ label: 'Explore Digital Services', to: '/digital-services' }],
      suggestions:
        lang === 'ur'
          ? ['کون سی آئی ٹی سروسز ہیں؟', 'SEO کیا ہوتا ہے؟', 'میڈ ون کیا ہے؟']
          : ['Konsi IT services hain?', 'SEO kya hota hai?', 'Med One kya hai?'],
    };
  }

  if (hasAny(msg, ['seo kya', 'seo kia', 'what is seo', 'digital marketing']) || hasAny(msg, ['ایس ای او'])) {
    return {
      reply:
        lang === 'ur'
          ? `**SEO (Search Engine Optimization)** آپ کی ویب سائٹ کو گوگل سرچ میں اوپر لاتا ہے تاکہ زیادہ صارفین آپ کے کاروبار کو تلاش کر سکیں۔ Spirit Digital Solutions آن پیج، ٹیکنیکل اور لوکل SEO فراہم کرتا ہے۔`
          : lang === 'roman'
            ? `**SEO (Search Engine Optimization)** aap ki website ko Google search mein top par lata hai taake zyada customers aap ko dhoondh sakein. Spirit Digital Solutions On-Page, Technical, Local SEO aur Digital Marketing deta hai.`
            : `**SEO (Search Engine Optimization)** boosts your Google ranking so more customers find your business organically. Spirit Digital Solutions offers On-Page, Technical, and Local SEO.`,
      links: [{ label: 'Explore Digital Services', to: '/digital-services' }],
      suggestions:
        lang === 'ur'
          ? ['کون سی آئی ٹی سروسز ہیں؟', 'ویب ڈویلپمنٹ کیا ہوتا ہے؟']
          : ['Konsi IT services hain?', 'Web development kya hota hai?'],
    };
  }

  if (hasAny(msg, ['med one solutions', 'medone solutions', 'it service', 'it serviese', 'digital service', 'konsi it', 'kaunsi it', 'software service', 'software house', 'spirit digital', 'process', 'how to start a project', 'project start']) || hasAny(msg, ['آئی ٹی سروسز', 'ڈیجیٹل سروسز', 'سافٹ ویئر ہاؤس'])) {
    return {
      reply:
        lang === 'ur'
          ? `**Med One Solutions** ایک فل سروس سافٹ ویئر ہاؤس ہے جو دنیا بھر کے کاروباروں کے لیے کام کرتا ہے۔\n\n• **تصدیق شدہ سروسز:** Web Development، Graphic Designing اور App Development\n• **طریقہ کار (Process):** Discover → Plan → Design → Develop → Test → Launch & Support\n• **رابطہ:** WhatsApp **+92 321 4790619** | Email: **tahiryaqoob073@gmail.com**\n\nکیا آپ اپنے پراجیکٹ کے لیے ہماری ٹیم سے رابطہ کرنا چاہیں گے؟`
          : lang === 'roman'
            ? `**Med One Solutions** ek full-service software house hai jo duniya bhar ke businesses ke liye websites, apps aur brand design banata hai.\n\n• **Confirmed Services:** Web Development, Graphic Designing, aur App Development\n• **Process:** Discover → Plan → Design → Develop → Test → Launch & Support\n• **Contact:** WhatsApp **+92 321 4790619** | Email: **tahiryaqoob073@gmail.com**\n\nKya aap apne project ke liye hamari team se baat karna chahenge?`
            : `**Med One Solutions** is a full-service software house building websites, apps, brand design and digital growth for businesses around the world.\n\n• **Confirmed Services:** Web Development, Graphic Designing, and App Development\n• **Process:** Discover → Plan → Design → Develop → Test → Launch & Support\n• **Contact:** WhatsApp **+92 321 4790619** | Email: **tahiryaqoob073@gmail.com** | medone234.vercel.app\n\nWould you like me to connect you with our team?`,
      links: [{ label: 'Explore Digital Services', to: '/digital-services' }],
      suggestions:
        lang === 'ur'
          ? ['ویب ڈویلپمنٹ کیا ہوتا ہے؟', 'گرافک ڈیزائننگ اور ایپ ڈویلپمنٹ', 'کون سی میڈیکل سروسز ہیں؟']
          : ['Web development kya hota hai?', 'Graphic design & App development', 'Website vs App?'],
    };
  }

  if (hasAny(msg, ['graphic design', 'branding', 'app development', 'website vs app', 'api', 'database', 'cloud', 'cybersecurity', 'programming language', 'tech stack', 'software project']) || hasAny(msg, ['گرافک ڈیزائن', 'ایپ ڈویلپمنٹ', 'ڈیٹا بیس', 'کلاؤڈ'])) {
    return {
      reply:
        lang === 'ur'
          ? `**آئی ٹی رہنمائی:**\n• **Web vs App:** اگر آپ ہر ڈیوائس پر براؤزر کے ذریعے رسائی چاہتے ہیں تو Website بہتر ہے؛ فون فیچرز یا آف لائن استعمال کے لیے Mobile App (Android/iOS) موزوں ہے۔\n• **Graphic Design:** لوگو، رنگ اور برانڈ شناخت بناتا ہے۔\n• **APIs & Databases:** ڈیٹا محفوظ کرنے (Database) اور سسٹمز کو آپس میں جوڑنے (API) کے لیے استعمال ہوتے ہیں۔\n\nاگر آپ کوئی پراجیکٹ بنوانا چاہتے ہیں تو ہماری ٹیم آپ کی ضروریات سمجھ کر درست کوٹیشن دے گی (WhatsApp: **+92 321 4790619** | **tahiryaqoob073@gmail.com**).`
          : lang === 'roman'
            ? `**IT Guidance:**\n• **Website vs App:** Browser par har device ke liye Website best hai; mobile features aur notifications ke liye Mobile App (Android/iOS).\n• **Graphic Designing:** Logo, colors aur brand identity banata hai.\n• **Databases & APIs:** Database data store karta hai aur API alag apps/services ko connect karti hai.\n\nExact quote aap ki requirements samajhne ke baad hamari team deti hai — WhatsApp **+92 321 4790619** ya **tahiryaqoob073@gmail.com** par rabta karein.`
            : `Here's a quick overview:\n• **Website vs App:** Websites work in any browser across devices; Mobile Apps (Android/iOS) suit frequent mobile use and device features.\n• **Graphic Designing:** Shapes your logo, visuals, and brand identity.\n• **Databases, APIs & Cloud:** Databases store structured data, APIs connect systems, and Cloud hosting keeps apps scalable and online.\n\nOur team provides an accurate quote after understanding your requirements (WhatsApp **+92 321 4790619** | **tahiryaqoob073@gmail.com**). Would you like me to connect you?`,
      links: [{ label: 'Request IT Quote', to: '/digital-services' }],
      suggestions:
        lang === 'ur'
          ? ['Med One Solutions کا طریقہ کار', 'ویب ڈویلپمنٹ کیا ہوتا ہے؟']
          : ['Med One Solutions process', 'Web development kya hota hai?'],
    };
  }

  if (hasAny(msg, ['hack', 'hacking', 'malware', 'phishing', 'crack password', 'steal password', 'piracy', 'ddos'])) {
    return {
      reply:
        lang === 'ur'
          ? `معذرت، میں ہیکنگ، میلویئر، فیشنگ یا کسی بھی غیر قانونی سرگرمی میں مدد نہیں کر سکتی۔ میں ویب سائٹ سیکیورٹی کے بنیادی اصولوں یا Med One Solutions کی سروسز کے بارے میں بتا سکتی ہوں۔`
          : lang === 'roman'
            ? `Maazrat, main hacking, malware, phishing ya kisi bhi ghair-qanooni kaam mein madad nahi kar sakti. Agar aap website security basics ya Med One Solutions ki services ke bare mein poochna chahein to zaroor poochein.`
            : `I can't help with hacking, malware, phishing, piracy, or unauthorized access. I can share general cybersecurity best practices or tell you about Med One Solutions' services instead.`,
      links: [],
      suggestions: ['Med One Solutions', 'Web development kya hota hai?'],
    };
  }

  if (hasAny(msg, ['medical service', 'konsi medical', 'kaunsi medical', 'lab service', 'medical ki']) || hasAny(msg, ['میڈیکل سروسز'])) {
    const svcLines = (services || []).slice(0, 6).map((s) => `• ${s.name}${s.description ? ` — ${s.description}` : ''}`).join('\n');
    return {
      reply:
        lang === 'ur'
          ? `**${labName}** یہ میڈیکل اور ڈائیگناسٹک سروسز فراہم کرتا ہے:\n${svcLines || '• مکمل بلڈ اور ڈائیگناسٹک ٹیسٹ\n• الٹراساؤنڈ\n• آپریشن کی سہولیات\n• گھر سے سیمپل کلیکشن\n• ہوم انجیکشن سروس\n• ہوم ڈلیوری'}\n• ماہر ڈاکٹرز کلینکس\n\nفون: ${labPhone}`
          : lang === 'roman'
            ? `**${labName}** yeh Medical & Diagnostic services provide karta hai:\n${svcLines || '• Complete Blood & Diagnostic Tests\n• Ultrasound\n• Operation Facilities\n• Home Sample Collection\n• Home Injection Service\n• Home Delivery (Reports & Medicines)'}\n• Specialist Doctor Clinics\n\nCall: ${labPhone}`
            : `**${labName}** provides these Medical & Diagnostic services:\n${svcLines || '• Complete Blood & Diagnostic Tests\n• Ultrasound\n• Operation Facilities\n• Home Sample Collection\n• Home Injection Service\n• Home Delivery'}\n• Specialist Doctor Clinics\n\nCall: ${labPhone}`,
      links: [
        { label: 'View Lab Services', to: '/lab-services' },
        { label: 'Browse Tests', to: '/tests' },
        { label: 'Home Sampling', to: '/home-health' },
      ],
      suggestions:
        lang === 'ur'
          ? ['دستیاب لیب ٹیسٹ', 'دستیاب ڈاکٹرز', 'گھر سے سیمپل کیسے بک کروں؟']
          : ['Available lab tests', 'Available doctors', 'Ghar se sample kaise book karun?'],
    };
  }

  if (hasAny(msg, ['pregnancy', 'pregnant', 'hamal', 'hcg', 'beta hcg', 'ultrasound']) || hasAny(msg, ['حمل', 'الٹراساؤنڈ'])) {
    return {
      reply:
        lang === 'ur'
          ? `**الٹراساؤنڈ اور پریگننسی ٹیسٹ (Beta-hCG / Urine):** ہماری لیب میں ماہر ریڈیالوجسٹ کے ذریعے الٹراساؤنڈ اور بلڈ/یورین پریگننسی ٹیسٹ کی سہولت دستیاب ہے۔ ریٹ اور وقت کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `**Ultrasound & Pregnancy Tests (Beta-hCG / Urine):** Hamari lab mein specialist ke sath Ultrasound aur Pregnancy tests ki sahulat maujood hai. Rate aur timing ke liye call karein: ${labPhone}`
            : `**Ultrasound & Pregnancy Testing (Beta-hCG / Urine):** Available at ${labName} with specialist supervision. Call ${labPhone} for rates and timings.`,
      links: [{ label: 'Lab Services', to: '/lab-services' }, { label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: lang === 'ur' ? ['دستیاب ڈاکٹرز', 'لیب کہاں ہے؟'] : ['Available doctors', 'Lab timings & location'],
    };
  }

  if (hasAny(msg, ['vitamin', 'vit d', 'calcium', 'iron', 'ferritin', 'b12', 'hb', 'anemia', 'kamzori', 'thakan', 'hair fall', 'baal']) || hasAny(msg, ['وٹامن', 'کمزوری', 'تھکان'])) {
    return {
      reply:
        lang === 'ur'
          ? `کمزوری، تھکان یا بال گرنے کے لیے عام طور پر **CBC، Vitamin D، Vitamin B12، Serum Iron/Ferritin اور Thyroid (TSH)** ٹیسٹ کروائے جاتے ہیں۔ بکنگ یا ریٹ کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `Kamzori, thakan ya hair fall ke liye aam tor par **CBC, Vitamin D, Vitamin B12, Iron/Ferritin aur Thyroid (TSH)** tests karwaye jate hain. Rate aur home sampling ke liye call karein: ${labPhone}`
            : `For fatigue, weakness, or hair fall, common tests include **CBC, Vitamin D, Vitamin B12, Iron/Ferritin, and Thyroid (TSH)**. Call ${labPhone} for rates or home sampling.`,
      links: [{ label: 'Browse Tests', to: '/tests' }, { label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: lang === 'ur' ? ['CBC ٹیسٹ کیا ہوتا ہے؟', 'گھر سے سیمپل بکنگ'] : ['CBC kya hota hai?', 'Ghar se sample kaise book karun?'],
    };
  }

  if (hasAny(msg, ['bukhar', 'fever', 'cough', 'khansi', 'infection', 'pain', 'dard', 'piliya', 'jaundice', 'chest', 'dil']) || hasAny(msg, ['بخار', 'درد', 'یرقان'])) {
    return {
      reply:
        lang === 'ur'
          ? `بخار یا انفیکشن کی صورت میں **CBC، Typhoid، Malaria، Dengue** اور یرقان کے لیے **LFT** ٹیسٹ مفید ہوتے ہیں، جبکہ ہمارے **میڈیکل اسپیشلسٹ ڈاکٹر** سے معائنہ بھی کروایا جا سکتا ہے۔ کال: ${labPhone}`
          : lang === 'roman'
            ? `Bukhar ya infection mein **CBC, Typhoid, Malaria, Dengue** aur piliya (jaundice) ke liye **LFT** tests karwaye jate hain. Aap hamare **Medical Specialist Doctor** se bhi mashwara kar sakte hain. Call: ${labPhone}`
            : `For fever or infection, doctors commonly advise **CBC, Typhoid, Malaria, Dengue**, or **LFT** (for jaundice). You can also consult our **Medical Specialist** at ${labName} (${labPhone}).`,
      links: [{ label: 'View Doctors', to: '/doctors' }, { label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: lang === 'ur' ? ['دستیاب ڈاکٹرز', 'گھر سے سیمپل بکنگ'] : ['Available doctors', 'Home sample collection'],
    };
  }

  if (hasAny(msg, ['discount', 'offer', 'package', 'cheap', 'sasta', 'payment', 'jazzcash', 'easypaisa', 'cash', 'card']) || hasAny(msg, ['رعایت', 'پیکج', 'ادائیگی'])) {
    return {
      reply:
        lang === 'ur'
          ? `ٹیسٹ پیکجز، خصوصی رعایت (Discount) یا ادائیگی کے طریقوں کے بارے میں جاننے کے لیے براہِ راست ہماری ٹیم سے **${labPhone}** پر رابطہ کریں۔`
          : lang === 'roman'
            ? `Test packages, special discounts ya payment options (Cash / Online) ke bare mein maloomat ke liye hamari team se **${labPhone}** par rabta karein.`
            : `For test packages, discounts, or payment options, please contact our team directly at **${labPhone}**.`,
      links: [{ label: 'Contact Us', to: '/contact' }],
      suggestions: lang === 'ur' ? ['دستیاب لیب ٹیسٹ', 'گھر سے سیمپل بکنگ'] : ['Available lab tests', 'Home sample collection'],
    };
  }

  if (hasAny(msg, ['domain', 'hosting', 'mobile app', 'android', 'ios', 'ui', 'ux', 'design', 'quote', 'website price', 'website kitne', 'ssl', 'logo', 'branding', 'social media', 'facebook ads', 'google ads'])) {
    return {
      reply:
        lang === 'ur'
          ? `**Spirit Digital Solutions** ویب سائٹ ڈویلپمنٹ، موبائل ایپس (Android/iOS)، UI/UX ڈیزائن، لوگو/برانڈنگ، ڈومین/ہوسٹنگ، SSL اور سوشل میڈیا مارکیٹنگ کی خدمات آپ کے پراجیکٹ کی ضروریات کے مطابق فراہم کرتا ہے۔ مفت کوٹیشن کے لیے Digital Services پیج پر فارم پُر کریں۔`
          : lang === 'roman'
            ? `**Spirit Digital Solutions** website, mobile app (Android/iOS), UI/UX design, branding/logo, domain/hosting, SSL aur Social Media Marketing ki price aap ke project ki requirements ke mutabiq deta hai. Free quote ke liye Digital Services page par request bhejein.`
            : `**Spirit Digital Solutions** provides custom quotes for websites, mobile apps (Android/iOS), UI/UX design, branding, domain/hosting, SSL, and social media marketing. Submit a free quote request on our Digital Services page.`,
      links: [{ label: 'Request IT Quote', to: '/digital-services' }],
      suggestions: lang === 'ur' ? ['کون سی آئی ٹی سروسز ہیں؟', 'میڈ ون کیا ہے؟'] : ['Konsi IT services hain?', 'Med One kya hai?'],
    };
  }

  if (hasAny(msg, ['urine', 'peshab', 'uti', 'jalan', 'kidney stone', 'pathri']) || hasAny(msg, ['پیشاب', 'جلن', 'پتھری'])) {
    return {
      reply:
        lang === 'ur'
          ? `**Urine R/E (پیشاب کا مکمل ٹیسٹ)** اور **Urine Culture** پیشاب کی نالی کے انفیکشن (UTI)، جلن، شوگر یا گردے کی پتھری کی جانچ کے لیے کیے جاتے ہیں۔ صبح کا پہلا صاف سیمپل بہترین ہوتا ہے۔ کال: ${labPhone}`
          : lang === 'roman'
            ? `**Urine R/E (Complete Urine Exam)** aur **Urine Culture** peshab ki nali ke infection (UTI), jalan, sugar ya pathri (kidney stone) ki tashkhees ke liye kiye jate hain. Clean mid-stream sample diya jata hai. Call: ${labPhone}`
            : `**Urine R/E** and **Urine Culture** detect urinary tract infections (UTI), burning sensation, kidney issues, and sugar/protein in urine. Call ${labPhone} for rates or home sampling.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }, { label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: lang === 'ur' ? ['گردوں کا ٹیسٹ (RFT) کیا ہوتا ہے؟', 'گھر سے سیمپل کیسے بک کروں؟'] : ['RFT / Kidney test kya hota hai?', 'Ghar se sample kaise book karun?'],
    };
  }

  if (hasAny(msg, ['h pylori', 'h. pylori', 'pylori', 'stool', 'stomach', 'maida', 'maiday', 'acidity', 'ulcer', 'gas', 'pait']) || hasAny(msg, ['معدہ', 'تیزابیت', 'پیٹ'])) {
    return {
      reply:
        lang === 'ur'
          ? `معدے کی تیزابیت، درد یا السر کے لیے **H. Pylori** (خون یا پاخانے کا ٹیسٹ) اور **Stool R/E** کیے جاتے ہیں۔ ہماری لیب میں یہ ٹیسٹ دستیاب ہیں۔ کال: ${labPhone}`
          : lang === 'roman'
            ? `Maiday (stomach) ki tezabiyat, dard, gas ya ulcer ke liye **H. Pylori** (Blood / Stool) aur **Stool R/E** tests kiye jate hain. Hamari lab mein yeh tests available hain. Call: ${labPhone}`
            : `For stomach acidity, pain, or ulcer symptoms, **H. Pylori** (Blood/Stool) and **Stool R/E** tests are available at ${labName}. Call ${labPhone}.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }, { label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: lang === 'ur' ? ['LFT ٹیسٹ کیا ہوتا ہے؟', 'دستیاب ڈاکٹرز'] : ['LFT kya hota hai?', 'Available doctors'],
    };
  }

  if (hasAny(msg, ['esr', 'crp', 'ra factor', 'arthritis', 'joint', 'jodon', 'ghutno', 'uric acid', 'gout']) || hasAny(msg, ['جوڑوں', 'یورک ایسڈ', 'گھٹنوں'])) {
    return {
      reply:
        lang === 'ur'
          ? `جوڑوں کے درد، سوجن یا جسم میں انفلیمیشن چیک کرنے کے لیے **ESR، CRP، RA Factor اور Uric Acid** ٹیسٹ کیے جاتے ہیں۔ ریٹ اور ہوم سیمپلنگ کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `Jodon (joints) ke dard, sojan ya inflammation ke liye **ESR, CRP, RA Factor aur Uric Acid** tests kiye jate hain. Rate aur home sampling ke liye call karein: ${labPhone}`
            : `For joint pain, swelling, or inflammation, **ESR, CRP, RA Factor, and Uric Acid** tests are available at ${labName}. Call ${labPhone}.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }, { label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: lang === 'ur' ? ['کمزوری اور وٹامن ٹیسٹ', 'گھر سے سیمپل کیسے بک کروں؟'] : ['Vitamin D / weakness tests', 'Ghar se sample kaise book karun?'],
    };
  }

  if (hasAny(msg, ['blood group', 'blood type', 'rh factor', 'cross match']) || hasAny(msg, ['بلڈ گروپ'])) {
    return {
      reply:
        lang === 'ur'
          ? `**Blood Group & Rh Factor** ٹیسٹ صرف چند منٹوں میں آپ کا بلڈ گروپ (A, B, AB, O اور Positive/Negative) بتاتا ہے۔ کارڈ/رپورٹ اسی دن مل جاتی ہے۔ کال: ${labPhone}`
          : lang === 'roman'
            ? `**Blood Group & Rh Factor** test se aap ka exact blood group (A, B, AB, O aur +/-) pata chalta hai. Report same day mil jati hai. Call: ${labPhone}`
            : `**Blood Group & Rh Factor** testing determines your exact blood type quickly with same-day reporting. Call ${labPhone}.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }],
      suggestions: lang === 'ur' ? ['CBC ٹیسٹ کیا ہوتا ہے؟', 'دستیاب لیب ٹیسٹ'] : ['CBC kya hota hai?', 'Available lab tests'],
    };
  }

  if (hasAny(msg, ['pcos', 'hormone', 'testosterone', 'fsh', 'lh', 'prolactin', 'semen', 'fertility', 'period', 'mahwari']) || hasAny(msg, ['ہارمون', 'بانجھ پن'])) {
    return {
      reply:
        lang === 'ur'
          ? `ہارمونز، PCOS یا فرٹیلٹی کے لیے **FSH، LH، Prolactin، Testosterone، Thyroid (TSH) اور Semen Analysis** ٹیسٹ مکمل رازداری کے ساتھ کیے جاتے ہیں۔ مزید معلومات کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `Hormones, PCOS ya fertility ke liye **FSH, LH, Prolactin, Testosterone, TSH aur Semen Analysis** tests mukammal privacy ke sath kiye jate hain. Mashware ke liye call karein: ${labPhone}`
            : `We offer confidential **Hormone Profiles (FSH, LH, Prolactin, Testosterone, TSH)** and **Semen Analysis** for PCOS and fertility assessment. Call ${labPhone}.`,
      links: [{ label: 'View Doctors', to: '/doctors' }, { label: 'Browse Lab Tests', to: '/tests' }],
      suggestions: lang === 'ur' ? ['تھائیرائیڈ ٹیسٹ', 'دستیاب ڈاکٹرز'] : ['Thyroid test kya hota hai?', 'Available doctors'],
    };
  }

  if (hasAny(msg, ['ecg', 'echo', 'xray', 'x-ray', 'visa', 'gamca', 'pre-employment', 'fitness', 'medical certificate']) || hasAny(msg, ['ای سی جی', 'ایکس رے', 'ویزا'])) {
    return {
      reply:
        lang === 'ur'
          ? `**Pre-Employment، ویزا/میڈیکل فٹنس ٹیسٹ، دل اور سینے کے چیک اپ (ECG / X-Ray / Blood Screening)** کے لیے ہماری لیب اور کلینک کی خدمات دستیاب ہیں۔ وقت اور ریٹ کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `**Pre-Employment, Visa / Medical Fitness tests, aur Heart/Chest checkup (Lipid Profile, ECG, X-Ray, Screening)** ke liye hamari team se **${labPhone}** par rabta karein.`
            : `For **Pre-Employment / Medical Fitness screening** or heart & chest diagnostics, contact ${labName} at **${labPhone}** for package details and timings.`,
      links: [{ label: 'Lab Services', to: '/lab-services' }, { label: 'Contact Us', to: '/contact' }],
      suggestions: lang === 'ur' ? ['دستیاب لیب ٹیسٹ', 'دستیاب ڈاکٹرز'] : ['Available lab tests', 'Available doctors'],
    };
  }

  if (hasAny(msg, ['needle', 'syringe', 'pain', 'hygiene', 'sterile', 'safe', 'bachon', 'baby', 'child sample']) || hasAny(msg, ['سوئی', 'سرنج', 'بچوں'])) {
    return {
      reply:
        lang === 'ur'
          ? `ہماری لیب میں ہر مریض کے لیے **100% نئی اور جراثیم سے پاک (Sterile Single-Use) سرنج** استعمال کی جاتی ہے۔ بچوں اور بزرگوں کے لیے تربیت یافتہ عملہ انتہائی نرمی سے سیمپل لیتا ہے۔`
          : lang === 'roman'
            ? `Hamari lab mein har patient ke liye **100% nayi, sealed aur sterile single-use syringe** istemal hoti hai. Bachon aur bazurgon se trained staff intehai narmi se sample leta hai.`
            : `We use **100% sealed, sterile single-use syringes** for every patient. Our trained phlebotomists ensure gentle, hygienic sample collection for children, adults, and seniors.`,
      links: [{ label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: lang === 'ur' ? ['گھر سے سیمپل کیسے بک کروں؟', 'دستیاب لیب ٹیسٹ'] : ['Ghar se sample kaise book karun?', 'Available lab tests'],
    };
  }

  return null;
}

async function localFallbackReply(rawMessage, forcedLang, lab, services) {
  const lang = detectClientLang(rawMessage, forcedLang);
  const msg = rawMessage.toLowerCase();
  const labName = lab?.name || 'Med One Lab';
  const labPhone = lab?.phone || '0321 4790619';
  const labHours = lab?.hours || 'Call for hours';
  const labAddress = lab?.address || 'Lahore, Pakistan';
  const labEmail = lab?.email || '';
  const labTagline = lab?.tagline || 'Healthcare & Digital Solutions Under One Roof';

  const kbMatch = matchClientKnowledgeTopic(msg, lang, lab, services, rawMessage);
  if (kbMatch) return kbMatch;

  if (/^(hi|hello|hey|salam|assalam|aoa|assalamualaikum)\b/i.test(msg) || rawMessage.includes('سلام')) {
    return {
      reply:
        lang === 'ur'
          ? `وعلیکم السلام! **${labName}** میں خوش آمدید۔ میں **مناہل** ہوں — آپ مجھ سے ٹیسٹ کی قیمت، ہوم سیمپلنگ، ڈاکٹرز کے اوقات، یا رپورٹ ڈاؤن لوڈ کرنے کے بارے میں پوچھ سکتے ہیں۔`
          : lang === 'roman'
            ? `Walaikum Assalam! Main **Manahil** hoon (${labName}). Aap mujh se lab tests ki price, home sample collection, doctors ki timings, IT services, ya report download karne ke bare mein kuch bhi pooch sakte hain.`
            : `Assalam-o-Alaikum! I am **Manahil** at **${labName}**. Ask me about lab test prices, home sampling, doctor timings, IT services, or Portal reports.`,
      links: [
        { label: 'Browse Lab Tests', to: '/tests' },
        { label: 'Home Sampling', to: '/home-health' },
      ],
      suggestions: ['Med One kya hai?', 'Konsi IT services hain?', 'CBC kya hota hai?'],
    };
  }

  if (hasAny(msg, ['thank', 'shukriya', 'shukria', 'meherbani']) || rawMessage.includes('شکریہ')) {
    return {
      reply:
        lang === 'ur'
          ? `آپ کا بہت شکریہ! اگر کوئی اور سوال ہو تو ضرور پوچھیں یا ${labPhone} پر رابطہ کریں۔`
          : lang === 'roman'
            ? `Aap ka shukriya! Koi aur sawal ho to zaroor poochein ya ${labPhone} par call karein.`
            : `You're welcome! Feel free to ask if you need anything else, or call us at ${labPhone}.`,
      links: [],
      suggestions: ['Available lab tests', 'Home sample collection'],
    };
  }

  if (hasAny(msg, ['home', 'ghar', 'ghr', 'sample', 'sampl', 'injection', 'delivery']) || rawMessage.includes('گھر')) {
    return {
      reply:
        lang === 'ur'
          ? `**گھر سے سیمپل (Home Sampling):** Home Health پیج پر اپنا نام، فون اور پتہ درج کریں۔ سبمٹ کرتے ہی آپ کو خودکار **Patient Portal ID (PAT-xxxx) اور PIN** مل جائے گا۔ کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `**Home Sample Collection** book karne ke liye Home Health page par apna naam, phone aur address likhein. Submit karte hi aap ko **auto-generated Patient Portal ID (PAT-xxxx) aur PIN** mil jayega!\nDirect call: ${labPhone}`
            : `Book Home Sample Collection on our Home Health page. Right after submitting, you automatically receive your **Patient Portal ID (PAT-xxxx) & PIN** to download your PDF report!\nCall: ${labPhone}`,
      links: [
        { label: 'Request Home Sampling', to: '/home-health' },
        { label: 'Browse Tests', to: '/tests' },
      ],
      suggestions: lang === 'ur' ? ['رپورٹ کیسے ملے گی؟', 'لیب کہاں ہے؟'] : ['Report kaise milegi?', 'Lab kahan hai & timings?'],
    };
  }

  if (hasAny(msg, ['report', 'portal', 'login', 'pin', 'result', 'download']) || rawMessage.includes('رپورٹ')) {
    return {
      reply:
        lang === 'ur'
          ? `رپورٹ ڈاؤن لوڈ کرنے کے لیے **Portal (/portal)** پر اپنا **PAT-xxxx User ID اور PIN** درج کریں اور "My Lab Reports" کھولیں۔ مدد کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `Report download karne ke liye **Portal (/portal)** par apna **PAT-xxxx User ID aur PIN** enter karein (jo booking ke waqt mila tha ya Admin ne diya tha) aur **"My Lab Reports"** kholein. Madad ke liye call karein: ${labPhone}`
            : `Open the **Unified Portal (/portal)**, sign in with your **PAT-xxxx User ID and PIN**, and open **"My Lab Reports"** to download your PDF.`,
      links: [
        { label: 'Open Portal Login', to: '/portal' },
        { label: 'Contact Us', to: '/contact' },
      ],
      suggestions: lang === 'ur' ? ['گھر سے سیمپل بکنگ', 'دستیاب ڈاکٹرز'] : ['Ghar se sample kaise book karun?', 'Available doctors'],
    };
  }

  if (hasAny(msg, ['doctor', 'doctors', 'docter', 'dr ', 'dr.', 'daktar', 'specialist', 'appointment', 'clinic', 'child', 'skin']) || rawMessage.includes('ڈاکٹر')) {
    const res = await api('/doctors').catch(() => null);
    const list = Array.isArray(res) ? res : (res?.items || []);
    if (list.length > 0) {
      const lines = list.slice(0, 5).map((d) => {
        if (lang === 'ur' && d.name_ur) {
          return `• **${d.name_ur}** (${d.specialty_ur || d.specialty})${d.timings_ur || d.timings ? ` — ${d.timings_ur || d.timings}` : ''}`;
        }
        return `• **${d.name}** (${d.specialty})${d.timings ? ` — ${d.timings}` : ''}`;
      });
      return {
        reply: `${lang === 'ur' ? 'ہمارے ماہر ڈاکٹرز:' : lang === 'roman' ? 'Hamare specialist doctors:' : 'Our specialist doctors:'}\n${lines.join('\n')}`,
        links: [{ label: 'View All Doctors', to: '/doctors' }],
        suggestions: lang === 'ur' ? ['لیب کہاں ہے؟', 'گھر سے سیمپل بکنگ'] : ['Lab kahan hai & timings?', 'Ghar se sample kaise book karun?'],
      };
    }

    return {
      reply:
        lang === 'ur'
          ? `ہمارے کلینک میں ماہر ڈاکٹرز دستیاب ہیں۔ اوقات اور اپائنٹمنٹ کے لیے **Doctors** پیج دیکھیں یا **${labPhone}** پر کال کریں۔`
          : lang === 'roman'
            ? `Hamare clinic mein specialist doctors available hain. Timings aur appointment ke liye **Doctors** page dekhein ya **${labPhone}** par call karein.`
            : `Specialist doctors are available at ${labName}. Visit the **Doctors** page or call **${labPhone}** for timings and appointments.`,
      links: [{ label: 'View All Doctors', to: '/doctors' }, { label: 'Book Appointment', to: '/contact' }],
      suggestions: lang === 'ur' ? ['دستیاب لیب ٹیسٹ', 'لیب کہاں ہے؟'] : ['Available lab tests', 'Lab timings & location'],
    };
  }

  if (hasAny(msg, ['timing', 'time', 'hours', 'waqt', 'kab', 'khula', 'band', 'address', 'location', 'kahan', 'kidhar', 'pata', 'branch', 'phone', 'contact', 'number', 'whatsapp', 'email']) || rawMessage.includes('وقت') || rawMessage.includes('پتہ')) {
    const branchRes = await api('/branches').catch(() => null);
    const branches = Array.isArray(branchRes) ? branchRes : (branchRes?.items || []);
    const branchText = branches.length
      ? `\n\n**Branches:**\n${branches.slice(0, 4).map((b) => `• ${b.name} (${b.city}): ${b.address}`).join('\n')}`
      : '';
    return {
      reply: `**${labName}:**\n• **Address:** ${labAddress}\n• **Hours:** ${labHours}\n• **Phone / WhatsApp:** ${labPhone}${labEmail ? `\n• **Email:** ${labEmail}` : ''}${branchText}`,
      links: [
        { label: 'View Branches', to: '/branches' },
        { label: 'Contact Us', to: '/contact' },
      ],
      suggestions: lang === 'ur' ? ['دستیاب ڈاکٹرز', 'دستیاب لیب ٹیسٹ'] : ['Available doctors', 'Available lab tests'],
    };
  }

  if (
    hasAny(msg, ['test list', 'tests list', 'all test', 'all tests', 'available test', 'available lab test', 'lab test', 'lab tests', 'test batao', 'tests batao', 'test ki list', 'konsy test', 'kaunse test', 'sub test', 'sab test']) ||
    rawMessage.includes('دستیاب لیب ٹیسٹ') ||
    rawMessage.includes('ٹیسٹ لسٹ') ||
    rawMessage.includes('ٹیسٹ بتا')
  ) {
    const testsRes = await api('/tests?limit=10').catch(() => null);
    const tests = testsRes?.items || [];
    const testLines = tests.slice(0, 8).map(
      (t) => `• **${t.name}**${t.short_name ? ` (${t.short_name})` : ''} — Rs. ${Number(t.price || 0).toLocaleString()} (${t.turnaround || 'Same day'})`
    );
    const fallbackTests = [
      '• **CBC (Complete Blood Count)**',
      '• **LFT (Liver Function Test)**',
      '• **RFT / KFT (Kidney Function Test)**',
      '• **Lipid Profile (Cholesterol)**',
      '• **Blood Sugar (Fasting / Random) & HbA1c**',
      '• **Thyroid Profile (TSH, T3, T4)**',
      '• **Urine R/E, Dengue, Malaria, Typhoid, Hepatitis B & C**',
    ];
    const header =
      lang === 'ur'
        ? `**${labName}** کے دستیاب لیب ٹیسٹ:`
        : lang === 'roman'
          ? `**${labName}** ke available lab tests:`
          : `Available lab tests at **${labName}**:`;
    return {
      reply: `${header}\n${(testLines.length ? testLines : fallbackTests).join('\n')}\n\n${lang === 'ur' ? `مکمل فہرست اور ریٹس کے لیے Tests پیج دیکھیں یا ${labPhone} پر کال کریں۔` : lang === 'roman' ? `Complete list aur rates ke liye **Tests** page dekhein ya **${labPhone}** par call karein.` : `View the full catalog on the **Tests** page or call **${labPhone}**.`}`,
      links: [
        { label: 'Browse All Tests', to: '/tests' },
        { label: 'Book Home Sampling', to: '/home-health' },
      ],
      suggestions: lang === 'ur' ? ['گھر سے سیمپل بکنگ', 'دستیاب ڈاکٹرز'] : ['Ghar se sample kaise book karun?', 'Available doctors'],
    };
  }

  if (hasAny(msg, ['about', 'service', 'services', 'facility', 'operation', 'kon kon', 'kaun kaun', 'kya kya', 'bary'])) {
    const testsRes = await api('/tests?limit=10').catch(() => null);
    const tests = testsRes?.items || [];
    const serviceLines = (services || []).slice(0, 6).map((s) => `• ${s.name}${s.description ? ` — ${s.description}` : ''}`);
    const testLines = tests.slice(0, 5).map((t) => `• **${t.name}**${t.short_name ? ` (${t.short_name})` : ''} — Rs. ${Number(t.price || 0).toLocaleString()} (${t.turnaround || 'Same day'})`);
    return {
      reply: `**${labName}** — ${labTagline}\nAddress: ${labAddress}\nPhone: ${labPhone}\n\n**Services:**\n${serviceLines.join('\n') || '• Complete blood tests\n• Ultrasound\n• Home sample collection'}${testLines.length ? `\n\n**Available Tests:**\n${testLines.join('\n')}` : ''}`,
      links: [
        { label: 'View Lab Services', to: '/lab-services' },
        { label: 'Browse All Tests', to: '/tests' },
        { label: 'About Med One', to: '/about' },
      ],
      suggestions: lang === 'ur' ? ['گھر سے سیمپل بکنگ', 'دستیاب ڈاکٹرز'] : ['Ghar se sample kaise book karun?', 'Available doctors'],
    };
  }

  const cleanWords = msg
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

  const expanded = [];
  for (const w of cleanWords) {
    expanded.push(w);
    if (TEST_SYNONYMS[w]) expanded.push(...TEST_SYNONYMS[w]);
  }

  if (expanded.length > 0) {
    const data = await api('/tests?limit=50').catch(() => null);
    const items = data?.items || [];
    const matched = items.filter((t) => {
      const hay = `${t.name} ${t.short_name || ''} ${t.category || ''} ${t.sample_type || ''}`.toLowerCase();
      return expanded.some((term) => hay.includes(term));
    });

    if (matched.length > 0) {
      const lines = matched.slice(0, 4).map((t) => `• **${t.name}**${t.short_name ? ` (${t.short_name})` : ''} — Rs. ${Number(t.price || 0).toLocaleString()} | Sample: ${t.sample_type || 'Standard'} | Report: ${t.turnaround || 'Same day'}`);
      return {
        reply: `${lang === 'ur' ? 'ہماری لیب میں یہ ٹیسٹ دستیاب ہے:' : lang === 'roman' ? 'Hamari lab mein yeh test available hai:' : 'Matching tests in our catalog:'}\n${lines.join('\n')}`,
        links: matched.slice(0, 2).map((t) => ({ label: `View ${t.short_name || t.name}`, to: `/tests/${t.id}` })),
        suggestions: lang === 'ur' ? ['گھر سے سیمپل بکنگ', 'رپورٹ کیسے ملے گی؟'] : ['Ghar se sample kaise book karun?', 'Report kaise milegi?'],
      };
    }

    if (hasAny(msg, ['test', 'price', 'rate', 'fees', 'qeemat', 'keemat', 'cbc', 'sugar', 'blood', 'urine', 'thyroid', 'lipid', 'lft', 'rft'])) {
      const listed = items.slice(0, 4).map((t) => `• **${t.name}**${t.short_name ? ` (${t.short_name})` : ''} — Rs. ${Number(t.price || 0).toLocaleString()}`).join('\n');
      return {
        reply:
          lang === 'ur'
            ? `یہ مخصوص ٹیسٹ ابھی آن لائن کیٹلاگ میں موجود نہیں، لیکن ہماری لیب مکمل بلڈ اور ڈائیگناسٹک ٹیسٹ کرتی ہے۔ ریٹ کے لیے کال کریں: ${labPhone}${listed ? `\n\n**آن لائن موجود ٹیسٹ:**\n${listed}` : ''}`
            : lang === 'roman'
              ? `Yeh specific test abhi online catalog mein listed nahi hai, lekin hamari lab complete blood tests aur diagnostics karti hai. Rate ke liye call karein: ${labPhone}${listed ? `\n\n**Online catalog mein maujood tests:**\n${listed}` : ''}`
              : `That test is not listed in the online catalog yet, though our lab performs complete blood & diagnostic tests. Call ${labPhone} for the exact rate.${listed ? `\n\n**Currently listed online:**\n${listed}` : ''}`,
        links: [
          { label: 'Browse Tests', to: '/tests' },
          { label: 'Contact Us', to: '/contact' },
        ],
        suggestions: lang === 'ur' ? ['گھر سے سیمپل بکنگ', 'دستیاب ڈاکٹرز'] : ['Ghar se sample kaise book karun?', 'Available doctors'],
      };
    }
  }

  return {
    reply:
      lang === 'ur'
        ? `اس سوال کا تفصیلی جواب ہماری ٹیم آپ کو براہِ راست دے سکتی ہے۔ آپ **${labPhone}** پر کال کریں یا نیچے **WhatsApp** بٹن سے اپنا سوال بھیجیں:\n\nیا مجھ سے پوچھیں:\n• میڈ ون اور اس کی میڈیکل یا آئی ٹی سروسز\n• لیب ٹیسٹ کی قیمت اور تفصیلات\n• گھر سے سیمپل بکنگ اور پورٹل رپورٹس`
        : lang === 'roman'
          ? `Is sawal ka exact jawab hamari team aap ko direct de sakti hai — aap **${labPhone}** par call karein ya neeche **WhatsApp** par apna sawal bhejein.\n\nYa mujh se pooch sakte hain:\n• Med One aur iski Medical ya IT services\n• Tests ki price aur details (jaise LFT, CBC, Sugar)\n• Ghar se sample collection aur Portal reports`
          : `Our team can answer this directly at **${labPhone}** or via **WhatsApp** below.\n\nYou can also ask me about Med One Medical & IT services, lab test prices, home sampling, doctor timings, or Portal reports.`,
    whatsappPrompt: rawMessage,
    links: [
      { label: 'Browse Tests', to: '/tests' },
      { label: 'Home Sampling', to: '/home-health' },
      { label: 'Portal Login', to: '/portal' },
    ],
    suggestions:
      lang === 'ur'
        ? ['میڈ ون کیا ہے؟', 'کون سی آئی ٹی سروسز ہیں؟', 'CBC ٹیسٹ کیا ہوتا ہے؟', 'دستیاب لیب ٹیسٹ']
        : ['Med One kya hai?', 'Konsi IT services hain?', 'CBC kya hota hai?'],
  };
}

export default function ChatWidget() {
  const { lab, services } = useSiteContent();
  const { addManyToCart } = useTestCart();
  const [open, setOpen] = useState(false);
  const [langPref, setLangPref] = useState('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([]);
  const [bookingFlow, setBookingFlow] = useState(null);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const listEndRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const speechSessionRef = useRef(0);
  const voicesRef = useRef([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices() || [];
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    } else {
      recognitionRef.current?.stop?.();
      speechSessionRef.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        setSpeakingId(null);
      }
    }
  }, [open, messages]);

  // Escape closes chat panel; clean up speech APIs on unmount
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && open) setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      recognitionRef.current?.stop?.();
      speechSessionRef.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [open]);

  const toggleVoiceInput = () => {
    const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRec) {
      toast('Voice input works in Chrome, Edge, or Android/Safari browsers.', 'info');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    try {
      // Stop TTS playback before recording so mic does not capture speaker output
      speechSessionRef.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        setSpeakingId(null);
      }
      const recognition = new SpeechRec();
      recognition.lang = langPref === 'ur' ? 'ur-PK' : 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      let finalTranscript = '';
      let latestInterim = '';
      let hadError = false;

      recognition.onstart = () => setListening(true);
      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) finalTranscript += `${piece} `;
          else interim += piece;
        }
        latestInterim = interim;
        const preview = `${finalTranscript}${interim}`.trim();
        if (preview) setInput(preview);
      };
      recognition.onerror = (event) => {
        hadError = true;
        setListening(false);
        if (event.error === 'aborted') return;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          toast('Please allow microphone permission in browser settings.', 'error');
        } else if (event.error === 'no-speech') {
          toast('Could not hear speech — please speak clearly near the microphone.', 'info');
        } else {
          toast('Voice input interrupted. You can type your question below.', 'error');
        }
      };
      recognition.onend = () => {
        setListening(false);
        if (hadError) return;
        const spoken = `${finalTranscript} ${latestInterim}`.trim();
        if (spoken) sendMessage(spoken);
      };
      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
      toast('Microphone could not be started.', 'error');
    }
  };

  const toggleSpeakMessage = (msg) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast('Voice read-aloud is not supported in this browser.', 'info');
      return;
    }
    const synth = window.speechSynthesis;
    speechSessionRef.current += 1;
    const sessionId = speechSessionRef.current;

    if (speakingId === msg.id) {
      synth.cancel();
      setSpeakingId(null);
      return;
    }

    const rawSpeechText = formatTextForSpeech(msg.text);
    const hasUrduScript = /[\u0600-\u06FF]/.test(rawSpeechText);
    const availableVoices = synth.getVoices()?.length ? synth.getVoices() : voicesRef.current;
    const urduVoice = hasUrduScript ? pickBestVoice(availableVoices, true) : null;

    let finalSpeechText = rawSpeechText;
    let voice = urduVoice;

    if (hasUrduScript && !urduVoice) {
      finalSpeechText = msg.speechFallback
        ? formatTextForSpeech(msg.speechFallback)
        : transliterateUrduForSpeech(rawSpeechText);
      voice = pickBestVoice(availableVoices, false);
      toast('Urdu voice pack unavailable in this browser — reading in Roman Urdu.', 'info', 3500);
    } else if (!hasUrduScript) {
      voice = pickBestVoice(availableVoices, false);
    }

    const chunks = splitSpeechChunks(finalSpeechText);
    if (chunks.length === 0) return;

    synth.cancel();
    synth.resume?.();
    setSpeakingId(msg.id);

    const speakNext = (index) => {
      if (speechSessionRef.current !== sessionId || index >= chunks.length) {
        if (speechSessionRef.current === sessionId) setSpeakingId(null);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[index]);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = hasUrduScript && urduVoice ? 'ur-PK' : 'en-US';
      }
      utterance.rate = 0.98;
      utterance.pitch = 1;
      utterance.onend = () => speakNext(index + 1);
      utterance.onerror = () => {
        if (speechSessionRef.current === sessionId) setSpeakingId(null);
      };
      synth.speak(utterance);
    };

    // Short delay after synth.cancel() avoids Chromium silently dropping the first utterance
    setTimeout(() => {
      if (speechSessionRef.current === sessionId) {
        speakNext(0);
      }
    }, 60);
  };

  const copyMessage = async (msg) => {
    try {
      await navigator.clipboard?.writeText(String(msg.text || '').replace(/\*\*/g, '').replace(/`/g, ''));
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((cur) => (cur === msg.id ? null : cur)), 2000);
    } catch {
      toast('Could not copy text.', 'error');
    }
  };

  const sendMessage = async (textToSend) => {
    const trimmed = String(textToSend ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    const lower = trimmed.toLowerCase();

    // Cancel active booking flow if requested
    if (bookingFlow && /^(cancel|stop|exit|band|nahi|choro)\b/i.test(lower)) {
      setBookingFlow(null);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'bot',
          text: langPref === 'ur' ? 'ٹھیک ہے، بکنگ منسوخ کر دی گئی ہے۔ کوئی اور سوال پوچھیں!' : 'No problem, booking cancelled. How else can I help you?',
          links: [],
          suggestions: ['Available lab tests', 'Home sample collection'],
        },
      ]);
      return;
    }

    // Handle active multi-step in-chat booking / appointment / IT lead flow
    if (bookingFlow) {
      const { mode, step, data } = bookingFlow;
      if (step === 'doctor') {
        setBookingFlow({ mode, step: 'name', data: { ...data, doctor: trimmed } });
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            role: 'bot',
            text: `👨‍⚕️ Selected **${trimmed}**.\n\nWhat is the **patient's full name**? (Type \`cancel\` anytime)`,
            links: [],
            suggestions: [],
          },
        ]);
        return;
      }

      if (step === 'name') {
        setBookingFlow({ mode, step: 'phone', data: { ...data, name: trimmed } });
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            role: 'bot',
            text: langPref === 'ur'
              ? `شکریہ **${trimmed}**! اب اپنا **فون / واٹس ایپ نمبر** لکھیں (مثلاً 03001234567):`
              : `Thanks **${trimmed}**! Please enter your **Phone / WhatsApp number** (e.g., 03001234567):`,
            links: [],
            suggestions: [],
          },
        ]);
        return;
      }

      if (step === 'phone') {
        if (!/^[0-9+\-\s]{7,20}$/.test(trimmed)) {
          setMessages((prev) => [
            ...prev,
            {
              id: `bot-${Date.now()}`,
              role: 'bot',
              text: 'Please enter a valid 10–11 digit phone number (e.g. `03214790619`), or type `cancel`.',
              links: [],
              suggestions: [],
            },
          ]);
          return;
        }
        setBookingFlow({ mode, step: 'details', data: { ...data, phone: trimmed } });
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            role: 'bot',
            text: mode === 'home_sampling'
              ? (langPref === 'ur'
                  ? 'اب اپنا **مکمل پتہ / علاقہ** اور **ٹیسٹ کا نام** لکھیں:'
                  : 'Great! Now enter your **Area / Address** and which **Test(s)** you need:')
              : mode === 'appointment'
                ? 'Choose or type your preferred **Day & Time Slot** for the consultation:'
                : 'Great! Briefly describe your **project** (Website, Mobile App, or Graphic Design) and timeline:',
            links: [],
            suggestions: mode === 'appointment'
              ? ['Today Evening 6:00 PM', 'Tomorrow Morning 10:00 AM', 'Tomorrow Afternoon 2:00 PM']
              : [],
          },
        ]);
        return;
      }

      if (step === 'details') {
        setSending(true);
        try {
          const payload = mode === 'home_sampling'
            ? {
                request_type: 'home_sampling',
                name: data.name,
                phone: data.phone,
                area: trimmed.slice(0, 140),
                details: trimmed,
              }
            : mode === 'appointment'
              ? {
                  request_type: 'appointment',
                  name: data.name,
                  phone: data.phone,
                  subject: `${data.doctor || 'Doctor'} Appointment`,
                  preferred_time: trimmed.slice(0, 120),
                  details: `Doctor: ${data.doctor || 'Any Available'} | Slot: ${trimmed}`,
                }
              : {
                  request_type: 'digital_quote',
                  name: data.name,
                  phone: data.phone,
                  subject: 'In-Chat IT Project Inquiry',
                  details: trimmed,
                };

          const res = await api('/requests', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          setBookingFlow(null);

          const creds = res?.portal_credentials;
          const replyText = mode === 'home_sampling'
            ? (creds?.user_code
                ? `✅ **Home Sampling Confirmed!**\n• Patient ID: **${creds.user_code}**\n• PIN: **${creds.is_new ? creds.pin : 'Your existing PIN'}**\n\nSave these to track your sample & download your PDF report on /portal.`
                : '✅ **Home Sampling Request Received!** Our team will call you shortly to confirm.')
            : mode === 'appointment'
              ? (creds?.user_code
                  ? `✅ **Doctor Appointment Booked with ${data.doctor || 'Specialist'}!**\n• Slot: **${trimmed}**\n• Patient ID: **${creds.user_code}**\n• PIN: **${creds.is_new ? creds.pin : 'Your existing PIN'}**`
                  : `✅ **Appointment Request Received for ${data.doctor || 'Specialist'}!** Our reception will confirm shortly.`)
              : '✅ **IT Inquiry Received!** Our Med One Solutions team will contact you shortly. You can also message us directly on WhatsApp: **+92 321 4790619**.';

          setMessages((prev) => [
            ...prev,
            {
              id: `bot-${Date.now()}`,
              role: 'bot',
              text: replyText,
              links: mode === 'digital_quote'
                ? [{ label: 'Digital Services', to: '/digital-services' }]
                : [{ label: 'Open Patient Portal', to: '/portal' }, { label: 'Track Sample', to: '/home-health' }],
              suggestions: [],
            },
          ]);
        } catch (err) {
          setBookingFlow(null);
          setMessages((prev) => [
            ...prev,
            {
              id: `bot-${Date.now()}`,
              role: 'bot',
              text: `Could not submit automatically (${err.message}). Please use our booking page or call **0321 4790619**.`,
              links: [{ label: 'Book Online', to: mode === 'home_sampling' ? '/home-health' : mode === 'appointment' ? '/doctors' : '/digital-services' }],
              suggestions: [],
            },
          ]);
        } finally {
          setSending(false);
        }
        return;
      }
    }

    // Trigger in-chat booking flow for explicit booking / appointment / quote intent
    const wantsDoctorAppt = /(book.*doctor|doctor.*book|book.*appointment|appointment.*book|appointment lena|doctor se milna|ڈاکٹر اپائنٹمنٹ)/i.test(lower);
    const wantsHomeBooking = /(book home|home sampl.*book|ghar se.*book|sample book|book.*sample|mujhe.*sample.*karwana)/i.test(lower);
    const wantsItLead = /(website banwani|app banwani|app chahiye|web.*quote|hire.*med one|project.*start|get.*quote)/i.test(lower);

    if (wantsDoctorAppt) {
      setSending(true);
      const docRes = await api('/doctors').catch(() => null);
      setSending(false);
      const docList = (Array.isArray(docRes) ? docRes : (docRes?.items || DEFAULT_DOCTORS)).slice(0, 5);
      setBookingFlow({ mode: 'appointment', step: 'doctor', data: {} });
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'bot',
          text: '👨‍⚕️ Let’s book your **Doctor Appointment**! Pick a doctor below or type a specialist name (Type `cancel` to stop):',
          links: [{ label: 'View All Doctors', to: '/doctors' }],
          suggestions: docList.map((d) => d.name),
        },
      ]);
      return;
    }

    if (wantsHomeBooking || wantsItLead) {
      const mode = wantsHomeBooking ? 'home_sampling' : 'digital_quote';
      setBookingFlow({ mode, step: 'name', data: {} });
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'bot',
          text: mode === 'home_sampling'
            ? '🏠 Let’s book your **Home Sample Collection** right here!\n\nWhat is the **patient’s full name**? (Type `cancel` anytime to stop)'
            : '💻 Let’s connect you with **Med One Solutions**!\n\nWhat is your **full name**? (Type `cancel` anytime to stop)',
          links: [],
          suggestions: [],
        },
      ]);
      return;
    }

    setSending(true);

    try {
      const history = messages.slice(-4).map((m) => ({ role: m.role, text: m.text }));
      const data = await api('/chat', {
        method: 'POST',
        body: JSON.stringify({ message: trimmed, lang: langPref || undefined, history }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'bot',
          text: data.reply || 'How else can I help you?',
          speechFallback: data.speechFallback || '',
          whatsappPrompt: data.whatsappPrompt || '',
          externalLinks: Array.isArray(data.externalLinks) ? data.externalLinks : [],
          cartTests: Array.isArray(data.cartTests) ? data.cartTests : [],
          links: Array.isArray(data.links) ? data.links : [],
          suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
        },
      ]);
    } catch {
      const fallback = await localFallbackReply(trimmed, langPref, lab, services);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'bot',
          text: fallback.reply,
          speechFallback: fallback.speechFallback || '',
          whatsappPrompt: fallback.whatsappPrompt || '',
          externalLinks: Array.isArray(fallback.externalLinks) ? fallback.externalLinks : [],
          cartTests: Array.isArray(fallback.cartTests) ? fallback.cartTests : [],
          links: fallback.links,
          suggestions: fallback.suggestions,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const resetChat = () => {
    setMessages([]);
    setBookingFlow(null);
  };

  /* ─── theme-reactive CSS variable tokens ─── */
  const T = {
    brand: 'var(--theme-brand, #0A2463)',
    brandDark: 'var(--theme-brand-dark, #071947)',
    accent: 'var(--theme-accent, #0EA5E9)',
    paper: 'var(--theme-paper, #F8FAFC)',
    surface: 'var(--theme-surface, #FFFFFF)',
    mist: 'var(--theme-mist, #EFF6FF)',
    ink: 'var(--theme-ink, #0F172A)',
    line: 'var(--theme-line, #E2E8F0)',
    grn: '#22c55e',
    wa: '#25D366',
  };

  return (
    <>
      <style>{`
        @keyframes mnh-panel-3d {
          0%   { opacity:0; transform: perspective(1100px) rotateX(8deg) translateY(26px) scale(0.94); }
          100% { opacity:1; transform: perspective(1100px) rotateX(0deg) translateY(0) scale(1); }
        }
        @keyframes mnh-btn {
          0%   { opacity:0; transform: scale(0.82) translateY(14px); }
          100% { opacity:1; transform: scale(1) translateY(0); }
        }
        @keyframes mnh-float-3d {
          0%, 100% { transform: translateY(0px); }
          50%      { transform: translateY(-4px); }
        }
        @keyframes mnh-tile {
          0%   { opacity:0; transform: perspective(700px) rotateX(10deg) translateY(14px); }
          100% { opacity:1; transform: perspective(700px) rotateX(0deg) translateY(0); }
        }
        @keyframes mnh-pulse {
          0%   { transform:scale(1);   opacity:.55; }
          70%  { transform:scale(1.65); opacity:0;  }
          100% { transform:scale(1.65); opacity:0;  }
        }
        @keyframes mnh-dot-bounce {
          0%,80%,100% { transform:translateY(0);    }
          40%          { transform:translateY(-6px); }
        }
        .mnh-panel { animation: mnh-panel-3d 0.38s cubic-bezier(0.22,1,0.36,1) both; }
        .mnh-btn   { animation: mnh-btn   0.4s  cubic-bezier(0.34,1.56,0.64,1) both; }
        .mnh-avatar-float { animation: mnh-float-3d 4s ease-in-out infinite; }
        .mnh-tile  { animation: mnh-tile  0.42s cubic-bezier(0.22,1,0.36,1) both; }
        .mnh-tile:nth-child(1){animation-delay:.05s}
        .mnh-tile:nth-child(2){animation-delay:.11s}
        .mnh-tile:nth-child(3){animation-delay:.17s}
        .mnh-tile:nth-child(4){animation-delay:.23s}
        .mnh-pulse-ring::before{
          content:''; position:absolute; inset:0; border-radius:50%;
          background:${T.grn};
          animation: mnh-pulse 2.2s ease-out infinite;
        }
        .mnh-scroll::-webkit-scrollbar{width:5px}
        .mnh-scroll::-webkit-scrollbar-track{background:transparent}
        .mnh-scroll::-webkit-scrollbar-thumb{background:color-mix(in srgb, var(--theme-accent) 45%, transparent);border-radius:6px}
        .mnh-scroll::-webkit-scrollbar-thumb:hover{background:var(--theme-accent)}
        .mnh-tile-btn:hover{
          transform: perspective(800px) translateY(-4px) scale(1.02) !important;
          border-color: var(--theme-accent) !important;
          box-shadow: 0 16px 30px -10px color-mix(in srgb, var(--theme-brand) 28%, transparent), 0 4px 10px -2px color-mix(in srgb, var(--theme-accent) 20%, transparent), inset 0 1.5px 0 rgba(255,255,255,0.4) !important;
        }
        .mnh-tile-btn:active{ transform: translateY(0) scale(0.99) !important; }
        .mnh-send-btn:hover:not(:disabled){ transform:translateY(-2px) scale(1.06); }
        .mnh-send-btn:active:not(:disabled){ transform:translateY(0) scale(0.98); }
        .mnh-launch:hover{ transform:translateY(-4px) scale(1.04) !important; }
        .mnh-launch:active{ transform:translateY(0) scale(1) !important; }
        .mnh-link-chip:hover{
          background: var(--theme-brand) !important;
          color: #ffffff !important;
          border-color: var(--theme-brand) !important;
          transform: translateY(-2px);
        }
        .mnh-sug-chip:hover{
          background: var(--theme-mist) !important;
          border-color: var(--theme-accent) !important;
          color: var(--theme-brand) !important;
          transform: translateY(-1px);
        }
      `}</style>

      {/* ── Floating 3D Launcher (Theme-Reactive) ── */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Chat with Manahil"
          aria-expanded={open}
          className="mnh-btn mnh-launch fixed bottom-36 end-4 z-30 flex items-center gap-3 sm:bottom-24"
          style={{
            padding: '7px 18px 7px 7px',
            borderRadius: '9999px',
            border: '1px solid rgba(255,255,255,0.24)',
            cursor: 'pointer',
            background: `linear-gradient(135deg, ${T.brandDark} 0%, ${T.brand} 55%, ${T.accent} 100%)`,
            boxShadow:
              '0 20px 42px -10px color-mix(in srgb, var(--theme-brand) 55%, transparent), 0 8px 18px rgba(0,0,0,0.22), inset 0 1.5px 0 rgba(255,255,255,0.32), inset 0 -3px 0 rgba(0,0,0,0.22)',
            transition: 'transform .25s cubic-bezier(.22,1,.36,1), box-shadow .25s',
          }}
        >
          <span style={{ position: 'relative', width: '46px', height: '46px', flexShrink: 0 }}>
            <span className="mnh-pulse-ring" style={{ position: 'absolute', inset: 0, borderRadius: '50%' }} />
            <span
              style={{
                position: 'relative',
                display: 'block',
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                overflow: 'hidden',
                border: '2px solid rgba(255,255,255,0.9)',
                boxShadow: '0 6px 14px rgba(0,0,0,0.32)',
              }}
            >
              <img
                src="/assistant-avatar.jpg"
                alt="Manahil"
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
              />
            </span>
            <span
              style={{
                position: 'absolute',
                bottom: '0px',
                right: '0px',
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                background: T.grn,
                border: `2px solid ${T.brandDark}`,
                boxShadow: '0 0 8px rgba(34,197,94,0.85)',
              }}
            />
          </span>
          <span style={{ textAlign: 'left', lineHeight: 1.25 }}>
            <span style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.01em' }}>
              Ask Manahil
            </span>
            <span style={{ display: 'block', fontSize: '10.5px', fontWeight: 600, color: 'rgba(255,255,255,0.82)' }}>
              Online · Tests &amp; IT
            </span>
          </span>
        </button>
      )}

      {/* ── 3D Theme-Reactive Chat Panel ── */}
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Manahil – Med One Assistant"
          className="mnh-panel fixed bottom-20 end-4 z-40 flex h-[min(640px,calc(100dvh-5.5rem))] w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden sm:bottom-6"
          style={{
            borderRadius: '28px',
            background: T.paper,
            border: `1px solid ${T.line}`,
            boxShadow:
              '0 34px 74px -14px color-mix(in srgb, var(--theme-brand) 36%, transparent), 0 18px 36px -10px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.2)',
          }}
        >
          {/* ── 3D Theme-Adaptive Header ── */}
          <header
            style={{
              position: 'relative',
              overflow: 'hidden',
              padding: '15px 16px 12px',
              flexShrink: 0,
              background: `linear-gradient(140deg, ${T.brandDark} 0%, ${T.brand} 58%, ${T.accent} 125%)`,
              boxShadow: '0 10px 28px -8px color-mix(in srgb, var(--theme-brand) 55%, transparent), inset 0 1px 0 rgba(255,255,255,0.22)',
            }}
          >
            {/* subtle 3D ambient glow */}
            <span
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                top: '-34px',
                right: '-24px',
                width: '130px',
                height: '130px',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%)',
              }}
            />

            {/* Top Row: Avatar + Name + Window Controls */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                <div style={{ position: 'relative', width: '44px', height: '44px', flexShrink: 0 }}>
                  <span
                    style={{
                      display: 'block',
                      width: '100%',
                      height: '100%',
                      borderRadius: '14px',
                      overflow: 'hidden',
                      border: '2px solid rgba(255,255,255,0.55)',
                      boxShadow: '0 8px 18px rgba(0,0,0,0.32)',
                    }}
                  >
                    <img
                      src="/assistant-avatar.jpg"
                      alt="Manahil"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
                    />
                  </span>
                  <span
                    style={{
                      position: 'absolute',
                      bottom: '-2px',
                      right: '-2px',
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      background: T.grn,
                      border: `2px solid ${T.brandDark}`,
                      boxShadow: '0 0 8px rgba(34,197,94,0.85)',
                    }}
                  />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.01em' }}>
                      Manahil
                    </h2>
                    <span
                      style={{
                        background: 'rgba(255,255,255,0.16)',
                        border: '1px solid rgba(255,255,255,0.28)',
                        borderRadius: '9999px',
                        padding: '2px 8px',
                        fontSize: '9.5px',
                        fontWeight: 700,
                        color: '#ffffff',
                      }}
                    >
                      AI Assistant
                    </span>
                  </div>
                  <p style={{ margin: '2px 0 0', fontSize: '11px', fontWeight: 500, color: 'rgba(255,255,255,0.78)' }}>
                    {lab?.name || 'Med One Lab'} · Online
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={resetChat}
                    title="New chat"
                    aria-label="New chat"
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '10px',
                      border: '1px solid rgba(255,255,255,0.18)',
                      background: 'rgba(255,255,255,0.12)',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <RotateCcw className="size-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.18)',
                    background: 'rgba(255,255,255,0.12)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Bottom Row: Language Switcher + Call / WhatsApp */}
            <div
              style={{
                position: 'relative',
                marginTop: '11px',
                paddingTop: '10px',
                borderTop: '1px solid rgba(255,255,255,0.14)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <div
                role="group"
                aria-label="Chat language"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '2px',
                  borderRadius: '9999px',
                  padding: '2px',
                  background: 'rgba(0,0,0,0.18)',
                  border: '1px solid rgba(255,255,255,0.16)',
                }}
              >
                {LANG_OPTIONS.map((opt) => {
                  const active = langPref === opt.id;
                  return (
                    <button
                      key={opt.id || 'auto'}
                      type="button"
                      onClick={() => setLangPref(opt.id)}
                      style={{
                        borderRadius: '9999px',
                        padding: '3px 9px',
                        fontSize: '10px',
                        fontWeight: 700,
                        border: 'none',
                        cursor: 'pointer',
                        background: active ? '#ffffff' : 'transparent',
                        color: active ? T.brandDark : 'rgba(255,255,255,0.82)',
                        boxShadow: active ? '0 3px 8px rgba(0,0,0,0.22)' : 'none',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <a
                  href={`tel:+${lab?.whatsapp || '923214790619'}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    borderRadius: '9999px',
                    padding: '4px 10px',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    color: '#ffffff',
                    textDecoration: 'none',
                    background: 'rgba(255,255,255,0.14)',
                    border: '1px solid rgba(255,255,255,0.22)',
                  }}
                >
                  <Phone className="size-3" />
                  Call
                </a>
                <a
                  href={waLink('Assalam-o-Alaikum, I need help from Med One.', lab?.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    borderRadius: '9999px',
                    padding: '4px 10px',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    color: '#ffffff',
                    textDecoration: 'none',
                    background: T.wa,
                    boxShadow: '0 4px 12px rgba(37,211,102,0.38)',
                  }}
                >
                  <MessageCircle className="size-3" />
                  WhatsApp
                </a>
              </div>
            </div>
          </header>

          {/* ── 3D Message & Welcome Stage ── */}
          <div
            className="mnh-scroll flex-1 overflow-y-auto"
            style={{
              background: T.paper,
              padding: '16px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            {/* First Look: Manahil Greeting + Compact Pill Questions */}
            {messages.length === 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* Conversational Greeting Bubble */}
                <div
                  dir={langPref === 'ur' ? 'rtl' : 'ltr'}
                  style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}
                >
                  <img
                    src="/assistant-avatar.jpg"
                    alt="Manahil"
                    className="mnh-avatar-float"
                    style={{
                      width: '32px',
                      height: '32px',
                      flexShrink: 0,
                      borderRadius: '11px',
                      objectFit: 'cover',
                      objectPosition: 'top',
                      border: `1.5px solid ${T.accent}`,
                      boxShadow: '0 6px 14px -4px color-mix(in srgb, var(--theme-brand) 30%, transparent)',
                    }}
                  />
                  <div
                    style={{
                      background: T.surface,
                      borderRadius: '16px',
                      borderTopLeftRadius: langPref === 'ur' ? '16px' : '4px',
                      borderTopRightRadius: langPref === 'ur' ? '4px' : '16px',
                      padding: '11px 14px',
                      maxWidth: '86%',
                      border: `1px solid ${T.line}`,
                      boxShadow:
                        '0 8px 20px -8px color-mix(in srgb, var(--theme-brand) 18%, transparent), 0 2px 5px rgba(0,0,0,0.03)',
                    }}
                  >
                    <p style={{ margin: 0, fontSize: '13px', fontWeight: 800, color: T.ink }}>
                      {langPref === 'ur'
                        ? 'السلام علیکم! میں مناہل ہوں 👋'
                        : langPref === 'roman'
                          ? 'Assalam-o-Alaikum! Main Manahil hoon 👋'
                          : "Assalam-o-Alaikum! I'm Manahil 👋"}
                    </p>
                    <p style={{ margin: '4px 0 0', fontSize: '12px', color: T.ink, opacity: 0.78, lineHeight: 1.5 }}>
                      {langPref === 'ur'
                        ? 'میڈ ون لیب، ٹیسٹ یا آئی ٹی سروسز کے بارے میں پوچھیں — نیچے دیے گئے سوال پر کلک کریں:'
                        : langPref === 'roman'
                          ? 'Med One Lab, tests ya IT services ke bare mein neeche diye gaye sawal par click karein ya khud likhein:'
                          : 'Tap a quick question below or type your own about Med One Lab, tests, or IT services:'}
                    </p>
                  </div>
                </div>

                {/* Flowing Conversational Question Pills */}
                <div
                  dir={langPref === 'ur' ? 'rtl' : 'ltr'}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    paddingInlineStart: '40px',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '10px',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      color: T.accent,
                    }}
                  >
                    <Sparkles className="size-3" />
                    {langPref === 'ur' ? 'عام سوالات' : langPref === 'roman' ? 'Aam Sawalat' : 'Ask Manahil'}
                  </span>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                    {(STARTER_QUESTIONS[langPref] || STARTER_QUESTIONS.en).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="mnh-tile mnh-sug-chip"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          textAlign: langPref === 'ur' ? 'right' : 'left',
                          borderRadius: '9999px',
                          padding: '7px 12px',
                          cursor: 'pointer',
                          background: T.surface,
                          border: `1px solid ${T.line}`,
                          fontSize: '11.5px',
                          fontWeight: 600,
                          color: T.ink,
                          boxShadow:
                            '0 4px 10px -4px color-mix(in srgb, var(--theme-brand) 16%, transparent), 0 1px 3px rgba(0,0,0,0.03)',
                          transition: 'transform .16s ease, box-shadow .16s ease, border-color .16s ease, background .16s ease',
                        }}
                      >
                        <span>{q}</span>
                        <ChevronRight
                          className="size-3.5"
                          style={{
                            flexShrink: 0,
                            color: T.accent,
                            transform: langPref === 'ur' ? 'rotate(180deg)' : 'none',
                          }}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Conversation Messages (SMS Layout) */}
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isRtl = /[\u0600-\u06FF]/.test(msg.text);
              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isUser ? 'flex-end' : 'flex-start',
                    gap: '6px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      maxWidth: '88%',
                      alignItems: 'flex-start',
                      gap: '8px',
                      flexDirection: isUser ? 'row-reverse' : 'row',
                    }}
                  >
                    {!isUser && (
                      <img
                        src="/assistant-avatar.jpg"
                        alt="Manahil"
                        style={{
                          width: '28px',
                          height: '28px',
                          flexShrink: 0,
                          borderRadius: '10px',
                          objectFit: 'cover',
                          objectPosition: 'top',
                          border: `1.5px solid ${T.line}`,
                          boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
                        }}
                      />
                    )}
                    <div
                      dir={isRtl ? 'rtl' : 'ltr'}
                      style={
                        isUser
                          ? {
                              whiteSpace: 'pre-line',
                              borderRadius: '16px',
                              borderTopRightRadius: '4px',
                              padding: '9px 13px',
                              fontSize: '12.5px',
                              lineHeight: 1.5,
                              color: '#ffffff',
                              background: `linear-gradient(135deg, ${T.brandDark} 0%, ${T.brand} 60%, ${T.accent} 130%)`,
                              boxShadow:
                                '0 8px 18px -6px color-mix(in srgb, var(--theme-brand) 44%, transparent), inset 0 1px 0 rgba(255,255,255,0.22)',
                            }
                          : {
                              whiteSpace: 'pre-line',
                              borderRadius: '16px',
                              borderTopLeftRadius: '4px',
                              padding: '10px 13px',
                              fontSize: '12.5px',
                              lineHeight: 1.55,
                              color: T.ink,
                              background: T.surface,
                              border: `1px solid ${T.line}`,
                              boxShadow:
                                '0 6px 16px -6px color-mix(in srgb, var(--theme-brand) 14%, transparent), 0 2px 4px rgba(0,0,0,0.03)',
                            }
                      }
                    >
                      {isUser ? msg.text : renderFormattedText(msg.text)}
                    </div>
                  </div>

                  {!isUser && (
                    <div
                      dir={isRtl ? 'rtl' : 'ltr'}
                      style={{ paddingInlineStart: '36px', display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSpeakMessage(msg)}
                        aria-label={speakingId === msg.id ? 'Stop reading aloud' : 'Read reply aloud'}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: 'transparent',
                          border: 'none',
                          padding: '2px 4px',
                          fontSize: '10.5px',
                          fontWeight: 600,
                          color: speakingId === msg.id ? T.accent : T.ink,
                          opacity: speakingId === msg.id ? 1 : 0.58,
                          cursor: 'pointer',
                        }}
                      >
                        {speakingId === msg.id ? <VolumeX className="size-3" /> : <Volume2 className="size-3" />}
                        {speakingId === msg.id ? 'Stop' : 'Listen'}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyMessage(msg)}
                        aria-label="Copy message"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: 'transparent',
                          border: 'none',
                          padding: '2px 4px',
                          fontSize: '10.5px',
                          fontWeight: 600,
                          color: copiedId === msg.id ? T.grn : T.ink,
                          opacity: copiedId === msg.id ? 1 : 0.58,
                          cursor: 'pointer',
                        }}
                      >
                        {copiedId === msg.id ? <Check className="size-3" /> : <Copy className="size-3" />}
                        {copiedId === msg.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  )}

                  {!isUser && (msg.links?.length > 0 || msg.externalLinks?.length > 0 || msg.cartTests?.length > 0 || msg.whatsappPrompt) && (
                    <div
                      dir={isRtl ? 'rtl' : 'ltr'}
                      style={{ paddingInlineStart: '36px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}
                    >
                      {msg.cartTests?.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            addManyToCart(msg.cartTests);
                            toast(`Added ${msg.cartTests.length} test(s) to your Test Cart!`, 'success');
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            borderRadius: '9999px',
                            background: T.brand,
                            border: 'none',
                            padding: '5px 11px',
                            fontSize: '11px',
                            fontWeight: 700,
                            color: '#ffffff',
                            cursor: 'pointer',
                            boxShadow: '0 4px 10px rgba(0,0,0,0.16)',
                          }}
                        >
                          <ShoppingCart className="size-3" />
                          Add to Test Cart ({msg.cartTests.length})
                        </button>
                      )}
                      {(msg.externalLinks || []).map((ext) => (
                        <a
                          key={ext.href + ext.label}
                          href={ext.href}
                          target={ext.href.startsWith('http') ? '_blank' : undefined}
                          rel={ext.href.startsWith('http') ? 'noreferrer' : undefined}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            borderRadius: '9999px',
                            background: T.accent,
                            padding: '5px 11px',
                            fontSize: '11px',
                            fontWeight: 700,
                            color: '#ffffff',
                            textDecoration: 'none',
                            boxShadow: '0 4px 10px rgba(14,165,233,0.28)',
                          }}
                        >
                          <MapPin className="size-3" />
                          {ext.label}
                        </a>
                      ))}
                      {msg.whatsappPrompt && (
                        <a
                          href={waLink(`Assalam-o-Alaikum Med One, my question: ${msg.whatsappPrompt}`, lab?.whatsapp)}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            borderRadius: '9999px',
                            background: T.wa,
                            padding: '5px 11px',
                            fontSize: '11px',
                            fontWeight: 700,
                            color: '#ffffff',
                            textDecoration: 'none',
                            boxShadow: '0 4px 10px rgba(37,211,102,0.32)',
                          }}
                        >
                          <MessageCircle className="size-3" />
                          Send on WhatsApp
                        </a>
                      )}
                      {(msg.links || []).map((link) => (
                        <Link
                          key={link.to + link.label}
                          to={link.to}
                          onClick={() => setOpen(false)}
                          className="mnh-link-chip"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            borderRadius: '9999px',
                            background: T.surface,
                            border: `1px solid ${T.line}`,
                            padding: '5px 11px',
                            fontSize: '11px',
                            fontWeight: 700,
                            color: T.brand,
                            textDecoration: 'none',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                            transition: 'all .18s ease',
                          }}
                        >
                          {link.label}
                          <ArrowRight className="size-3" />
                        </Link>
                      ))}
                    </div>
                  )}

                  {!isUser && msg.suggestions?.length > 0 && (
                    <div
                      dir={isRtl ? 'rtl' : 'ltr'}
                      style={{ paddingInlineStart: '36px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}
                    >
                      {msg.suggestions.map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          onClick={() => sendMessage(sug)}
                          className="mnh-sug-chip"
                          style={{
                            borderRadius: '9999px',
                            background: T.mist,
                            border: `1px solid ${T.line}`,
                            padding: '5px 11px',
                            fontSize: '11px',
                            fontWeight: 600,
                            color: T.ink,
                            cursor: 'pointer',
                            transition: 'all .18s ease',
                          }}
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* 3D Typing Indicator */}
            {sending && (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
                <img
                  src="/assistant-avatar.jpg"
                  alt="Manahil"
                  style={{
                    width: '28px',
                    height: '28px',
                    flexShrink: 0,
                    borderRadius: '10px',
                    objectFit: 'cover',
                    objectPosition: 'top',
                    border: `1.5px solid ${T.line}`,
                    boxShadow: '0 4px 10px rgba(0,0,0,0.12)',
                  }}
                />
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    borderRadius: '18px',
                    borderBottomLeftRadius: '4px',
                    padding: '12px 16px',
                    background: T.surface,
                    border: `1px solid ${T.line}`,
                    boxShadow: '0 6px 16px rgba(0,0,0,0.07)',
                  }}
                >
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: T.accent, animation: 'mnh-dot-bounce 1s infinite -0.3s' }} />
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: T.accent, animation: 'mnh-dot-bounce 1s infinite -0.15s' }} />
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: T.accent, animation: 'mnh-dot-bounce 1s infinite' }} />
                </div>
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          {/* ── 3D Input Dock (Theme-Reactive) ── */}
          <form
            onSubmit={handleSubmit}
            style={{
              flexShrink: 0,
              borderTop: `1px solid ${T.line}`,
              background: T.surface,
              padding: '10px 12px 8px',
              boxShadow: '0 -6px 20px rgba(0,0,0,0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={toggleVoiceInput}
                aria-label={listening ? 'Stop voice input' : 'Speak your question'}
                title={listening ? 'Stop listening' : 'Ask by voice (Mic)'}
                style={{
                  width: '40px',
                  height: '40px',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '14px',
                  border: `1px solid ${listening ? '#EF4444' : T.line}`,
                  background: listening ? 'rgba(239,68,68,0.14)' : T.paper,
                  color: listening ? '#DC2626' : T.brand,
                  cursor: 'pointer',
                  transition: 'all .18s ease',
                }}
              >
                {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
              </button>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={listening ? 'Listening… speak now' : 'Ask Manahil or tap mic…'}
                maxLength={500}
                style={{
                  flex: 1,
                  borderRadius: '16px',
                  background: T.paper,
                  border: `1px solid ${T.line}`,
                  padding: '10px 14px',
                  fontSize: '13px',
                  color: T.ink,
                  outline: 'none',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.04)',
                }}
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send"
                className="mnh-send-btn"
                style={{
                  width: '40px',
                  height: '40px',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '14px',
                  border: 'none',
                  cursor: sending || !input.trim() ? 'not-allowed' : 'pointer',
                  opacity: sending || !input.trim() ? 0.45 : 1,
                  color: '#ffffff',
                  background: `linear-gradient(135deg, ${T.brand} 0%, ${T.accent} 100%)`,
                  boxShadow:
                    '0 8px 18px -4px color-mix(in srgb, var(--theme-brand) 50%, transparent), inset 0 1px 0 rgba(255,255,255,0.3)',
                  transition: 'transform .18s ease, box-shadow .18s ease',
                }}
              >
                <Send className="size-4" />
              </button>
            </div>
            <p style={{ margin: '6px 0 0', textAlign: 'center', fontSize: '9.5px', color: T.ink, opacity: 0.48 }}>
              Powered by <strong>Med One</strong> · Spirit Digital Solutions
            </p>
          </form>
        </section>
      )}
    </>
  );
}
