import asyncHandler from '../middleware/asyncHandler.js';
import { getBranches } from '../models/branchModel.js';

export const listBranches = asyncHandler(async (req, res) => {
  const { city } = req.query;
  if (city !== undefined && typeof city !== 'string') {
    const error = new Error('city must be a string');
    error.statusCode = 400;
    throw error;
  }
  res.json(await getBranches(city?.trim() || ''));
});
