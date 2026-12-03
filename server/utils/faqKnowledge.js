function hasAny(text, keywords) {
  return keywords.some((kw) => text.includes(kw));
}

/**
 * Answers clinical, lab-workflow, sample-collection, and quality FAQs
 * (including Dr. Tahir Yaqoob's 31-question Med One Lab FAQ set).
 */
export function matchExtendedFaqTopic(msg, rawMessage, lang, { labName, labPhone, labAddress }) {
  // 0. General Lab Overview FAQs (Available tests, Home collection, Contact number, Online reports)
  if (hasAny(msg, ['which laboratory tests', 'which lab tests', 'what tests are available', 'tests available at med one'])) {
    return {
      reply:
        `**${labName}** offers a comprehensive range of diagnostic tests including:\n• **Hematology:** CBC, ESR, Blood Group\n• **Biochemistry & Pathology:** LFT, RFT/KFT, Lipid Profile, Blood Sugar, HbA1c, Electrolytes\n• **Endocrinology & Hormones:** Thyroid (TSH, T3, T4), FSH, LH, Prolactin, Testosterone\n• **Serology & Microbiology:** Hepatitis B & C, Dengue, Typhoid, Malaria, Urine/Stool/Sputum Cultures\n• **Specialized:** Histopathology, Cytology, PCR & DNA Sequencing, Tumour & Autoimmune Markers\n\nBrowse our live catalog at \`/tests\` or call **${labPhone}**.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }, { label: 'Lab Services', to: '/lab-services' }],
      suggestions: ['Do you provide home sample collection?', 'Can I receive my reports online?'],
    };
  }

  if (hasAny(msg, ['home sample collection', 'home sampling', 'collect sample from home', 'ghar se sample'])) {
    return {
      reply:
        `**Yes!** **${labName}** provides convenient **Home Sample Collection**. Book online at \`/home-health\` or call **${labPhone}** — our trained phlebotomist (male or female collector on request) will visit your doorstep.`,
      links: [{ label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: ['Is a female sample collector available?', 'Can patients visit without an appointment?'],
    };
  }

  if (hasAny(msg, ['contact number', 'phone number', 'helpline', 'call med one', 'rabta number'])) {
    return {
      reply:
        `📞 **${labName} Contact Details:**\n• **Phone / WhatsApp:** ${labPhone}\n• **Email:** medonelab23@gmail.com\n• **Address:** ${labAddress}`,
      links: [{ label: 'Contact Us', to: '/contact' }, { label: 'View Branches', to: '/branches' }],
      suggestions: ['Can patients visit without an appointment?', 'Do you provide home sample collection?'],
    };
  }

  if (hasAny(msg, ['receive my reports online', 'reports online', 'online report', 'download report', 'get my report'])) {
    return {
      reply:
        `**Yes!** You can view and download your verified **PDF lab reports online** anytime. Sign in at \`/portal\` using your **PAT-xxxx ID & PIN** (issued automatically when you book or at reception).`,
      links: [{ label: 'Open Patient Portal', to: '/portal' }],
      suggestions: ['Is patient information kept confidential?', 'How long does it take to receive a CBC report?'],
    };
  }

  // 1. Emergency laboratory testing (distinct from Rescue 1122 medical emergencies)
  if (
    hasAny(msg, [
      'emergency lab', 'emergency test', 'emergency laboratory', 'urgent test',
      'stat test', 'urgent report', 'fast report', 'jaldi report',
    ]) ||
    hasAny(rawMessage, ['ایمرجنسی ٹیسٹ', 'فوری ٹیسٹ'])
  ) {
    return {
      reply:
        lang === 'ur'
          ? `جی ہاں! **${labName}** پر ہنگامی/فوری لیبارٹری ٹیسٹنگ (جیسے CBC، ڈینگی، شوگر، LFT، RFT، الیکٹرولائٹس) ترجیحی بنیادوں پر کی جاتی ہے۔ فوری ٹیسٹنگ کے لیے **${labPhone}** پر کال کریں۔`
          : lang === 'roman'
            ? `Ji haan! **${labName}** par emergency / urgent lab testing (CBC, Dengue, Sugar, LFT, RFT, Electrolytes) priority par ki jati hai. Urgent test ke liye **${labPhone}** par rabta karein.`
            : `**Yes**, **${labName}** provides prioritized **urgent / STAT laboratory testing** (such as CBC, Dengue, Blood Sugar, LFT, RFT, and Electrolytes) with expedited reporting. Call **${labPhone}** to coordinate urgent testing.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }, { label: 'Contact Reception', to: '/contact' }],
      suggestions: ['Can patients visit without an appointment?', 'Can I receive my reports online?'],
    };
  }

  // 2. Female sample collector
  if (
    hasAny(msg, [
      'female sample', 'female collector', 'female staff', 'female phlebotomist',
      'lady staff', 'lady collector', 'woman collector', 'aurat', 'khatoon', 'female nurse',
    ]) ||
    hasAny(rawMessage, ['خاتون', 'لیڈی'])
  ) {
    return {
      reply:
        lang === 'ur'
          ? `جی ہاں! **خاتون سیمپل کلیکٹر (Female Sample Collector)** لیب اور ہوم سیمپلنگ دونوں کے لیے دستیاب ہیں۔ بکنگ کرتے وقت نوٹس میں لکھیں یا **${labPhone}** پر بتا دیں۔`
          : lang === 'roman'
            ? `Ji haan! **Female sample collector** lab aur home sampling dono ke liye available hain. Booking ke waqt notes mein likhein ya **${labPhone}** par call kar ke request karein.`
            : `**Yes!** Trained **female sample collectors (phlebotomists)** are available on request for both in-lab visits and home sample collection. Simply mention it in your booking notes or call **${labPhone}**.`,
      links: [{ label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: ['Do you provide home sample collection?', 'Can I undergo a urine test during menstruation?'],
    };
  }

  // 3. Walk-in / Visit without an appointment
  if (
    hasAny(msg, [
      'without an appointment', 'without appointment', 'walk in', 'walk-in',
      'no appointment', 'bina appointment', 'bager appointment', 'baghair appointment',
    ]) ||
    hasAny(rawMessage, ['بغیر اپائنٹمنٹ'])
  ) {
    return {
      reply:
        lang === 'ur'
          ? `جی ہاں! مریض **بغیر کسی پیشگی اپائنٹمنٹ (Walk-in)** کے بھی لیب اوقات میں ٹیسٹ کروا سکتے ہیں۔ ہوم سیمپلنگ یا ڈاکٹر سے مشورے کے لیے آن لائن بکنگ بہتر ہے۔`
          : lang === 'roman'
            ? `Ji haan! Patients **bina appointment (walk-in)** ke bhi lab timings mein aa kar test karwa sakte hain. Home sampling ya specialist doctor ke liye booking karwana behtar hai.`
            : `**Yes!** Walk-in patients are welcome during lab hours **without an appointment** for routine blood and lab tests. For specialist doctor consultations or home sampling, booking online is recommended.`,
      links: [{ label: 'View Branches', to: '/branches' }, { label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: ['What is the contact number of Med One Lab?', 'Do you provide home sample collection?'],
    };
  }

  // 4. High WBC count
  if (
    hasAny(msg, ['high wbc', 'wbc count', 'white blood cell', 'leukocytosis', 'tlc high', 'high tlc']) ||
    hasAny(rawMessage, ['ڈبلیو بی سی', 'وائٹ بلڈ'])
  ) {
    return {
      reply:
        lang === 'ur'
          ? `**WBC (وائٹ بلڈ سیلز) زیادہ ہونے** کی عام وجوہات میں بیکٹیریل یا وائرل انفیکشن، جسم میں سوزش (Inflammation)، جسمانی تناؤ یا الرجی شامل ہیں۔ درست تشخیص کے لیے اپنی CBC رپورٹ ڈاکٹر کو دکھائیں۔`
          : lang === 'roman'
            ? `**High WBC count** aam taur par is baat ki nishandahi karta hai ke jism kisi **infection** (bacterial ya viral), inflammation, stress ya allergy se lar raha hai. Mukammal tashkhees ke liye apni CBC report doctor ko zaroor dikhayein.`
            : `A **high White Blood Cell (WBC) count** commonly indicates that your body is fighting an **infection** (bacterial or viral), **inflammation**, physical stress, or an allergic/immune reaction. Occasionally it can relate to bone marrow conditions — always review your CBC report with a doctor for proper diagnosis.`,
      links: [{ label: 'Book Doctor Consultation', to: '/doctors' }, { label: 'Browse Lab Tests', to: '/tests' }],
      suggestions: ['How long does it take to receive a CBC report?', 'What is the price of a CBC test?'],
    };
  }

  // 5. CBC price / turnaround / children
  if (
    hasAny(msg, ['cbc']) &&
    hasAny(msg, ['price', 'cost', 'rate', 'fee', 'kitne', 'how long', 'time', 'report', 'child', 'children', 'kids', 'bach'])
  ) {
    if (hasAny(msg, ['child', 'children', 'kids', 'bach'])) {
      return {
        reply:
          lang === 'ur'
            ? `جی ہاں، **بچوں کا CBC ٹیسٹ** بھی محفوظ طریقے سے کیا جاتا ہے۔ ہمارا تربیت یافتہ عملہ بچوں کے لیے باریک اور جراثیم سے پاک سوئی استعمال کرتا ہے۔`
            : `**Yes**, children and infants can safely undergo a **CBC test**. Our trained pediatric phlebotomists use gentle techniques and fine sterile single-use needles.`,
        links: [{ label: 'Book Home Sampling', to: '/home-health' }],
        suggestions: ['How long does it take to receive a CBC report?', 'Do you collect blood samples from children?'],
      };
    }
    if (hasAny(msg, ['how long', 'time', 'report', 'kab tak', 'kitni der'])) {
      return {
        reply:
          lang === 'ur'
            ? `**CBC رپورٹ** عموماً **4 سے 6 گھنٹے** (اسی دن) میں تیار ہو جاتی ہے اور آپ `/portal` سے آن لائن PDF ڈاؤن لوڈ کر سکتے ہیں۔`
            : `A routine **CBC report** is typically ready within **4 to 6 hours** (same day), and urgent cases can be expedited. You can download your verified PDF report online via \`/portal\`.`,
        links: [{ label: 'Open Patient Portal', to: '/portal' }],
        suggestions: ['What is the price of a CBC test?', 'What does a high WBC count indicate?'],
      };
    }
    return {
      reply:
        lang === 'ur'
          ? `**CBC ٹیسٹ** کی تازہ قیمت اور بکنگ کے لیے \`/tests\` دیکھیں یا **${labPhone}** پر کال کریں۔`
          : `For the latest **CBC (Complete Blood Count) price** and package rates, check our live catalog at \`/tests\` or call **${labPhone}**. Home sample collection is also available.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }, { label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: ['How long does it take to receive a CBC report?', 'Can children also undergo a CBC test?'],
    };
  }

  // 6. Specific LFT questions (SGPT/SGOT, Bilirubin, Jaundice, Normal ranges, Fasting, Recommended, Price, Turnaround)
  if (
    hasAny(msg, ['sgpt', 'sgot', 'bilirubin', 'jaundice', 'piliya', 'yarqan', 'lft']) ||
    hasAny(rawMessage, ['بلیروبن', 'یرقان', 'ایس جی پی ٹی', 'ایل ایف ٹی'])
  ) {
    if (hasAny(msg, ['sgpt', 'sgot']) || /\b(alt|ast)\b/.test(msg)) {
      return {
        reply:
          `**SGPT (ALT)** and **SGOT (AST)** are key liver enzymes measured in an LFT:\n• **SGPT (ALT):** Primarily found in the liver; elevated levels strongly point to liver cell inflammation or injury.\n• **SGOT (AST):** Found in the liver, heart, and muscles; checked alongside SGPT to evaluate liver health.`,
        links: [{ label: 'Browse Lab Tests', to: '/tests' }],
        suggestions: ['What are the normal ranges of LFT parameters?', 'What is bilirubin?'],
      };
    }
    if (hasAny(msg, ['bilirubin', 'jaundice', 'piliya', 'yarqan']) || hasAny(rawMessage, ['بلیروبن', 'یرقان'])) {
      return {
        reply:
          `**Bilirubin** is a yellow pigment produced when red blood cells break down and is processed by the liver. **Yes**, an **LFT** measures Total, Direct, and Indirect Bilirubin, which is the primary test to **detect and evaluate jaundice (piliya / yarqan)**.`,
        links: [{ label: 'Book Home Sampling', to: '/home-health' }, { label: 'Browse Lab Tests', to: '/tests' }],
        suggestions: ['What are the normal ranges of LFT parameters?', 'Is fasting required before an LFT?'],
      };
    }
    if (hasAny(msg, ['normal range', 'normal value', 'reference range', 'parameters'])) {
      return {
        reply:
          `**Typical Adult Normal Ranges for LFT Parameters:**\n• **Total Bilirubin:** 0.2 – 1.2 mg/dL\n• **ALT (SGPT):** Up to 40–45 U/L\n• **AST (SGOT):** Up to 35–40 U/L\n• **Alkaline Phosphatase (ALP):** 44 – 147 U/L\n• **Total Protein:** 6.0 – 8.3 g/dL | **Albumin:** 3.5 – 5.0 g/dL\n\n*Note: Reference ranges can vary slightly by analyzer. Always review your printed report with a doctor.*`,
        links: [{ label: 'View Doctors', to: '/doctors' }],
        suggestions: ['What is the price of an LFT?', 'How long does it take to receive an LFT report?'],
      };
    }
    if (hasAny(msg, ['fasting', 'khali pet', 'eat', 'breakfast'])) {
      return {
        reply:
          `Fasting is **not strictly required** for a standalone **LFT**, though **8–12 hours of fasting** is recommended if your doctor ordered it alongside a **Lipid Profile** or **Fasting Blood Sugar**. You may drink plain water.`,
        links: [{ label: 'Book Home Sampling', to: '/home-health' }],
        suggestions: ['Can I drink water before giving a blood sample?', 'What is the price of an LFT?'],
      };
    }
    if (hasAny(msg, ['why', 'recommend', 'kyun', 'zaroorat'])) {
      return {
        reply:
          `An **LFT (Liver Function Test)** is recommended to:\n• Screen for **jaundice**, **hepatitis**, or **fatty liver**\n• Investigate symptoms like fatigue, nausea, abdominal pain, or yellowing eyes\n• Monitor liver safety during long-term medications`,
        links: [{ label: 'Browse Lab Tests', to: '/tests' }],
        suggestions: ['What are SGPT and SGOT?', 'What are the normal ranges of LFT parameters?'],
      };
    }
    if (hasAny(msg, ['price', 'cost', 'rate', 'fee', 'kitne'])) {
      return {
        reply:
          `The **Liver Function Test (LFT)** at **${labName}** is **Rs. 1,500** (check \`/tests\` for live catalog rates or call **${labPhone}**).`,
        links: [{ label: 'Browse Lab Tests', to: '/tests' }, { label: 'Book Home Sampling', to: '/home-health' }],
        suggestions: ['How long does it take to receive an LFT report?', 'Is fasting required before an LFT?'],
      };
    }
    if (hasAny(msg, ['how long', 'time', 'report', 'kab tak', 'kitni der'])) {
      return {
        reply:
          `**LFT reports** are typically ready within **12 hours** (same day / next morning) and can be downloaded as a verified PDF from \`/portal\`.`,
        links: [{ label: 'Open Patient Portal', to: '/portal' }],
        suggestions: ['What are the normal ranges of LFT parameters?', 'What is the price of an LFT?'],
      };
    }
  }

  // 7. Sample Collection Questions
  if (
    hasAny(msg, ['how much time', 'collection take', 'blood sample collection take', 'kitna time', 'kitni der']) &&
    hasAny(msg, ['blood', 'sample', 'collection'])
  ) {
    return {
      reply:
        `Blood sample collection is very quick — it usually takes only **2 to 5 minutes** from preparation to bandage.`,
      links: [{ label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: ['Can blood sample collection cause weakness?', 'How much blood is collected for laboratory testing?'],
    };
  }

  if (hasAny(msg, ['weakness', 'kamzori', 'chakkar', 'dizzy', 'faint'])) {
    return {
      reply:
        `**No**, routine laboratory blood collection takes only a few milliliters and **does not cause weakness**. If you feel slightly lightheaded (especially while fasting), sitting for a few minutes and having water or juice helps immediately.`,
      links: [{ label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: ['How much blood is collected for laboratory testing?', 'What precautions should I take after blood collection?'],
    };
  }

  if (hasAny(msg, ['how much blood', 'kitna khoon', 'quantity of blood', 'amount of blood'])) {
    return {
      reply:
        `Only a very small amount of blood is collected — typically **3 to 10 mL** (about 1 to 2 teaspoons), depending on the tests ordered. Your body replaces this volume rapidly.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }],
      suggestions: ['Can blood sample collection cause weakness?', 'What precautions should I take after blood collection?'],
    };
  }

  if (hasAny(msg, ['menstruation', 'periods', 'period', 'menses', 'mahwari']) && hasAny(msg, ['urine', 'peshab'])) {
    return {
      reply:
        `For a routine **urine test**, it is generally best to **wait until menstruation has ended**, as menstrual blood can contaminate the sample and affect RBC/microscopy findings. If the test is urgent, inform our staff so they can advise clean-catch precautions and note it for your doctor.`,
      links: [{ label: 'Contact Us', to: '/contact' }],
      suggestions: ['Is a female sample collector available?', 'Can I drink water before giving a blood sample?'],
    };
  }

  if (hasAny(msg, ['drink water', 'pani pi', 'paani pi', 'water before'])) {
    return {
      reply:
        `**Yes!** You **can and should drink plain water** before giving a blood sample — even for fasting tests. Staying hydrated makes veins easier to access and does not affect fasting blood sugar or lipid results. *(Avoid tea, coffee, milk, or juice while fasting.)*`,
      links: [{ label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: ['Is fasting required before an LFT?', 'What precautions should I take after blood collection?'],
    };
  }

  if (hasAny(msg, ['precaution', 'after blood', 'after collection', 'after sample', 'baad mein', 'ehtiyat'])) {
    return {
      reply:
        `**Precautions after blood collection:**\n• Keep gentle pressure on the cotton swab for **3–5 minutes** to prevent bruising.\n• Avoid heavy lifting or strenuous exercise with that arm for **1–2 hours**.\n• Drink water and eat normally (especially if you were fasting).\n• Remove the bandage after 2–3 hours.`,
      links: [{ label: 'Open Patient Portal', to: '/portal' }],
      suggestions: ['Can blood sample collection cause weakness?', 'Can I receive my reports online?'],
    };
  }

  if (hasAny(msg, ['samples from children', 'blood from children', 'children blood', 'child blood sample'])) {
    return {
      reply:
        `**Yes!** Our trained phlebotomists are experienced in gentle pediatric blood collection for infants and children using **100% sterile, ultra-fine single-use needles**.`,
      links: [{ label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: ['Can children also undergo a CBC test?', 'How much time does blood sample collection take?'],
    };
  }

  // 8. Equipment Maintenance, Sample Handling, Confidentiality & Why Choose Med One
  if (hasAny(msg, ['equipment', 'maintained', 'maintenance', 'calibration', 'machines', 'analyzer'])) {
    return {
      reply:
        `**Yes!** All automated analyzers and laboratory equipment at **${labName}** undergo **daily internal quality control (QC)**, scheduled preventive maintenance, and external quality assurance calibration to ensure accurate, dependable results.`,
      links: [{ label: 'About Med One Lab', to: '/about' }],
      suggestions: ['How are patient samples handled and stored?', 'Why should I choose Med One'],
    };
  }

  if (hasAny(msg, ['handled and stored', 'sample handling', 'samples handled', 'samples stored', 'sample storage'])) {
    return {
      reply:
        `Every sample at **${labName}** is **uniquely barcoded** at collection to prevent mix-ups, transported in **temperature-controlled containers**, and stored/processed under strict biosafety and stability protocols.`,
      links: [{ label: 'About Med One Lab', to: '/about' }],
      suggestions: ['Is laboratory equipment regularly maintained?', 'Is patient information kept confidential?'],
    };
  }

  if (hasAny(msg, ['confidential', 'privacy', 'private', 'data safe', 'raazdari', 'secure'])) {
    return {
      reply:
        `**Yes, strictly confidential.** Patient information, test history, and PDF reports are protected with role-based access and private **PAT-xxxx ID & PIN** authentication — only you and authorized healthcare staff can access your records.`,
      links: [{ label: 'Privacy Policy', to: '/privacy' }, { label: 'Open Patient Portal', to: '/portal' }],
      suggestions: ['Can I receive my reports online?', 'Why should I choose Med One'],
    };
  }

  if (
    hasAny(msg, ['why should i choose', 'why choose med one', 'why med one', 'kyun chune', 'khas baat']) ||
    hasAny(rawMessage, ['میڈ ون کیوں'])
  ) {
    return {
      reply:
        `**Why Choose ${labName}?**\n• **Accuracy & Quality:** Automated analyzers, daily QC, and qualified pathologists.\n• **Convenience:** Walk-in friendly, home sample collection (female collectors available), and online PDF reports via \`/portal\`.\n• **Speed & Transparency:** Fast same-day reporting for routine tests, live sample tracking, and affordable rates.\n• **Complete Care:** Lab diagnostics and specialist doctors under one roof at ${labAddress}.`,
      links: [{ label: 'Browse Lab Tests', to: '/tests' }, { label: 'Book Home Sampling', to: '/home-health' }],
      suggestions: ['Which laboratory tests are available at Med One Lab?', 'Do you provide home sample collection?'],
    };
  }

  return null;
}
