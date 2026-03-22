const { URL } = require('url');

const EXIT_CODES = {
  CONFIG_ERROR: 1,
  ENDPOINT_CHECK_FAILED: 2,
  ASSET_CHECK_FAILED: 3,
  UNEXPECTED_ERROR: 4,
};

const DEFAULT_ENDPOINTS = ['/', '/index.html'];
const TIMEOUT_MS = Number.parseInt(process.env.SMOKE_TIMEOUT_MS || '15000', 10);

function normalizeBaseUrl(input) {
  if (!input) return null;
  try {
    const parsed = new URL(input);
    return parsed.toString().replace(/\/+$/, '');
  } catch (_error) {
    return null;
  }
}

function getEndpoints() {
  const raw = process.env.DEPLOY_ENDPOINTS;
  if (!raw) return DEFAULT_ENDPOINTS;
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function resolveUrl(baseUrl, endpoint) {
  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint;
  }
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${path}`;
}

async function fetchWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

function isHtmlResponse(endpoint, response) {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  return (
    contentType.includes('text/html') ||
    endpoint === '/' ||
    endpoint.endsWith('.html')
  );
}

function extractAssetPaths(html) {
  const assetPaths = new Set();
  const attrRegex = /(href|src)=["']([^"']+)["']/gi;
  let match = attrRegex.exec(html);
  while (match) {
    const value = match[2].trim();
    if (value.startsWith('/assets/')) {
      assetPaths.add(value);
    }
    match = attrRegex.exec(html);
  }
  return assetPaths;
}

async function checkEndpoint(baseUrl, endpoint) {
  const url = resolveUrl(baseUrl, endpoint);
  process.stdout.write(`[endpoint] ${url}\n`);
  try {
    const response = await fetchWithTimeout(url);
    const ok = response.status >= 200 && response.status < 400;
    process.stdout.write(`  -> ${response.status} ${response.statusText}\n`);
    let html = null;
    if (ok && isHtmlResponse(endpoint, response)) {
      html = await response.text();
    }
    return { endpoint, url, ok, status: response.status, html };
  } catch (error) {
    process.stderr.write(`  -> request failed: ${error.message}\n`);
    return { endpoint, url, ok: false, error: error.message };
  }
}

async function checkAsset(baseUrl, assetPath) {
  const url = resolveUrl(baseUrl, assetPath);
  process.stdout.write(`[asset] ${url}\n`);
  try {
    const response = await fetchWithTimeout(url);
    const ok = response.status >= 200 && response.status < 400;
    process.stdout.write(`  -> ${response.status} ${response.statusText}\n`);
    return { assetPath, url, ok, status: response.status };
  } catch (error) {
    process.stderr.write(`  -> request failed: ${error.message}\n`);
    return { assetPath, url, ok: false, error: error.message };
  }
}

async function main() {
  const baseUrl = normalizeBaseUrl(process.env.BASE_URL);
  if (!baseUrl) {
    process.stderr.write('Missing or invalid BASE_URL.\n');
    process.stderr.write('Example: BASE_URL=https://example.com npm run smoke:deploy\n');
    process.exit(EXIT_CODES.CONFIG_ERROR);
  }

  const endpoints = getEndpoints();
  if (endpoints.length === 0) {
    process.stderr.write('DEPLOY_ENDPOINTS resolved to an empty list.\n');
    process.exit(EXIT_CODES.CONFIG_ERROR);
  }

  process.stdout.write('Deploy smoke check\n');
  process.stdout.write('==================\n');
  process.stdout.write(`Base URL: ${baseUrl}\n`);
  process.stdout.write(`Endpoints: ${endpoints.join(', ')}\n`);

  const endpointResults = [];
  for (const endpoint of endpoints) {
    // Sequential requests keep logs readable in CI output.
    endpointResults.push(await checkEndpoint(baseUrl, endpoint));
  }

  const failedEndpoints = endpointResults.filter((result) => !result.ok);
  if (failedEndpoints.length > 0) {
    process.stderr.write('\nEndpoint check failed:\n');
    failedEndpoints.forEach((result) => {
      process.stderr.write(`- ${result.url}\n`);
    });
    process.exit(EXIT_CODES.ENDPOINT_CHECK_FAILED);
  }

  const assetPaths = new Set();
  endpointResults
    .filter((result) => typeof result.html === 'string' && result.html.length > 0)
    .forEach((result) => {
      extractAssetPaths(result.html).forEach((assetPath) => assetPaths.add(assetPath));
    });

  if (assetPaths.size === 0) {
    process.stderr.write('\nNo /assets links were discovered in HTML responses.\n');
    process.exit(EXIT_CODES.ASSET_CHECK_FAILED);
  }

  const assetResults = [];
  for (const assetPath of assetPaths) {
    assetResults.push(await checkAsset(baseUrl, assetPath));
  }

  const failedAssets = assetResults.filter((result) => !result.ok);
  if (failedAssets.length > 0) {
    process.stderr.write('\nAsset check failed:\n');
    failedAssets.forEach((result) => {
      process.stderr.write(`- ${result.url}\n`);
    });
    process.exit(EXIT_CODES.ASSET_CHECK_FAILED);
  }

  process.stdout.write('\nSmoke deploy check passed.\n');
  process.stdout.write(
    `Validated ${endpointResults.length} endpoints and ${assetResults.length} assets.\n`
  );
}

main().catch((error) => {
  process.stderr.write(`Unexpected error: ${error.message}\n`);
  process.exit(EXIT_CODES.UNEXPECTED_ERROR);
});
