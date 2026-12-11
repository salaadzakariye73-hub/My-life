import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { runLifeOSAssistant, type AIRequestPayload } from './server/aiService.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = process.cwd();
const UPLOAD_ROOT = path.resolve(ROOT_DIR, 'data', 'uploads');
fs.mkdirSync(UPLOAD_ROOT, { recursive: true });

interface FirebaseClientConfig {
  projectId: string;
}

let firebaseProjectId = '';
try {
  const cfgRaw = fs.readFileSync(path.resolve(ROOT_DIR, 'firebase-applet-config.json'), 'utf-8');
  const cfg = JSON.parse(cfgRaw) as FirebaseClientConfig;
  firebaseProjectId = cfg.projectId || '';
} catch {
  firebaseProjectId = '';
}

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

interface AuthenticatedRequest extends express.Request {
  user?: {
    uid: string;
    email: string;
  };
}

async function requireAuth(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    if (!token || !firebaseProjectId) {
      res.status(401).json({ error: 'Invalid authentication configuration.' });
      return;
    }
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${firebaseProjectId}`,
      audience: firebaseProjectId,
    });
    const uid = typeof payload.sub === 'string' ? payload.sub : '';
    const emailVerified = payload.email_verified === true;
    const email = typeof payload.email === 'string' ? payload.email : '';
    if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || !emailVerified) {
      res.status(403).json({ error: 'Verified account required.' });
      return;
    }
    req.user = { uid, email };
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

// Simple sliding-window rate limiter per IP/key
const rateBuckets = new Map<string, number[]>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction): void => {
    const key = `${req.ip || 'unknown'}:${req.path.startsWith('/api/ai') ? 'ai' : 'api'}`;
    const now = Date.now();
    const entries = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
    if (entries.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please slow down and try again shortly.' });
      return;
    }
    entries.push(now);
    rateBuckets.set(key, entries);
    next();
  };
}

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/markdown',
  'text/csv',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 12 * 1024 * 1024, // 12 MB
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, TXT, MD, CSV.'));
    }
  },
});

interface FileMetadata {
  fileId: string;
  ownerId: string;
  originalName: string;
  mimeType: string;
  size: number;
  category: string;
  createdAt: string;
}

function getSafeUserFilePaths(uid: string, fileId: string): { dataPath: string; metaPath: string } | null {
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(fileId) || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
    return null;
  }
  const userDir = path.resolve(UPLOAD_ROOT, uid);
  if (!userDir.startsWith(UPLOAD_ROOT + path.sep)) {
    return null;
  }
  const dataPath = path.resolve(userDir, `${fileId}.bin`);
  const metaPath = path.resolve(userDir, `${fileId}.meta.json`);
  if (!dataPath.startsWith(userDir + path.sep) || !metaPath.startsWith(userDir + path.sep)) {
    return null;
  }
  return { dataPath, metaPath };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '0');
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      timestamp: Date.now(),
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.use('/api', rateLimit(120, 60_000));

  // Protected file upload
  app.post(
    '/api/files/upload',
    requireAuth,
    upload.single('file'),
    (req: AuthenticatedRequest, res: express.Response) => {
      try {
        if (!req.user || !req.file) {
          res.status(400).json({ error: 'No file provided.' });
          return;
        }
        const category = typeof req.body?.category === 'string' ? req.body.category.slice(0, 40) : 'general';
        const fileId = crypto.randomUUID().replace(/-/g, '');
        const paths = getSafeUserFilePaths(req.user.uid, fileId);
        if (!paths) {
          res.status(400).json({ error: 'Invalid upload path.' });
          return;
        }
        fs.mkdirSync(path.dirname(paths.dataPath), { recursive: true });
        fs.writeFileSync(paths.dataPath, req.file.buffer);
        const meta: FileMetadata = {
          fileId,
          ownerId: req.user.uid,
          originalName: req.file.originalname.slice(0, 180),
          mimeType: req.file.mimetype,
          size: req.file.size,
          category,
          createdAt: new Date().toISOString(),
        };
        fs.writeFileSync(paths.metaPath, JSON.stringify(meta));
        res.status(201).json(meta);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'File upload failed.';
        res.status(500).json({ error: message });
      }
    }
  );

  // Protected file retrieval
  app.get('/api/files/:fileId', requireAuth, (req: AuthenticatedRequest, res: express.Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized.' });
        return;
      }
      const fileId = String(req.params.fileId || '');
      const paths = getSafeUserFilePaths(req.user.uid, fileId);
      if (!paths || !fs.existsSync(paths.metaPath) || !fs.existsSync(paths.dataPath)) {
        res.status(404).json({ error: 'File not found.' });
        return;
      }
      const meta = JSON.parse(fs.readFileSync(paths.metaPath, 'utf-8')) as FileMetadata;
      if (meta.ownerId !== req.user.uid) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
      res.setHeader('Content-Type', meta.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(meta.originalName)}"`);
      res.setHeader('Cache-Control', 'private, no-store');
      fs.createReadStream(paths.dataPath).pipe(res);
    } catch {
      res.status(500).json({ error: 'Failed to read file.' });
    }
  });

  // Protected file deletion
  app.delete('/api/files/:fileId', requireAuth, (req: AuthenticatedRequest, res: express.Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized.' });
        return;
      }
      const fileId = String(req.params.fileId || '');
      const paths = getSafeUserFilePaths(req.user.uid, fileId);
      if (!paths || !fs.existsSync(paths.metaPath)) {
        res.status(404).json({ error: 'File not found.' });
        return;
      }
      const meta = JSON.parse(fs.readFileSync(paths.metaPath, 'utf-8')) as FileMetadata;
      if (meta.ownerId !== req.user.uid) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
      if (fs.existsSync(paths.dataPath)) fs.unlinkSync(paths.dataPath);
      if (fs.existsSync(paths.metaPath)) fs.unlinkSync(paths.metaPath);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete file.' });
    }
  });

  // AI Personal Assistant endpoint
  app.post('/api/ai/chat', requireAuth, rateLimit(30, 60_000), async (req: AuthenticatedRequest, res: express.Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized.' });
        return;
      }
      const body = req.body as {
        message?: string;
        language?: 'en' | 'so';
        mode?: AIRequestPayload['mode'];
        authorizedData?: Record<string, unknown>;
        conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
        attachedFileId?: string;
      };
      if (!body || typeof body.message !== 'string' || body.message.trim().length === 0) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }

      let attachment: AIRequestPayload['attachment'] | undefined;
      if (typeof body.attachedFileId === 'string' && body.attachedFileId.trim().length > 0) {
        const paths = getSafeUserFilePaths(req.user.uid, body.attachedFileId.trim());
        if (paths && fs.existsSync(paths.metaPath) && fs.existsSync(paths.dataPath)) {
          const meta = JSON.parse(fs.readFileSync(paths.metaPath, 'utf-8')) as FileMetadata;
          if (meta.ownerId === req.user.uid) {
            const buf = fs.readFileSync(paths.dataPath);
            attachment = {
              mimeType: meta.mimeType,
              base64Data: buf.toString('base64'),
              fileName: meta.originalName,
            };
          }
        }
      }

      const result = await runLifeOSAssistant({
        message: body.message.slice(0, 4000),
        language: body.language === 'so' ? 'so' : 'en',
        mode: body.mode || 'chat',
        authorizedData: body.authorizedData && typeof body.authorizedData === 'object' ? body.authorizedData : {},
        conversationHistory: Array.isArray(body.conversationHistory) ? body.conversationHistory : [],
        attachment,
      });

      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI service error.';
      res.status(502).json({ error: msg });
    }
  });

  // Centralized error handler for upload/API errors
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(400).json({ error: err.message || 'Bad request.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MY LIFE OS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
