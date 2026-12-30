import type { IncomingMessage, ServerResponse } from 'http';
import { getFirebaseProjectId } from './_lib/assistant.js';

export default function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method not allowed.' }));
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(
    JSON.stringify({
      ok: true,
      service: 'DayMate',
      configured: {
        firebaseAuth: Boolean(getFirebaseProjectId()),
        geminiAssistant: Boolean((process.env.GEMINI_API_KEY || '').trim()),
      },
    })
  );
}
