import { randomBytes, randomInt, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);

export function generateEmployeePin() {
  return String(randomInt(100000, 1000000));
}

export async function hashEmployeePin(pin) {
  const salt = randomBytes(16);
  const hash = await scrypt(pin, salt, 64);
  return `${salt.toString('base64url')}:${hash.toString('base64url')}`;
}

export async function verifyEmployeePin(pin, storedHash) {
  if (typeof storedHash !== 'string') return false;
  const [saltValue, hashValue] = storedHash.split(':');
  if (!saltValue || !hashValue) return false;
  const salt = Buffer.from(saltValue, 'base64url');
  const expected = Buffer.from(hashValue, 'base64url');
  if (salt.length !== 16 || expected.length !== 64) return false;
  const actual = await scrypt(pin, salt, expected.length);
  return timingSafeEqual(expected, actual);
}
