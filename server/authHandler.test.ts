import { afterEach, describe, it } from '../scripts/vitest-lite.cjs';

const loadAuthHandler = async () => {
  const cwd = (globalThis as any).process.cwd();
  const fileUrl = `file://${encodeURI(`${cwd}/server/authHandler.js`)}`;
  return (0, eval)(`import(${JSON.stringify(fileUrl)})`);
};

const originalEnvironment = {
  ACCESS_CODE: process.env.ACCESS_CODE,
  MOBILE_DEV_TOKEN: process.env.MOBILE_DEV_TOKEN,
  SESSION_SECRET: process.env.SESSION_SECRET,
};

const restoreEnvironmentValue = (key: keyof typeof originalEnvironment) => {
  const value = originalEnvironment[key];
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
};

afterEach(() => {
  restoreEnvironmentValue('ACCESS_CODE');
  restoreEnvironmentValue('MOBILE_DEV_TOKEN');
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
  await handleLogin({ method: 'POST', body: { accessCode } }, response);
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
