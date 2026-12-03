import asyncHandler from '../middleware/asyncHandler.js';
import { getActiveTestById, getTests } from '../models/testModel.js';
import { parseTestId, parseTestListQuery } from '../utils/testQuery.js';

export const listTests = asyncHandler(async (req, res) => {
  const filters = parseTestListQuery(req.query);
  res.json(await getTests(filters));
});

export const getTest = asyncHandler(async (req, res) => {
  const id = parseTestId(req.params.id);
  const test = await getActiveTestById(id);
  if (!test) return res.status(404).json({ error: 'Test not found' });
  res.json(test);
});
