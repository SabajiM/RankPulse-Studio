import { GoogleGenAI } from '@google/genai';
import type { GeneratedSeoBundle } from '../src/types.ts';
import {
  buildSeoPrompt,
  extractJsonObject,
  normalizeGeneratedBundle,
  normalizeSeoInput,
  SEO_JSON_SCHEMA,
  SEO_SYSTEM_INSTRUCTION,
  type GenerateSeoInput,
} from './seoSchema.ts';

let sharedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Open Settings > Secrets to attach a Gemini API key.'
    );
  }
  if (!sharedClient) {
    sharedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedClient;
}

export async function generateSeoBundleWithGemini(
  rawInput: GenerateSeoInput
): Promise<GeneratedSeoBundle> {
  const input = normalizeSeoInput(rawInput);
  const ai = getGeminiClient();

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: buildSeoPrompt(input, false),
    system_instruction: SEO_SYSTEM_INSTRUCTION,
    generation_config: {
      thinking_level: 'low',
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: SEO_JSON_SCHEMA,
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty response. Please try again.');
  }

  const parsed = extractJsonObject(rawText);
  return normalizeGeneratedBundle(parsed, input);
}
