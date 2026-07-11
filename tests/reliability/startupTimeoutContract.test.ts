declare const require: any;
declare const process: any;

const { describe, it } = require('../../scripts/vitest-lite.cjs');
const fs = require('fs');
const path = require('path');

const useReportDataPath = path.join(process.cwd(), 'hooks', 'useReportData.ts');
const useReportDataSource = fs.readFileSync(useReportDataPath, 'utf8');

const assertNotContains = (needle: string) => {
  if (useReportDataSource.includes(needle)) {
    throw new Error(`Expected startup flow not to include: ${needle}`);
  }
};

describe('Startup timeout reliability contract', () => {
  it('does not use a global loading watchdog that can abort multi-request startup', () => {
    assertNotContains('LOADING_TIMEOUT_MS');
    assertNotContains('loadingTimeoutRef');
    assertNotContains('loadingStartedAtRef');
    assertNotContains("document.addEventListener('visibilitychange'");
    assertNotContains("resetView(LOADING_TIMEOUT_MESSAGE)");
  });

  it('keeps a restored report visible during its background refresh', () => {
    const expectedGuard = "if (!preferBackgroundRefresh) {\n          setStep(2);";
    if (!useReportDataSource.includes(expectedGuard)) {
      throw new Error('Background startup refresh can replace the restored report with configuration UI');
    }
  });
});

export {};
