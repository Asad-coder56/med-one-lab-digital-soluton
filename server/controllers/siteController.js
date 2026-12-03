import asyncHandler from '../middleware/asyncHandler.js';
import {
  createService,
  getAdminSiteContent,
  getPublicSiteContent,
  updateService,
  updateSiteSettings,
} from '../models/siteModel.js';
import { parseResourceId, validateService, validateServiceUpdate, validateSiteSettings } from '../utils/adminValidation.js';

export const getPublicSite = asyncHandler(async (_req, res) => {
  res.json(await getPublicSiteContent());
});

export const getAdminSite = asyncHandler(async (_req, res) => {
  res.json(await getAdminSiteContent());
});

export const saveSiteSettings = asyncHandler(async (req, res) => {
  const settings = validateSiteSettings(req.body);
  await updateSiteSettings(settings);
  res.json({ ok: true });
});

export const addService = asyncHandler(async (req, res) => {
  const service = validateService(req.body);
  const id = await createService(service);
  res.status(201).json({ id, ...service, is_active: 1 });
});

export const saveService = asyncHandler(async (req, res) => {
  const id = parseResourceId(req.params.id, 'Service id');
  const service = validateServiceUpdate(req.body);
  const updated = await updateService(id, service);
  if (!updated) return res.status(404).json({ error: 'Service not found' });
  res.json({ ok: true });
});
