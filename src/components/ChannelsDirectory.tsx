import React, { useState } from 'react';
import { Check, Copy, ExternalLink, RefreshCw } from 'lucide-react';
import type { AiProviderStatusInfo, ChannelStatusInfo, ImageProviderStatusInfo } from '../types';

interface ChannelsDirectoryProps {
  publishChannels: ChannelStatusInfo[];
  imageProviders: ImageProviderStatusInfo[];
  aiProviders: AiProviderStatusInfo[];
  onRefresh: () => void;
  isRefreshing: boolean;
}

export const ChannelsDirectory: React.FC<ChannelsDirectoryProps> = ({
  publishChannels,
  imageProviders,
  aiProviders,
  onRefresh,
  isRefreshing,
}) => {
  const [copiedEnv, setCopiedEnv] = useState<string | null>(null);

  const handleCopyEnv = async (envName: string) => {
    try {
      await navigator.clipboard.writeText(envName);
      setCopiedEnv(envName);
      window.setTimeout(() => setCopiedEnv(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <h2 className="text-xl font-bold text-slate-900">Free API Channels & Image Providers</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            RankPulse Studio dispatches all outbound requests from the server using secrets configured in{' '}
            <span className="font-semibold text-slate-900">Settings &gt; Secrets</span>. No credentials are stored in the browser. Add any free API key below and refresh to activate one-click auto-publishing.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh Status
        </button>
      </div>

      {/* Section 1: Social Media & Blog Publishing APIs */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          01. Social Media & Blog Auto-Publishing APIs
        </h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Platform</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Free API Tier</th>
                  <th className="py-3 px-4">Required Secret Keys</th>
                  <th className="py-3 px-4 text-right">Developer Portal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {publishChannels.map((ch) => (
                  <tr key={ch.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-semibold text-slate-900">{ch.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {ch.category} · {ch.supportsImage ? 'Text + Image' : 'Article / Text'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          ch.configured ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {ch.configured ? 'Connected' : 'Not Configured'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-600 max-w-xs leading-relaxed">
                      {ch.freeTierSummary}
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <div className="flex flex-col gap-1">
                        {ch.envVars.map((envVar) => (
                          <button
                            key={envVar}
                            type="button"
                            onClick={() => handleCopyEnv(envVar)}
                            className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-700 hover:text-blue-700 text-left w-fit"
                            title="Copy secret key name"
                          >
                            <span>{envVar}</span>
                            {copiedEnv === envVar ? (
                              <Check className="w-3 h-3 text-emerald-700" />
                            ) : (
                              <Copy className="w-3 h-3 text-slate-400" />
                            )}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <a
                        href={ch.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900"
                      >
                        Get Free Key
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Section 2: Free Visual & Stock Photo APIs */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          02. Free Visual Generation & Stock Photography APIs
        </h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Provider</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Free API Tier</th>
                  <th className="py-3 px-4">Required Secret Key</th>
                  <th className="py-3 px-4 text-right">Developer Portal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {imageProviders.map((prov) => (
                  <tr key={prov.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-semibold text-slate-900">{prov.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{prov.kind}</div>
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          prov.configured ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {prov.configured ? 'Connected' : 'Not Configured'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-600 max-w-xs leading-relaxed">
                      {prov.freeTierSummary}
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      {prov.envVars.map((envVar) => (
                        <button
                          key={envVar}
                          type="button"
                          onClick={() => handleCopyEnv(envVar)}
                          className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-700 hover:text-blue-700"
                        >
                          <span>{envVar}</span>
                          {copiedEnv === envVar ? (
                            <Check className="w-3 h-3 text-emerald-700" />
                          ) : (
                            <Copy className="w-3 h-3 text-slate-400" />
                          )}
                        </button>
                      ))}
                    </td>
                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <a
                        href={prov.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900"
                      >
                        Get Free Key
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Section 3: AI Content Engine APIs (Gemini, Grok, DeepSeek, Groq, OpenRouter & Custom) */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          03. AI Content Engine APIs (Gemini, Grok, DeepSeek, Groq, OpenRouter & Custom)
        </h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">AI Engine</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Capabilities & Tier</th>
                  <th className="py-3 px-4">Required Secret Keys</th>
                  <th className="py-3 px-4 text-right">Console</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {aiProviders.map((ai) => (
                  <tr key={ai.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-semibold text-slate-900">{ai.name}</div>
                      <div className="text-xs font-mono text-slate-500 mt-0.5 truncate max-w-[200px]">
                        {ai.modelLabel}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          ai.configured ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {ai.configured ? 'Connected' : 'Not Configured'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-600 max-w-xs leading-relaxed">
                      {ai.freeTierSummary}
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <div className="flex flex-col gap-1">
                        {ai.envVars.map((envVar) => (
                          <button
                            key={envVar}
                            type="button"
                            onClick={() => handleCopyEnv(envVar)}
                            className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-700 hover:text-blue-700 text-left w-fit"
                          >
                            <span>{envVar}</span>
                            {copiedEnv === envVar ? (
                              <Check className="w-3 h-3 text-emerald-700" />
                            ) : (
                              <Copy className="w-3 h-3 text-slate-400" />
                            )}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <a
                        href={ai.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900"
                      >
                        API Keys
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
