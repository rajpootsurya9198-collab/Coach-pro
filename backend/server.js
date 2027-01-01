import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { GoogleGenAI } from '@google/genai';
import admin from 'firebase-admin';

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const REQUIRE_AUTH = String(process.env.REQUIRE_AUTH || 'true').toLowerCase() === 'true';
const ALLOWED_MODELS = new Set(['gemini-helium', 'gemini-3.5-flash-lite']);

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

if (REQUIRE_AUTH && admin.apps.length === 0) {
  admin.initializeApp();
}

const geminiKey = process.env.GEMINI_API_KEY || '';
const ai = geminiKey ? new GoogleGenAI({ apiKey: geminiKey }) : null;

app.set('trust proxy', 1);
app.use(express.json({ limit: '6mb' }));
app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true);
    if (!allowedOrigins.length || allowedOrigins.includes(origin)) return cb(null, true);
    return cb(new Error('Origin not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded. Please wait a minute and try again.' }
});

async function verifyAuth(req, res, next) {
  if (!REQUIRE_AUTH) return next();
  const hdr = req.headers.authorization || '';
  if (!hdr.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Firebase ID token in Authorization header.' });
  }
  const token = hdr.slice(7).trim();
  try {
    req.user = await admin.auth().verifyIdToken(token);
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

function extractText(interaction) {
  if (!interaction || typeof interaction !== 'object') return '';
  if (typeof interaction.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const st = steps[i];
    if (st && st.type === 'model_output' && Array.isArray(st.content)) {
      const parts = st.content.filter((c) => c && c.type === 'text' && c.text).map((c) => c.text);
      if (parts.length) return parts.join('\n').trim();
    }
  }
  return '';
}

function sanitizeInput(rawInput) {
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if (!trimmed) return { error: 'Input prompt cannot be empty.' };
    if (trimmed.length > 16000) return { error: 'Input prompt exceeds maximum allowed length.' };
    return { value: trimmed };
  }
  if (Array.isArray(rawInput) && rawInput.length > 0 && rawInput.length <= 4) {
    const items = [];
    for (const part of rawInput) {
      if (!part || typeof part !== 'object') return { error: 'Invalid input part.' };
      if (part.type === 'text' && typeof part.text === 'string' && part.text.length <= 16000) {
        items.push({ type: 'text', text: part.text });
      } else if (
        part.type === 'image' &&
        typeof part.data === 'string' &&
        part.data.length <= 6 * 1024 * 1024 &&
        ['image/jpeg', 'image/png', 'image/webp'].includes(part.mime_type)
      ) {
        items.push({ type: 'image', data: part.data, mime_type: part.mime_type });
      } else {
        return { error: 'Unsupported or oversized input item.' };
      }
    }
    return { value: items };
  }
  return { error: 'Input must be a non-empty string or an array of text/image parts.' };
}

app.get('/healthz', (req, res) => {
  res.json({
    ok: true,
    service: 'coachingpro-backend',
    authRequired: REQUIRE_AUTH,
    aiConfigured: Boolean(ai)
  });
});

app.post('/api/ai', aiLimiter, verifyAuth, async (req, res) => {
  if (!ai) {
    return res.status(503).json({ error: 'Server GEMINI_API_KEY is not configured.' });
  }
  const { model, system_instruction: systemInstruction, input } = req.body || {};
  const chosenModel = ALLOWED_MODELS.has(model) ? model : 'gemini-helium';
  const checked = sanitizeInput(input);
  if (checked.error) {
    return res.status(400).json({ error: checked.error });
  }

  try {
    const params = {
      model: chosenModel,
      store: false,
      input: checked.value
    };
    if (typeof systemInstruction === 'string' && systemInstruction.trim()) {
      params.system_instruction = systemInstruction.trim().slice(0, 2000);
    }
    const interaction = await ai.interactions.create(params);
    return res.json({
      model: chosenModel,
      text: extractText(interaction)
    });
  } catch (err) {
    console.error('Gemini proxy error:', err && err.message ? err.message : err);
    return res.status(502).json({ error: 'Upstream AI request failed.' });
  }
});

app.use((err, req, res, next) => {
  if (err && err.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ error: 'Origin not allowed.' });
  }
  return res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`CoachingPro backend listening on port ${PORT} (auth=${REQUIRE_AUTH})`);
});
