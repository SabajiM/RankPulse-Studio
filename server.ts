import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { getAiProviderStatuses, generateSeoWithProvider } from './server/aiProviders.ts';
import {
  generateHuggingFaceImage,
  getImageProviderStatuses,
  searchFreeStockImages,
} from './server/freeImages.ts';
import { dispatchAutoPublish, getPublishChannelStatuses } from './server/publishers.ts';
import { getTempMedia } from './server/tempMedia.ts';
import { assertAllowedImageProxyUrl } from './server/urlGuard.ts';
import type { AiProviderId, PublishPlatformId, VisualAspectRatio } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseWebConfig {
  apiKey?: string;
}

function loadFirebaseApiKey(): string {
  const envKey = (
    process.env.FIREBASE_WEB_API_KEY ||
    process.env.VITE_FIREBASE_API_KEY ||
    ''
  ).trim();
  if (envKey) return envKey;
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw) as FirebaseWebConfig;
    return parsed.apiKey || '';
  } catch {
    return '';
  }
}

const FIREBASE_WEB_API_KEY = loadFirebaseApiKey();

async function verifyFirebaseBearerToken(
  authHeader: string | undefined
): Promise<{ uid: string; emailVerified: boolean } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ') || !FIREBASE_WEB_API_KEY) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) return null;
    return {
      uid: user.localId,
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  // Public non-secret integration status check
  app.get('/api/channels/status', (_req, res) => {
    res.json({
      publishChannels: getPublishChannelStatuses(),
      imageProviders: getImageProviderStatuses(),
      aiProviders: getAiProviderStatuses(),
    });
  });

  // Generate SEO strategy, long-form article, multi-platform social copy, and visual blueprint
  app.post('/api/seo/generate', async (req, res) => {
    try {
      const { topic, audience, tone, primaryKeyword, brandHandle, provider } = req.body ?? {};
      if (typeof topic !== 'string' || topic.trim().length < 2) {
        res.status(400).json({ error: 'Topic must be at least 2 characters.' });
        return;
      }
      const validProviders: AiProviderId[] = [
        'gemini',
        'grok',
        'deepseek',
        'groq',
        'openrouter',
        'custom',
      ];
      const selectedProvider: AiProviderId = validProviders.includes(provider as AiProviderId)
        ? (provider as AiProviderId)
        : 'gemini';

      const bundle = await generateSeoWithProvider(selectedProvider, {
        topic,
        audience: typeof audience === 'string' ? audience : '',
        tone: typeof tone === 'string' ? tone : 'editorial',
        primaryKeyword: typeof primaryKeyword === 'string' ? primaryKeyword : '',
        brandHandle: typeof brandHandle === 'string' ? brandHandle : '@rankpulse',
      });
      res.json(bundle);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'SEO generation failed.';
      res.status(500).json({ error: message });
    }
  });

  // Search free royalty-free stock photography (Pexels / Pixabay / Unsplash)
  app.post('/api/images/search', async (req, res) => {
    try {
      const { provider, query } = req.body ?? {};
      if (provider !== 'pexels' && provider !== 'pixabay' && provider !== 'unsplash') {
        res.status(400).json({ error: 'Unsupported stock image provider.' });
        return;
      }
      if (typeof query !== 'string' || query.trim().length < 1) {
        res.status(400).json({ error: 'Please provide a search query.' });
        return;
      }
      const results = await searchFreeStockImages(provider, query);
      res.json({ results });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Image search failed.';
      res.status(502).json({ error: message });
    }
  });

  // Generate bespoke photography via Hugging Face Free Inference API (FLUX.1-schnell)
  app.post('/api/images/generate-hf', async (req, res) => {
    try {
      const { prompt, aspectRatio } = req.body ?? {};
      if (typeof prompt !== 'string' || prompt.trim().length < 4) {
        res.status(400).json({ error: 'Image prompt must be at least 4 characters.' });
        return;
      }
      const validRatio: VisualAspectRatio =
        aspectRatio === '1:1' ||
        aspectRatio === '16:9' ||
        aspectRatio === '4:5' ||
        aspectRatio === '2:3' ||
        aspectRatio === '9:16'
          ? aspectRatio
          : '16:9';
      const generated = await generateHuggingFaceImage(prompt, validRatio);
      res.json(generated);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Hugging Face image generation failed.';
      res.status(502).json({ error: message });
    }
  });

  // Strict allowlisted image proxy so Canvas can render free stock photos without CORS taint
  app.get('/api/images/proxy', async (req, res) => {
    try {
      const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
      if (!rawUrl) {
        res.status(400).json({ error: 'Missing url parameter.' });
        return;
      }
      const safeUrl = assertAllowedImageProxyUrl(rawUrl);
      const upstream = await fetch(safeUrl);
      if (!upstream.ok) {
        res.status(502).json({ error: `Upstream image returned HTTP ${upstream.status}.` });
        return;
      }
      const contentType = upstream.headers.get('content-type') || '';
      if (!contentType.startsWith('image/')) {
        res.status(400).json({ error: 'Target URL did not return an image.' });
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      if (buffer.byteLength > 8 * 1024 * 1024) {
        res.status(413).json({ error: 'Image exceeds 8MB limit.' });
        return;
      }
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Image proxy request rejected.';
      res.status(400).json({ error: message });
    }
  });

  // Ephemeral media route for Instagram Graph API container fetch (unguessable 48-char hex token, 5m TTL)
  app.get('/api/temp-media/:token', (req, res) => {
    const token = String(req.params.token || '');
    const media = getTempMedia(token);
    if (!media) {
      res.status(404).json({ error: 'Media item expired or not found.' });
      return;
    }
    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('Cache-Control', 'no-store');
    res.send(media.buffer);
  });

  // Protected Auto-Publish Dispatch Route (verifies Firebase Auth Bearer token)
  app.post('/api/publish', async (req, res) => {
    const verifiedUser = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!verifiedUser || !verifiedUser.emailVerified) {
      res.status(401).json({
        error: 'Sign in with a verified Google account to auto-publish to connected channels.',
      });
      return;
    }

    try {
      const {
        platforms,
        seoTitle,
        metaDescription,
        urlSlug,
        articleMarkdown,
        hashtags,
        socialCopy,
        imageDataUrl,
        externalImageUrl,
      } = req.body ?? {};

      if (!Array.isArray(platforms) || platforms.length === 0) {
        res.status(400).json({ error: 'Select at least one publishing channel.' });
        return;
      }

      const results = await dispatchAutoPublish({
        platforms: platforms as PublishPlatformId[],
        seoTitle: String(seoTitle || '').slice(0, 160),
        metaDescription: String(metaDescription || '').slice(0, 320),
        urlSlug: String(urlSlug || '').slice(0, 120),
        articleMarkdown: String(articleMarkdown || '').slice(0, 12000),
        hashtags: Array.isArray(hashtags) ? hashtags.map(String).slice(0, 15) : [],
        socialCopy: {
          whatsapp: String(socialCopy?.whatsapp || '').slice(0, 2000),
          threads: String(socialCopy?.threads || '').slice(0, 1000),
          tumblr: String(socialCopy?.tumblr || '').slice(0, 3000),
          pinterest: String(socialCopy?.pinterest || '').slice(0, 1000),
          instagram: String(socialCopy?.instagram || '').slice(0, 2500),
          facebook: String(socialCopy?.facebook || '').slice(0, 3000),
          x: String(socialCopy?.x || '').slice(0, 600),
          reddit: String(socialCopy?.reddit || '').slice(0, 3000),
          bluesky: String(socialCopy?.bluesky || '').slice(0, 600),
          mastodon: String(socialCopy?.mastodon || '').slice(0, 1000),
          linkedin: String(socialCopy?.linkedin || '').slice(0, 3000),
          telegram: String(socialCopy?.telegram || '').slice(0, 2000),
          discord: String(socialCopy?.discord || '').slice(0, 2000),
        },
        imageDataUrl: typeof imageDataUrl === 'string' ? imageDataUrl : undefined,
        externalImageUrl:
          typeof externalImageUrl === 'string' && externalImageUrl.startsWith('https://')
            ? externalImageUrl.slice(0, 500)
            : undefined,
      });

      res.json({ results });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Publishing dispatch failed.';
      res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`RankPulse Studio listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
