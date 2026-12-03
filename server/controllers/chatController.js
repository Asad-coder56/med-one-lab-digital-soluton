import { getTests } from '../models/testModel.js';
import { getCategories } from '../models/categoryModel.js';
import { listActiveDoctors } from '../models/doctorModel.js';
import { getBranches } from '../models/branchModel.js';
import { getPublicSiteContent } from '../models/siteModel.js';
import { recordChatLog } from '../models/chatLogModel.js';
import { findUserByCode } from '../models/userModel.js';
import { listServiceRequests } from '../models/serviceRequestModel.js';
import { listLabReports } from '../models/labReportModel.js';
import {
  matchLogsAndExtendedTopics,
  matchNewUserAndRoleGuide,
  normalizeChatText,
} from '../utils/chatGuides.js';
import { matchExtendedFaqTopic } from '../utils/faqKnowledge.js';

const STOP_WORDS = new Set([
  'the', 'is', 'are', 'am', 'was', 'a', 'an', 'of', 'for', 'to', 'in', 'on', 'at', 'what',
  'which', 'how', 'much', 'price', 'cost', 'rate', 'rates', 'fees', 'fee', 'charges', 'test',
  'tests', 'lab', 'list', 'show', 'give', 'please', 'tell', 'me', 'about', 'can', 'i', 'get',
  'do', 'you', 'have', 'available', 'avaible', 'detail', 'details', 'find', 'search', 'check',
  'want', 'need', 'info', 'kya', 'kia', 'hai', 'hain', 'ho', 'hota', 'hoti', 'hoty', 'ka', 'ki',
  'ke', 'ko', 'se', 'mein', 'main', 'me', 'par', 'pe', 'kitne', 'kitni', 'kitna', 'qeemat',
  'keemat', 'kharcha', 'batao', 'bataen', 'btayen', 'btao', 'chahiye', 'chaheye', 'karna',
  'krna', 'karwani', 'karwana', 'krwana', 'krwani', 'karein', 'karen', 'kaise', 'kesy', 'kese',
  'kahan', 'kidhar', 'kab', 'kon', 'kaun', 'konsy', 'kaunse', 'sa', 'si', 'ye', 'yeh', 'wo',
  'woh', 'aap', 'ap', 'hum', 'mujhe', 'mujy', 'mjhe', 'milega', 'milegi', 'milta', 'milti',
  'lagta', 'lagti', 'lagte', 'pouch', 'pooch', 'bary', 'bare', 'baare', 'is', 'or', 'aur',
  'kuch', 'koi', 'kis', 'liye',
]);

const ROMAN_URDU_MARKERS = [
  'kya', 'kia', 'hai', 'hain', 'kaise', 'kesy', 'kese', 'kitne', 'kitni', 'kitna',
  'batao', 'bataen', 'btayen', 'btao', 'chahiye', 'ghar', 'ghr', 'kahan', 'kidhar',
  'waqt', 'qeemat', 'keemat', 'kharcha', 'daktar', 'mareez', 'shukriya', 'meherbani',
  'salam', 'aoa', 'assalam', 'rabta', 'pata', 'shakh', 'khula', 'band', 'karna', 'krna',
  'karwana', 'karwani', 'krwana', 'hoty', 'hota', 'hoti', 'mujhe', 'milega', 'milegi',
  'khoon', 'peshab', 'jigar', 'gurda', 'bary', 'bare', 'baare', 'kab', 'kaun', 'kon',
  'kuch', 'khali', 'pet', 'subah', 'dengue', 'typhoid',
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
  heart: ['lipid', 'ecg'],
};

export function detectLang(raw, forcedLang) {
  if (forcedLang && ['en', 'roman', 'ur'].includes(forcedLang)) return forcedLang;
  if (/[\u0600-\u06FF]/.test(raw)) return 'ur';
  const words = raw.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/);
  if (words.some((w) => ROMAN_URDU_MARKERS.includes(w))) return 'roman';
  return 'en';
}

function extractSearchTerms(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function hasAny(text, keywords) {
  return keywords.some((kw) => text.includes(kw));
}

export function matchKnowledgeTopic(msg, lang, lab, services, rawMessage = msg) {
  const labName = lab?.name || 'Med One Lab';
  const labTagline = lab?.tagline || 'Healthcare & Digital Solutions Under One Roof';
  const labAddress = lab?.address || 'Lahore, Pakistan';
  const labPhone = lab?.phone || '0321 4790619';

  // 0a. New user onboarding & role-based guidance (Patient, Doctor, Staff, Field, Digital, Admin)
  const roleGuide = matchNewUserAndRoleGuide(msg, rawMessage, lang, labPhone);
  if (roleGuide) return roleGuide;

  // 0b. Extended topics & unanswered chat_logs patterns (Emergency, Routes, Health Profiles, Tracker, Prescription, Cart, PIN Reset, Attendance, Yes/Escalation)
  const extendedMatch = matchLogsAndExtendedTopics(msg, rawMessage, lang, labName, labPhone, labAddress);
  if (extendedMatch) return extendedMatch;

  // 0c. Clinical, lab-workflow, sample-collection, and quality FAQs
  const faqMatch = matchExtendedFaqTopic(msg, rawMessage, lang, { labName, labPhone, labAddress });
  if (faqMatch) return faqMatch;

  // 1. Med One Lab Overview (Official Brochure + Services)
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

  // 1b. Pathology Departments, Quality Assurance, Team & Technology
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

  // 2. CBC
  if (hasAny(msg, ['cbc', 'cbs', 'complete blood count']) || hasAny(msg, ['سی بی سی'])) {
    return {
      reply:
        lang === 'ur'
          ? `**CBC (Complete Blood Count)** خون کا بنیادی ٹیسٹ ہے جس سے:\n• **ہیموگلوبن** (خون کی کمی / انیمیا)\n• **وائٹ بلڈ سیلز (WBC)** (انفیکشن یا قوتِ مدافعت)\n• **پلیٹلیٹس** (ڈینگی یا خون جمنے کی صلاحیت)\n• **ریڈ بلڈ سیلز (RBC)**\nچیک کیے جاتے ہیں۔\n\nریٹ اور ہوم سیمپلنگ کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `**CBC (Complete Blood Count)** ek basic aur sab se aham khoon (blood) ka test hai. Is se:\n• **Hemoglobin** (khoon ki kami / anemia)\n• **White Blood Cells / WBC** (infection ya immunity)\n• **Platelets** (dengue ya clotting)\n• **Red Blood Cells (RBC)**\ncheck kiye jate hain.\n\nRate aur home sampling ke liye call karein: ${labPhone}`
            : `**CBC (Complete Blood Count)** evaluates your overall health and detects anemia, infection, and platelet disorders by measuring Red Blood Cells, Hemoglobin, White Blood Cells, and Platelets.\n\nBook at our lab or via Home Sampling (${labPhone}).`,
      links: [
        { label: 'Browse Lab Tests', to: '/tests' },
        { label: 'Book Home Sampling', to: '/home-health' },
      ],
      suggestions:
        lang === 'ur'
          ? ['دستیاب لیب ٹیسٹ', 'خالی پیٹ کن ٹیسٹوں میں رہنا ہوتا ہے؟']
          : ['Available lab tests', 'Fasting / khali pet kin tests mein chahiye?'],
    };
  }

  // 3. LFT / Liver
  if (hasAny(msg, ['lft kya', 'lft kia', 'liver function', 'jigar ka test', 'what is lft', 'what is an lft']) || hasAny(msg, ['جگر', 'ایل ایف ٹی'])) {
    return {
      reply:
        lang === 'ur'
          ? `**LFT (Liver Function Test)** جگر کی صحت چیک کرنے کے لیے کیا جاتا ہے۔ اس میں بلیروبن (Bilirubin)، ALT (SGPT)، AST (SGOT) اور الکلائن فاسفیٹیس چیک کیے جاتے ہیں — یرقان (پیلا پن) یا جگر کے انفیکشن کی تشخیص کے لیے۔\n\nہماری لیب میں LFT دستیاب ہے (رپورٹ: 12 گھنٹے)۔`
          : lang === 'roman'
            ? `**LFT (Liver Function Test)** jigar (liver) ki sehat check karne ke liye hota hai. Is mein Bilirubin, ALT (SGPT), AST (SGOT) aur Alkaline Phosphatase check kiye jate hain — piliya (jaundice), hepatitis ya liver infection check karne ke liye.\n\nHamari lab mein LFT available hai (Report: 12 Hours).`
            : `**LFT (Liver Function Test)** checks liver health by measuring Bilirubin, ALT (SGPT), AST (SGOT), and Alkaline Phosphatase — used to screen for jaundice, hepatitis, and liver conditions.`,
      links: [
        { label: 'View Lab Tests', to: '/tests' },
        { label: 'Book Home Sampling', to: '/home-health' },
      ],
      suggestions:
        lang === 'ur'
          ? ['گردوں کا ٹیسٹ (RFT) کیا ہوتا ہے؟', 'CBC ٹیسٹ کیا ہوتا ہے؟']
          : ['RFT / Kidney test kya hota hai?', 'CBC kya hota hai?'],
    };
  }

  // 4. RFT / Kidney
  if (hasAny(msg, ['rft', 'kft', 'renal', 'kidney test', 'gurda']) || hasAny(msg, ['گردے', 'گردوں', 'آر ایف ٹی'])) {
    return {
      reply:
        lang === 'ur'
          ? `**RFT / KFT (Renal / Kidney Function Test)** گردوں کی کارکردگی چیک کرنے کے لیے ہوتا ہے۔ اس میں بلڈ یوریا، سیرم کریٹینائن اور الیکٹرولائٹس چیک کیے جاتے ہیں۔\n\nبکنگ یا ریٹ کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `**RFT / KFT (Renal / Kidney Function Test)** gurdoun (kidneys) ki kar-kardagi check karne ke liye hota hai. Is mein Blood Urea, Serum Creatinine aur Uric Acid/Electrolytes check kiye jate hain.\n\nBooking ya rate ke liye call karein: ${labPhone}`
            : `**RFT / KFT (Renal Function Test)** measures Urea, Creatinine, and Electrolytes to evaluate how well your kidneys are filtering waste. Call ${labPhone} for rate and booking.`,
      links: [
        { label: 'Browse Lab Tests', to: '/tests' },
        { label: 'Book Home Sampling', to: '/home-health' },
      ],
      suggestions:
        lang === 'ur'
          ? ['لپڈ پروفائل کیا ہوتا ہے؟', 'شوگر / HbA1c ٹیسٹ']
          : ['Lipid profile kya hota hai?', 'Sugar / HbA1c test'],
    };
  }

  // 5. Lipid Profile / Cholesterol
  if (hasAny(msg, ['lipid', 'cholesterol', 'triglyceride']) || hasAny(msg, ['کولیسٹرول', 'لپڈ'])) {
    return {
      reply:
        lang === 'ur'
          ? `**Lipid Profile** دل اور خون کی نالیوں کی صحت کے لیے ہوتا ہے — اس میں ٹوٹل کولیسٹرول، HDL، LDL اور ٹرائی گلیسرائیڈز چیک کیے جاتے ہیں۔\n\n**نوٹ:** اس ٹیسٹ کے لیے عام طور پر **10 سے 12 گھنٹے خالی پیٹ** رہنا ضروری ہوتا ہے۔`
          : lang === 'roman'
            ? `**Lipid Profile** dil aur blood vessels ki sehat ke liye hota hai — is mein Total Cholesterol, HDL (achha cholesterol), LDL (bura cholesterol) aur Triglycerides check kiye jate hain.\n\n**Note:** Lipid Profile ke liye aam tor par **10–12 ghante khali pet (fasting)** rehna zaroori hota hai.`
            : `**Lipid Profile** measures Total Cholesterol, HDL, LDL, and Triglycerides to assess heart and vascular health.\n\n**Preparation:** Usually requires **10–12 hours of fasting** (water is allowed).`,
      links: [
        { label: 'Browse Lab Tests', to: '/tests' },
        { label: 'Book Home Sampling', to: '/home-health' },
      ],
      suggestions:
        lang === 'ur'
          ? ['خالی پیٹ کن ٹیسٹوں میں رہنا ہوتا ہے؟', 'گھر سے سیمپل کیسے بک کروں؟']
          : ['Fasting kin tests mein chahiye?', 'Ghar se sample kaise book karun?'],
    };
  }

  // 6. Sugar / HbA1c
  if (hasAny(msg, ['hba1c', 'sugar test', 'blood sugar', 'diabetes', 'glucose']) || hasAny(msg, ['شوگر', 'ذیابیطس'])) {
    return {
      reply:
        lang === 'ur'
          ? `**بلڈ شوگر اور HbA1c:**\n• **فاسٹنگ شوگر:** 8 سے 10 گھنٹے خالی پیٹ خون کا سیمپل۔\n• **رینڈم شوگر:** دن کے کسی بھی وقت۔\n• **HbA1c:** پچھلے 3 مہینے کی اوسط شوگر بتاتا ہے (اس کے لیے خالی پیٹ رہنا ضروری نہیں)۔\n\nکال: ${labPhone}`
          : lang === 'roman'
            ? `**Blood Sugar & HbA1c:**\n• **Fasting Sugar:** 8–10 ghante khali pet blood sample.\n• **Random Sugar:** Din ke kisi bhi waqt.\n• **HbA1c:** Pichle 3 mahine ki average sugar batata hai (is ke liye khali pet rehna zaroori nahi).\n\nCall: ${labPhone}`
            : `**Blood Sugar & HbA1c:**\n• **Fasting Glucose:** Requires 8–10 hours fasting.\n• **Random Glucose:** Can be taken anytime.\n• **HbA1c:** Shows your 3-month average blood sugar (no fasting required).`,
      links: [
        { label: 'Browse Lab Tests', to: '/tests' },
        { label: 'Book Home Sampling', to: '/home-health' },
      ],
      suggestions:
        lang === 'ur'
          ? ['دستیاب لیب ٹیسٹ', 'گھر سے سیمپل بکنگ']
          : ['Available lab tests', 'Home sample collection'],
    };
  }

  // 7. Thyroid
  if (hasAny(msg, ['thyroid', 'tsh', 't3', 't4']) || hasAny(msg, ['تھائیرائیڈ'])) {
    return {
      reply:
        lang === 'ur'
          ? `**Thyroid Profile (TSH, T3, T4)** گلے کے تھائیرائیڈ گلینڈ کے ہارمونز چیک کرنے کے لیے ہوتا ہے — وزن بڑھنے/کم ہونے، تھکان یا ہارمونل مسائل میں یہ ٹیسٹ کرایا جاتا ہے۔ ریٹ کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `**Thyroid Profile (TSH, T3, T4)** gale ke thyroid gland ke hormones check karne ke liye hota hai — wazan barhna/kam hona, thakan ya hormonal issues mein doctor yeh test likhte hain. Rate ke liye call karein: ${labPhone}`
            : `**Thyroid Profile (TSH, T3, T4)** checks thyroid hormone levels to diagnose hypo/hyperthyroidism. Call ${labPhone} for rate and home sampling.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }],
      suggestions: lang === 'ur' ? ['ہوم سیمپلنگ', 'دستیاب ڈاکٹرز'] : ['Home sample collection', 'Available doctors'],
    };
  }

  // 8. Dengue / Malaria / Typhoid / Hepatitis
  if (hasAny(msg, ['dengue', 'malaria', 'typhoid', 'widal', 'hepatitis']) || hasAny(msg, ['ڈینگی', 'ملیریا', 'ٹائیفائیڈ', 'ہیپاٹائٹس'])) {
    return {
      reply:
        lang === 'ur'
          ? `ہماری لیب میں **ڈینگی (NS1 / IgG / IgM)، ملیریا، ٹائیفائیڈ، اور ہیپاٹائٹس B و C** کے ٹیسٹ مکمل درستگی کے ساتھ کیے جاتے ہیں۔ گھر سے سیمپل کے لیے Home Health پر بک کریں یا کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `Hamari lab mein **Dengue (NS1 / IgG / IgM), Malaria, Typhoid, aur Hepatitis B & C** ke tests mukammal accuracy ke sath kiye jate hain. Ghar se sample ke liye Home Health par book karein ya call karein: ${labPhone}`
            : `We perform accurate **Dengue (NS1/IgG/IgM), Malaria, Typhoid, and Hepatitis B & C** tests, with home sample collection available. Call ${labPhone}.`,
      links: [
        { label: 'Book Home Sampling', to: '/home-health' },
        { label: 'Browse Lab Tests', to: '/tests' },
      ],
      suggestions: lang === 'ur' ? ['CBC ٹیسٹ کیا ہوتا ہے؟', 'رپورٹ کیسے ملے گی؟'] : ['CBC kya hota hai?', 'Report kaise milegi?'],
    };
  }

  // 9. Fasting / Preparation
  if (hasAny(msg, ['fasting', 'khali pet', 'khali pait', 'preparation', 'tayari', 'subah']) || hasAny(msg, ['خالی پیٹ', 'تیاری'])) {
    return {
      reply:
        lang === 'ur'
          ? `**ٹیسٹ کی تیاری (خالی پیٹ / Fasting):**\n• **فاسٹنگ بلڈ شوگر:** 8 سے 10 گھنٹے خالی پیٹ (صرف سادہ پانی پی سکتے ہیں)۔\n• **لپڈ پروفائل (کولیسٹرول):** 10 سے 12 گھنٹے خالی پیٹ۔\n• **CBC، LFT، RFT، HbA1c، تھائیرائیڈ:** عام طور پر خالی پیٹ رہنا ضروری نہیں۔\n\nصبح 7 بجے کے بعد ہوم سیمپلنگ بک کی جا سکتی ہے: ${labPhone}`
          : lang === 'roman'
            ? `**Test Preparation (Khali Pet / Fasting):**\n• **Fasting Blood Sugar:** 8–10 ghante khali pet (sirf sada pani pee sakte hain).\n• **Lipid Profile (Cholesterol):** 10–12 ghante khali pet.\n• **CBC, LFT, RFT, HbA1c, Thyroid:** Aam tor par khali pet rehna zaroori nahi.\n\nSubah 7 baje ke baad home sampling book ki ja sakti hai: ${labPhone}`
            : `**Test Preparation Guide:**\n• **Fasting Blood Sugar:** 8–10 hours fasting (plain water allowed).\n• **Lipid Profile:** 10–12 hours fasting.\n• **CBC, LFT, RFT, HbA1c, Thyroid:** Usually no fasting needed.`,
      links: [{ label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: lang === 'ur' ? ['دستیاب لیب ٹیسٹ', 'گھر سے سیمپل کیسے بک کروں؟'] : ['Available lab tests', 'Ghar se sample kaise book karun?'],
    };
  }

  // 10. Web Development
  if (hasAny(msg, ['web development', 'web devleopment', 'website kya', 'website banwani', 'ecommerce', 'e-commerce']) || hasAny(msg, ['ویب ڈویلپمنٹ', 'ویب سائٹ'])) {
    return {
      reply:
        lang === 'ur'
          ? `**ویب ڈویلپمنٹ (Web Development)** کا مطلب بزنس ویب سائٹس، ای کامرس اسٹورز، بکنگ پورٹلز اور کسٹم ڈیش بورڈز بنانا ہے (Frontend + Backend + Database)۔\n\nمیڈ ون کا آئی ٹی ونگ **Spirit Digital Solutions** تیز، جدید اور موبائل فرینڈلی ویب سائٹس اور کلینک/لیب پورٹلز بناتا ہے۔`
          : lang === 'roman'
            ? `**Web Development** ka matlab business websites, e-commerce stores, booking portals, aur custom dashboards banana hai (Frontend + Backend + Database).\n\nMed One ki IT wing **Spirit Digital Solutions** modern, fast aur mobile-friendly websites, clinic/lab portals aur custom software banati hai.`
            : `**Web Development** covers building modern websites, e-commerce stores, booking portals, and custom web apps (frontend, backend & databases).\n\n**Spirit Digital Solutions** (Med One's IT wing) builds responsive websites, healthcare portals, and custom software.`,
      links: [{ label: 'Explore Digital Services', to: '/digital-services' }],
      suggestions:
        lang === 'ur'
          ? ['کون سی آئی ٹی سروسز ہیں؟', 'SEO کیا ہوتا ہے؟', 'میڈ ون کیا ہے؟']
          : ['Konsi IT services hain?', 'SEO kya hota hai?', 'Med One kya hai?'],
    };
  }

  // 11. SEO
  if (hasAny(msg, ['seo kya', 'seo kia', 'what is seo', 'digital marketing']) || hasAny(msg, ['ایس ای او'])) {
    return {
      reply:
        lang === 'ur'
          ? `**SEO (Search Engine Optimization)** آپ کی ویب سائٹ کو گوگل سرچ میں اوپر لاتا ہے تاکہ زیادہ صارفین آپ کے کاروبار کو تلاش کر سکیں۔ Spirit Digital Solutions مکمل آن پیج، ٹیکنیکل اور لوکل SEO سروسز فراہم کرتا ہے۔`
          : lang === 'roman'
            ? `**SEO (Search Engine Optimization)** aap ki website ko Google search mein top par lata hai taake zyada customers aap ko dhoondh sakein. Spirit Digital Solutions On-Page, Technical, Local SEO aur Digital Marketing services deta hai.`
            : `**SEO (Search Engine Optimization)** boosts your website's Google ranking so more customers find you organically. Spirit Digital Solutions offers On-Page, Technical, and Local SEO.`,
      links: [{ label: 'Explore Digital Services', to: '/digital-services' }],
      suggestions:
        lang === 'ur'
          ? ['کون سی آئی ٹی سروسز ہیں؟', 'ویب ڈویلپمنٹ کیا ہوتا ہے؟']
          : ['Konsi IT services hain?', 'Web development kya hota hai?'],
    };
  }

  // 12. Med One Solutions (IT & Software House Overview)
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

  // 12b. General IT Knowledge: App Dev, Graphic Design, APIs, Databases, Cloud, Hosting, Cybersecurity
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

  // 12c. Security / Illegal requests (polite refusal)
  if (hasAny(msg, ['hack', 'hacking', 'malware', 'phishing', 'crack password', 'steal password', 'piracy', 'ddos'])) {
    return {
      reply:
        lang === 'ur'
          ? `معذرت، میں ہیکنگ، میلویئر، فیشنگ یا کسی بھی غیر قانونی سرگرمی میں مدد نہیں کر سکتا/سکتی۔ میں ویب سائٹ سیکیورٹی کے بنیادی اصولوں یا Med One Solutions کی سروسز کے بارے میں بتا سکتی ہوں۔`
          : lang === 'roman'
            ? `Maazrat, main hacking, malware, phishing ya kisi bhi ghair-qanooni kaam mein madad nahi kar sakti. Agar aap website security basics ya Med One Solutions ki services ke bare mein poochna chahein to zaroor poochein.`
            : `I can't help with hacking, malware, phishing, piracy, or unauthorized access. I can share general cybersecurity best practices or tell you about Med One Solutions' services instead.`,
      links: [],
      suggestions: ['Med One Solutions', 'Web development kya hota hai?'],
    };
  }

  // 13. Medical Services Overview
  if (hasAny(msg, ['medical service', 'konsi medical', 'kaunsi medical', 'lab service', 'medical ki']) || hasAny(msg, ['میڈیکل سروسز'])) {
    const svcLines = (services || []).slice(0, 6).map((s) => `• ${s.name}${s.description ? ` — ${s.description}` : ''}`).join('\n');
    return {
      reply:
        lang === 'ur'
          ? `**${labName}** یہ میڈیکل اور ڈائیگناسٹک سروسز فراہم کرتا ہے:\n${svcLines || '• مکمل بلڈ اور ڈائیگناسٹک ٹیسٹ\n• الٹراساؤنڈ\n• آپریشن کی سہولیات\n• گھر سے سیمپل کلیکشن\n• ہوم انجیکشن سروس\n• رپورٹس اور ادویات کی ہوم ڈلیوری'}\n• ماہر ڈاکٹرز کلینکس\n\nفون: ${labPhone}`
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

  // 14. Pregnancy / Ultrasound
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

  // 15. Vitamin / Weakness / Hair Fall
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

  // 16. Fever / Infection / Jaundice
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

  // 17. Discounts / Packages / Payments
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

  // 18. Domain / Hosting / Mobile App / Custom Pricing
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

  // 19. Urine R/E & UTI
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

  // 20. Stool / H. Pylori / Stomach & Ulcer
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

  // 21. ESR, CRP, RA Factor & Joint Pain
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

  // 22. Blood Group & Cross Match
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

  // 23. Hormones, PCOS & Fertility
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

  // 24. Heart / Chest / ECG / X-Ray / Visa Medical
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

  // 25. Hygiene, Needle Safety & Child Sampling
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

const STATUS_STEP_LABELS = {
  new: '1/5 Requested — Awaiting dispatch',
  contacted: '1/5 Requested — Team contacted you',
  assigned: '2/5 Rider Assigned — On the way',
  sample_collected: '3/5 Sample Collected — Heading to lab',
  in_progress: '4/5 Lab Processing — Running analysis',
  review: '4/5 Lab Processing — Final verification',
  done: '5/5 Complete — Check Portal for report',
  cancelled: 'Cancelled — Call reception for details',
};

const CONTEXT_FOLLOWUP_TOPICS = ['cbc', 'lft', 'rft', 'lipid', 'cholesterol', 'hba1c', 'sugar', 'thyroid', 'dengue', 'typhoid', 'malaria', 'urine', 'hepatitis'];

export function resolveContextualMessage(rawMessage, normalizedMsg, history) {
  if (!Array.isArray(history) || history.length === 0) return normalizedMsg;
  const isShortFollowup =
    normalizedMsg.split(/\s+/).length <= 5 &&
    hasAny(normalizedMsg, ['price', 'rate', 'cost', 'fee', 'qeemat', 'keemat', 'fasting', 'khali pet', 'timing', 'kitni', 'kitna', 'kya hai', 'is ki', 'iska', 'iski', 'more']);
  if (!isShortFollowup) return normalizedMsg;

  const alreadyHasTopic = CONTEXT_FOLLOWUP_TOPICS.some((t) => normalizedMsg.includes(t));
  if (alreadyHasTopic) return normalizedMsg;

  for (let i = history.length - 1; i >= 0; i -= 1) {
    const prevText = String(history[i]?.text || '').toLowerCase();
    const matchedTopic = CONTEXT_FOLLOWUP_TOPICS.find((t) => prevText.includes(t));
    if (matchedTopic) {
      return `${matchedTopic} ${normalizedMsg}`;
    }
  }
  return normalizedMsg;
}

export async function handleChatMessage(req, res, next) {
  try {
    const rawMessage = String(req.body?.message || '').trim();
    const forcedLang = String(req.body?.lang || '').trim();
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    if (!rawMessage) {
      return res.status(400).json({ error: 'Message is required' });
    }
    if (rawMessage.length > 500) {
      return res.status(400).json({ error: 'Message is too long (max 500 characters)' });
    }

    const lang = detectLang(rawMessage, forcedLang);
    const normalized = normalizeChatText(rawMessage);
    const msg = resolveContextualMessage(rawMessage, normalized, history);

    const { settings, services } = await getPublicSiteContent();
    const labName = settings?.name || 'Med One Lab';
    const labPhone = settings?.phone || '0321 4790619';
    const labHours = settings?.hours || 'Call for hours';
    const labAddress = settings?.address || 'Lahore, Pakistan';
    const labEmail = settings?.email || '';
    const labTagline = settings?.tagline || 'Healthcare & Digital Solutions Under One Roof';

    // -1. Live Patient Sample Status Lookup right inside chat (e.g., PAT-1234)
    const patMatch = /\b(PAT-\d{3,8})\b/i.exec(rawMessage);
    if (patMatch) {
      const code = patMatch[1].toUpperCase();
      try {
        const user = await findUserByCode(code);
        if (!user || user.role !== 'patient') {
          return res.json({
            reply:
              lang === 'ur'
                ? `معذرت، Patient ID **${code}** سسٹم میں نہیں ملا۔ براہِ کرم درست ID چیک کریں یا **${labPhone}** پر کال کریں۔`
                : `Patient ID **${code}** was not found. Please check your ID or call **${labPhone}** for help.`,
            links: [{ label: 'Open Sample Tracker', to: '/home-health' }],
            suggestions: ['Book home sampling', 'Contact reception'],
          });
        }
        const [reqs, reports] = await Promise.all([
          listServiceRequests({ patientUserId: user.id }),
          listLabReports({ patientUserId: user.id }),
        ]);
        const latest = reqs[0] || null;
        const statusKey = latest?.status || 'new';
        const reportReady = reports.some((r) => r.status === 'ready');
        const stepLabel = STATUS_STEP_LABELS[statusKey] || STATUS_STEP_LABELS.new;
        recordChatLog({ message: rawMessage, lang, matched: true }).catch(() => {});
        return res.json({
          reply:
            lang === 'ur'
              ? `🧪 **لائیو سیمپل اسٹیٹس (${code}):**\n• **اسٹیج:** ${stepLabel}\n• **رپورٹ اسٹیٹس:** ${reportReady ? '✅ PDF رپورٹ تیار ہے (/portal پر ڈاؤن لوڈ کریں)' : '⏳ لیب میں پروسیس ہو رہی ہے'}\n\nمکمل تفصیل کے لیے \`/home-health\` ٹریکر یا \`/portal\` دیکھیں۔`
              : `🧪 **Live Sample Status for ${code}:**\n• **Stage:** ${stepLabel}\n• **Report Status:** ${reportReady ? '✅ Ready — Sign in on /portal to download PDF' : '⏳ In progress'}\n\nOpen \`/portal\` with your ID & PIN to download reports.`,
          links: [
            { label: 'Open Patient Portal', to: '/portal' },
            { label: 'Live Tracker Page', to: '/home-health' },
          ],
          suggestions: ['How to get my report?', 'Forgot PIN?'],
        });
      } catch {
        // Fall through to standard tracker guidance if DB lookup fails
      }
    }

    // 0. Knowledge-base Q&A
    const kbMatch = matchKnowledgeTopic(msg, lang, settings, services, rawMessage);
    if (kbMatch) {
      recordChatLog({ message: rawMessage, lang, matched: true }).catch(() => {});
      if (lang === 'ur' && !kbMatch.speechFallback) {
        const romanAlt = matchKnowledgeTopic(msg, 'roman', settings, services, rawMessage);
        if (romanAlt?.reply) kbMatch.speechFallback = romanAlt.reply;
      }
      return res.json(kbMatch);
    }

    // 1. Greetings
    if (/^(hi|hello|hey|salam|assalam|aoa|assalamualaikum|good morning|good evening)\b/i.test(msg) || hasAny(rawMessage, ['سلام', 'السلام'])) {
      const reply =
        lang === 'ur'
          ? `وعلیکم السلام! **${labName}** میں خوش آمدید۔ آپ مجھ سے لیب ٹیسٹ کی قیمت، ہوم سیمپلنگ، ڈاکٹرز کے اوقات، یا پورٹل سے رپورٹ ڈاؤن لوڈ کرنے کے بارے میں کچھ بھی پوچھ سکتے ہیں۔`
          : lang === 'roman'
            ? `Walaikum Assalam! **${labName}** mein khush amdeed. Aap mujh se lab tests ki price, home sample collection, doctors ki timings, IT services, ya report download karne ke bare mein kuch bhi pooch sakte hain.`
            : `Assalam-o-Alaikum! Welcome to **${labName}**. Ask me about lab test prices, home sample collection, specialist doctors, IT services, or downloading reports from the Portal.`;

      return res.json({
        reply,
        links: [
          { label: 'Browse Lab Tests', to: '/tests' },
          { label: 'Home Sampling', to: '/home-health' },
        ],
        suggestions:
          lang === 'roman'
            ? ['Ma new user hun / Guide karein', 'Med One kya hai?', 'Available lab tests', 'Ghar se sample kaise book karun?']
            : ['I am a new user / Guide me', 'What is Med One?', 'Available lab tests', 'Home sample collection'],
      });
    }

    // 2. Thanks
    if (hasAny(msg, ['thank', 'shukriya', 'shukria', 'meherbani', 'jazakallah']) || hasAny(rawMessage, ['شکریہ'])) {
      const reply =
        lang === 'ur'
          ? `آپ کا بہت شکریہ! اگر کوئی اور سوال ہو تو ضرور پوچھیں یا ${labPhone} پر رابطہ کریں۔`
          : lang === 'roman'
            ? `Aap ka shukriya! Koi aur sawal ho to zaroor poochein ya ${labPhone} par call karein.`
            : `You're welcome! Feel free to ask if you need anything else, or call us at ${labPhone}.`;
      return res.json({ reply, links: [], suggestions: ['Available lab tests', 'Home sample collection'] });
    }

    // 3. Home sampling / injection / delivery
    if (
      hasAny(msg, ['home sampl', 'home collect', 'ghar', 'ghr', 'home health', 'home visit', 'book sample', 'sample collect', 'home test', 'injection', 'home delivery']) ||
      hasAny(rawMessage, ['گھر', 'سیمپل', 'ہوم', 'انجیکشن'])
    ) {
      const reply =
        lang === 'ur'
          ? `**گھر سے سیمپل (Home Sampling)** بک کرنے کا طریقہ:\n1. Home Health پیج کھولیں۔\n2. اپنا نام، فون، پتہ اور وقت درج کریں۔\n3. فارم سبمٹ ہوتے ہی آپ کو خودکار **Patient Portal ID (PAT-xxxx) اور PIN** مل جائے گا جس سے آپ بعد میں اپنی PDF رپورٹ ڈاؤن لوڈ کر سکیں گے۔\n\nفوری بکنگ: ${labPhone}`
          : lang === 'roman'
            ? `**Home Sample Collection** book karne ka asaan tareeqa:\n1. Home Health page kholein.\n2. Apna naam, phone, address aur preferred time likhein.\n3. Request submit karte hi aap ko **auto-generated Patient Portal ID (PAT-xxxx) aur PIN** mil jayega — is se aap Portal par apni PDF report download kar sakein ge!\n\nDirect call: ${labPhone}`
            : `**How to book Home Sample Collection:**\n1. Open the Home Health page.\n2. Enter your name, phone number, address, and preferred time.\n3. Right after submitting, you automatically receive your **Patient Portal ID (PAT-xxxx) & PIN** to track status and download your PDF report!\n\nCall: ${labPhone}`;

      return res.json({
        reply,
        links: [
          { label: 'Request Home Sampling', to: '/home-health' },
          { label: 'Browse Tests', to: '/tests' },
        ],
        suggestions: lang === 'roman' ? ['Report kaise milegi?', 'Available lab tests', 'Lab kahan hai?'] : ['How to get my report?', 'Available lab tests'],
      });
    }

    // 4. Reports / Portal / Login help
    if (
      hasAny(msg, ['report', 'portal', 'login', 'pin', 'user id', 'password', 'download', 'result', 'results']) ||
      hasAny(rawMessage, ['رپورٹ', 'پورٹل', 'لاگ ان'])
    ) {
      const reply =
        lang === 'ur'
          ? `اپنی لیب رپورٹ دیکھنے یا ڈاؤن لوڈ کرنے کے لیے:\n1. **Unified Portal (/portal)** کھولیں۔\n2. اپنا **PAT-xxxx User ID اور PIN** درج کریں (جو ہوم سیمپلنگ بکنگ کے وقت یا Admin سے ملا ہو)۔\n3. "My Lab Reports" میں جا کر PDF ڈاؤن لوڈ کریں۔\n\nمدد کے لیے کال کریں: ${labPhone}`
          : lang === 'roman'
            ? `Apni lab report dekhne ya download karne ke liye:\n1. **Unified Portal (/portal)** kholein.\n2. Apna **PAT-xxxx User ID aur PIN** enter karein (jo booking ke waqt screen par mila tha ya Admin ne diya tha).\n3. **"My Lab Reports"** mein ja kar PDF download karein.\n\nAgar ID ya PIN bhool gaye hain to reception par call karein: ${labPhone}`
            : `To view or download your lab reports:\n1. Open the **Unified Portal (/portal)**.\n2. Enter your **PAT-xxxx User ID and PIN** (auto-generated on booking or issued by Admin).\n3. Open **"My Lab Reports"** to download your PDF.\n\nNeed help? Call ${labPhone}.`;

      return res.json({
        reply,
        links: [
          { label: 'Open Portal Login', to: '/portal' },
          { label: 'Contact Reception', to: '/contact' },
        ],
        suggestions: lang === 'roman' ? ['Ghar se sample kaise book karun?', 'Doctors ki timings'] : ['Home sample collection', 'Available doctors'],
      });
    }

    // 5. Doctors / Appointments
    if (
      hasAny(msg, ['doctor', 'doctors', 'docter', 'dr ', 'dr.', 'specialist', 'appointment', 'consult', 'clinic', 'physician', 'daktar', 'tabib', 'child', 'skin', 'pediatric', 'dermatology', 'gastro']) ||
      hasAny(rawMessage, ['ڈاکٹر', 'معائنہ', 'اپائنٹمنٹ'])
    ) {
      const doctors = await listActiveDoctors().catch(() => []);
      const terms = extractSearchTerms(msg).filter((t) => !['doctor', 'doctors', 'docter', 'dr', 'specialist', 'daktar', 'tabib', 'appointment', 'clinic'].includes(t));
      const matched = terms.length
        ? doctors.filter((d) =>
            terms.some((t) =>
              `${d.name} ${d.specialty} ${d.qualification}`.toLowerCase().includes(t)
            )
          )
        : doctors;

      const list = (matched.length ? matched : doctors).slice(0, 6);
      if (list.length > 0) {
        const lines = list.map((d) => {
          if (lang === 'ur' && d.name_ur) {
            return `• **${d.name_ur}** (${d.specialty_ur || d.specialty})${d.timings_ur || d.timings ? ` — ${d.timings_ur || d.timings}` : ''}`;
          }
          return `• **${d.name}** (${d.specialty})${d.timings ? ` — ${d.timings}` : ''}`;
        });

        const header =
          lang === 'ur'
            ? 'ہمارے ماہر ڈاکٹرز:'
            : lang === 'roman'
              ? 'Hamare specialist doctors ki details:'
              : 'Here are our specialist doctors:';

        return res.json({
          reply: `${header}\n${lines.join('\n')}\n\n${lang === 'ur' ? `اپائنٹمنٹ کے لیے Doctors پیج دیکھیں یا ${labPhone} پر کال کریں۔` : lang === 'roman' ? `Appointment ke liye Doctors page dekhein ya ${labPhone} par call karein.` : `Visit the Doctors page or call ${labPhone} to book an appointment.`}`,
          links: [
            { label: 'View All Doctors', to: '/doctors' },
            { label: 'Book Appointment', to: '/contact' },
          ],
          suggestions: lang === 'ur' ? ['گھر سے سیمپل بکنگ', 'دستیاب لیب ٹیسٹ'] : ['Home sample collection', 'Available lab tests'],
        });
      }

      return res.json({
        reply:
          lang === 'ur'
            ? `ہمارے کلینک میں ماہر ڈاکٹرز (میڈیکل اسپیشلسٹ، چائلڈ اسپیشلسٹ، اسکن اسپیشلسٹ وغیرہ) دستیاب ہیں۔ اوقات اور اپائنٹمنٹ کے لیے **Doctors** پیج دیکھیں یا **${labPhone}** پر کال کریں۔`
            : lang === 'roman'
              ? `Hamare clinic mein specialist doctors available hain. Timings aur appointment ke liye **Doctors** page dekhein ya **${labPhone}** par call karein.`
              : `Specialist doctors are available at ${labName}. View the **Doctors** page or call **${labPhone}** for timings and appointments.`,
        links: [
          { label: 'View All Doctors', to: '/doctors' },
          { label: 'Book Appointment', to: '/contact' },
        ],
        suggestions: lang === 'ur' ? ['دستیاب لیب ٹیسٹ', 'لیب کہاں ہے؟'] : ['Available lab tests', 'Lab timings & location'],
      });
    }

    // 6. Branches / Locations / Timings / Contact
    if (
      hasAny(msg, ['timing', 'time', 'hours', 'open', 'close', 'waqt', 'kab', 'khula', 'band', 'address', 'location', 'kahan', 'kidhar', 'pata', 'branch', 'branches', 'shakh', 'phone', 'call', 'whatsapp', 'contact', 'number', 'rabta', 'email']) ||
      hasAny(rawMessage, ['وقت', 'ٹائمنگ', 'پتہ', 'کہاں', 'برانچ', 'فون', 'نمبر', 'رابطہ'])
    ) {
      const branches = await getBranches().catch(() => []);
      const branchLines = branches.slice(0, 4).map((b) => `• ${b.name} (${b.city}): ${b.address}${b.phone ? ` | ${b.phone}` : ''}`);
      const branchText = branchLines.length ? `\n\nBranches:\n${branchLines.join('\n')}` : '';

      const reply =
        lang === 'ur'
          ? `**${labName}** کی تفصیلات:\n• پتہ: ${labAddress}\n• اوقات: ${labHours}\n• فون / واٹس ایپ: ${labPhone}${labEmail ? `\n• ای میل: ${labEmail}` : ''}${branchText}`
          : lang === 'roman'
            ? `**${labName}** ki maloomat:\n• **Address:** ${labAddress}\n• **Timings:** ${labHours}\n• **Phone / WhatsApp:** ${labPhone}${labEmail ? `\n• **Email:** ${labEmail}` : ''}${branchText}`
            : `**${labName}** Details:\n• **Address:** ${labAddress}\n• **Hours:** ${labHours}\n• **Phone / WhatsApp:** ${labPhone}${labEmail ? `\n• **Email:** ${labEmail}` : ''}${branchText}`;

      return res.json({
        reply,
        externalLinks: [
          {
            label: '📍 Google Maps Route',
            href: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(labAddress)}`,
          },
        ],
        links: [
          { label: 'View Branches', to: '/branches' },
          { label: 'Contact Us', to: '/contact' },
        ],
        suggestions: lang === 'roman' ? ['Available lab tests', 'Available doctors'] : ['Available lab tests', 'Available doctors'],
      });
    }

    // 7. Lab Tests List (explicit test list / available tests)
    if (
      hasAny(msg, ['test list', 'tests list', 'all test', 'all tests', 'available test', 'available lab test', 'lab test', 'lab tests', 'test batao', 'tests batao', 'test ki list', 'konsy test', 'kaunse test', 'sub test', 'sab test']) ||
      hasAny(rawMessage, ['دستیاب لیب ٹیسٹ', 'ٹیسٹ لسٹ', 'ٹیسٹ بتا'])
    ) {
      const sampleTests = await getTests({ search: '', category: null, limit: 10, page: 1 }).catch(() => ({ items: [] }));
      const items = sampleTests.items || [];
      const testLines = items.map(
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

      return res.json({
        reply: `${header}\n${(testLines.length ? testLines : fallbackTests).join('\n')}\n\n${lang === 'ur' ? `مکمل فہرست اور ریٹس کے لیے Tests پیج دیکھیں یا ${labPhone} پر کال کریں۔` : lang === 'roman' ? `Complete list aur rates ke liye **Tests** page dekhein ya **${labPhone}** par call karein.` : `View the full catalog on the **Tests** page or call **${labPhone}**.`}`,
        links: [
          { label: 'Browse All Tests', to: '/tests' },
          { label: 'Book Home Sampling', to: '/home-health' },
        ],
        suggestions: lang === 'ur' ? ['گھر سے سیمپل کیسے بک کروں؟', 'دستیاب ڈاکٹرز'] : ['Ghar se sample kaise book karun?', 'Available doctors'],
      });
    }

    // 7b. About / Lab Services / Ultrasound
    if (
      hasAny(msg, ['about', 'service', 'services', 'offer', 'facility', 'facilities', 'category', 'categories', 'kon kon', 'kaun kaun', 'kya kya', 'ultrasound', 'operation']) ||
      hasAny(rawMessage, ['سروسز', 'سہولیات', 'کون کون', 'الٹراساؤنڈ'])
    ) {
      const [categories, sampleTests] = await Promise.all([
        getCategories().catch(() => []),
        getTests({ search: '', category: null, limit: 8, page: 1 }).catch(() => ({ items: [] })),
      ]);

      const serviceLines = (services || []).slice(0, 6).map((s) => `• ${s.name}${s.description ? ` — ${s.description}` : ''}`);
      const catNames = categories.slice(0, 6).map((c) => c.name).join(', ');
      const testLines = (sampleTests.items || []).map(
        (t) => `• **${t.name}**${t.short_name ? ` (${t.short_name})` : ''} — Rs. ${Number(t.price || 0).toLocaleString()} (${t.turnaround || 'Same day'})`
      );

      const reply =
        lang === 'ur'
          ? `**${labName}** (${labTagline})\nپتہ: ${labAddress}\nفون: ${labPhone}\n\nسروسز:\n${serviceLines.join('\n')}${testLines.length ? `\n\nدستیاب ٹیسٹ:\n${testLines.join('\n')}` : ''}`
          : lang === 'roman'
            ? `**${labName}** — ${labTagline}\nAddress: ${labAddress}\nPhone: ${labPhone}\n\n**Services:**\n${serviceLines.join('\n')}${catNames ? `\n\n**Categories:** ${catNames}` : ''}${testLines.length ? `\n\n**Catalog Tests:**\n${testLines.join('\n')}` : ''}`
            : `**${labName}** — ${labTagline}\nAddress: ${labAddress}\nPhone: ${labPhone}\n\n**Services:**\n${serviceLines.join('\n')}${catNames ? `\n\n**Test Categories:** ${catNames}` : ''}${testLines.length ? `\n\n**Available Tests:**\n${testLines.join('\n')}` : ''}`;

      return res.json({
        reply,
        links: [
          { label: 'View Lab Services', to: '/lab-services' },
          { label: 'Browse All Tests', to: '/tests' },
          { label: 'About Med One', to: '/about' },
        ],
        suggestions: ['Home sample collection', 'Available doctors', 'Lab timings & location'],
      });
    }

    // 8. Search Lab Tests in MySQL
    const rawTerms = extractSearchTerms(msg);
    const expandedTerms = [];
    for (const term of rawTerms) {
      expandedTerms.push(term);
      if (TEST_SYNONYMS[term]) {
        expandedTerms.push(...TEST_SYNONYMS[term]);
      }
    }

    if (expandedTerms.length > 0) {
      const allTests = await getTests({ search: '', category: null, limit: 50, page: 1 });
      const items = allTests.items || [];
      const matched = items.filter((t) => {
        const hay = `${t.name} ${t.short_name || ''} ${t.category || ''} ${t.sample_type || ''}`.toLowerCase();
        return expandedTerms.some((term) => hay.includes(term));
      });

      if (matched.length > 0) {
        const top = matched.slice(0, 4);
        const lines = top.map(
          (t) =>
            `• **${t.name}**${t.short_name ? ` (${t.short_name})` : ''} — Rs. ${Number(t.price || 0).toLocaleString()} | Sample: ${t.sample_type || 'Standard'} | Report: ${t.turnaround || 'Same day'}`
        );
        const links = top.slice(0, 2).map((t) => ({
          label: `View ${t.short_name || t.name}`,
          to: `/tests/${t.id}`,
        }));
        links.push({ label: 'All Lab Tests', to: '/tests' });

        const header =
          lang === 'roman'
            ? 'Hamari lab mein yeh test available hai:'
            : lang === 'ur'
              ? 'ہماری لیب میں یہ ٹیسٹ دستیاب ہے:'
              : 'Here is what I found in our test catalog:';

        return res.json({
          reply: `${header}\n${lines.join('\n')}`,
          cartTests: top.map((t) => ({
            id: t.id,
            name: t.name,
            price: t.price,
            turnaround: t.turnaround || 'Same Day',
          })),
          links,
          suggestions: lang === 'roman' ? ['Ghar se sample book karein', 'Report kaise milegi?'] : ['Book home sampling', 'How to get my report?'],
        });
      }

      if (hasAny(msg, ['test', 'price', 'rate', 'fees', 'qeemat', 'keemat', 'cbc', 'sugar', 'blood', 'urine', 'thyroid', 'lipid', 'hb', 'lft', 'rft'])) {
        const listed = items.slice(0, 4).map((t) => `• **${t.name}**${t.short_name ? ` (${t.short_name})` : ''} — Rs. ${Number(t.price || 0).toLocaleString()}`).join('\n');
        const reply =
          lang === 'roman'
            ? `Yeh specific test abhi online catalog mein listed nahi hai, lekin hamari lab complete blood tests aur diagnostics karti hai. Rate ke liye call karein: ${labPhone}${listed ? `\n\n**Online catalog mein maujood tests:**\n${listed}` : ''}`
            : `That specific test is not listed in the online catalog yet, though our lab performs complete blood & diagnostic tests. Call ${labPhone} for the exact rate.${listed ? `\n\n**Currently listed online:**\n${listed}` : ''}`;

        return res.json({
          reply,
          links: [
            { label: 'Browse Test Catalog', to: '/tests' },
            { label: 'Contact / Ask Rate', to: '/contact' },
          ],
          suggestions: ['Home sample collection', 'Available doctors'],
        });
      }
    }

    // 9. Helpful Fallback (with WhatsApp handoff flag for unseen questions)
    recordChatLog({ message: rawMessage, lang, matched: false }).catch(() => {});
    const fallbackReply =
      lang === 'ur'
        ? `اس سوال کا تفصیلی جواب ہماری ٹیم آپ کو براہِ راست دے سکتی ہے۔ آپ **${labPhone}** پر کال کریں یا نیچے **WhatsApp** بٹن سے اپنا سوال بھیجیں:\n\nیا مجھ سے پوچھیں:\n• لیب ٹیسٹ کی قیمت (CBC، LFT، Sugar)\n• گھر سے سیمپل بکنگ\n• ڈاکٹرز کے اوقات اور IT سروسز`
        : lang === 'roman'
          ? `Is sawal ka exact jawab hamari team aap ko direct de sakti hai — aap **${labPhone}** par call karein ya neeche **WhatsApp** par apna sawal bhejein.\n\nYa mujh se pooch sakte hain:\n• Med One aur iski Medical ya IT services\n• Tests ki price aur details (LFT, CBC, Sugar)\n• Ghar se sample collection aur Portal reports`
          : `Our team can answer this directly at **${labPhone}** or via **WhatsApp** below.\n\nYou can also ask me about:\n• Med One Medical & IT Services\n• Lab test prices & explanations (CBC, LFT, Lipid, Sugar)\n• Home sample collection & Portal reports`;

    return res.json({
      reply: fallbackReply,
      whatsappPrompt: rawMessage,
      links: [
        { label: 'Browse Test Catalog', to: '/tests' },
        { label: 'Home Sampling', to: '/home-health' },
        { label: 'Portal Login', to: '/portal' },
      ],
      suggestions:
        lang === 'ur'
          ? ['میڈ ون کیا ہے؟', 'کون سی آئی ٹی سروسز ہیں؟', 'CBC ٹیسٹ کیا ہوتا ہے؟', 'گھر سے سیمپل کیسے بک کروں؟']
          : lang === 'roman'
            ? ['Med One kya hai?', 'Konsi IT services hain?', 'CBC kya hota hai?', 'Ghar se sample kaise book karun?']
            : ['What is Med One?', 'Available lab tests', 'Home sample collection', 'Available doctors'],
    });
  } catch (error) {
    next(error);
  }
}
