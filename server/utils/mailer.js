import nodemailer from 'nodemailer';

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const rawPass = (process.env.SMTP_PASS || '').trim();
  // Google displays 16-char App Passwords in 4-char groups with spaces; normalize for Gmail SMTP.
  const pass = host.toLowerCase().includes('gmail') ? rawPass.replace(/\s+/g, '') : rawPass;
  return {
    host,
    port: Number(process.env.SMTP_PORT) || 587,
    user: (process.env.SMTP_USER || '').trim().replace(/^["']|["']$/g, ''),
    pass,
    from: (process.env.FROM_EMAIL || 'noreply@medonelabdigital.com').trim(),
  };
}

export function isMailerConfigured() {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass);
}

let cachedKey = '';
let cachedTransporter = null;

function getTransporter() {
  const cfg = getSmtpConfig();
  if (!cfg.host || !cfg.user || !cfg.pass) return null;
  const key = `${cfg.host}:${cfg.port}:${cfg.user}:${cfg.pass}`;
  if (!cachedTransporter || cachedKey !== key) {
    cachedTransporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: { user: cfg.user, pass: cfg.pass },
    });
    cachedKey = key;
  }
  return { transporter: cachedTransporter, from: cfg.from };
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export async function sendConfirmationEmail({ to, name, patientCode, pin, requestType, details }) {
  if (!isValidEmail(to)) return false;
  const client = getTransporter();
  if (!client) return false;

  const safeName = escapeHtml(name || 'Valued Patient');
  const safeType = escapeHtml(String(requestType || 'request').replace(/_/g, ' '));
  const safeCode = escapeHtml(patientCode || 'Pending');
  const safePin = pin ? escapeHtml(pin) : '';
  const safeDetails = details ? escapeHtml(details) : '';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;background:#ffffff">
      <div style="background:#0A2463;padding:24px;text-align:center">
        <h1 style="color:#ffffff;margin:0;font-size:22px">MED-ONE LAB DIGITAL</h1>
        <p style="color:#38BDF8;margin:6px 0 0;font-size:13px">Request Confirmation Receipt</p>
      </div>
      <div style="padding:26px 24px;color:#0F172A">
        <p style="margin:0 0 12px;font-size:15px">Dear <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155">
          Thank you for choosing Med One Lab. Your <strong>${safeType}</strong> request has been received.
        </p>
        ${patientCode ? `
        <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;padding:16px;margin:0 0 18px;text-align:center">
          <p style="margin:0 0 4px;font-size:12px;color:#475569;text-transform:uppercase">Patient Portal ID</p>
          <p style="margin:0;font-size:26px;font-weight:bold;color:#0A2463;letter-spacing:2px">${safeCode}</p>
          ${safePin ? `<p style="margin:8px 0 0;font-size:13px;color:#334155">Portal PIN: <strong>${safePin}</strong> (keep this private)</p>` : ''}
        </div>` : ''}
        ${safeDetails ? `<p style="margin:0 0 16px;font-size:13px;color:#334155"><strong>Details:</strong> ${safeDetails}</p>` : ''}
        <p style="margin:0;font-size:13px;color:#475569">Our team will reach out shortly during working hours.</p>
        <div style="border-top:1px solid #e2e8f0;margin-top:22px;padding-top:14px;font-size:12px;color:#64748B">
          24-Kamran Block, Wahdat Road, Lahore &bull; 0321 4790619
        </div>
      </div>
    </div>
  `;

  await client.transporter.sendMail({
    from: client.from,
    to: to.trim(),
    subject: patientCode
      ? `Med One Lab — Request Confirmed (${patientCode})`
      : 'Med One Lab — Request Confirmed',
    html,
  });
  return true;
}

export async function sendPinResetEmail({ to, name, userCode, otp }) {
  if (!isValidEmail(to)) return false;
  const client = getTransporter();
  if (!client) return false;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;background:#ffffff">
      <div style="background:#0A2463;padding:22px;text-align:center">
        <h1 style="color:#ffffff;margin:0;font-size:20px">Med One Portal — PIN Reset</h1>
      </div>
      <div style="padding:24px;color:#0F172A">
        <p style="margin:0 0 12px;font-size:14px">Hello <strong>${escapeHtml(name || userCode)}</strong>,</p>
        <p style="margin:0 0 16px;font-size:14px;color:#334155">Use the verification code below to reset your Portal PIN for <strong>${escapeHtml(userCode)}</strong>. It expires in 10 minutes.</p>
        <div style="background:#EFF6FF;border-radius:10px;padding:16px;text-align:center;margin-bottom:16px">
          <span style="font-size:28px;font-weight:bold;letter-spacing:4px;color:#0A2463">${escapeHtml(otp)}</span>
        </div>
        <p style="margin:0;font-size:12px;color:#64748B">If you did not request a PIN reset, you can safely ignore this email.</p>
      </div>
    </div>
  `;

  await client.transporter.sendMail({
    from: client.from,
    to: to.trim(),
    subject: `Med One Portal — PIN Reset Code (${userCode})`,
    html,
  });
  return true;
}
