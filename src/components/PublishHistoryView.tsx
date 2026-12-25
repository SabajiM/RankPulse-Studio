import React, { useMemo, useState } from 'react';
import { ExternalLink, Trash2 } from 'lucide-react';
import type { PublishLogEntry } from '../types';

interface PublishHistoryViewProps {
  logs: PublishLogEntry[];
  loading: boolean;
  isSignedIn: boolean;
  onSignIn: () => void;
  onDeleteLog: (id: string) => void;
}

function formatDateTime(d?: Date | null): string {
  if (!d) return 'Just now';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const PublishHistoryView: React.FC<PublishHistoryViewProps> = ({
  logs,
  loading,
  isSignedIn,
  onSignIn,
  onDeleteLog,
}) => {
  const [filter, setFilter] = useState<'all' | 'published' | 'failed'>('all');

  const filtered = useMemo(
    () => logs.filter((l) => (filter === 'all' ? true : l.status === filter)),
    [logs, filter]
  );

  if (!isSignedIn) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Sign in to inspect publish history</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Every auto-publish dispatch records an immutable audit entry with live post links and platform delivery status.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Publish History</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {logs.filter((l) => l.status === 'published').length} published ·{' '}
            {logs.filter((l) => l.status === 'failed').length} failed
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(['all', 'published', 'failed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3].map((r) => (
              <div key={r} className="px-4 py-3.5 flex items-center justify-between gap-4">
                <div className="h-4 w-1/4 bg-slate-100 rounded" />
                <div className="h-4 w-1/3 bg-slate-100 rounded" />
                <div className="h-4 w-20 bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-900">No publish logs yet</p>
            <p className="text-xs text-slate-500">
              Dispatch a campaign to Bluesky, Mastodon, Dev.to, Hashnode, Telegram, Discord, LinkedIn, or WordPress to populate this log.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Platform</th>
                  <th className="py-3 px-4">Campaign</th>
                  <th className="py-3 px-4">Outcome</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4 text-right">Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-900 capitalize whitespace-nowrap">
                      {entry.platform}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 max-w-xs truncate">
                      {entry.campaignTopic}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          entry.status === 'published' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {entry.status === 'published' ? 'Published' : 'Failed'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-sm truncate">
                      {entry.message}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {entry.publishedUrl && entry.publishedUrl.startsWith('https://') ? (
                          <a
                            href={entry.publishedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900"
                          >
                            View
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteLog(entry.id)}
                          title="Delete log entry"
                          className="p-1 text-slate-400 hover:text-red-700 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
