import asyncHandler from '../middleware/asyncHandler.js';
import { getRecentContactMessages } from '../models/adminContactModel.js';

export const listContactMessages = asyncHandler(async (_req, res) => {
  res.json(await getRecentContactMessages());
});
