import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const CONFIG_PATH = join(__dirname, '..', '..', 'config', 'users.json');

let cachedConfig = null;

const CONTACT_FIELDS = ['phone', 'email', 'reportsEnabled', 'deliveryMethod'];
const PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;

const loadContactOverrides = () => {
  const raw = process.env.REPORT_CONTACTS_JSON;
  if (!raw) return {};

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('REPORT_CONTACTS_JSON must be valid JSON');
  }

  if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') {
    throw new Error('REPORT_CONTACTS_JSON must be an object keyed by flag');
  }

  return Object.fromEntries(
    Object.entries(parsed).map(([flag, contact]) => {
      if (!contact || Array.isArray(contact) || typeof contact !== 'object') {
        throw new Error(`REPORT_CONTACTS_JSON entry for ${flag} must be an object`);
      }

      const override = {};
      for (const field of CONTACT_FIELDS) {
        if (Object.prototype.hasOwnProperty.call(contact, field)) {
          override[field] = contact[field];
        }
      }

      if (
        override.phone !== undefined &&
        override.phone !== '' &&
        (typeof override.phone !== 'string' || !PHONE_PATTERN.test(override.phone))
      ) {
        throw new Error(`REPORT_CONTACTS_JSON phone for ${flag} must use international format`);
      }
      if (override.email !== undefined && typeof override.email !== 'string') {
        throw new Error(`REPORT_CONTACTS_JSON email for ${flag} must be a string`);
      }
      if (
        override.deliveryMethod !== undefined &&
        !['email', 'imessage'].includes(override.deliveryMethod)
      ) {
        throw new Error(`REPORT_CONTACTS_JSON deliveryMethod for ${flag} is invalid`);
      }
      if (override.reportsEnabled !== undefined && typeof override.reportsEnabled !== 'boolean') {
        throw new Error(`REPORT_CONTACTS_JSON reportsEnabled for ${flag} must be boolean`);
      }

      return [flag, override];
    }),
  );
};

export const loadConfig = () => {
  if (cachedConfig) return cachedConfig;
  const raw = readFileSync(CONFIG_PATH, 'utf-8');
  const baseConfig = JSON.parse(raw);
  const contactOverrides = loadContactOverrides();
  cachedConfig = {
    ...baseConfig,
    users: baseConfig.users.map(user => ({
      ...user,
      ...(contactOverrides[user.flag] || {}),
    })),
  };
  return cachedConfig;
};

export const getEnabledUsers = () => {
  const config = loadConfig();
  // The retired iMessage relay must not trigger scheduled email fallback.
  return config.users.filter(u => u.reportsEnabled && u.deliveryMethod !== 'imessage');
};

export const getReportSettings = () => {
  const config = loadConfig();
  return config.reportSettings;
};

export const getUserByFlag = (flag) => {
  const config = loadConfig();
  return config.users.find(u => u.flag === flag) || null;
};
