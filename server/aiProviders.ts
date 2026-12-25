import type {
  AiProviderId,
  AiProviderStatusInfo,
  GeneratedSeoBundle,
} from '../src/types.ts';
import { generateSeoBundleWithGemini } from './gemini.ts';
import {
  buildSeoPrompt,
  extractJsonObject,
  normalizeGeneratedBundle,
  normalizeSeoInput,
  SEO_SYSTEM_INSTRUCTION,
  type GenerateSeoInput,
} from './seoSchema.ts';
import { assertSafeHttpsOrigin } from './urlGuard.ts';

export function getAiProviderStatuses(): AiProviderStatusInfo[] {
  return [
    {
      id: 'gemini',
      name: 'Gemini (Default)',
      modelLabel: 'gemini-helium',
      configured: Boolean(process.env.GEMINI_API_KEY),
      freeTierSummary: 'Built-in Google Gemini Interactions API with native structured JSON output.',
      docsUrl: 'https://aistudio.google.com/apikey',
      envVars: ['GEMINI_API_KEY'],
    },
    {
      id: 'grok',
      name: 'Grok (xAI)',
      modelLabel: process.env.GROK_MODEL || 'grok-3-mini',
      configured: Boolean(process.env.GROK_API_KEY),
      freeTierSummary: 'xAI OpenAI-compatible chat API for fast social hooks and punchy editorial copy.',
      docsUrl: 'https://console.x.ai/',
      envVars: ['GROK_API_KEY', 'GROK_MODEL'],
    },
    {
      id: 'deepseek',
      name: 'DeepSeek',
      modelLabel: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      configured: Boolean(process.env.DEEPSEEK_API_KEY),
      freeTierSummary: 'DeepSeek OpenAI-compatible API for long-form SEO articles and keyword analysis.',
      docsUrl: 'https://platform.deepseek.com/api_keys',
      envVars: ['DEEPSEEK_API_KEY', 'DEEPSEEK_MODEL'],
    },
    {
      id: 'groq',
      name: 'Groq (Free Tier)',
      modelLabel: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      configured: Boolean(process.env.GROQ_API_KEY),
      freeTierSummary: 'Free ultra-fast LPU inference tier supporting Llama 3.3 and Qwen open models.',
      docsUrl: 'https://console.groq.com/keys',
      envVars: ['GROQ_API_KEY', 'GROQ_MODEL'],
    },
    {
      id: 'openrouter',
      name: 'OpenRouter (Free Models)',
      modelLabel: process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free',
      configured: Boolean(process.env.OPENROUTER_API_KEY),
      freeTierSummary: 'Unified gateway with dozens of :free open-weight models via one free API key.',
      docsUrl: 'https://openrouter.ai/keys',
      envVars: ['OPENROUTER_API_KEY', 'OPENROUTER_MODEL'],
    },
    {
      id: 'custom',
      name: 'Custom OpenAI-Compatible API',
      modelLabel: process.env.CUSTOM_LLM_MODEL || 'Custom endpoint',
      configured: Boolean(
        process.env.CUSTOM_LLM_BASE_URL &&
          process.env.CUSTOM_LLM_API_KEY &&
          process.env.CUSTOM_LLM_MODEL
      ),
      freeTierSummary:
        'Connect Mistral, Together, Fireworks, Cerebras, SambaNova, or any HTTPS OpenAI-compatible API.',
      docsUrl: 'https://platform.openai.com/docs/api-reference/chat',
      envVars: ['CUSTOM_LLM_BASE_URL', 'CUSTOM_LLM_API_KEY', 'CUSTOM_LLM_MODEL'],
    },
  ];
}

async function callOpenAiCompatibleProvider(opts: {
  providerName: string;
  endpointUrl: string;
  apiKey: string;
  model: string;
  extraHeaders?: Record<string, string>;
  input: ReturnType<typeof normalizeSeoInput>;
}): Promise<GeneratedSeoBundle> {
  const resp = await fetch(opts.endpointUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${opts.apiKey}`,
      'Content-Type': 'application/json',
      ...(opts.extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model: opts.model,
      messages: [
        { role: 'system', content: SEO_SYSTEM_INSTRUCTION },
        { role: 'user', content: buildSeoPrompt(opts.input, true) },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(
      `${opts.providerName} API returned HTTP ${resp.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`
    );
  }

  const data = (await resp.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error(`${opts.providerName} returned an empty response.`);
  }

  const parsed = extractJsonObject(content);
  return normalizeGeneratedBundle(parsed, opts.input);
}

export async function generateSeoWithProvider(
  providerId: AiProviderId,
  rawInput: GenerateSeoInput
): Promise<GeneratedSeoBundle & { generatedBy: string }> {
  if (providerId === 'gemini') {
    const bundle = await generateSeoBundleWithGemini(rawInput);
    return { ...bundle, generatedBy: 'Gemini (gemini-helium)' };
  }

  const input = normalizeSeoInput(rawInput);

  if (providerId === 'grok') {
    const apiKey = process.env.GROK_API_KEY;
    if (!apiKey) {
      throw new Error('Configure GROK_API_KEY in Settings > Secrets to use Grok (xAI).');
    }
    const model = (process.env.GROK_MODEL || 'grok-3-mini').trim();
    const bundle = await callOpenAiCompatibleProvider({
      providerName: 'Grok (xAI)',
      endpointUrl: 'https://api.x.ai/v1/chat/completions',
      apiKey,
      model,
      input,
    });
    return { ...bundle, generatedBy: `Grok (${model})` };
  }

  if (providerId === 'deepseek') {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      throw new Error('Configure DEEPSEEK_API_KEY in Settings > Secrets to use DeepSeek.');
    }
    const model = (process.env.DEEPSEEK_MODEL || 'deepseek-chat').trim();
    const bundle = await callOpenAiCompatibleProvider({
      providerName: 'DeepSeek',
      endpointUrl: 'https://api.deepseek.com/v1/chat/completions',
      apiKey,
      model,
      input,
    });
    return { ...bundle, generatedBy: `DeepSeek (${model})` };
  }

  if (providerId === 'groq') {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error('Configure GROQ_API_KEY in Settings > Secrets to use Groq.');
    }
    const model = (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile').trim();
    const bundle = await callOpenAiCompatibleProvider({
      providerName: 'Groq',
      endpointUrl: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey,
      model,
      input,
    });
    return { ...bundle, generatedBy: `Groq (${model})` };
  }

  if (providerId === 'openrouter') {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error('Configure OPENROUTER_API_KEY in Settings > Secrets to use OpenRouter.');
    }
    const model = (
      process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free'
    ).trim();
    const bundle = await callOpenAiCompatibleProvider({
      providerName: 'OpenRouter',
      endpointUrl: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey,
      model,
      extraHeaders: {
        'X-Title': 'RankPulse Studio',
        ...(process.env.APP_URL ? { 'HTTP-Referer': process.env.APP_URL } : {}),
      },
      input,
    });
    return { ...bundle, generatedBy: `OpenRouter (${model})` };
  }

  // Custom OpenAI-Compatible API
  const rawBaseUrl = process.env.CUSTOM_LLM_BASE_URL;
  const apiKey = process.env.CUSTOM_LLM_API_KEY;
  const model = (process.env.CUSTOM_LLM_MODEL || '').trim();
  if (!rawBaseUrl || !apiKey || !model) {
    throw new Error(
      'Configure CUSTOM_LLM_BASE_URL, CUSTOM_LLM_API_KEY, and CUSTOM_LLM_MODEL in Settings > Secrets.'
    );
  }
  const safeBase = assertSafeHttpsOrigin(rawBaseUrl, 'CUSTOM_LLM_BASE_URL');
  const trimmedPath = safeBase.pathname.replace(/\/+$/, '');
  const endpointUrl = trimmedPath.endsWith('/chat/completions')
    ? safeBase.toString()
    : `${safeBase.origin}${trimmedPath}/chat/completions`;

  const bundle = await callOpenAiCompatibleProvider({
    providerName: 'Custom AI API',
    endpointUrl,
    apiKey,
    model,
    input,
  });
  return { ...bundle, generatedBy: `Custom API (${model})` };
}
