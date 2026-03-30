import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const CONFIG_PATH = join(__dirname, '..', '..', 'config', 'users.json');

let cachedConfig = null;

export const loadConfig = () => {
  if (cachedConfig) return cachedConfig;
  const raw = readFileSync(CONFIG_PATH, 'utf-8');
  cachedConfig = JSON.parse(raw);
  return cachedConfig;
};

export const getEnabledUsers = () => {
  const config = loadConfig();
  return config.users.filter(u => u.reportsEnabled);
};

export const getReportSettings = () => {
  const config = loadConfig();
  return config.reportSettings;
};

export const getUserByFlag = (flag) => {
  const config = loadConfig();
  return config.users.find(u => u.flag === flag) || null;
};
