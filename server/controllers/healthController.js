import asyncHandler from '../middleware/asyncHandler.js';
import { checkDatabaseConnection } from '../models/healthModel.js';

export const getHealth = asyncHandler(async (_req, res) => {
  await checkDatabaseConnection();
  res.json({ ok: true });
});
