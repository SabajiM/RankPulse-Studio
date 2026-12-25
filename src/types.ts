export type ToneOption =
  | 'authoritative'
  | 'editorial'
  | 'conversational'
  | 'technical'
  | 'concise';

export type CampaignStatus = 'draft' | 'ready' | 'published' | 'archived';

export type SocialCopyPlatform =
  | 'whatsapp'
  | 'threads'
  | 'tumblr'
  | 'pinterest'
  | 'instagram'
  | 'facebook'
  | 'x'
  | 'reddit'
  | 'bluesky'
  | 'mastodon'
  | 'linkedin'
  | 'telegram'
  | 'discord';

export type PublishPlatformId =
  | 'whatsapp'
  | 'threads'
  | 'tumblr'
  | 'pinterest'
  | 'instagram'
  | 'facebook'
  | 'x'
  | 'reddit'
  | 'bluesky'
  | 'mastodon'
  | 'linkedin'
  | 'medium'
  | 'devto'
  | 'hashnode'
  | 'telegram'
  | 'discord'
  | 'wordpress';

export type VisualTemplateId =
  | 'editorial'
  | 'minimal-stat'
  | 'bold-poster'
  | 'quote-card';

export type VisualAspectRatio = '1:1' | '16:9' | '4:5' | '2:3' | '9:16';

export type FreeImageProviderId = 'huggingface' | 'pexels' | 'pixabay' | 'unsplash';

export type AiProviderId = 'gemini' | 'grok' | 'deepseek' | 'groq' | 'openrouter' | 'custom';

export interface SocialCopyMap {
  whatsapp: string;
  threads: string;
  tumblr: string;
  pinterest: string;
  instagram: string;
  facebook: string;
  x: string;
  reddit: string;
  bluesky: string;
  mastodon: string;
  linkedin: string;
  telegram: string;
  discord: string;
}

export interface VisualConfig {
  template: VisualTemplateId;
  backdropId: string;
  accentHex: string;
  kicker: string;
  headline: string;
  subline: string;
  brandHandle: string;
  aspectRatio: VisualAspectRatio;
  externalImageUrl: string;
  imageCredit: string;
}

export interface CampaignData {
  id: string;
  ownerId: string;
  topic: string;
  audience: string;
  tone: ToneOption;
  primaryKeyword: string;
  secondaryKeywords: string[];
  seoTitle: string;
  metaDescription: string;
  urlSlug: string;
  articleMarkdown: string;
  hashtags: string[];
  socialCopy: SocialCopyMap;
  visualConfig: VisualConfig;
  status: CampaignStatus;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface GeneratedSeoBundle {
  primaryKeyword: string;
  secondaryKeywords: string[];
  seoTitle: string;
  metaDescription: string;
  urlSlug: string;
  articleMarkdown: string;
  hashtags: string[];
  socialCopy: SocialCopyMap;
  visualConfig: VisualConfig;
  photoSearchQuery: string;
  hfImagePrompt: string;
}

export interface PublishLogEntry {
  id: string;
  ownerId: string;
  campaignId: string;
  campaignTopic: string;
  platform: PublishPlatformId;
  status: 'published' | 'failed';
  publishedUrl: string;
  message: string;
  createdAt?: Date | null;
}

export interface ChannelStatusInfo {
  id: PublishPlatformId;
  name: string;
  category: 'Social Network' | 'Developer Blog' | 'Community' | 'CMS';
  configured: boolean;
  supportsImage: boolean;
  freeTierSummary: string;
  docsUrl: string;
  envVars: string[];
  maxChars: number | null;
  accountHint?: string;
}

export interface ImageProviderStatusInfo {
  id: FreeImageProviderId;
  name: string;
  kind: 'AI Generator' | 'Stock Photos';
  configured: boolean;
  freeTierSummary: string;
  docsUrl: string;
  envVars: string[];
}

export interface AiProviderStatusInfo {
  id: AiProviderId;
  name: string;
  modelLabel: string;
  configured: boolean;
  freeTierSummary: string;
  docsUrl: string;
  envVars: string[];
}

export interface ChannelsStatusResponse {
  publishChannels: ChannelStatusInfo[];
  imageProviders: ImageProviderStatusInfo[];
  aiProviders: AiProviderStatusInfo[];
}

export interface StockPhotoResult {
  id: string;
  provider: 'pexels' | 'pixabay' | 'unsplash';
  previewUrl: string;
  fullUrl: string;
  photographer: string;
  alt: string;
}

export interface PublishResultItem {
  platform: PublishPlatformId;
  status: 'published' | 'failed';
  publishedUrl: string;
  message: string;
}
