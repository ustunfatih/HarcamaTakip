import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from '../../scripts/vitest-lite.cjs';

const read = (relativePath: string) => fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8');

describe('versioned mobile API contract', () => {
  it('routes versioned session and report requests through authenticated handlers', () => {
    const serverSource = read('server/index.js');
    if (!serverSource.includes("/api/mobile/v1/me")) throw new Error('Missing versioned session route');
    if (!serverSource.includes("/api/mobile/v1/report/bootstrap")) throw new Error('Missing versioned report route');
    if (!serverSource.includes('mobileV1MeHandler')) throw new Error('Missing versioned session handler import');
    if (!serverSource.includes('mobileV1ReportBootstrapHandler')) throw new Error('Missing versioned report handler import');
  });

  it('exposes schema version and raw numeric report fields', () => {
    const handlerSource = read('api/mobile/v1/report/bootstrap.js');
    const reportSource = read('server/mobileReportBootstrap.js');
    if (!handlerSource.includes('X-Mobile-Schema-Version')) throw new Error('Missing schema version header');
    if (!reportSource.includes('numericValue: totalSpent')) throw new Error('Missing raw metric value');
    if (!reportSource.includes('amountValue: category.totalAmount')) throw new Error('Missing raw category value');
  });
});
