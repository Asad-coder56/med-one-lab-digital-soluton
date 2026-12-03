const ROUTE_SPEECH_MAP = [
  ['/home-health', 'Home Health page'],
  ['/lab-services', 'Lab Services page'],
  ['/digital-services', 'Digital Services page'],
  ['/employee/clock', 'Employee Clock page'],
  ['/portal', 'Portal page'],
  ['/tests', 'Tests page'],
  ['/doctors', 'Doctors page'],
  ['/branches', 'Branches page'],
  ['/contact', 'Contact page'],
  ['/about', 'About page'],
  ['/admin', 'Admin Console'],
];

const URDU_WORD_MAP = [
  ['وعلیکم السلام', 'Walaikum Assalam'],
  ['السلام علیکم', 'Assalam o Alaikum'],
  ['میڈ ون لیب', 'Med One Lab'],
  ['میڈ ون', 'Med One'],
  ['خوش آمدید', 'khush amdeed'],
  ['شکریہ', 'shukriya'],
  ['معذرت', 'maazrat'],
  ['براہِ کرم', 'barah e karam'],
  ['براہ کرم', 'barah e karam'],
  ['گھر سے سیمپل', 'ghar se sample'],
  ['ہوم سیمپلنگ', 'home sampling'],
  ['رپورٹس', 'reports'],
  ['رپورٹ', 'report'],
  ['ٹیسٹوں', 'tests'],
  ['ٹیسٹ', 'test'],
  ['ڈاکٹرز', 'doctors'],
  ['ڈاکٹر', 'doctor'],
  ['مریض', 'mareez'],
  ['پورٹل', 'Portal'],
  ['فون', 'phone'],
  ['واٹس ایپ', 'WhatsApp'],
  ['ای میل', 'email'],
  ['پتہ', 'address'],
  ['اوقات', 'timings'],
  ['قیمت', 'price'],
  ['ریٹ', 'rate'],
  ['لاہور', 'Lahore'],
  ['پاکستان', 'Pakistan'],
  ['خالی پیٹ', 'khali pet'],
  ['بخار', 'bukhar'],
  ['شوگر', 'sugar'],
  ['جگر', 'jigar'],
  ['گردے', 'gurde'],
  ['گردوں', 'gurdoun'],
  ['خون', 'khoon'],
  ['پیشاب', 'peshab'],
  ['الٹراساؤنڈ', 'ultrasound'],
  ['کال کریں', 'call karein'],
  ['دستیاب', 'available'],
  ['ہیلتھ', 'health'],
  ['سروسز', 'services'],
  ['اپائنٹمنٹ', 'appointment'],
  ['بکنگ', 'booking'],
  ['مکمل', 'mukammal'],
  ['تفصیلات', 'details'],
  ['نیویگیشن', 'navigation'],
  ['راستہ', 'raasta'],
  ['گوگل میپ', 'Google Map'],
  ['ہیں', 'hain'],
  ['ہے', 'hai'],
  ['اور', 'aur'],
  ['یا', 'ya'],
  ['کے لیے', 'ke liye'],
  ['میں', 'mein'],
  ['کی', 'ki'],
  ['کے', 'ke'],
  ['کا', 'ka'],
  ['کو', 'ko'],
  ['سے', 'se'],
  ['پر', 'par'],
];

const URDU_CHAR_MAP = {
  'آ': 'aa', 'ا': 'a', 'أ': 'a', 'ب': 'b', 'پ': 'p', 'ت': 't', 'ٹ': 't', 'ث': 's',
  'ج': 'j', 'چ': 'ch', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ڈ': 'd', 'ذ': 'z', 'ر': 'r',
  'ڑ': 'r', 'ز': 'z', 'ژ': 'zh', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'z', 'ط': 't',
  'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ک': 'k', 'گ': 'g', 'ل': 'l',
  'م': 'm', 'ن': 'n', 'ں': 'n', 'و': 'o', 'ہ': 'h', 'ھ': 'h', 'ۃ': 't', 'ء': '',
  'ی': 'i', 'ے': 'e', 'ئ': 'y', 'ؤ': 'o', '،': ',', '۔': '.', '؟': '?',
};

/**
 * Convert Urdu script into English-TTS-readable phonetic text while keeping
 * English words, digits, and route expansions intact.
 */
export function transliterateUrduForSpeech(text) {
  let out = String(text || '');
  for (const [ur, roman] of URDU_WORD_MAP) {
    out = out.split(ur).join(` ${roman} `);
  }
  out = out.replace(/[\u064B-\u065F\u0670]/g, ''); // strip Arabic diacritics
  out = out.replace(/[\u0600-\u06FF]/g, (ch) => URDU_CHAR_MAP[ch] ?? '');
  return out.replace(/\s{2,}/g, ' ').trim();
}

/**
 * Clean markdown, raw underscores, slashes, emojis, and route tokens
 * so browser Text-to-Speech reads responses naturally.
 */
export function formatTextForSpeech(rawText) {
  let text = String(rawText || '');

  // Remove emojis & pictographic symbols
  try {
    text = text.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, ' ');
  } catch {
    text = text.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ');
  }

  // Expand known route paths cleanly before stripping slashes/backticks
  for (const [route, spoken] of ROUTE_SPEECH_MAP) {
    text = text.split(route).join(` ${spoken} `);
  }

  // Make portal ID placeholders and currency natural to hear
  text = text
    .replace(/\bPAT-xxxx\b/gi, 'Patient ID')
    .replace(/\bDOC-xxxx\b/gi, 'Doctor ID')
    .replace(/\bSTF-xxxx\b/gi, 'Staff ID')
    .replace(/\bFLD-xxxx\b/gi, 'Field Staff ID')
    .replace(/\bDIG-xxxx\b/gi, 'Digital ID')
    .replace(/\bRs\.?\s*/g, 'Rupees ')
    .replace(/\bDr\.?\s+/g, 'Doctor ');

  // Convert arrows, pipes, and bullet points to gentle pauses
  text = text
    .replace(/[→➔➜•|]/g, ', ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`#~^\\/<>{}[\]]+/g, ' ')
    .replace(/_+/g, ' ')
    .replace(/(\d+)\s*[–-]\s*(\d+)/g, '$1 to $2')
    .replace(/\n+/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .replace(/([.,])\s*([.,])+/g, '$1 ')
    .trim();

  return text;
}

/**
 * Split long speech text into <=160-char sentence chunks to avoid Chrome's 15s TTS cutoff bug.
 */
export function splitSpeechChunks(text, maxLen = 160) {
  const clean = String(text || '').trim();
  if (!clean) return [];
  const rawParts = clean.split(/(?<=[.!?۔])\s+/);
  const chunks = [];
  let current = '';

  for (const part of rawParts) {
    if (!part) continue;
    if ((current ? `${current} ${part}` : part).length <= maxLen) {
      current = current ? `${current} ${part}` : part;
    } else {
      if (current) chunks.push(current);
      if (part.length <= maxLen) {
        current = part;
      } else {
        const words = part.split(/\s+/);
        let sub = '';
        for (const w of words) {
          if ((sub ? `${sub} ${w}` : w).length <= maxLen) {
            sub = sub ? `${sub} ${w}` : w;
          } else {
            if (sub) chunks.push(sub);
            sub = w;
          }
        }
        current = sub;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function pickBestVoice(voices, isUrdu) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  if (isUrdu) {
    // Only return a genuine Urdu voice; if none is installed, caller falls back to Roman/phonetic speech
    return voices.find((v) => /^ur([-_]|$)/i.test(v.lang)) || null;
  }
  return (
    voices.find((v) => /en[-_]GB|en[-_]US|en[-_]IN/i.test(v.lang) && /natural|google|zira|david|mark|aria|jenny/i.test(v.name)) ||
    voices.find((v) => /^en[-_](PK|IN|GB|US)/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    voices[0]
  );
}
