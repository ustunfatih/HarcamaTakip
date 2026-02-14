const parseBoolean = (value, defaultValue = false) => {
  if (value === undefined || value === null || value === '') return defaultValue;
  const normalized = String(value).trim().toLowerCase();
  return ['1', 'true', 'yes', 'on'].includes(normalized);
};

export const isAccessGateEnabled = () => parseBoolean(process.env.ENABLE_ACCESS_GATE, false);

export const getAuthMode = () => (isAccessGateEnabled() ? 'enabled' : 'disabled');
