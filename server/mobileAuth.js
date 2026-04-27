const TOKEN_PREFIX = 'Bearer ';

const getDevUsers = () => {
  if (!process.env.MOBILE_DEV_TOKEN) return [];

  return [{
    token: process.env.MOBILE_DEV_TOKEN,
    userId: process.env.MOBILE_DEV_USER_ID || 'fatih',
    displayName: process.env.MOBILE_DEV_DISPLAY_NAME || 'Fatih',
    tenantKey: process.env.MOBILE_DEV_TENANT_KEY || 'family-budget',
    flag: process.env.MOBILE_DEV_FLAG || 'fatih',
    defaultBudgetId: process.env.MOBILE_DEV_BUDGET_ID,
    roles: ['owner'],
  }];
};

const parseUsers = () => {
  const raw = process.env.MOBILE_USERS_JSON;
  if (!raw) return getDevUsers();

  try {
    const parsed = JSON.parse(raw);
    const users = Array.isArray(parsed) ? parsed : parsed.users;
    if (!Array.isArray(users)) return getDevUsers();
    return users.filter((user) => (
      user &&
      typeof user === 'object' &&
      typeof user.token === 'string' &&
      typeof user.userId === 'string' &&
      typeof user.displayName === 'string' &&
      typeof user.tenantKey === 'string'
    ));
  } catch (error) {
    console.error('[mobile-auth] Failed to parse MOBILE_USERS_JSON:', error instanceof Error ? error.message : error);
    return getDevUsers();
  }
};

const normalizeRoles = (roles) => {
  if (!Array.isArray(roles)) return ['viewer'];
  const allowed = roles.filter((role) => role === 'owner' || role === 'viewer');
  return allowed.length > 0 ? allowed : ['viewer'];
};

const toSession = (user) => ({
  userId: user.userId,
  displayName: user.displayName,
  tenantKey: user.tenantKey,
  flag: user.flag,
  defaultBudgetId: user.defaultBudgetId,
  roles: normalizeRoles(user.roles),
});

export const getMobileSessionFromRequest = (req) => {
  const authorization = req.headers?.authorization || req.headers?.Authorization || '';
  if (!authorization.startsWith(TOKEN_PREFIX)) {
    return null;
  }

  const token = authorization.slice(TOKEN_PREFIX.length).trim();
  if (!token) return null;

  const user = parseUsers().find((candidate) => candidate.token === token);
  return user ? toSession(user) : null;
};

const getAuthFailureMessage = (req) => {
  const authorization = req.headers?.authorization || req.headers?.Authorization || '';
  if (!authorization.startsWith(TOKEN_PREFIX)) {
    return 'Authorization header eksik. Ayarlar ekranında mobil tokenı kaydedin.';
  }

  if (parseUsers().length === 0) {
    return 'Backend üzerinde mobil kullanıcı tanımlı değil. MOBILE_DEV_TOKEN veya MOBILE_USERS_JSON ayarlayın.';
  }

  return 'Mobil token backend yapılandırmasıyla eşleşmiyor. Ayarlar ekranındaki tokenı ve backend env değerini kontrol edin.';
};

export const requireMobileSession = (req, res) => {
  const session = getMobileSessionFromRequest(req);
  if (session) return session;

  res.statusCode = 401;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({
    error: 'Unauthorized',
    message: getAuthFailureMessage(req),
  }));
  return null;
};
