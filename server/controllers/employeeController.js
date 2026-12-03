import asyncHandler from '../middleware/asyncHandler.js';
import {
  addEmployee,
  getAttendanceForDate,
  getEmployees,
  updateEmployeePin,
  updateEmployee,
} from '../models/employeeModel.js';
import {
  parseResourceId,
  validateAttendanceDate,
  validateEmployee,
  validateEmployeeUpdate,
} from '../utils/adminValidation.js';
import { generateEmployeePin, hashEmployeePin } from '../utils/employeePin.js';
import { clientIp, getAllowedNetworks } from '../middleware/requireOfficeNetwork.js';

export const listEmployees = asyncHandler(async (_req, res) => {
  res.json(await getEmployees());
});

export const createEmployee = asyncHandler(async (req, res) => {
  const employee = validateEmployee(req.body);
  const pin = generateEmployeePin();
  const pin_hash = await hashEmployeePin(pin);
  const id = await addEmployee({ ...employee, pin_hash });
  res.status(201).json({ id, ...employee, pin, has_pin: true, is_active: 1 });
});

export const resetEmployeePin = asyncHandler(async (req, res) => {
  const id = parseResourceId(req.params.id, 'Employee id');
  const pin = generateEmployeePin();
  const updated = await updateEmployeePin(id, await hashEmployeePin(pin));
  if (!updated) return res.status(404).json({ error: 'Employee not found' });
  res.json({ id, pin });
});

export const saveEmployee = asyncHandler(async (req, res) => {
  const id = parseResourceId(req.params.id, 'Employee id');
  const employee = validateEmployeeUpdate(req.body);
  const updated = await updateEmployee(id, employee);
  if (!updated) return res.status(404).json({ error: 'Employee not found' });
  res.json({ ok: true });
});

export const listAttendance = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (typeof date !== 'string') {
    return res.status(400).json({ error: 'date is required in YYYY-MM-DD format' });
  }
  res.json(await getAttendanceForDate(validateAttendanceDate(date)));
});

export const getAttendanceNetworkInfo = asyncHandler(async (req, res) => {
  res.json({
    client_ip: clientIp(req),
    configured: Boolean(getAllowedNetworks()),
    time_zone: process.env.ATTENDANCE_TIME_ZONE || 'Asia/Karachi',
  });
});
