import { generateEmployeePin, hashEmployeePin } from '../utils/employeePin.js';
import { addEmployee, updateEmployeePin } from '../models/employeeModel.js';
import {
  createUser,
  findUserByCode,
  findUserById,
  listUsers,
  updateUser,
  updateUserPin,
  USER_ROLES,
} from '../models/userModel.js';

const ROLE_PREFIX = {
  admin: 'ADM',
  staff: 'STF',
  field_staff: 'FLD',
  doctor: 'DOC',
  patient: 'PAT',
  digital: 'DIG',
};

const EMPLOYEE_ROLES = new Set(['staff', 'field_staff', 'doctor', 'digital']);
const ROLE_JOB_TITLE = {
  staff: 'Reception / Lab Staff',
  field_staff: 'Home-Sampling Staff',
  doctor: 'Doctor',
  digital: 'Spirit Digital IT Team',
};

export async function getUsers(req, res, next) {
  try {
    const role = req.query.role ? String(req.query.role).trim() : undefined;
    if (role && !USER_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Invalid role filter' });
    }
    const items = await listUsers({ role });
    res.json({ items });
  } catch (error) {
    next(error);
  }
}

export async function addUser(req, res, next) {
  try {
    const fullName = String(req.body?.full_name || '').trim();
    const role = String(req.body?.role || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const email = String(req.body?.email || '').trim();
    const doctorId = req.body?.doctor_id ? Number(req.body.doctor_id) : null;
    const requestedCode = String(req.body?.user_code || '').trim().toUpperCase();
    const requestedPin = String(req.body?.pin || '').trim();

    if (!fullName || !USER_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Full name and a valid role are required' });
    }

    if (requestedPin && !/^\d{4,8}$/.test(requestedPin)) {
      return res.status(400).json({ error: 'PIN must be 4 to 8 digits' });
    }

    const userCode = requestedCode || `${ROLE_PREFIX[role]}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!/^[A-Z0-9_-]{3,40}$/.test(userCode)) {
      return res.status(400).json({ error: 'User ID must be 3-40 alphanumeric characters (dashes/underscores allowed)' });
    }

    const existing = await findUserByCode(userCode);
    if (existing) {
      return res.status(409).json({ error: `User ID ${userCode} already exists` });
    }

    const plainPin = requestedPin || generateEmployeePin();
    const pinHash = await hashEmployeePin(plainPin);

    let employeeId = req.body?.employee_id ? Number(req.body.employee_id) : null;
    if (!employeeId && EMPLOYEE_ROLES.has(role)) {
      employeeId = await addEmployee({
        name: fullName,
        phone,
        job_title: ROLE_JOB_TITLE[role] || 'Staff',
        pin_hash: pinHash,
      });
    }

    const id = await createUser({
      user_code: userCode,
      full_name: fullName,
      role,
      phone,
      email,
      pin_hash: pinHash,
      doctor_id: doctorId,
      employee_id: employeeId,
      is_active: true,
    });

    const user = await findUserById(id);
    res.status(201).json({ user, issued_pin: plainPin });
  } catch (error) {
    next(error);
  }
}

export async function editUser(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    const existing = await findUserById(id);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    const fullName = String(req.body?.full_name ?? existing.full_name).trim();
    const role = String(req.body?.role ?? existing.role).trim();
    const phone = String(req.body?.phone ?? existing.phone).trim();
    const email = String(req.body?.email ?? existing.email).trim();
    const doctorId = req.body?.doctor_id !== undefined
      ? (req.body.doctor_id ? Number(req.body.doctor_id) : null)
      : existing.doctor_id;
    const employeeId = req.body?.employee_id !== undefined
      ? (req.body.employee_id ? Number(req.body.employee_id) : null)
      : existing.employee_id;
    const isActive = req.body?.is_active !== undefined ? Boolean(req.body.is_active) : Boolean(existing.is_active);

    if (!fullName || !USER_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Valid full name and role are required' });
    }

    await updateUser(id, {
      full_name: fullName,
      role,
      phone,
      email,
      doctor_id: doctorId,
      employee_id: employeeId,
      is_active: isActive,
    });
    const user = await findUserById(id);
    res.json({ user });
  } catch (error) {
    next(error);
  }
}

export async function resetUserPin(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    const existing = await findUserById(id);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    const requestedPin = String(req.body?.pin || '').trim();
    if (requestedPin && !/^\d{4,8}$/.test(requestedPin)) {
      return res.status(400).json({ error: 'PIN must be 4 to 8 digits' });
    }

    const plainPin = requestedPin || generateEmployeePin();
    const pinHash = await hashEmployeePin(plainPin);
    await updateUserPin(id, pinHash);
    if (existing.employee_id) {
      await updateEmployeePin(existing.employee_id, pinHash);
    }

    res.json({ user: existing, issued_pin: plainPin });
  } catch (error) {
    next(error);
  }
}
