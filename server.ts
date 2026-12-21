import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client (never expose GEMINI_API_KEY to browser)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// In-memory sanitized security event buffer (Layer 12 — never stores tokens, passwords, or keys)
interface SecurityEvent {
  id: string;
  timestamp: string;
  method: string;
  route: string;
  status: number;
  latencyMs: number;
  category: 'API' | 'AI' | 'PAYMENT' | 'WHATSAPP' | 'RATE_LIMIT' | 'ERROR';
  note: string;
}

const securityEvents: SecurityEvent[] = [];
const telemetryStats = {
  totalRequests: 0,
  rateLimitedCount: 0,
  errorCount: 0,
  aiRequests: 0,
  paymentChecks: 0,
  whatsappRequests: 0,
  bootedAt: new Date().toISOString(),
};

function recordSecurityEvent(event: Omit<SecurityEvent, 'id' | 'timestamp'>): void {
  securityEvents.unshift({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    ...event,
  });
  if (securityEvents.length > 80) {
    securityEvents.length = 80;
  }
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Layer 1 & 5: Secure HTTP headers compatible with AI Studio preview iframe
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    frameguard: false,
  })
);

// Layer 1: Restricted CORS allowlist
const allowedOrigins = new Set<string>([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);
if (process.env.APP_URL) allowedOrigins.add(process.env.APP_URL.replace(/\/$/, ''));
if (process.env.ALLOWED_ORIGINS) {
  for (const origin of process.env.ALLOWED_ORIGINS.split(',')) {
    const clean = origin.trim().replace(/\/$/, '');
    if (clean) allowedOrigins.add(clean);
  }
}

app.use(
  '/api',
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      if (allowedOrigins.has(normalized) || normalized.endsWith('.run.app')) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy'));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

app.use('/api', express.json({ limit: '1mb' }));

// Layer 10: Prevent caching sensitive API responses
app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Layer 12: Request monitoring middleware (sanitized)
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  const routePath = req.originalUrl.split('?')[0];
  telemetryStats.totalRequests += 1;
  res.on('finish', () => {
    const latencyMs = Date.now() - start;
    if (res.statusCode === 429) telemetryStats.rateLimitedCount += 1;
    if (res.statusCode >= 500) telemetryStats.errorCount += 1;
    if (routePath !== '/api/security/telemetry' && routePath !== '/api/health') {
      const category: SecurityEvent['category'] =
        res.statusCode === 429
          ? 'RATE_LIMIT'
          : routePath.startsWith('/api/ai/')
          ? 'AI'
          : routePath.startsWith('/api/payments/')
          ? 'PAYMENT'
          : routePath.startsWith('/api/whatsapp/')
          ? 'WHATSAPP'
          : res.statusCode >= 400
          ? 'ERROR'
          : 'API';
      recordSecurityEvent({
        method: req.method,
        route: routePath,
        status: res.statusCode,
        latencyMs,
        category,
        note: res.statusCode >= 400 ? `HTTP ${res.statusCode}` : 'OK',
      });
    }
  });
  next();
});

// Layer 9: Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});

const aiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'AI rate limit reached. Please retry in a minute.' },
});

const sensitiveLimiter = rateLimit({
  windowMs: 60_000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Request limit reached for sensitive operation.' },
});

app.use('/api', apiLimiter);

// ------------------------------------------------------------------
// Layer 11: Health & Configuration Status (never leaks secret values)
// ------------------------------------------------------------------
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'vishy-fitness-centre',
    uptimeSeconds: Math.round(process.uptime()),
    environment: IS_PROD ? 'production' : 'development',
    integrations: {
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      whatsappConfigured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    },
  });
});

// Layer 12: Live Security Telemetry
app.get('/api/security/telemetry', (_req: Request, res: Response) => {
  res.json({
    stats: {
      ...telemetryStats,
      uptimeSeconds: Math.round(process.uptime()),
      nodeVersion: process.version,
      memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
      razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      whatsappConfigured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      corsAllowlistSize: allowedOrigins.size,
      rateLimitPerMinute: 120,
    },
    events: securityEvents.slice(0, 40),
  });
});

// Helper to surface Gemini errors accurately without masking or faking output
function handleGeminiError(res: Response, err: unknown): void {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const statusMatch =
    rawMessage.includes('403') || rawMessage.includes('PERMISSION_DENIED')
      ? 403
      : rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')
      ? 429
      : rawMessage.includes('400') || rawMessage.includes('API_KEY_INVALID')
      ? 400
      : 502;

  let friendlyMessage = 'Unable to complete the AI request. Please try again.';
  if (statusMatch === 403 || statusMatch === 400) {
    friendlyMessage =
      'The configured Gemini API key could not access this model. Check or update the key in Settings > Secrets.';
  } else if (statusMatch === 429) {
    friendlyMessage =
      'Quota limit or paid-tier requirement reached for this model. Select a billing-enabled API key in Settings > Secrets.';
  }
  res.status(statusMatch).json({ error: friendlyMessage });
}

// ------------------------------------------------------------------
// AI Route 1: Low-latency responses (`gemini-3.5-flash-lite`)
// ------------------------------------------------------------------
const quickPromptSchema = z.object({
  prompt: z.string().trim().min(2).max(2000),
  context: z.string().trim().max(1000).optional(),
});

app.post('/api/ai/quick', aiLimiter, async (req: Request, res: Response) => {
  telemetryStats.aiRequests += 1;
  const parsed = quickPromptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid prompt input.', details: parsed.error.flatten() });
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
    return;
  }
  try {
    const start = Date.now();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You are the concise, practical operations and fitness assistant for VISHY FITNESS CENTRE ("Your Trust Is Our Strength"). Give direct, accurate, safe answers in plain text without unnecessary fluff or markdown noise.',
      input: parsed.data.context
        ? `Context: ${parsed.data.context}\n\nQuestion: ${parsed.data.prompt}`
        : parsed.data.prompt,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });
    res.json({
      text: interaction.output_text ?? '',
      model: 'gemini-3.5-flash-lite',
      latencyMs: Date.now() - start,
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// ------------------------------------------------------------------
// AI Route 2: Deep thinking (`gemini-4-carbon`, `thinking_level: "high"`, NO max_output_tokens)
// ------------------------------------------------------------------
const thinkPromptSchema = z.object({
  prompt: z.string().trim().min(4).max(4000),
  focus: z.enum(['WORKOUT_ARCHITECTURE', 'NUTRITION_PLAN', 'RETENTION_STRATEGY', 'SECURITY_AUDIT']).default('WORKOUT_ARCHITECTURE'),
});

app.post('/api/ai/think', aiLimiter, async (req: Request, res: Response) => {
  telemetryStats.aiRequests += 1;
  const parsed = thinkPromptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid query input.', details: parsed.error.flatten() });
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
    return;
  }
  try {
    const start = Date.now();
    const interaction = await ai.interactions.create({
      model: 'gemini-4-carbon',
      system_instruction: `You are a senior specialist advising VISHY FITNESS CENTRE ("Your Trust Is Our Strength") on ${parsed.data.focus.replace('_', ' ').toLowerCase()}. Think thoroughly and provide a structured, actionable, realistic plan with clear risks, constraints, and measurable milestones.`,
      input: parsed.data.prompt,
      generation_config: {
        thinking_level: 'high',
      },
      store: false,
    });
    res.json({
      text: interaction.output_text ?? '',
      model: 'gemini-4-carbon',
      thinkingLevel: 'high',
      latencyMs: Date.now() - start,
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// ------------------------------------------------------------------
// AI Route 3: High-quality image generation (`gemini-nano-banana-3`, 1K / 2K / 4K)
// ------------------------------------------------------------------
const imagePromptSchema = z.object({
  prompt: z.string().trim().min(4).max(1200),
  imageSize: z.enum(['1K', '2K', '4K']).default('1K'),
  aspectRatio: z.enum(['1:1', '4:3', '16:9', '3:4', '9:16']).default('16:9'),
});

app.post('/api/ai/image', aiLimiter, async (req: Request, res: Response) => {
  telemetryStats.aiRequests += 1;
  const parsed = imagePromptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid image request.', details: parsed.error.flatten() });
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
    return;
  }
  try {
    const start = Date.now();
    const interaction = await ai.interactions.create({
      model: 'gemini-nano-banana-3',
      input: parsed.data.prompt,
      response_format: {
        type: 'image',
        aspect_ratio: parsed.data.aspectRatio,
        image_size: parsed.data.imageSize,
      },
      store: false,
    });
    const img = interaction.output_image;
    if (!img?.data) {
      res.status(502).json({ error: 'No image was returned by the model.' });
      return;
    }
    const mimeType = img.mime_type || 'image/png';
    res.json({
      imageUrl: `data:${mimeType};base64,${img.data}`,
      mimeType,
      imageSize: parsed.data.imageSize,
      aspectRatio: parsed.data.aspectRatio,
      model: 'gemini-nano-banana-3',
      latencyMs: Date.now() - start,
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// ------------------------------------------------------------------
// Layer 11 & Payment Security: Server-side Razorpay Signature Verification
// ------------------------------------------------------------------
const razorpayVerifySchema = z.object({
  razorpay_order_id: z.string().min(4).max(120),
  razorpay_payment_id: z.string().min(4).max(120),
  razorpay_signature: z.string().min(16).max(256),
});

app.post('/api/payments/razorpay/verify', sensitiveLimiter, (req: Request, res: Response) => {
  telemetryStats.paymentChecks += 1;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !process.env.RAZORPAY_KEY_ID) {
    res.status(503).json({
      verified: false,
      error:
        'Razorpay server credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings > Secrets, or record Cash/UPI payments manually.',
    });
    return;
  }
  const parsed = razorpayVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ verified: false, error: 'Malformed Razorpay verification payload.' });
    return;
  }
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const suppliedBuf = Buffer.from(razorpay_signature, 'utf8');
  const valid =
    expectedBuf.length === suppliedBuf.length && crypto.timingSafeEqual(expectedBuf, suppliedBuf);

  if (!valid) {
    recordSecurityEvent({
      method: 'POST',
      route: '/api/payments/razorpay/verify',
      status: 400,
      latencyMs: 1,
      category: 'PAYMENT',
      note: 'Signature mismatch rejected',
    });
    res.status(400).json({ verified: false, error: 'Invalid payment signature.' });
    return;
  }
  res.json({ verified: true, paymentId: razorpay_payment_id, orderId: razorpay_order_id });
});

// ------------------------------------------------------------------
// WhatsApp Business API Integration (Never fakes delivery!)
// ------------------------------------------------------------------
const whatsappSchema = z.object({
  to: z.string().trim().regex(/^[0-9]{8,15}$/, 'Use international digits only without +'),
  message: z.string().trim().min(4).max(1000),
});

app.post('/api/whatsapp/send', sensitiveLimiter, async (req: Request, res: Response) => {
  telemetryStats.whatsappRequests += 1;
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const apiVersion = process.env.WHATSAPP_GRAPH_API_VERSION || 'v20.0';

  if (!token || !phoneId) {
    res.status(503).json({
      sent: false,
      error:
        'WhatsApp Business API is not configured. No message was sent. Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Settings > Secrets, or send the reminder via Gmail.',
    });
    return;
  }

  const parsed = whatsappSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ sent: false, error: 'Invalid recipient number or message text.' });
    return;
  }

  try {
    const endpoint = `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(phoneId)}/messages`;
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: parsed.data.to,
        type: 'text',
        text: { body: parsed.data.message },
      }),
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      res.status(502).json({
        sent: false,
        error: 'WhatsApp Business API rejected the message. Delivery was not confirmed.',
        status: upstream.status,
      });
      return;
    }
    res.json({ sent: true, messageId: (payload as { messages?: Array<{ id?: string }> })?.messages?.[0]?.id ?? null });
  } catch {
    res.status(502).json({ sent: false, error: 'Network error reaching WhatsApp Business API.' });
  }
});

// Unknown API routes -> JSON 404
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API route not found.' });
});

// CORS/JSON error handler
app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
  if (err && res.headersSent === false) {
    res.status(400).json({ error: err.message || 'Bad request.' });
    return;
  }
  next(err);
});

async function startServer(): Promise<void> {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(
        express.static(distPath, {
          maxAge: '7d',
          etag: true,
        })
      );
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VISHY FITNESS CENTRE server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
