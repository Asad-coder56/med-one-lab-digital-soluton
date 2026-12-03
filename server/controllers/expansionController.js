import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import asyncHandler from '../middleware/asyncHandler.js';
import { listActiveDoctors } from '../models/doctorModel.js';
import { createReview, listPublishedReviews } from '../models/reviewModel.js';
import { createServiceRequest, listServiceRequests } from '../models/serviceRequestModel.js';
import { recordAnalyticsEvent } from '../models/analyticsModel.js';
import { createUser, findPatientByPhone, findUserByCode } from '../models/userModel.js';
import { listLabReports } from '../models/labReportModel.js';
import { generateEmployeePin, hashEmployeePin } from '../utils/employeePin.js';
import { notifyAdminClients } from '../routes/events.js';
import { sendConfirmationEmail } from '../utils/mailer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PRESCRIPTIONS_DIR = path.resolve(__dirname, '../uploads/prescriptions');
const ALLOWED_PRESCRIPTION_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['application/pdf', '.pdf'],
]);

const REQUEST_TYPES = new Set(['home_sampling', 'appointment', 'digital_quote']);
const ANALYTICS_EVENTS = new Set(['call_click', 'whatsapp_click', 'form_submit']);
const REVIEW_DIVISIONS = new Set(['lab', 'digital']);
const isString = (v) => typeof v === 'string';

export const getPublicDoctors = asyncHandler(async (_req, res) => {
  const items = await listActiveDoctors();
  res.json({ items });
});

export const getPublicReviews = asyncHandler(async (_req, res) => {
  const items = await listPublishedReviews();
  res.json({ items });
});

export const submitPublicReview = asyncHandler(async (req, res) => {
  const { reviewer_name, division = 'lab', rating = 5, comment, website = '' } = req.body || {};
  if (isString(website) && website.trim().length > 0) {
    return res.status(201).json({ ok: true });
  }
  if (!isString(reviewer_name) || !reviewer_name.trim() || !isString(comment) || !comment.trim()) {
    return res.status(400).json({ error: 'Name and review comment are required' });
  }
  const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const id = await createReview({
    reviewer_name: reviewer_name.trim().slice(0, 120),
    division: REVIEW_DIVISIONS.has(division) ? division : 'lab',
    rating: safeRating,
    comment: comment.trim().slice(0, 1000),
    is_published: false,
  });
  notifyAdminClients({ type: 'new_review', id, name: reviewer_name.trim().slice(0, 120), ts: Date.now() });
  res.status(201).json({ ok: true, id, message: 'Thank you! Your review has been submitted for approval.' });
});

export const submitServiceRequest = asyncHandler(async (req, res) => {
  const {
    request_type,
    name,
    phone,
    email = '',
    area = '',
    preferred_time = '',
    subject = '',
    details,
    prescription_data = '',
    website = '', // honeypot anti-spam field
  } = req.body || {};

  // Silently accept honeypot triggers so bots don't retry
  if (isString(website) && website.trim().length > 0) {
    return res.status(201).json({ ok: true });
  }

  if (!REQUEST_TYPES.has(request_type)) {
    return res.status(400).json({ error: 'Invalid request type' });
  }
  if (![name, phone, details].every(isString) || !name.trim() || !phone.trim() || !details.trim()) {
    return res.status(400).json({ error: 'Name, phone and details are required' });
  }
  if (!/^[0-9+\-\s]{7,20}$/.test(phone.trim())) {
    return res.status(400).json({ error: 'Enter a valid phone number' });
  }

  const cleanName = name.trim().slice(0, 120);
  const cleanPhone = phone.trim().slice(0, 30);
  const cleanEmail = isString(email) ? email.trim().slice(0, 120) : '';

  let patientUserId = null;
  let portalCredentials = null;

  if (request_type === 'home_sampling' || request_type === 'appointment') {
    const existingPatient = await findPatientByPhone(cleanPhone);
    if (existingPatient) {
      patientUserId = existingPatient.id;
      portalCredentials = {
        user_code: existingPatient.user_code,
        is_new: false,
      };
    } else {
      let userCode = `PAT-${Math.floor(1000 + Math.random() * 9000)}`;
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const collision = await findUserByCode(userCode);
        if (!collision) break;
        userCode = `PAT-${Math.floor(10000 + Math.random() * 90000)}`;
      }
      const plainPin = generateEmployeePin();
      const pinHash = await hashEmployeePin(plainPin);
      patientUserId = await createUser({
        user_code: userCode,
        full_name: cleanName,
        role: 'patient',
        phone: cleanPhone,
        email: cleanEmail,
        pin_hash: pinHash,
        is_active: true,
      });
      portalCredentials = {
        user_code: userCode,
        pin: plainPin,
        is_new: true,
      };
    }
  }

  let prescriptionNote = '';
  if (isString(prescription_data) && prescription_data.startsWith('data:')) {
    const match = /^data:(image\/jpeg|image\/png|application\/pdf);base64,([A-Za-z0-9+/=]+)$/.exec(prescription_data.trim());
    if (!match) {
      return res.status(400).json({ error: 'Prescription must be a JPG, PNG, or PDF file' });
    }
    const ext = ALLOWED_PRESCRIPTION_TYPES.get(match[1]);
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 3 * 1024 * 1024) {
      return res.status(400).json({ error: 'Prescription file must be under 3 MB' });
    }
    await fs.mkdir(PRESCRIPTIONS_DIR, { recursive: true });
    const fileName = `rx-${Date.now()}-${randomBytes(4).toString('hex')}${ext}`;
    await fs.writeFile(path.join(PRESCRIPTIONS_DIR, fileName), buffer);
    prescriptionNote = `\n[Prescription Attached: ${fileName}]`;
  }

  const cleanSubject = isString(subject) ? subject.trim().slice(0, 200) : '';
  const cleanDetails = `${details.trim()}${prescriptionNote}`.slice(0, 2000);

  const id = await createServiceRequest({
    request_type,
    name: cleanName,
    phone: cleanPhone,
    email: cleanEmail,
    area: isString(area) ? area.trim().slice(0, 160) : '',
    preferred_time: isString(preferred_time) ? preferred_time.trim().slice(0, 120) : '',
    subject: cleanSubject,
    details: cleanDetails,
    patient_user_id: patientUserId,
  });

  notifyAdminClients({
    type: 'new_request',
    id,
    request_type,
    name: cleanName,
    subject: cleanSubject,
    ts: Date.now(),
  });

  if (cleanEmail) {
    sendConfirmationEmail({
      to: cleanEmail,
      name: cleanName,
      patientCode: portalCredentials?.user_code || '',
      pin: portalCredentials?.is_new ? portalCredentials.pin : '',
      requestType: request_type,
      details: cleanDetails,
    }).catch(() => {});
  }

  res.status(201).json({ ok: true, id, portal_credentials: portalCredentials });
});

export const trackAnalyticsEvent = asyncHandler(async (req, res) => {
  const { event_name, page_path = '/', label = '' } = req.body || {};
  if (!ANALYTICS_EVENTS.has(event_name)) {
    return res.status(400).json({ error: 'Invalid analytics event' });
  }
  try {
    await recordAnalyticsEvent({
      event_name,
      page_path: isString(page_path) ? page_path.slice(0, 160) : '/',
      label: isString(label) ? label.slice(0, 160) : '',
    });
  } catch {
    // Non-blocking: analytics failure should not break user flow
  }
  res.status(202).json({ ok: true });
});

export const getSampleStatus = asyncHandler(async (req, res) => {
  const code = String(req.params.patientCode || '').trim().toUpperCase();
  if (!/^PAT-\d{3,8}$/.test(code)) {
    return res.status(400).json({ error: 'Enter a valid Patient ID (e.g., PAT-1234)' });
  }

  const user = await findUserByCode(code);
  if (!user || user.role !== 'patient') {
    return res.status(404).json({ error: 'Patient ID not found' });
  }

  const requests = await listServiceRequests({ patientUserId: user.id });
  const latest = requests[0] || null;
  const reports = await listLabReports({ patientUserId: user.id });
  const reportReady = reports.some((r) => r.status === 'ready');

  res.json({
    user_code: user.user_code,
    status: latest?.status || 'new',
    request_type: latest?.request_type || 'home_sampling',
    created_at: latest?.created_at || user.created_at,
    updated_at: latest?.updated_at || user.created_at,
    report_ready: reportReady,
  });
});
