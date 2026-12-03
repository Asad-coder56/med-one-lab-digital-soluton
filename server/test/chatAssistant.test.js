import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectLang,
  matchKnowledgeTopic,
  resolveContextualMessage,
} from '../controllers/chatController.js';
import { normalizeChatText } from '../utils/chatGuides.js';
import {
  formatTextForSpeech,
  pickBestVoice,
  splitSpeechChunks,
  transliterateUrduForSpeech,
} from '../../client/src/utils/speechHelper.js';

const MOCK_LAB = {
  name: 'Med One Lab',
  tagline: 'Healthcare & Digital Solutions Under One Roof',
  address: '24-Kamran Block, Wahdat Road, Lahore',
  phone: '0321 4790619',
};

test('new user without specifying a role receives welcome and role options', () => {
  for (const query of ['ma new user hun', 'I am a new user', 'how to use this website', 'میں نیا یوزر ہوں']) {
    const lang = detectLang(query, '');
    const res = matchKnowledgeTopic(query.toLowerCase(), lang, MOCK_LAB, [], query);
    assert.ok(res, `Expected role prompt match for "${query}"`);
    assert.ok(Array.isArray(res.suggestions) && res.suggestions.length >= 4);
    assert.ok(res.suggestions.some((s) => s.includes('Patient')));
    assert.ok(res.suggestions.some((s) => s.includes('Doctor')));
  }
});

test('new user specifying each role receives role-specific guidance', () => {
  const cases = [
    ['ma new user hun patient', /PAT-xxxx/i, '/home-health'],
    ['I am a new doctor', /DOC-xxxx/i, '/portal'],
    ['new lab staff guide me', /STF-xxxx/i, '/portal'],
    ['ma new field rider hun', /FLD-xxxx/i, '/portal'],
    ['new user IT team digital developer', /DIG-xxxx/i, '/digital-services'],
    ['new admin login guide', /\/admin/i, '/admin'],
  ];

  for (const [query, pattern, expectedLink] of cases) {
    const lang = detectLang(query, '');
    const res = matchKnowledgeTopic(query.toLowerCase(), lang, MOCK_LAB, [], query);
    assert.ok(res, `Expected guide for "${query}"`);
    assert.match(res.reply, pattern, `Expected pattern ${pattern} in reply for "${query}"`);
    assert.ok(res.links.some((l) => l.to === expectedLink), `Expected link ${expectedLink} for "${query}"`);
  }
});

test('chat_logs previously unmatched questions now return relevant answers', () => {
  const queries = [
    ['old age health profile', /Old Age|Senior/i],
    ['pre marital health profile', /Pre-Marital|Thalassemia/i],
    ['kids health profile', /Kids Health/i],
    ['Heart Health profile ?', /Heart & Cholesterol/i],
    ['yes', /WhatsApp/i],
    ['ur answer not satisfied me', /apologize|Maazrat/i],
    ['how to track my sample status', /Live Sample Tracker/i],
    ['can I upload doctor prescription', /prescription|parchi/i],
    ['forgot my portal pin', /Forgot PIN/i],
  ];

  for (const [query, expected] of queries) {
    const lang = detectLang(query, '');
    const res = matchKnowledgeTopic(query.toLowerCase(), lang, MOCK_LAB, [], query);
    assert.ok(res, `Expected match for logged question "${query}"`);
    assert.match(res.reply, expected, `Reply mismatch for "${query}"`);
  }
});

test('navigation route, emergency triage, pediatric care, typos, and context follow-ups work cleanly', () => {
  // Google Maps Navigation Route
  const nav = matchKnowledgeTopic('mujy med one ka navigation route dy do', 'roman', MOCK_LAB, [], 'mujy med one ka navigation route dy do');
  assert.ok(nav);
  assert.ok(Array.isArray(nav.externalLinks) && nav.externalLinks.some((l) => l.href.includes('google.com/maps/dir')));

  // Medical Emergency Triage
  const emg = matchKnowledgeTopic('patient is unconscious and chest pain', 'en', MOCK_LAB, [], 'patient is unconscious and chest pain');
  assert.ok(emg);
  assert.match(emg.reply, /1122/);
  assert.ok(emg.externalLinks.some((l) => l.href === 'tel:1122'));

  // Child fever & vomiting with cartTests
  const ped = matchKnowledgeTopic('mery bety ki tbyt khrb ha bukhar or vomit hai', 'roman', MOCK_LAB, [], 'mery bety ki tbyt khrb ha bukhar or vomit hai');
  assert.ok(ped);
  assert.match(ped.reply, /Pediatrician|Child Specialist/i);
  assert.ok(Array.isArray(ped.cartTests) && ped.cartTests.length >= 2);

  // Typo normalization
  assert.equal(normalizeChatText('cloesterol thyriod diabeties'), 'cholesterol thyroid diabetes');

  // Multi-turn context follow-up
  const resolved = resolveContextualMessage('is ki price kitni hai?', 'is ki price kitni hai?', [
    { role: 'user', text: 'CBC test kya hota hai?' },
  ]);
  assert.match(resolved, /\bcbc\b/);
});

test('speechHelper removes underscores, markdown, slashes, and emojis for natural TTS', () => {
  const sample = '📍 **Patient Guide:** Open `/home-health` or `/portal` • Use `PAT-xxxx` & home_sampling_mode — Rs. 4,500 → Done!';
  const spoken = formatTextForSpeech(sample);

  assert.equal(/[📍_*`/#~\\→•]/.test(spoken), false, `Spoken text still contains raw symbols: "${spoken}"`);
  assert.match(spoken, /Home Health page/);
  assert.match(spoken, /Portal page/);
  assert.match(spoken, /Patient ID/);
  assert.match(spoken, /Rupees 4,500/);
  assert.match(spoken, /home sampling mode/);

  const chunks = splitSpeechChunks(`${spoken}. ${spoken}. ${spoken}`, 80);
  assert.ok(chunks.length >= 2);
  assert.ok(chunks.every((c) => c.length <= 120));

  const urVoice = pickBestVoice([{ lang: 'en-US', name: 'David' }, { lang: 'ur-PK', name: 'Urdu' }], true);
  assert.equal(urVoice?.lang, 'ur-PK');
  const noUrVoice = pickBestVoice([{ lang: 'en-US', name: 'David' }, { lang: 'hi-IN', name: 'Hindi' }], true);
  assert.equal(noUrVoice, null);
  const enVoice = pickBestVoice([{ lang: 'en-US', name: 'Microsoft Aria Natural' }], false);
  assert.equal(enVoice?.name, 'Microsoft Aria Natural');

  const romanized = transliterateUrduForSpeech('وعلیکم السلام! میڈ ون لیب لاہور میں خوش آمدید، CBC ٹیسٹ دستیاب ہے');
  assert.equal(/[\u0600-\u06FF]/.test(romanized), false, `Expected zero Urdu script chars left: "${romanized}"`);
  assert.match(romanized, /Walaikum Assalam/i);
  assert.match(romanized, /Med One Lab/i);
  assert.match(romanized, /CBC/i);
});
