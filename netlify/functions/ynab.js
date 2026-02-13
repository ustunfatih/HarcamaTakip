import { proxyRequest } from '../../server/ynabProxy.js';

export const handler = async (event) => {
  const splat = event.path.replace('/.netlify/functions/ynab', '') || '/';
  const search = event.rawQuery ? `?${event.rawQuery}` : '';
  const url = `/api/ynab${splat}${search}`;

  const response = await proxyRequest({
    method: event.httpMethod,
    url,
    headers: event.headers,
    clientId: event.headers['x-forwarded-for'] || event.headers['client-ip'] || 'unknown',
  });

  return {
    statusCode: response.status,
    headers: response.headers,
    body: response.body,
  };
};
