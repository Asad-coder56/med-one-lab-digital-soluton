function invalid(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

export function validateClockCredentials(body) {
  const rawId = body?.employee_id;
  const numericId = Number(rawId);
  let employee_id;

  if (rawId !== '' && rawId !== null && rawId !== undefined && Number.isSafeInteger(numericId) && numericId >= 1) {
    employee_id = numericId;
  } else if (typeof rawId === 'string' && /^[A-Za-z0-9_-]{3,40}$/.test(rawId.trim())) {
    employee_id = rawId.trim().toUpperCase();
  } else {
    throw invalid('Enter a valid employee code or Portal User ID');
  }

  if (typeof body?.pin !== 'string' || !/^\d{4,8}$/.test(body.pin)) {
    throw invalid('PIN must contain 4 to 8 digits');
  }
  return { employee_id, pin: body.pin };
}

export function validateClockAction(body) {
  const { employee_id, pin } = validateClockCredentials(body);
  const action = body?.action;
  if (!['check_in', 'break_start', 'break_end', 'check_out'].includes(action)) {
    throw invalid('Select a valid clock action');
  }
  const break_type = body?.break_type ?? '';
  if (action === 'break_start' && !['lunch', 'tea', 'prayer', 'other'].includes(break_type)) {
    throw invalid('Select a break type');
  }
  return { employee_id, pin, action, break_type };
}

