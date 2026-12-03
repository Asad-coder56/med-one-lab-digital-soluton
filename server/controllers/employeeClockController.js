import asyncHandler from '../middleware/asyncHandler.js';
import {
  getClockStatus as getClockStatusModel,
  punchClock as punchClockModel,
} from '../models/employeeClockModel.js';
import {
  validateClockAction,
  validateClockCredentials,
} from '../utils/employeeClockValidation.js';

export const getClockStatus = asyncHandler(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(await getClockStatusModel(validateClockCredentials(req.body)));
});

export const punchClock = asyncHandler(async (req, res) => {
  const action = validateClockAction(req.body);
  res.setHeader('Cache-Control', 'no-store');
  res.json(await punchClockModel({ ...action, ip: req.officeClientIp }));
});
