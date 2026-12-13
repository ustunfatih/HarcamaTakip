import { afterEach, describe, it } from '../scripts/vitest-lite.cjs';

const loadAuthHandler = async () => {
  const cwd = (globalThis as any).process.cwd();
  const fileUrl = `file://${encodeURI(`${cwd}/server/authHandler.js`)}`;
  return (0, eval)(`import(${JSON.stringify(fileUrl)})`);
};

const originalEnvironment = {
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  ACCESS_CODE: process.env.ACCESS_CODE,
  MOBILE_DEV_TOKEN: process.env.MOBILE_DEV_TOKEN,
  PWA_AUTO_LOGIN: process.env.PWA_AUTO_LOGIN,
  SESSION_SECRET: process.env.SESSION_SECRET,
};

const restoreEnvironmentValue = (key: keyof typeof originalEnvironment) => {
  const value = originalEnvironment[key];
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
};

afterEach(() => {
  restoreEnvironmentValue('GOOGLE_CLIENT_ID');
  restoreEnvironmentValue('ACCESS_CODE');
  restoreEnvironmentValue('MOBILE_DEV_TOKEN');
  restoreEnvironmentValue('PWA_AUTO_LOGIN');
  restoreEnvironmentValue('SESSION_SECRET');
});

const login = async (accessCode: unknown) => {
  const { handleLogin } = await loadAuthHandler();
  const result: { statusCode?: number; body?: Record<string, unknown>; cookie?: string } = {};
  const response = {
    status(statusCode: number) {
      result.statusCode = statusCode;
      return this;
    },
    json(body: Record<string, unknown>) {
      result.body = body;
      return this;
    },
    setHeader(name: string, value: string) {
      if (name === 'Set-Cookie') result.cookie = value;
    },
  };
  await handleLogin({ method: 'POST', headers: {}, body: { accessCode } }, response);
  return result;
};

const authStatus = async (cookie?: string) => {
  const { handleAuthStatus } = await loadAuthHandler();
  const result: { statusCode?: number; body?: Record<string, unknown>; cookie?: string } = {};
  const response = {
    status(statusCode: number) {
      result.statusCode = statusCode;
      return this;
    },
    json(body: Record<string, unknown>) {
      result.body = body;
      return this;
    },
    setHeader(name: string, value: string) {
      if (name === 'Set-Cookie') result.cookie = value;
    },
  };
  handleAuthStatus({ headers: cookie ? { cookie } : {} }, response);
  return result;
};

describe('PWA login credentials', () => {
  it('accepts MOBILE_DEV_TOKEN when ACCESS_CODE is not configured', async () => {
    delete process.env.ACCESS_CODE;
    process.env.MOBILE_DEV_TOKEN = 'dev-token';
    process.env.SESSION_SECRET = 'test-session-secret';

    const result = await login('dev-token');

    if (result.statusCode !== 200 || result.body?.success !== true || !result.cookie) {
      throw new Error(`Expected successful MOBILE_DEV_TOKEN login, received ${JSON.stringify(result)}`);
    }
  });

  it('normalizes a quoted MOBILE_DEV_TOKEN like the mobile API', async () => {
    delete process.env.ACCESS_CODE;
    process.env.MOBILE_DEV_TOKEN = ' "dev-token" ';
    process.env.SESSION_SECRET = 'test-session-secret';

    const result = await login('dev-token');

    if (result.statusCode !== 200) throw new Error('Expected quoted MOBILE_DEV_TOKEN to be accepted');
  });

  it('continues to accept ACCESS_CODE and rejects an unknown credential', async () => {
    process.env.ACCESS_CODE = 'web-code';
    process.env.MOBILE_DEV_TOKEN = 'dev-token';
    process.env.SESSION_SECRET = 'test-session-secret';

    const accessCodeResult = await login('web-code');
    const invalidResult = await login('wrong-code');

    if (accessCodeResult.statusCode !== 200) throw new Error('Expected ACCESS_CODE to remain valid');
    if (invalidResult.statusCode !== 401) throw new Error('Expected unknown credential to be rejected');
  });

  it('requires SESSION_SECRET before accepting either credential', async () => {
    delete process.env.ACCESS_CODE;
    process.env.MOBILE_DEV_TOKEN = 'dev-token';
    delete process.env.SESSION_SECRET;

    const result = await login('dev-token');

    if (result.statusCode !== 503) throw new Error('Expected missing SESSION_SECRET to disable login');
  });
});

describe('PWA automatic login', () => {
  it('creates a session without prompting when explicitly enabled', async () => {
    process.env.PWA_AUTO_LOGIN = 'true';
    process.env.MOBILE_DEV_TOKEN = 'dev-token';
    process.env.SESSION_SECRET = 'test-session-secret';

    const result = await authStatus();

    if (result.statusCode !== 200 || result.body?.authenticated !== true || result.body?.autoLogin !== true || !result.cookie) {
      throw new Error(`Expected automatic session creation, received ${JSON.stringify(result)}`);
    }
  });

  it('does not bypass login unless automatic login is enabled', async () => {
    process.env.PWA_AUTO_LOGIN = 'false';
    process.env.MOBILE_DEV_TOKEN = 'dev-token';
    process.env.SESSION_SECRET = 'test-session-secret';

    const result = await authStatus();

    if (result.body?.authenticated !== false || result.cookie) {
      throw new Error('Expected login barrier to remain enabled');
    }
  });
});

describe('Google-only web access', () => {
  it('rejects old cookies and bypasses neither with an access code nor automatic login', async () => {
    process.env.SESSION_SECRET = 'test-session-secret';
    process.env.ACCESS_CODE = 'old-code';
    process.env.PWA_AUTO_LOGIN = 'true';
    const legacy = await login('old-code');
    if (!legacy.cookie) throw new Error('Expected a legacy session for this test');
    process.env.GOOGLE_CLIENT_ID = 'example.apps.googleusercontent.com';
    const status = await authStatus(legacy.cookie);
    if (status.body?.authenticated !== false || status.cookie) throw new Error('Accepted legacy session');
    const attempt = await login('old-code');
    if (attempt.statusCode !== 403 || attempt.cookie) throw new Error('Accepted legacy login');
  });
});
