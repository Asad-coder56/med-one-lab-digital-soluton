import { isIP } from 'node:net';

function normalizeIp(value) {
  if (typeof value !== 'string') return '';
  const rawIp = value.trim();
  const ip = rawIp === '::1' ? '127.0.0.1' : rawIp.replace(/^::ffff:/i, '');
  return isIP(ip) === 4 ? ip : '';
}

function ipv4ToNumber(ip) {
  return ip.split('.').reduce((result, octet) => (result * 256) + Number(octet), 0) >>> 0;
}

function isPrivateIp(ip) {
  const parts = ip.split('.').map(Number);
  return parts[0] === 10
    || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31)
    || (parts[0] === 192 && parts[1] === 168);
}

function parseNetwork(value) {
  const [address, prefixValue] = value.trim().split('/');
  const ip = normalizeIp(address);
  const prefix = prefixValue === undefined ? 32 : Number(prefixValue);
  if (!ip || !isPrivateIp(ip) || !Number.isInteger(prefix) || prefix < 16 || prefix > 32) return null;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (ipv4ToNumber(ip) & mask) >>> 0;
  return { mask, network };
}

function clientIp(req) {
  const socketIp = normalizeIp(req.socket.remoteAddress);
  if (socketIp === '127.0.0.1' || socketIp === '::1') {
    const proxiedIp = normalizeIp(req.get('x-office-client-ip'));
    if (proxiedIp) return proxiedIp;
  }
  return socketIp;
}

function getAllowedNetworks(configured = process.env.ATTENDANCE_ALLOWED_CIDRS) {
  if (!configured?.trim()) return null;
  const networks = configured.split(',').map(parseNetwork);
  return networks.some((network) => !network) ? null : networks;
}

export default function requireOfficeNetwork(req, res, next) {
  const networks = getAllowedNetworks();
  if (!networks) {
    return res.status(503).json({ error: 'Employee clock access is not configured. Set ATTENDANCE_ALLOWED_CIDRS to the private office Wi-Fi network in the server .env file.' });
  }

  const ip = clientIp(req);
  if (!ip || (ip !== '127.0.0.1' && !isPrivateIp(ip))) {
    return res.status(403).json({ error: 'Employee clock actions are available only on the office Wi-Fi.' });
  }

  const address = ipv4ToNumber(ip);
  if (ip !== '127.0.0.1' && !networks.some(({ mask, network }) => ((address & mask) >>> 0) === network)) {
    return res.status(403).json({ error: 'Connect to the office Wi-Fi to use the employee clock.' });
  }

  req.officeClientIp = ip;
  next();
}

export { clientIp, normalizeIp };
export { getAllowedNetworks };
