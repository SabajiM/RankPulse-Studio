import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Share2,
} from 'lucide-react';
import type {
  ImageProviderStatusInfo,
  SocialCopyMap,
  SocialCopyPlatform,
  VisualConfig,
} from '../types';
import { VisualComposer } from './VisualComposer';

interface SeoAndSocialEditorProps {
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
  imageProviders: ImageProviderStatusInfo[];
  disabled?: boolean;
  onFieldChange: (patch: {
    primaryKeyword?: string;
    secondaryKeywords?: string[];
    seoTitle?: string;
    metaDescription?: string;
    urlSlug?: string;
    articleMarkdown?: string;
    hashtags?: string[];
    socialCopy?: SocialCopyMap;
    visualConfig?: VisualConfig;
  }) => void;
  onCanvasReady?: (exporter: () => string | null) => void;
}

const SOCIAL_TABS: Array<{
  id: SocialCopyPlatform;
  label: string;
  limit: number;
  hint: string;
}> = [
  { id: 'whatsapp', label: 'WhatsApp', limit: 1024, hint: 'WhatsApp Cloud API & direct WhatsApp share · supports image + caption' },
  { id: 'threads', label: 'Threads', limit: 500, hint: 'Meta Threads API · conversational post + image' },
  { id: 'tumblr', label: 'Tumblr', limit: 2000, hint: 'Tumblr API v2 (NPF) · editorial post + tags + visual' },
  { id: 'pinterest', label: 'Pinterest', limit: 500, hint: 'API v5 Pin · pair with 2:3 Pinterest Pin canvas' },
  { id: 'instagram', label: 'Instagram', limit: 2200, hint: 'Graph API · pair with 1:1 or 4:5 canvas' },
  { id: 'facebook', label: 'Facebook', limit: 2200, hint: 'Pages Graph API · native photo + post message' },
  { id: 'x', label: 'X / Twitter', limit: 280, hint: 'X API v2 · free tier organic post' },
  { id: 'reddit', label: 'Reddit', limit: 2500, hint: 'Reddit OAuth API · value-first subreddit discussion' },
  { id: 'bluesky', label: 'Bluesky', limit: 300, hint: 'AT Protocol · supports attached graphic' },
  { id: 'mastodon', label: 'Mastodon', limit: 500, hint: 'Fediverse · supports attached graphic' },
  { id: 'linkedin', label: 'LinkedIn', limit: 3000, hint: 'Professional feed · organic share' },
  { id: 'telegram', label: 'Telegram', limit: 1024, hint: 'Channel photo caption broadcast' },
  { id: 'discord', label: 'Discord', limit: 2000, hint: 'Webhook community embed' },
];

export const SeoAndSocialEditor: React.FC<SeoAndSocialEditorProps> = ({
  primaryKeyword,
  secondaryKeywords,
  seoTitle,
  metaDescription,
  urlSlug,
  articleMarkdown,
  hashtags,
  socialCopy,
  visualConfig,
  photoSearchQuery,
  hfImagePrompt,
  imageProviders,
  disabled = false,
  onFieldChange,
  onCanvasReady,
}) => {
  const [activeTab, setActiveTab] = useState<'seo' | 'social' | 'visual'>('seo');
  const [activeSocial, setActiveSocial] = useState<SocialCopyPlatform>('threads');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard permission errors in sandboxed iframes
    }
  };

  const handleDownloadMarkdown = () => {
    const frontmatter = [
      '---',
      `title: "${seoTitle.replace(/"/g, '\\"')}"`,
      `description: "${metaDescription.replace(/"/g, '\\"')}"`,
      `slug: "${urlSlug}"`,
      `keywords: "${[primaryKeyword, ...secondaryKeywords].filter(Boolean).join(', ')}"`,
      '---',
      '',
      articleMarkdown,
    ].join('\n');
    const blob = new Blob([frontmatter], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${urlSlug || 'seo-article'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const titleLen = seoTitle.length;
  const metaLen = metaDescription.length;
  const wordCount = articleMarkdown.trim() ? articleMarkdown.trim().split(/\s+/).length : 0;
  const currentSocialTab = SOCIAL_TABS.find((t) => t.id === activeSocial) ?? SOCIAL_TABS[0];
  const currentSocialText = socialCopy[activeSocial] ?? '';

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Studio Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('seo')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'seo'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            SEO & Article
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('social')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'social'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            Social Copy (13)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('visual')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'visual'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Visual Studio
          </button>
        </div>

        <div className="text-xs text-slate-500 font-mono tabular-nums">
          <span>{wordCount} words</span>
          <span className="mx-2 text-slate-300">·</span>
          <span>{secondaryKeywords.length + (primaryKeyword ? 1 : 0)} keywords</span>
          <span className="mx-2 text-slate-300">·</span>
          <span>{hashtags.length} hashtags</span>
        </div>
      </div>

      {/* Tab 1: SEO Metadata + SERP Preview + Markdown Article */}
      {activeTab === 'seo' && (
        <div className="p-6 space-y-6">
          {/* Google SERP Preview */}
          <div className="pb-6 border-b border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span>Search Result Preview</span>
            </div>
            <div className="max-w-2xl space-y-1">
              <div className="text-xs text-slate-600 font-mono truncate">
                https://yourdomain.com/blog/{urlSlug || 'seo-campaign'}
              </div>
              <div className="text-lg font-medium text-blue-800 leading-snug">
                {seoTitle || 'Enter or generate an SEO title tag'}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {metaDescription ||
                  'Your optimized meta description will appear here with search-intent framing and clear click-through appeal.'}
              </p>
            </div>
          </div>

          {/* Core SEO Metadata Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-700">SEO Title Tag</label>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    titleLen >= 45 && titleLen <= 62
                      ? 'text-emerald-700'
                      : titleLen > 65
                        ? 'text-amber-700'
                        : 'text-slate-500'
                  }`}
                >
                  {titleLen} / 60 chars
                </span>
              </div>
              <input
                type="text"
                disabled={disabled}
                maxLength={160}
                value={seoTitle}
                onChange={(e) => onFieldChange({ seoTitle: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-700">URL Slug</label>
                <span className="text-xs font-mono text-slate-500">lowercase-hyphen</span>
              </div>
              <input
                type="text"
                disabled={disabled}
                maxLength={120}
                value={urlSlug}
                onChange={(e) =>
                  onFieldChange({
                    urlSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-700">Meta Description</label>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    metaLen >= 130 && metaLen <= 160
                      ? 'text-emerald-700'
                      : metaLen > 165
                        ? 'text-amber-700'
                        : 'text-slate-500'
                  }`}
                >
                  {metaLen} / 160 chars
                </span>
              </div>
              <textarea
                rows={2}
                disabled={disabled}
                maxLength={320}
                value={metaDescription}
                onChange={(e) => onFieldChange({ metaDescription: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Primary Keyword
              </label>
              <input
                type="text"
                disabled={disabled}
                maxLength={100}
                value={primaryKeyword}
                onChange={(e) => onFieldChange({ primaryKeyword: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Secondary Keywords (comma-separated, up to 10)
              </label>
              <input
                type="text"
                disabled={disabled}
                value={secondaryKeywords.join(', ')}
                onChange={(e) =>
                  onFieldChange({
                    secondaryKeywords: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .slice(0, 10),
                  })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>
          </div>

          {/* Long-Form Markdown Article */}
          <div className="pt-2 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-700">
                Long-Form SEO Article (Markdown — published to Dev.to, Hashnode & WordPress)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy('article', articleMarkdown)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {copiedKey === 'article' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedKey === 'article' ? 'Copied' : 'Copy Markdown'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .md
                </button>
              </div>
            </div>
            <textarea
              rows={13}
              disabled={disabled}
              maxLength={12000}
              value={articleMarkdown}
              onChange={(e) => onFieldChange({ articleMarkdown: e.target.value })}
              className="w-full px-4 py-3 text-sm font-mono leading-relaxed bg-slate-50/50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>
        </div>
      )}

      {/* Tab 2: Multi-Platform Social Copy */}
      {activeTab === 'social' && (
        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
            {SOCIAL_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSocial(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeSocial === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  {currentSocialTab.label} Post Copy
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">{currentSocialTab.hint}</p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-mono tabular-nums ${
                    currentSocialText.length > currentSocialTab.limit
                      ? 'text-red-700 font-semibold'
                      : 'text-slate-500'
                  }`}
                >
                  {currentSocialText.length} / {currentSocialTab.limit} chars
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(`social-${activeSocial}`, currentSocialText)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {copiedKey === `social-${activeSocial}` ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedKey === `social-${activeSocial}` ? 'Copied' : 'Copy Post'}
                </button>
                {activeSocial === 'whatsapp' && currentSocialText.trim().length > 0 && (
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(currentSocialText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Share on WhatsApp
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            <textarea
              rows={8}
              disabled={disabled}
              value={currentSocialText}
              onChange={(e) =>
                onFieldChange({
                  socialCopy: {
                    ...socialCopy,
                    [activeSocial]: e.target.value,
                  },
                })
              }
              className="w-full px-4 py-3 text-sm leading-relaxed bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          {/* Hashtags Line */}
          <div className="pt-4 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">
                Campaign Hashtags (space-separated, up to 15)
              </label>
              <button
                type="button"
                onClick={() => handleCopy('hashtags', hashtags.join(' '))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                {copiedKey === 'hashtags' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedKey === 'hashtags' ? 'Copied' : 'Copy all'}
              </button>
            </div>
            <input
              type="text"
              disabled={disabled}
              value={hashtags.join(' ')}
              onChange={(e) =>
                onFieldChange({
                  hashtags: e.target.value
                    .split(/\s+/)
                    .map((h) => h.trim())
                    .filter(Boolean)
                    .map((h) => (h.startsWith('#') ? h : `#${h}`))
                    .slice(0, 15),
                })
              }
              className="w-full px-3 py-2 text-xs font-mono text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>
        </div>
      )}

      {/* Tab 3: Visual Studio (kept mounted so canvas export stays ready for Auto-Publish) */}
      <div className={activeTab === 'visual' ? 'p-6' : 'hidden'}>
        <VisualComposer
          config={visualConfig}
          onChange={(next) => onFieldChange({ visualConfig: next })}
          photoSearchQuery={photoSearchQuery}
          hfImagePrompt={hfImagePrompt}
          imageProviders={imageProviders}
          onCanvasReady={onCanvasReady}
          disabled={disabled}
        />
      </div>
    </div>
  );
};
