import React, { useMemo, useState } from 'react';
import { Archive, ArrowUpRight, Plus, Search, Trash2 } from 'lucide-react';
import type { CampaignData, CampaignStatus } from '../types';

interface CampaignsLibraryProps {
  campaigns: CampaignData[];
  loading: boolean;
  isSignedIn: boolean;
  onSignIn: () => void;
  onOpenCampaign: (campaign: CampaignData) => void;
  onCreateNew: () => void;
  onArchive: (campaignId: string) => void;
  onDelete: (campaignId: string) => void;
}

const STATUS_FILTERS: Array<{ id: 'all' | CampaignStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Draft' },
  { id: 'ready', label: 'Ready' },
  { id: 'published', label: 'Published' },
  { id: 'archived', label: 'Archived' },
];

const STATUS_STYLE: Record<CampaignStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'text-amber-700' },
  ready: { label: 'Ready', className: 'text-blue-700' },
  published: { label: 'Published', className: 'text-emerald-700' },
  archived: { label: 'Archived', className: 'text-slate-500' },
};

function formatDate(d?: Date | null): string {
  if (!d) return 'Just now';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const CampaignsLibrary: React.FC<CampaignsLibraryProps> = ({
  campaigns,
  loading,
  isSignedIn,
  onSignIn,
  onOpenCampaign,
  onCreateNew,
  onArchive,
  onDelete,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CampaignStatus>('all');

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.topic.toLowerCase().includes(q) ||
        c.primaryKeyword.toLowerCase().includes(q) ||
        c.seoTitle.toLowerCase().includes(q)
      );
    });
  }, [campaigns, searchTerm, statusFilter]);

  if (!isSignedIn) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Sign in to access saved campaigns</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Your SEO campaigns, social media copy, and visual blueprints sync privately to your cloud workspace once signed in with Google.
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
          <h2 className="text-xl font-bold text-slate-900">Saved Campaigns</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {campaigns.length} {campaigns.length === 1 ? 'campaign' : 'campaigns'} stored in Firestore
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          New Campaign
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === f.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter by topic or keyword..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
          />
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="px-4 py-3.5 flex items-center justify-between gap-4">
                <div className="h-4 w-1/3 bg-slate-100 rounded" />
                <div className="h-4 w-24 bg-slate-100 rounded" />
                <div className="h-4 w-20 bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">
              {campaigns.length === 0
                ? 'No campaigns saved yet'
                : 'No campaigns match your current filter'}
            </p>
            <p className="text-xs text-slate-500">
              {campaigns.length === 0
                ? 'Generate your first SEO article, social post pack, and visual card in Campaign Studio.'
                : 'Try clearing your search term or selecting All statuses.'}
            </p>
            {campaigns.length === 0 && (
              <button
                type="button"
                onClick={onCreateNew}
                className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
              >
                Create First Campaign
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Campaign / SEO Title</th>
                  <th className="py-3 px-4">Primary Keyword</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((camp) => {
                  const st = STATUS_STYLE[camp.status] ?? STATUS_STYLE.draft;
                  return (
                    <tr key={camp.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onOpenCampaign(camp)}
                          className="text-left group"
                        >
                          <div className="font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                            {camp.topic}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 truncate max-w-md">
                            {camp.seoTitle}
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-700">
                        {camp.primaryKeyword}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${st.className}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {formatDate(camp.updatedAt)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenCampaign(camp)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-blue-700 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            Open
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                          {camp.status !== 'archived' && (
                            <button
                              type="button"
                              onClick={() => onArchive(camp.id)}
                              title="Archive campaign (locks edits)"
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDelete(camp.id)}
                            title="Delete campaign"
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
