import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Send,
} from 'lucide-react';
import type { ChannelStatusInfo, PublishPlatformId, PublishResultItem } from '../types';

interface AutoPublishPanelProps {
  channels: ChannelStatusInfo[];
  selectedPlatforms: PublishPlatformId[];
  onTogglePlatform: (id: PublishPlatformId) => void;
  onPublish: () => void;
  onExportBundle: () => void;
  onOpenChannelsGuide: () => void;
  onSignIn: () => void;
  isSignedIn: boolean;
  isPublishing: boolean;
  disabled?: boolean;
  lastResults: PublishResultItem[];
  publishError: string | null;
}

export const AutoPublishPanel: React.FC<AutoPublishPanelProps> = ({
  channels,
  selectedPlatforms,
  onTogglePlatform,
  onPublish,
  onExportBundle,
  onOpenChannelsGuide,
  onSignIn,
  isSignedIn,
  isPublishing,
  disabled = false,
  lastResults,
  publishError,
}) => {
  const configuredCount = channels.filter((c) => c.configured).length;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Auto-Publish Dispatch</h3>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {configuredCount} of {channels.length} free publishing channels configured in Settings &gt; Secrets
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExportBundle}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>

          {isSignedIn ? (
            <button
              type="button"
              disabled={disabled || isPublishing || selectedPlatforms.length === 0}
              onClick={onPublish}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {isPublishing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              {isPublishing
                ? 'Publishing...'
                : `Publish Selected (${selectedPlatforms.length})`}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Sign in to Publish
            </button>
          )}
        </div>
      </div>

      {/* Channel Selection Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {channels.map((channel) => {
          const isSelected = selectedPlatforms.includes(channel.id);
          return (
            <button
              key={channel.id}
              type="button"
              disabled={disabled || !channel.configured}
              onClick={() => onTogglePlatform(channel.id)}
              className={`text-left p-3.5 rounded-lg border transition-all ${
                !channel.configured
                  ? 'bg-slate-50/70 border-slate-200 opacity-75 cursor-not-allowed'
                  : isSelected
                    ? 'bg-blue-50/50 border-blue-700 ring-1 ring-blue-700/20'
                    : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 truncate">
                  {channel.name}
                </span>
                <span
                  className={`text-[11px] font-medium whitespace-nowrap ${
                    channel.configured ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {channel.configured ? (isSelected ? 'Selected' : 'Connected') : 'Needs Secret'}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1 truncate">
                {channel.category} · {channel.supportsImage ? 'Copy + Image' : 'Article / Text'}
              </div>
              {channel.accountHint && (
                <div className="text-[11px] font-mono text-slate-500 mt-1 truncate">
                  {channel.accountHint}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {configuredCount === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-600">
          <span>
            Add any free platform API key (WhatsApp, Threads, Tumblr, Pinterest, Instagram, Facebook, X, Reddit, Bluesky, Mastodon, LinkedIn, Medium, Dev.to, Hashnode, Telegram, Discord, or WordPress) in Settings &gt; Secrets to enable one-click publishing.
          </span>
          <button
            type="button"
            onClick={onOpenChannelsGuide}
            className="text-blue-700 hover:text-blue-900 font-medium underline underline-offset-2 whitespace-nowrap"
          >
            View Free API Setup Guide
          </button>
        </div>
      )}

      {publishError && (
        <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{publishError}</span>
        </div>
      )}

      {lastResults.length > 0 && (
        <div className="pt-3 border-t border-slate-200 space-y-2">
          <h4 className="text-xs font-semibold text-slate-700">Latest Dispatch Results</h4>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {lastResults.map((res) => (
              <div
                key={`${res.platform}-${res.status}`}
                className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {res.status === 'published' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <span className="font-semibold text-slate-900 capitalize">{res.platform}</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-600 truncate">{res.message}</span>
                </div>

                {res.publishedUrl && res.publishedUrl.startsWith('https://') && (
                  <a
                    href={res.publishedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-medium whitespace-nowrap"
                  >
                    Open Live Post
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
