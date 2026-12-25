import type { ImageProviderStatusInfo, StockPhotoResult, VisualAspectRatio } from '../src/types.ts';

export function getImageProviderStatuses(): ImageProviderStatusInfo[] {
  return [
    {
      id: 'huggingface',
      name: 'Hugging Face (FLUX.1 Schnell)',
      kind: 'AI Generator',
      configured: Boolean(process.env.HF_API_TOKEN),
      freeTierSummary: 'Free monthly inference credits for open-weight FLUX text-to-image models.',
      docsUrl: 'https://huggingface.co/settings/tokens',
      envVars: ['HF_API_TOKEN'],
    },
    {
      id: 'pexels',
      name: 'Pexels Photos API',
      kind: 'Stock Photos',
      configured: Boolean(process.env.PEXELS_API_KEY),
      freeTierSummary: 'Free commercial-use stock photography (200 requests/hour).',
      docsUrl: 'https://www.pexels.com/api/',
      envVars: ['PEXELS_API_KEY'],
    },
    {
      id: 'pixabay',
      name: 'Pixabay Media API',
      kind: 'Stock Photos',
      configured: Boolean(process.env.PIXABAY_API_KEY),
      freeTierSummary: 'Free royalty-free photography & editorial vectors (100 requests/min).',
      docsUrl: 'https://pixabay.com/api/docs/',
      envVars: ['PIXABAY_API_KEY'],
    },
    {
      id: 'unsplash',
      name: 'Unsplash Developer API',
      kind: 'Stock Photos',
      configured: Boolean(process.env.UNSPLASH_ACCESS_KEY),
      freeTierSummary: 'Free high-resolution editorial photography (50 requests/hour).',
      docsUrl: 'https://unsplash.com/developers',
      envVars: ['UNSPLASH_ACCESS_KEY'],
    },
  ];
}

export async function searchFreeStockImages(
  provider: 'pexels' | 'pixabay' | 'unsplash',
  rawQuery: string
): Promise<StockPhotoResult[]> {
  const query = rawQuery.trim().slice(0, 100);
  if (!query) {
    throw new Error('Please provide a search query.');
  }

  if (provider === 'pexels') {
    const key = process.env.PEXELS_API_KEY;
    if (!key) {
      throw new Error('PEXELS_API_KEY is not configured in Settings > Secrets.');
    }
    const url = new URL('https://api.pexels.com/v1/search');
    url.searchParams.set('query', query);
    url.searchParams.set('per_page', '8');
    const resp = await fetch(url, {
      headers: { Authorization: key },
    });
    if (!resp.ok) {
      throw new Error(`Pexels API returned HTTP ${resp.status}.`);
    }
    const data = (await resp.json()) as {
      photos?: Array<{
        id: number;
        photographer: string;
        alt?: string;
        src?: { medium?: string; large?: string };
      }>;
    };
    return (data.photos ?? [])
      .filter((p) => p.src?.medium && p.src?.large)
      .map((p) => ({
        id: `pexels-${p.id}`,
        provider: 'pexels' as const,
        previewUrl: p.src!.medium!,
        fullUrl: p.src!.large!,
        photographer: p.photographer || 'Pexels Contributor',
        alt: p.alt || query,
      }));
  }

  if (provider === 'pixabay') {
    const key = process.env.PIXABAY_API_KEY;
    if (!key) {
      throw new Error('PIXABAY_API_KEY is not configured in Settings > Secrets.');
    }
    const url = new URL('https://pixabay.com/api/');
    url.searchParams.set('key', key);
    url.searchParams.set('q', query);
    url.searchParams.set('image_type', 'photo');
    url.searchParams.set('safesearch', 'true');
    url.searchParams.set('per_page', '8');
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error(`Pixabay API returned HTTP ${resp.status}.`);
    }
    const data = (await resp.json()) as {
      hits?: Array<{
        id: number;
        user: string;
        tags?: string;
        webformatURL?: string;
        largeImageURL?: string;
      }>;
    };
    return (data.hits ?? [])
      .filter((h) => h.webformatURL && h.largeImageURL)
      .map((h) => ({
        id: `pixabay-${h.id}`,
        provider: 'pixabay' as const,
        previewUrl: h.webformatURL!,
        fullUrl: h.largeImageURL!,
        photographer: h.user || 'Pixabay Contributor',
        alt: h.tags || query,
      }));
  }

  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) {
    throw new Error('UNSPLASH_ACCESS_KEY is not configured in Settings > Secrets.');
  }
  const url = new URL('https://api.unsplash.com/search/photos');
  url.searchParams.set('query', query);
  url.searchParams.set('per_page', '8');
  const resp = await fetch(url, {
    headers: { Authorization: `Client-ID ${key}` },
  });
  if (!resp.ok) {
    throw new Error(`Unsplash API returned HTTP ${resp.status}.`);
  }
  const data = (await resp.json()) as {
    results?: Array<{
      id: string;
      alt_description?: string | null;
      user?: { name?: string };
      urls?: { small?: string; regular?: string };
    }>;
  };
  return (data.results ?? [])
    .filter((r) => r.urls?.small && r.urls?.regular)
    .map((r) => ({
      id: `unsplash-${r.id}`,
      provider: 'unsplash' as const,
      previewUrl: r.urls!.small!,
      fullUrl: r.urls!.regular!,
      photographer: r.user?.name || 'Unsplash Contributor',
      alt: r.alt_description || query,
    }));
}

const ASPECT_DIMENSIONS: Record<VisualAspectRatio, { width: number; height: number }> = {
  '1:1': { width: 1024, height: 1024 },
  '16:9': { width: 1024, height: 576 },
  '4:5': { width: 832, height: 1024 },
  '2:3': { width: 768, height: 1152 },
  '9:16': { width: 576, height: 1024 },
};

export async function generateHuggingFaceImage(
  rawPrompt: string,
  aspectRatio: VisualAspectRatio
): Promise<{ dataUrl: string; model: string }> {
  const token = process.env.HF_API_TOKEN;
  if (!token) {
    throw new Error('HF_API_TOKEN is not configured in Settings > Secrets.');
  }
  const prompt = rawPrompt.trim().slice(0, 400);
  if (prompt.length < 4) {
    throw new Error('Image prompt must be at least 4 characters.');
  }

  const dims = ASPECT_DIMENSIONS[aspectRatio] ?? ASPECT_DIMENSIONS['16:9'];
  const model = 'black-forest-labs/FLUX.1-schnell';

  const resp = await fetch(
    `https://router.huggingface.co/hf-inference/models/${model}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'image/jpeg',
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          width: dims.width,
          height: dims.height,
        },
      }),
    }
  );

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(
      `Hugging Face API returned HTTP ${resp.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`
    );
  }

  const contentType = resp.headers.get('content-type') || 'image/jpeg';
  if (!contentType.startsWith('image/')) {
    throw new Error('Hugging Face returned a non-image response. The model may be warming up—retry shortly.');
  }
  const arrayBuffer = await resp.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString('base64');
  return {
    dataUrl: `data:${contentType};base64,${base64}`,
    model,
  };
}
