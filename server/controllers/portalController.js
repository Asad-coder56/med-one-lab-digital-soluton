import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getAdminCredentials } from '../config/admin.js';
import { secureStringEqual } from '../utils/adminSession.js';
import { verifyEmployeePin, hashEmployeePin } from '../utils/employeePin.js';
import { createPortalSession, PORTAL_COOKIE, PORTAL_SESSION_SECONDS } from '../utils/portalSession.js';
import { findUserByCode, findUserById, listUsers, updateUserPin } from '../models/userModel.js';
import { getEmployeeAttendanceDetails } from '../models/employeeClockModel.js';
import { listServiceRequests, REQUEST_STATUSES, updateServiceRequestStatus } from '../models/serviceRequestModel.js';
import { createLabReport, findLabReportById, listLabReports, updateLabReportStatus } from '../models/labReportModel.js';
import { isMailerConfigured, isValidEmail, sendPinResetEmail } from '../utils/mailer.js';
import { issuePinResetOtp, verifyAndConsumePinResetOtp } from '../utils/pinResetStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORTS_DIR = path.resolve(__dirname, '../uploads/reports');
const ALLOWED_MIME_TYPES = new Map([
  ['application/pdf', '.pdf'],
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
]);

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: PORTAL_SESSION_SECONDS * 1000,
  };
}

export async function portalLogin(req, res, next) {
  try {
    const userCode = String(req.body?.user_code || '').trim();
    const pin = String(req.body?.pin || '').trim();
    if (!userCode || !pin) {
      return res.status(400).json({ error: 'User ID and PIN are required' });
    }

    const admin = getAdminCredentials();
    const user = await findUserByCode(userCode);

    if (user) {
      if (!user.is_active) {
        return res.status(403).json({ error: 'This account is deactivated. Contact Admin.' });
      }
      const valid = await verifyEmployeePin(pin, user.pin_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid User ID or PIN' });
      }
      const token = createPortalSession(user, admin.sessionSecret);
      res.cookie(PORTAL_COOKIE, token, cookieOptions());
      return res.json({
        user: {
          id: user.id,
          user_code: user.user_code,
          full_name: user.full_name,
          role: user.role,
          phone: user.phone,
          doctor_id: user.doctor_id,
        },
      });
    }

    if (
      secureStringEqual(userCode.toLowerCase(), admin.username.toLowerCase())
      && secureStringEqual(pin, admin.password)
    ) {
      const adminUser = {
        id: 0,
        user_code: admin.username.toUpperCase(),
        full_name: 'Administrator',
        role: 'admin',
        phone: '',
        doctor_id: null,
      };
      const token = createPortalSession(adminUser, admin.sessionSecret);
      res.cookie(PORTAL_COOKIE, token, cookieOptions());
      return res.json({ user: adminUser });
    }

    return res.status(401).json({ error: 'Invalid User ID or PIN' });
  } catch (error) {
    next(error);
  }
}

export function portalLogout(_req, res) {
  res.clearCookie(PORTAL_COOKIE, { path: '/' });
  res.json({ ok: true });
}

export function portalSession(req, res) {
  res.json({ user: req.portalUser });
}

export async function forgotPortalPin(req, res, next) {
  try {
    const userCode = String(req.body?.user_code || '').trim().toUpperCase();
    if (!userCode) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    if (!isMailerConfigured()) {
      return res.status(503).json({
        error: 'Email recovery is not enabled on this server. Please contact Med One Admin to reset your PIN.',
      });
    }

    const admin = getAdminCredentials();
    const user = await findUserByCode(userCode);
    if (user && user.is_active && isValidEmail(user.email)) {
      const otp = issuePinResetOtp(user.user_code, admin.sessionSecret);
      await sendPinResetEmail({
        to: user.email,
        name: user.full_name,
        userCode: user.user_code,
        otp,
      });
    }

    return res.json({
      ok: true,
      message: 'If this User ID is active and has a registered email, a 6-digit verification code has been sent.',
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPortalPin(req, res, next) {
  try {
    const userCode = String(req.body?.user_code || '').trim().toUpperCase();
    const otp = String(req.body?.otp || '').trim();
    const newPin = String(req.body?.new_pin || '').trim();

    if (!userCode || !otp || !newPin) {
      return res.status(400).json({ error: 'User ID, verification code, and new PIN are required' });
    }
    if (!/^\d{4,8}$/.test(newPin)) {
      return res.status(400).json({ error: 'New PIN must be 4 to 8 digits' });
    }

    const admin = getAdminCredentials();
    const user = await findUserByCode(userCode);
    if (!user || !user.is_active) {
      return res.status(400).json({ error: 'Invalid verification code or User ID' });
    }

    const verification = verifyAndConsumePinResetOtp(user.user_code, otp, admin.sessionSecret);
    if (!verification.ok) {
      return res.status(400).json({ error: verification.error });
    }

    const pinHash = await hashEmployeePin(newPin);
    await updateUserPin(user.id, pinHash);
    return res.json({ ok: true, message: 'PIN updated successfully. You can now sign in with your new PIN.' });
  } catch (error) {
    next(error);
  }
}

export async function getPortalOverview(req, res, next) {
  try {
    const user = req.portalUser;

    if (user.role === 'admin' || user.role === 'staff') {
      const [requests, reports, fieldStaff, patients, doctors] = await Promise.all([
        listServiceRequests(),
        listLabReports(),
        listUsers({ role: 'field_staff' }),
        listUsers({ role: 'patient' }),
        listUsers({ role: 'doctor' }),
      ]);
      return res.json({
        user,
        requests,
        reports,
        directory: {
          field_staff: fieldStaff.filter((u) => u.is_active),
          patients: patients.filter((u) => u.is_active),
          doctors: doctors.filter((u) => u.is_active),
        },
      });
    }

    if (user.role === 'field_staff') {
      const requests = await listServiceRequests({ assignedToUserId: user.id });
      return res.json({ user, requests, reports: [] });
    }

    if (user.role === 'doctor') {
      const [appointments, assigned, reports] = await Promise.all([
        listServiceRequests({ type: 'appointment' }),
        listServiceRequests({ assignedToUserId: user.id }),
        listLabReports({ doctorUserId: user.id }),
      ]);
      const mergedMap = new Map();
      for (const reqItem of [...assigned, ...appointments]) {
        mergedMap.set(reqItem.id, reqItem);
      }
      return res.json({ user, requests: Array.from(mergedMap.values()), reports });
    }

    if (user.role === 'patient') {
      const dbUser = await findUserById(user.id);
      const patientPhone = dbUser?.phone || user.phone || '';
      const [reports, requests] = await Promise.all([
        listLabReports({ patientUserId: user.id, patientPhone }),
        listServiceRequests({ patientUserId: user.id, patientPhone }),
      ]);
      return res.json({ user, requests, reports });
    }

    if (user.role === 'digital') {
      const requests = await listServiceRequests({ type: 'digital_quote' });
      return res.json({ user, requests, reports: [] });
    }

    return res.status(403).json({ error: 'Unknown role' });
  } catch (error) {
    next(error);
  }
}

export async function updatePortalRequest(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid request ID' });
    }
    const status = String(req.body?.status || '').trim();
    if (!REQUEST_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    const staffNotes = req.body?.staff_notes !== undefined ? String(req.body.staff_notes).slice(0, 500) : undefined;
    const assignedToUserId = req.body?.assigned_to_user_id !== undefined
      ? (req.body.assigned_to_user_id ? Number(req.body.assigned_to_user_id) : null)
      : undefined;

    const all = await listServiceRequests();
    const target = all.find((r) => r.id === id);
    if (!target) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const { role, id: userId } = req.portalUser;
    if (role === 'digital' && target.request_type !== 'digital_quote') {
      return res.status(403).json({ error: 'Digital team can only update digital requests' });
    }
    if (role === 'field_staff' && target.assigned_to_user_id !== userId) {
      return res.status(403).json({ error: 'You can only update requests assigned to you' });
    }
    if (role === 'doctor' && target.assigned_to_user_id !== userId && target.request_type !== 'appointment') {
      return res.status(403).json({ error: 'You can only update appointments or requests assigned to you' });
    }

    const ok = await updateServiceRequestStatus(id, status, {
      assignedToUserId: role === 'admin' || role === 'staff' ? assignedToUserId : undefined,
      staffNotes,
    });
    if (!ok) return res.status(404).json({ error: 'Request not found' });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function uploadLabReport(req, res, next) {
  try {
    const patientName = String(req.body?.patient_name || '').trim();
    const patientPhone = String(req.body?.patient_phone || '').trim();
    const testName = String(req.body?.test_name || '').trim();
    const notes = String(req.body?.notes || '').trim().slice(0, 500);
    const patientUserId = req.body?.patient_user_id ? Number(req.body.patient_user_id) : null;
    const doctorUserId = req.body?.doctor_user_id ? Number(req.body.doctor_user_id) : null;
    const fileName = String(req.body?.file_name || 'report.pdf').trim().replace(/[^a-zA-Z0-9._-]/g, '_');
    const mimeType = String(req.body?.mime_type || '').trim();
    const fileBase64 = String(req.body?.file_base64 || '').trim();

    if (!patientName || !testName || !fileBase64) {
      return res.status(400).json({ error: 'Patient name, test name, and report file are required' });
    }

    const ext = ALLOWED_MIME_TYPES.get(mimeType);
    if (!ext) {
      return res.status(400).json({ error: 'Only PDF, PNG, or JPG files are allowed' });
    }

    const rawBase64 = fileBase64.includes(',') ? fileBase64.split(',').pop() : fileBase64;
    const buffer = Buffer.from(rawBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 6 * 1024 * 1024) {
      return res.status(400).json({ error: 'File must be between 1 byte and 6 MB' });
    }

    await fs.mkdir(REPORTS_DIR, { recursive: true });
    const uniqueName = `${Date.now()}-${randomBytes(6).toString('hex')}${ext}`;
    await fs.writeFile(path.join(REPORTS_DIR, uniqueName), buffer);

    const year = new Date().getFullYear();
    const reportCode = `RPT-${year}-${randomBytes(2).toString('hex').toUpperCase()}`;

    const id = await createLabReport({
      report_code: reportCode,
      patient_user_id: patientUserId,
      patient_name: patientName,
      patient_phone: patientPhone,
      test_name: testName,
      doctor_user_id: doctorUserId,
      uploaded_by_user_id: req.portalUser.id || null,
      file_name: fileName,
      mime_type: mimeType,
      file_path: uniqueName,
      notes,
      status: 'ready',
    });

    res.status(201).json({ id, report_code: reportCode });
  } catch (error) {
    next(error);
  }
}

export async function updateReportStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const status = String(req.body?.status || '').trim();
    if (!Number.isInteger(id) || id <= 0 || !['pending', 'ready', 'delivered'].includes(status)) {
      return res.status(400).json({ error: 'Invalid report ID or status' });
    }
    const ok = await updateLabReportStatus(id, status);
    if (!ok) return res.status(404).json({ error: 'Report not found' });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function downloadLabReport(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid report ID' });
    }
    const report = await findLabReportById(id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const { role, id: userId } = req.portalUser;
    let isPatientPhoneMatch = false;
    if (role === 'patient' && report.patient_user_id !== userId) {
      const dbUser = await findUserById(userId);
      const userDigits = String(dbUser?.phone || '').replace(/\D/g, '').slice(-10);
      const reportDigits = String(report.patient_phone || '').replace(/\D/g, '').slice(-10);
      isPatientPhoneMatch = userDigits.length >= 7 && userDigits === reportDigits;
    }

    const isAllowed =
      role === 'admin'
      || role === 'staff'
      || (role === 'doctor' && report.doctor_user_id === userId)
      || (role === 'patient' && (report.patient_user_id === userId || isPatientPhoneMatch));

    if (!isAllowed) {
      return res.status(403).json({ error: 'Access denied to this report' });
    }

    const fullPath = path.resolve(REPORTS_DIR, path.basename(report.file_path));
    if (!fullPath.startsWith(REPORTS_DIR)) {
      return res.status(400).json({ error: 'Invalid file path' });
    }

    res.setHeader('Content-Type', report.mime_type);
    res.setHeader('Content-Disposition', `inline; filename="${report.file_name}"`);
    res.sendFile(fullPath);
  } catch (error) {
    next(error);
  }
}

export async function getMyAttendance(req, res, next) {
  try {
    if (!req.portalUser?.id) {
      return res.json({ linked: false, attendance: null, events: [], history: [] });
    }
    const user = await findUserById(req.portalUser.id);
    if (!user || !user.employee_id) {
      return res.json({ linked: false, user_code: req.portalUser.user_code, attendance: null, events: [], history: [] });
    }
    const details = await getEmployeeAttendanceDetails(user.employee_id);
    res.json({ ...details, user_code: user.user_code });
  } catch (error) {
    next(error);
  }
}
