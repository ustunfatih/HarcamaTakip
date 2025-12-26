import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    // Get the YNAB API path from query parameters
    const { path } = req.query;

    if (!path || typeof path !== 'string') {
      return res.status(400).json({
        error: {
          detail: 'Path parameter is required'
        }
      });
    }

    // Get authorization token from headers
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        error: {
          detail: 'Authorization header is required'
        }
      });
    }

    // Construct YNAB API URL
    const ynabUrl = `https://api.ynab.com/v1${path}`;

    // Forward the request to YNAB API
    const ynabResponse = await fetch(ynabUrl, {
      method: req.method,
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
    });

    // Get the response data
    const data = await ynabResponse.json();

    // Forward the status code and data
    return res.status(ynabResponse.status).json(data);

  } catch (error: any) {
    console.error('YNAB Proxy Error:', error);
    return res.status(500).json({
      error: {
        detail: error.message || 'Internal server error'
      }
    });
  }
}
