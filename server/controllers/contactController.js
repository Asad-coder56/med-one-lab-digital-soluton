import asyncHandler from '../middleware/asyncHandler.js';
import { createContactMessage } from '../models/contactModel.js';

const isString = (value) => typeof value === 'string';

export const createMessage = asyncHandler(async (req, res) => {
  const { name, phone, email = '', message } = req.body || {};
  if (![name, phone, email, message].every(isString)) {
    return res.status(400).json({ error: 'Name, phone and message are required' });
  }
  if (!name.trim() || !phone.trim() || !message.trim()) {
    return res.status(400).json({ error: 'Name, phone and message are required' });
  }
  if (!/^[0-9+\-\s]{7,20}$/.test(phone.trim())) {
    return res.status(400).json({ error: 'Enter a valid phone number' });
  }

  await createContactMessage({
    name: name.trim().slice(0, 100),
    phone: phone.trim(),
    email: email.trim().slice(0, 120),
    message: message.trim().slice(0, 2000),
  });
  res.status(201).json({ ok: true });
});
