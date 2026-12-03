import asyncHandler from '../middleware/asyncHandler.js';
import { getCategories } from '../models/categoryModel.js';

export const listCategories = asyncHandler(async (_req, res) => {
  res.json(await getCategories());
});
