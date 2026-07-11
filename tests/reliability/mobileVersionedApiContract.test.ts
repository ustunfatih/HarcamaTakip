import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from '../../scripts/vitest-lite.cjs';

const read = (relativePath: string) => fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8');

describe('versioned mobile API contract', () => {
  it('routes versioned session and report requests through authenticated handlers', () => {
    const serverSource = read('server/index.js');
    const vercelConfig = JSON.parse(read('vercel.json')) as { rewrites?: Array<{ source?: string; destination?: string }> };
    const rewrites = vercelConfig.rewrites || [];
    if (!serverSource.includes("/api/mobile/v1/me")) throw new Error('Missing versioned session route');
    if (!serverSource.includes("/api/mobile/v1/report/bootstrap")) throw new Error('Missing versioned report route');
    if (!serverSource.includes('handleApiRoute(meHandler')) throw new Error('Versioned session route is not consolidated');
    if (!serverSource.includes('handleApiRoute(mobileReportBootstrapHandler')) throw new Error('Versioned report route is not consolidated');
    if (!rewrites.some((rewrite) => rewrite.source === '/api/mobile/v1/me' && rewrite.destination === '/api/me')) {
      throw new Error('Missing Vercel rewrite for versioned session route');
    }
    if (!rewrites.some((rewrite) => rewrite.source === '/api/mobile/v1/report/bootstrap' && rewrite.destination === '/api/mobile/report/bootstrap')) {
      throw new Error('Missing Vercel rewrite for versioned report route');
    }
  });

  it('exposes schema version and raw numeric report fields', () => {
    const handlerSource = read('api/mobile/report/bootstrap.js');
    const reportSource = read('server/mobileReportBootstrap.js');
    if (!handlerSource.includes('X-Mobile-Schema-Version')) throw new Error('Missing schema version header');
    if (!reportSource.includes('numericValue: totalSpent')) throw new Error('Missing raw metric value');
    if (!reportSource.includes('amountValue: category.totalAmount')) throw new Error('Missing raw category value');
  });

  it('keeps the development token usable alongside a users JSON configuration', () => {
    const authSource = read('server/mobileAuth.js');
    if (!authSource.includes('return [...developmentUsers, ...configuredUsers]')) {
      throw new Error('MOBILE_DEV_TOKEN must remain usable when MOBILE_USERS_JSON is configured');
    }
    if (!authSource.includes('normalizeMobileToken')) throw new Error('Mobile tokens are not normalized');
  });
});
