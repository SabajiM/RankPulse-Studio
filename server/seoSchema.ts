import type { GeneratedSeoBundle, ToneOption } from '../src/types.ts';

export const VALID_TONES: ToneOption[] = [
  'authoritative',
  'editorial',
  'conversational',
  'technical',
  'concise',
];

export const VALID_TEMPLATES = ['editorial', 'minimal-stat', 'bold-poster', 'quote-card'] as const;
export const VALID_BACKDROPS = ['slate', 'workspace', 'botanical', 'prism'] as const;

export interface GenerateSeoInput {
  topic: string;
  audience: string;
  tone: string;
  primaryKeyword: string;
  brandHandle: string;
}

export interface NormalizedSeoInput {
  topic: string;
  audience: string;
  tone: ToneOption;
  primaryKeyword: string;
  brandHandle: string;
}

export function normalizeSeoInput(input: GenerateSeoInput): NormalizedSeoInput {
  const topic = String(input.topic || '').trim().slice(0, 200);
  if (topic.length < 2) {
    throw new Error('Please enter a campaign topic of at least 2 characters.');
  }
  const audience = String(input.audience || 'Digital creators, founders, and marketers')
    .trim()
    .slice(0, 160);
  const tone: ToneOption = VALID_TONES.includes(input.tone as ToneOption)
    ? (input.tone as ToneOption)
    : 'editorial';
  const primaryKeyword = String(input.primaryKeyword || '').trim().slice(0, 100);
  const brandHandle = String(input.brandHandle || '@rankpulse').trim().slice(0, 60) || '@rankpulse';
  return { topic, audience, tone, primaryKeyword, brandHandle };
}

export const SEO_SYSTEM_INSTRUCTION =
  'You are a senior SEO strategist, editorial copywriter, and social media art director. Produce crisp, human, publication-ready copy with zero fluff or generic filler. Return strictly valid JSON matching the requested schema.';

export function buildSeoPrompt(input: NormalizedSeoInput, includeJsonContract = false): string {
  const lines = [
    'Create a complete, high-ranking SEO content and multi-platform social media campaign package for the following brief:',
    `Topic: ${input.topic}`,
    `Target Audience: ${input.audience}`,
    `Tone of Voice: ${input.tone}`,
    input.primaryKeyword
      ? `Requested Primary Keyword: ${input.primaryKeyword}`
      : 'Choose the strongest high-intent primary SEO keyword.',
    `Brand Handle: ${input.brandHandle}`,
    '',
    'Requirements:',
    '1. seoTitle: 50-60 characters, compelling and naturally includes primaryKeyword.',
    '2. metaDescription: 140-158 characters, clear value proposition and call to action.',
    '3. urlSlug: lowercase alphanumeric with hyphens only (max 80 chars).',
    '4. secondaryKeywords: 6 distinct semantic/long-tail keywords.',
    '5. articleMarkdown: 450-650 word original SEO article in Markdown with H2 sections, concrete insights, and a short FAQ section.',
    '6. hashtags: 8 clean relevant hashtags (each starting with # and no spaces).',
    '7. socialCopy tailored natively for each network:',
    '   - whatsapp: scannable WhatsApp broadcast / Channel update with *bold* hook, 3 crisp takeaways, and a clear CTA (under 850 chars).',
    '   - threads: conversational Meta Threads starter post under 460 characters with a strong hook and open question.',
    '   - tumblr: expressive micro-essay / editorial note with engaging voice and commentary (under 1400 chars).',
    '   - pinterest: search-optimized Pin description under 480 characters with primary keywords, clear benefit, and save/click CTA.',
    '   - instagram: engaging caption with line breaks, micro-story, and relevant hashtags.',
    '   - facebook: engaging community Page post with a strong opening hook, 2-3 takeaways, and a question for comments (under 1500 chars).',
    '   - x: punchy hook + key takeaway under 260 characters.',
    '   - reddit: value-first, non-promotional community discussion post summarizing key insights and inviting feedback (under 1800 chars).',
    '   - bluesky: crisp, conversational, under 275 characters including 2 hashtags.',
    '   - mastodon: community-friendly, informative, under 440 characters.',
    '   - linkedin: structured hook, 3 concise insight bullets, discussion question (under 1400 chars).',
    '   - telegram: clear channel announcement with bold summary points.',
    '   - discord: helpful community release note with key highlights.',
    '8. visualBlueprint for the social media cover graphic:',
    '   - kicker: short 2-3 word editorial label (e.g. "SEO Playbook", "Field Guide").',
    '   - headline: punchy 4-8 word display title for the social image (max 70 chars).',
    '   - subline: 1 short supporting sentence (max 110 chars).',
    '   - suggestedTemplate: one of "editorial", "minimal-stat", "bold-poster", "quote-card".',
    '   - suggestedBackdropId: one of "slate", "workspace", "botanical", "prism".',
    '   - accentHex: a tasteful 6-digit hex color matching the topic (e.g. "#1D4ED8", "#0F766E", "#B45309", "#334155").',
    '   - photoSearchQuery: 2-4 clean keywords for finding a relevant stock photograph on Pexels/Pixabay/Unsplash.',
    '   - hfImagePrompt: rich photography/editorial prompt for free Hugging Face FLUX image generation (no text in image).',
  ];

  if (includeJsonContract) {
    lines.push(
      '',
      'Return ONLY a single raw JSON object (no markdown fences) with exact keys:',
      '{ "primaryKeyword": string, "secondaryKeywords": string[], "seoTitle": string, "metaDescription": string, "urlSlug": string, "articleMarkdown": string, "hashtags": string[], "socialCopy": { "whatsapp": string, "threads": string, "tumblr": string, "pinterest": string, "instagram": string, "facebook": string, "x": string, "reddit": string, "bluesky": string, "mastodon": string, "linkedin": string, "telegram": string, "discord": string }, "visualBlueprint": { "kicker": string, "headline": string, "subline": string, "suggestedTemplate": string, "suggestedBackdropId": string, "accentHex": string, "photoSearchQuery": string, "hfImagePrompt": string } }'
    );
  }

  return lines.join('\n');
}

export const SEO_JSON_SCHEMA = {
  type: 'object',
  properties: {
    primaryKeyword: { type: 'string' },
    secondaryKeywords: {
      type: 'array',
      items: { type: 'string' },
    },
    seoTitle: { type: 'string' },
    metaDescription: { type: 'string' },
    urlSlug: { type: 'string' },
    articleMarkdown: { type: 'string' },
    hashtags: {
      type: 'array',
      items: { type: 'string' },
    },
    socialCopy: {
      type: 'object',
      properties: {
        whatsapp: { type: 'string' },
        threads: { type: 'string' },
        tumblr: { type: 'string' },
        pinterest: { type: 'string' },
        instagram: { type: 'string' },
        facebook: { type: 'string' },
        x: { type: 'string' },
        reddit: { type: 'string' },
        bluesky: { type: 'string' },
        mastodon: { type: 'string' },
        linkedin: { type: 'string' },
        telegram: { type: 'string' },
        discord: { type: 'string' },
      },
      required: [
        'whatsapp',
        'threads',
        'tumblr',
        'pinterest',
        'instagram',
        'facebook',
        'x',
        'reddit',
        'bluesky',
        'mastodon',
        'linkedin',
        'telegram',
        'discord',
      ],
    },
    visualBlueprint: {
      type: 'object',
      properties: {
        kicker: { type: 'string' },
        headline: { type: 'string' },
        subline: { type: 'string' },
        suggestedTemplate: { type: 'string' },
        suggestedBackdropId: { type: 'string' },
        accentHex: { type: 'string' },
        photoSearchQuery: { type: 'string' },
        hfImagePrompt: { type: 'string' },
      },
      required: [
        'kicker',
        'headline',
        'subline',
        'suggestedTemplate',
        'suggestedBackdropId',
        'accentHex',
        'photoSearchQuery',
        'hfImagePrompt',
      ],
    },
  },
  required: [
    'primaryKeyword',
    'secondaryKeywords',
    'seoTitle',
    'metaDescription',
    'urlSlug',
    'articleMarkdown',
    'hashtags',
    'socialCopy',
    'visualBlueprint',
  ],
};

function sanitizeSlug(raw: string, fallbackTopic: string): string {
  const base = (raw || fallbackTopic)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100)
    .replace(/^-|-$/g, '');
  return base || 'seo-campaign';
}

function sanitizeHex(raw: string): string {
  const cleaned = (raw || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned : '#1D4ED8';
}

export function extractJsonObject(rawText: string): Record<string, any> {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed) as Record<string, any>;
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1].trim()) as Record<string, any>;
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1)) as Record<string, any>;
    }
    throw new Error('Model response did not contain valid JSON.');
  }
}

export function normalizeGeneratedBundle(
  parsed: Record<string, any>,
  input: NormalizedSeoInput
): GeneratedSeoBundle {
  const vb = parsed.visualBlueprint || {};
  const sc = parsed.socialCopy || {};

  const template = (VALID_TEMPLATES as readonly string[]).includes(vb.suggestedTemplate)
    ? vb.suggestedTemplate
    : 'editorial';
  const backdropId = (VALID_BACKDROPS as readonly string[]).includes(vb.suggestedBackdropId)
    ? vb.suggestedBackdropId
    : 'slate';

  const secondaryKeywords = Array.isArray(parsed.secondaryKeywords)
    ? parsed.secondaryKeywords
        .filter((k: unknown): k is string => typeof k === 'string' && k.trim().length > 0)
        .map((k: string) => k.trim().slice(0, 80))
        .slice(0, 10)
    : [];

  const hashtags = Array.isArray(parsed.hashtags)
    ? parsed.hashtags
        .filter((h: unknown): h is string => typeof h === 'string' && h.trim().length > 0)
        .map((h: string) => {
          const clean = h.trim().replace(/\s+/g, '');
          return (clean.startsWith('#') ? clean : `#${clean}`).slice(0, 60);
        })
        .slice(0, 15)
    : [];

  return {
    primaryKeyword: String(parsed.primaryKeyword || input.primaryKeyword || input.topic)
      .trim()
      .slice(0, 100),
    secondaryKeywords,
    seoTitle: String(parsed.seoTitle || input.topic).trim().slice(0, 160),
    metaDescription: String(parsed.metaDescription || '').trim().slice(0, 320),
    urlSlug: sanitizeSlug(String(parsed.urlSlug || ''), input.topic),
    articleMarkdown: String(parsed.articleMarkdown || '').trim().slice(0, 12000),
    hashtags,
    socialCopy: {
      whatsapp: String(sc.whatsapp || '').trim().slice(0, 2000),
      threads: String(sc.threads || '').trim().slice(0, 1000),
      tumblr: String(sc.tumblr || '').trim().slice(0, 3000),
      pinterest: String(sc.pinterest || '').trim().slice(0, 1000),
      instagram: String(sc.instagram || '').trim().slice(0, 2500),
      facebook: String(sc.facebook || '').trim().slice(0, 3000),
      x: String(sc.x || '').trim().slice(0, 600),
      reddit: String(sc.reddit || '').trim().slice(0, 3000),
      bluesky: String(sc.bluesky || '').trim().slice(0, 600),
      mastodon: String(sc.mastodon || '').trim().slice(0, 1000),
      linkedin: String(sc.linkedin || '').trim().slice(0, 3000),
      telegram: String(sc.telegram || '').trim().slice(0, 2000),
      discord: String(sc.discord || '').trim().slice(0, 2000),
    },
    visualConfig: {
      template,
      backdropId,
      accentHex: sanitizeHex(String(vb.accentHex || '#1D4ED8')),
      kicker: String(vb.kicker || 'Editorial Guide').trim().slice(0, 60),
      headline: String(vb.headline || input.topic).trim().slice(0, 140),
      subline: String(vb.subline || parsed.metaDescription || '').trim().slice(0, 220),
      brandHandle: input.brandHandle,
      aspectRatio: '16:9',
      externalImageUrl: '',
      imageCredit: '',
    },
    photoSearchQuery: String(vb.photoSearchQuery || input.topic).trim().slice(0, 100),
    hfImagePrompt: String(
      vb.hfImagePrompt ||
        `Clean modern editorial photography representing ${input.topic}, soft natural studio lighting, sharp detail, minimalist composition, no text`
    )
      .trim()
      .slice(0, 400),
  };
}
