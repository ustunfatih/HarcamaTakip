import aiSummaryHandler from '../server/reports/aiSummaryHandler.js';
import previewHandler from '../server/reports/previewHandler.js';

export default async function handler(req, res) {
  const action = req.query?.action || new URL(req.url || '/', 'http://localhost').searchParams.get('action');
  if (action === 'ai-summary') return aiSummaryHandler(req, res);
  if (action === 'preview') return previewHandler(req, res);
  res.status(404).json({ error: 'Not found', message: 'Unknown report action' });
}
