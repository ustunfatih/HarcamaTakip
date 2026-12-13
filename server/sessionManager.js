import { allowed } from './googleIdentity.js';
import crypto from 'node:crypto';

const COOKIE_NAME = 'harcama_session';
const SESSION_DURATION_MS = (process.env.GOOGLE_CLIENT_ID ? 180 : 30) * 24 * 60 * 60 * 1000;

const secret = () => {
  if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET not configured');
  return process.env.SESSION_SECRET;
};

const sign = (payload) => crypto.createHmac('sha256', secret()).update(payload).digest('base64url');

const safeEqual = (left, right) => {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export const createSession = (email) => {
  const payload = Buffer.from(JSON.stringify({
    email, iat: Date.now(),
    exp: Date.now() + SESSION_DURATION_MS,
    nonce: crypto.randomBytes(16).toString('hex'),
  })).toString('base64url');
  return `${payload}.${sign(payload)}`;
};

export const validateSession = (token) => {
  try {
    if (!token) return false;
    const [payload, signature] = token.split('.');
    if (!payload || !signature || !safeEqual(signature, sign(payload))) return false;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (process.env.GOOGLE_CLIENT_ID && !allowed(decoded.email, process.env)) return false;
    return typeof decoded.exp === 'number' && Date.now() <= decoded.exp;
  } catch {
    return false;
  }
};

export const getSessionFromCookie = (headers = {}) => {
  const cookieHeader = headers.cookie || headers.Cookie || '';
  const value = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE_NAME}=`));
  if (!value) return null;
  try { return decodeURIComponent(value.slice(COOKIE_NAME.length + 1)); } catch { return null; }
};

export const createSessionCookie = (token) => [
  `${COOKIE_NAME}=${encodeURIComponent(token)}`,
  'HttpOnly',
  ...(process.env.NODE_ENV === 'production' ? ['Secure'] : []),
  'SameSite=Lax',
  `Max-Age=${SESSION_DURATION_MS / 1000}`,
  'Path=/',
].join('; ');

export const createLogoutCookie = () => [
  `${COOKIE_NAME}=`,
  'HttpOnly',
  ...(process.env.NODE_ENV === 'production' ? ['Secure'] : []),
  'SameSite=Lax',
  'Max-Age=0',
  'Path=/',
].join('; ');
