import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedProjectId: string | null = null;
let cachedAiClient: GoogleGenAI | null = null;
let cachedAiKey = '';

export function getFirebaseProjectId(): string {
  if (cachedProjectId !== null) return cachedProjectId;

  const envProjectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
  if (envProjectId && envProjectId !== 'remixed-project-id') {
    cachedProjectId = envProjectId;
    return cachedProjectId;
  }

  const candidatePaths = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(__dirname, '../../firebase-applet-config.json'),
  ];

  for (const cfgPath of candidatePaths) {
    try {
      if (fs.existsSync(cfgPath)) {
        const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
        if (raw.projectId && raw.projectId !== 'remixed-project-id') {
          cachedProjectId = raw.projectId;
          return cachedProjectId;
        }
      }
    } catch {
      // Try next candidate path
    }
  }

  cachedProjectId = '';
  return cachedProjectId;
}

function getAdminApp(): App | null {
  const projectId = getFirebaseProjectId();
  if (!projectId) return null;
  return getApps().length ? getApp() : initializeApp({ projectId });
}

function getAiClient(): GoogleGenAI | null {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key) return null;
  if (!cachedAiClient || cachedAiKey !== key) {
    cachedAiKey = key;
    cachedAiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

// In-memory sliding-window rate limiter per authenticated user
const rateWindowMs = 10 * 60 * 1000;
const rateLimitMax = 30;
const requestLog = new Map<string, number[]>();

export function isRateLimited(uid: string): boolean {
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

export async function verifyFirebaseUserFromHeader(
  authHeader?: string | string[]
): Promise<{ uid: string; email?: string } | null> {
  const adminApp = getAdminApp();
  if (!adminApp) return null;
  const headerValue = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!headerValue || !headerValue.startsWith('Bearer ')) return null;
  const token = headerValue.slice(7).trim();
  if (!token) return null;
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    if (!decoded.email_verified) return null;
    return { uid: decoded.uid, email: decoded.email };
  } catch {
    return null;
  }
}

export interface AssistantChatResult {
  status: number;
  body: Record<string, unknown>;
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

export async function handleAssistantChatRequest(
  authHeader: string | string[] | undefined,
  rawBody: unknown
): Promise<AssistantChatResult> {
  const user = await verifyFirebaseUserFromHeader(authHeader);
  if (!user) {
    return {
      status: 401,
      body: { error: 'Authentication with a verified account is required.' },
    };
  }

  if (isRateLimited(user.uid)) {
    return {
      status: 429,
      body: { error: 'Rate limit reached. Please wait a few minutes before sending more requests.' },
    };
  }

  const aiClient = getAiClient();
  if (!aiClient) {
    return {
      status: 503,
      body: { error: 'GEMINI_API_KEY is not configured on the server.' },
    };
  }

  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as {
    message?: unknown;
    history?: Array<{ role?: string; text?: string }>;
    context?: Record<string, unknown>;
  };

  if (typeof body.message !== 'string' || !body.message.trim() || body.message.length > 1500) {
    return {
      status: 400,
      body: { error: 'Please provide a valid message between 1 and 1500 characters.' },
    };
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

    const cleanedText = stripJsonCodeFences(response.text || '{}');
    const parsed = JSON.parse(cleanedText) as Record<string, unknown>;
    return {
      status: 200,
      body: {
        reply:
          typeof parsed.reply === 'string'
            ? parsed.reply
            : 'Here are some suggestions for your schedule.',
        suggestedActivities: Array.isArray(parsed.suggestedActivities)
          ? parsed.suggestedActivities.slice(0, 10)
          : [],
        suggestedTasks: Array.isArray(parsed.suggestedTasks)
          ? parsed.suggestedTasks.slice(0, 6)
          : [],
        suggestedGoals: Array.isArray(parsed.suggestedGoals)
          ? parsed.suggestedGoals.slice(0, 5)
          : [],
      },
    };
  } catch (error) {
    console.error('Gemini assistant error:', error instanceof Error ? error.message : 'Unknown error');
    return {
      status: 502,
      body: { error: 'Unable to generate schedule advice right now. Please try again.' },
    };
  }
}
