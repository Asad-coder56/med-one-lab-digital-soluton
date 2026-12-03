import asyncHandler from '../middleware/asyncHandler.js';
import { listAllDoctors, createDoctor, updateDoctor, deleteDoctor } from '../models/doctorModel.js';
import { listServiceRequests, REQUEST_STATUSES as MODEL_REQUEST_STATUSES, updateServiceRequestStatus } from '../models/serviceRequestModel.js';
import { listAllReviews, createReview, updateReviewPublished, deleteReview } from '../models/reviewModel.js';
import { getDetailedAnalytics } from '../models/analyticsModel.js';
import { listAllTests, createTest, updateTest, deleteTest } from '../models/testModel.js';
import { getCategories, findOrCreateCategory } from '../models/categoryModel.js';
import { listChatLogs } from '../models/chatLogModel.js';

const REQUEST_STATUSES = new Set(MODEL_REQUEST_STATUSES);
const DIVISIONS = new Set(['lab', 'digital']);

function parsePositiveId(raw) {
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

// --- Tests ---
async function resolveCategoryId(body = {}) {
  const directId = parsePositiveId(body.category_id);
  if (directId) return directId;
  if (typeof body.category_name === 'string' && body.category_name.trim()) {
    return findOrCreateCategory(body.category_name);
  }
  return null;
}

export const adminGetTests = asyncHandler(async (_req, res) => {
  const [items, categories] = await Promise.all([listAllTests(), getCategories()]);
  res.json({ items, categories });
});

export const adminCreateTest = asyncHandler(async (req, res) => {
  const { name } = req.body || {};
  const categoryId = await resolveCategoryId(req.body);
  if (!categoryId || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Category and test name are required' });
  }
  const id = await createTest({ ...req.body, category_id: categoryId, name: name.trim().slice(0, 200) });
  res.status(201).json({ ok: true, id });
});

export const adminUpdateTest = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id);
  const { name } = req.body || {};
  const categoryId = await resolveCategoryId(req.body);
  if (!id || !categoryId || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Valid test id, category, and name are required' });
  }
  const ok = await updateTest(id, { ...req.body, category_id: categoryId, name: name.trim().slice(0, 200) });
  if (!ok) return res.status(404).json({ error: 'Test not found' });
  res.json({ ok: true });
});

export const adminDeleteTest = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid test id' });
  const ok = await deleteTest(id);
  if (!ok) return res.status(404).json({ error: 'Test not found' });
  res.json({ ok: true });
});

// --- Doctors ---
export const adminGetDoctors = asyncHandler(async (_req, res) => {
  const items = await listAllDoctors();
  res.json({ items });
});

export const adminCreateDoctor = asyncHandler(async (req, res) => {
  const { name, specialty } = req.body || {};
  if (typeof name !== 'string' || !name.trim() || typeof specialty !== 'string' || !specialty.trim()) {
    return res.status(400).json({ error: 'Doctor name and specialty are required' });
  }
  const id = await createDoctor({ ...req.body, name: name.trim(), specialty: specialty.trim() });
  res.status(201).json({ ok: true, id });
});

export const adminUpdateDoctor = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id);
  const { name, specialty } = req.body || {};
  if (!id || typeof name !== 'string' || !name.trim() || typeof specialty !== 'string' || !specialty.trim()) {
    return res.status(400).json({ error: 'Valid doctor id, name, and specialty are required' });
  }
  const ok = await updateDoctor(id, { ...req.body, name: name.trim(), specialty: specialty.trim() });
  if (!ok) return res.status(404).json({ error: 'Doctor not found' });
  res.json({ ok: true });
});

export const adminDeleteDoctor = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid doctor id' });
  const ok = await deleteDoctor(id);
  if (!ok) return res.status(404).json({ error: 'Doctor not found' });
  res.json({ ok: true });
});

// --- Service Requests ---
export const adminGetRequests = asyncHandler(async (req, res) => {
  const { type, status } = req.query || {};
  const items = await listServiceRequests({
    type: typeof type === 'string' && type ? type : undefined,
    status: typeof status === 'string' && status ? status : undefined,
  });
  res.json({ items });
});

export const adminUpdateRequestStatus = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id);
  const { status, assigned_to_user_id } = req.body || {};
  if (!id || !REQUEST_STATUSES.has(status)) {
    return res.status(400).json({ error: 'Valid request id and status required' });
  }
  const assignedToUserId = assigned_to_user_id !== undefined
    ? (assigned_to_user_id ? parsePositiveId(assigned_to_user_id) : null)
    : undefined;
  const ok = await updateServiceRequestStatus(id, status, { assignedToUserId });
  if (!ok) return res.status(404).json({ error: 'Request not found' });
  res.json({ ok: true });
});

// --- Reviews ---
export const adminGetReviews = asyncHandler(async (_req, res) => {
  const items = await listAllReviews();
  res.json({ items });
});

export const adminCreateReview = asyncHandler(async (req, res) => {
  const { reviewer_name, division = 'lab', rating = 5, comment, is_published = true } = req.body || {};
  if (typeof reviewer_name !== 'string' || !reviewer_name.trim() || typeof comment !== 'string' || !comment.trim()) {
    return res.status(400).json({ error: 'Reviewer name and comment are required' });
  }
  const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const id = await createReview({
    reviewer_name: reviewer_name.trim().slice(0, 120),
    division: DIVISIONS.has(division) ? division : 'lab',
    rating: safeRating,
    comment: comment.trim().slice(0, 1000),
    is_published: Boolean(is_published),
  });
  res.status(201).json({ ok: true, id });
});

export const adminToggleReview = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id);
  const { is_published } = req.body || {};
  if (!id || typeof is_published !== 'boolean') {
    return res.status(400).json({ error: 'Valid review id and is_published boolean required' });
  }
  const ok = await updateReviewPublished(id, is_published);
  if (!ok) return res.status(404).json({ error: 'Review not found' });
  res.json({ ok: true });
});

export const adminDeleteReview = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid review id' });
  const ok = await deleteReview(id);
  if (!ok) return res.status(404).json({ error: 'Review not found' });
  res.json({ ok: true });
});

// --- Analytics ---
export const adminGetAnalytics = asyncHandler(async (_req, res) => {
  const analytics = await getDetailedAnalytics();
  res.json(analytics);
});

// --- Chat Logs ---
export const adminGetChatLogs = asyncHandler(async (req, res) => {
  const onlyUnmatched = req.query?.unmatched === '1' || req.query?.unmatched === 'true';
  const items = await listChatLogs({ onlyUnmatched });
  res.json({ items });
});
