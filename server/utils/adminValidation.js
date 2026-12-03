function invalid(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function text(value, field, maximum, { required = true } = {}) {
  if (typeof value !== 'string') throw invalid(`${field} must be text`);
  const trimmed = value.trim();
  if (required && !trimmed) throw invalid(`${field} is required`);
  if (trimmed.length > maximum) throw invalid(`${field} must be ${maximum} characters or fewer`);
  return trimmed;
}

export function validateSiteSettings(body) {
  const settings = {
    name: text(body?.name, 'Lab name', 120),
    tagline: text(body?.tagline, 'Tagline', 200),
    phone: text(body?.phone, 'Phone', 30),
    whatsapp: text(body?.whatsapp, 'WhatsApp number', 20),
    email: text(body?.email, 'Email', 120),
    hours: text(body?.hours, 'Hours', 120),
    address: text(body?.address, 'Address', 255),
  };
  if (!/^[0-9+\-\s()]{7,30}$/.test(settings.phone)) throw invalid('Enter a valid phone number');
  if (!/^\d{8,20}$/.test(settings.whatsapp)) {
    throw invalid('WhatsApp number must contain 8 to 20 digits, including country code');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email)) throw invalid('Enter a valid email address');
  return settings;
}

export function validateService(body) {
  return {
    name: text(body?.name, 'Service name', 120),
    description: text(body?.description ?? '', 'Service description', 255, { required: false }),
  };
}

export function validateServiceUpdate(body) {
  const service = validateService(body);
  if (typeof body?.is_active !== 'boolean') throw invalid('is_active must be true or false');
  return { ...service, is_active: body.is_active };
}

export function validateEmployee(body) {
  const employee = {
    name: text(body?.name, 'Employee name', 120),
    phone: text(body?.phone ?? '', 'Phone', 30, { required: false }),
    job_title: text(body?.job_title ?? '', 'Job title', 100, { required: false }),
  };
  if (employee.phone && !/^[0-9+\-\s()]{7,30}$/.test(employee.phone)) {
    throw invalid('Enter a valid employee phone number');
  }
  return employee;
}

export function validateEmployeeUpdate(body) {
  const employee = validateEmployee(body);
  if (typeof body?.is_active !== 'boolean') throw invalid('is_active must be true or false');
  return { ...employee, is_active: body.is_active };
}

export function validateAttendanceDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw invalid('date must use YYYY-MM-DD format');
  }
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    throw invalid('date must be a valid calendar date');
  }
  return date;
}

export function validateAttendance(body) {
  const employee_id = Number(body?.employee_id);
  if (!Number.isSafeInteger(employee_id) || employee_id < 1) {
    throw invalid('employee_id must be a positive integer');
  }
  const date = validateAttendanceDate(body?.date);
  const { status } = body || {};
  if (!['present', 'absent', 'leave'].includes(status)) {
    throw invalid('status must be present, absent, or leave');
  }
  return {
    employee_id,
    date,
    status,
    notes: text(body?.notes ?? '', 'Notes', 255, { required: false }),
  };
}

export function parseResourceId(value, label = 'id') {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw invalid(`${label} must be a positive integer`);
  }
  const id = Number(value);
  if (!Number.isSafeInteger(id)) throw invalid(`${label} must be a positive integer`);
  return id;
}
