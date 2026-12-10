import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase project ID safely for ID token verification (requires no IAM)
let firebaseProjectId = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      firebaseProjectId = raw.projectId;
    }
  }
} catch (err) {
  console.error('Could not read firebase-applet-config.json:', err);
}

const adminApp = firebaseProjectId
  ? (getApps().length ? getApp() : initializeApp({ projectId: firebaseProjectId }))
  : null;

const aiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// In-memory sliding-window rate limiter per user
const rateWindowMs = 10 * 60 * 1000;
const rateLimitMax = 30;
const requestLog = new Map<string, number[]>();

function isRateLimited(uid: string): boolean {
  const now = Date.now();
  const timestamps = (requestLog.get(uid) || []).filter((ts) => now - ts < rateWindowMs);
  if (timestamps.length >= rateLimitMax) {
    requestLog.set(uid, timestamps);
    return true;
  }
  timestamps.push(now);
  requestLog.set(uid, timestamps);
  return false;
}

async function verifyFirebaseUser(req: Request): Promise<{ uid: string; email?: string } | null> {
  if (!adminApp) return null;
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    if (!decoded.email_verified) return null;
    return { uid: decoded.uid, email: decoded.email };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'DayMate' });
  });

  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    const user = await verifyFirebaseUser(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication with a verified account is required.' });
      return;
    }

    if (isRateLimited(user.uid)) {
      res.status(429).json({ error: 'Rate limit reached. Please wait a few minutes before sending more requests.' });
      return;
    }

    if (!aiClient) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.' });
      return;
    }

    const body = req.body as {
      message?: unknown;
      history?: Array<{ role?: string; text?: string }>;
      context?: Record<string, unknown>;
    };

    if (typeof body.message !== 'string' || !body.message.trim() || body.message.length > 1500) {
      res.status(400).json({ error: 'Please provide a valid message between 1 and 1500 characters.' });
      return;
    }

    const sanitizedHistory = Array.isArray(body.history)
      ? body.history
          .slice(-8)
          .filter((h) => h && typeof h.text === 'string' && (h.role === 'user' || h.role === 'assistant'))
          .map((h) => `${h.role === 'user' ? 'User' : 'DayMate Assistant'}: ${String(h.text).slice(0, 600)}`)
          .join('\n')
      : '';

    const contextSummary = body.context ? JSON.stringify(body.context).slice(0, 4000) : '{}';

    const systemInstruction = [
      'You are the DayMate Personal Life Management Companion.',
      'Be warm, encouraging, calm, realistic, and never guilt-trip the user for missed activities or broken streaks.',
      'Help the user plan routines, organize study/work hours, recover missed activities, suggest realistic goals, and summarize progress.',
      'IMPORTANT: Never claim you have already modified their database. Always present suggested activities, tasks, or goals as proposals for the user to review and confirm.',
      'All times must use 24-hour HH:MM format (e.g., "07:30", "14:00").',
      'Categories for activities should match DayMate categories like: Wake-up, Morning routine, Exercise, Morning walk, Evening walk, Shower, Breakfast, Lunch, Dinner, Study, Work, Household chores, Personal care, Skincare, Family time, Relaxation, Reading, Sleep.',
    ].join(' ');

    const prompt = [
      `User Context (current schedule, tasks, goals, wellness summary): ${contextSummary}`,
      sanitizedHistory ? `Recent Conversation:\n${sanitizedHistory}` : '',
      `User Request: ${body.message.trim()}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Warm, encouraging conversational guidance answering the user request.',
              },
              suggestedActivities: {
                type: Type.ARRAY,
                description: 'Optional proposed routine blocks for the user to confirm and add.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    category: { type: Type.STRING },
                    startTime: { type: Type.STRING },
                    endTime: { type: Type.STRING },
                    description: { type: Type.STRING },
                    priority: { type: Type.STRING },
                  },
                },
              },
              suggestedTasks: {
                type: Type.ARRAY,
                description: 'Optional proposed one-time tasks.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    category: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    deadline: { type: Type.STRING },
                  },
                },
              },
              suggestedGoals: {
                type: Type.ARRAY,
                description: 'Optional proposed personal goals.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    category: { type: Type.STRING },
                    timeframe: { type: Type.STRING },
                    targetValue: { type: Type.NUMBER },
                    unit: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = response.text?.trim() || '{}';
      const parsed = JSON.parse(rawText);
      res.json({
        reply: typeof parsed.reply === 'string' ? parsed.reply : 'Here are some suggestions for your schedule.',
        suggestedActivities: Array.isArray(parsed.suggestedActivities) ? parsed.suggestedActivities.slice(0, 10) : [],
        suggestedTasks: Array.isArray(parsed.suggestedTasks) ? parsed.suggestedTasks.slice(0, 6) : [],
        suggestedGoals: Array.isArray(parsed.suggestedGoals) ? parsed.suggestedGoals.slice(0, 5) : [],
      });
    } catch (error) {
      console.error('Gemini assistant error:', error);
      const message = error instanceof Error ? error.message : 'Unable to generate schedule advice.';
      res.status(502).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API endpoint not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`DayMate server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
