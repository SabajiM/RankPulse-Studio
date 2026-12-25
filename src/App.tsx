import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Check,
  FolderKanban,
  History,
  Layers,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Plug,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import { AutoPublishPanel } from './components/AutoPublishPanel';
import { CampaignsLibrary } from './components/CampaignsLibrary';
import { ChannelsDirectory } from './components/ChannelsDirectory';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublishHistoryView } from './components/PublishHistoryView';
import { SeoAndSocialEditor } from './components/SeoAndSocialEditor';
import {
  deleteCampaignById,
  deletePublishLogById,
  listUserCampaigns,
  listUserPublishLogs,
  recordPublishLog,
  saveCampaignToFirestore,
  updateCampaignStatus,
} from './lib/campaigns';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import type {
  AiProviderId,
  CampaignData,
  CampaignStatus,
  ChannelsStatusResponse,
  GeneratedSeoBundle,
  PublishLogEntry,
  PublishPlatformId,
  PublishResultItem,
  SocialCopyMap,
  ToneOption,
  VisualConfig,
} from './types';

type NavView = 'studio' | 'campaigns' | 'channels' | 'history';

const SAMPLE_BRIEFS = [
  {
    label: 'SaaS Organic Growth',
    topic: 'Programmatic SEO Playbook for B2B SaaS Startups in 2026',
    audience: 'SaaS founders, growth marketers, and content leads',
    keyword: 'programmatic SEO for SaaS',
    tone: 'authoritative' as ToneOption,
  },
  {
    label: 'Open-Source Launch',
    topic: 'How Lightweight Edge Caching Cuts Cloud API Latency by 65%',
    audience: 'Full-stack engineers and DevOps teams',
    keyword: 'edge API caching architecture',
    tone: 'technical' as ToneOption,
  },
  {
    label: 'Creator Newsletter',
    topic: 'Building a Sustainable Independent Publication Without Paid Ads',
    audience: 'Solo creators, writers, and newsletter operators',
    keyword: 'organic newsletter growth strategy',
    tone: 'editorial' as ToneOption,
  },
];

function createInitialDraft(): {
  id?: string;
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
} {
  return {
    id: undefined,
    topic: 'Programmatic SEO Playbook for B2B SaaS Startups in 2026',
    audience: 'SaaS founders, growth marketers, and content leads',
    tone: 'editorial',
    primaryKeyword: 'programmatic SEO for SaaS',
    secondaryKeywords: [
      'technical SEO templates',
      'long-tail search traffic',
      'content distribution workflow',
      'organic customer acquisition',
    ],
    seoTitle: 'Programmatic SEO Playbook for B2B SaaS Startups (2026 Guide)',
    metaDescription:
      'Learn how modern SaaS teams build high-converting programmatic SEO landing pages, avoid thin content penalties, and distribute across social channels.',
    urlSlug: 'programmatic-seo-playbook-b2b-saas',
    articleMarkdown: [
      '## Why Programmatic SEO Outperforms Ad Spend',
      '',
      'Paid acquisition costs continue to climb across every B2B software category. Teams that invest in structured, high-intent landing pages capture compounding search demand month after month without linear media spend.',
      '',
      '## Designing High-Utility Page Templates',
      '',
      'Effective programmatic pages never recycle thin paragraphs. Pair verified datasets, concrete comparison matrices, and original visual assets so every URL answers a distinct search query.',
      '',
      '## Multi-Channel Distribution Amplifies Indexing',
      '',
      'Publishing an article is only half the workflow. Sharing native summaries across Bluesky, Mastodon, LinkedIn, Dev.to, and community channels accelerates discovery and earns early organic backlinks.',
    ].join('\n'),
    hashtags: ['#SEO', '#SaaS', '#ContentMarketing', '#GrowthStrategy', '#IndieHackers', '#DigitalMarketing'],
    socialCopy: {
      whatsapp:
        '*New 2026 Playbook: Programmatic SEO for B2B SaaS*\n\nPaid ads keep getting pricier. Here is how top SaaS teams build compounding organic search traffic:\n- Target high-intent comparison & integration keywords\n- Back every page template with real structured data\n- Distribute visuals across WhatsApp, Threads, Pinterest & LinkedIn\n\nReply if you want the full template checklist.',
      threads:
        'Unpopular SEO opinion: most programmatic landing pages fail because they swap city names instead of adding real data. We just documented our 2026 B2B SaaS SEO architecture—curious what organic channels are actually converting for your team lately?',
      tumblr:
        'Paid acquisition keeps getting more expensive across every software niche, which is why durable, search-first editorial systems are having a quiet comeback.\n\nInstead of cranking out thin keyword pages, the winning 2026 approach pairs structured datasets, genuinely helpful comparisons, and crisp visual summaries distributed across open social platforms.',
      pinterest:
        'Programmatic SEO Playbook for B2B SaaS Startups (2026) — Learn how to design high-intent landing page templates, build compounding search traffic, and distribute visuals across social channels. Save this guide for your next growth sprint.',
      instagram:
        'Compounding organic traffic starts with high-utility content architecture.\n\nSave this 2026 B2B SaaS SEO workflow for your next launch sprint.\n\n#SEO #SaaS #ContentStrategy #GrowthMarketing',
      facebook:
        'Paid acquisition costs keep climbing for B2B SaaS teams—so we put together our 2026 Programmatic SEO Playbook.\n\nInside the guide:\n- How to structure data-backed landing pages that avoid thin-content penalties\n- Picking high-intent long-tail keywords that convert\n- Distributing every new page across Threads, Tumblr, Pinterest, Instagram, Facebook, and open social feeds\n\nWhich organic growth channel has delivered the best ROI for your team this year?',
      x: 'Programmatic SEO only works when every page delivers original data, not swapped city names. Here is our 2026 B2B SaaS framework for compounding organic traffic. #SEO #SaaS',
      reddit:
        'After auditing dozens of B2B SaaS programmatic SEO rollouts over the past year, the biggest separator between pages that rank and pages that get deindexed is unique structured data per URL.\n\nKey lessons from our playbook:\n1. Start with high-intent comparison or integration queries rather than broad top-of-funnel glossaries.\n2. Include concrete tables, benchmarks, or calculators on every template page.\n3. Pair launches with native distribution across social and developer communities to accelerate crawling.\n\nHappy to share template breakdowns or answer questions about what worked for us.',
      bluesky:
        'Paid acquisition keeps getting pricier. Here is our 2026 playbook for building programmatic SEO pages that actually convert—plus multi-channel distribution workflows. #SEO #SaaS',
      mastodon:
        'Published our 2026 Programmatic SEO Playbook for B2B SaaS teams. Focus on structured datasets, real comparison utility, and native social distribution instead of thin pages. #SEO #SaaS #Marketing',
      linkedin:
        'Most programmatic SEO projects fail for one simple reason: thin templates with zero original data.\n\nIn our new 2026 SaaS playbook, we break down:\n- How to pick high-intent long-tail modifiers\n- Structuring page templates that earn real backlinks\n- Distributing every launch across open social networks\n\nWhat organic channel is driving your best signups right now?',
      telegram:
        'New SEO Playbook: How B2B SaaS startups scale organic traffic with data-backed programmatic pages and cross-platform distribution.',
      discord:
        'Fresh guide live: **Programmatic SEO Playbook for B2B SaaS Startups** — covers keyword taxonomy, template architecture, and free-API cross-posting.',
    },
    visualConfig: {
      template: 'editorial',
      backdropId: 'slate',
      accentHex: '#1D4ED8',
      kicker: 'SEO Playbook',
      headline: 'Programmatic SEO for B2B SaaS',
      subline: 'Build compounding organic search pages and distribute them across every social channel.',
      brandHandle: '@rankpulse',
      aspectRatio: '16:9',
      externalImageUrl: '',
      imageCredit: '',
    },
    status: 'draft',
  };
}

function StudioWorkspace() {
  const [navView, setNavView] = useState<NavView>('studio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Active campaign state
  const [draft, setDraft] = useState(createInitialDraft);
  const [photoSearchQuery, setPhotoSearchQuery] = useState('modern architecture minimal workspace');
  const [hfImagePrompt, setHfImagePrompt] = useState(
    'Minimalist modern software studio architecture in soft morning light, clean editorial photography, no text'
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiProvider, setAiProvider] = useState<AiProviderId>('gemini');
  const [generatedByLabel, setGeneratedByLabel] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Channels & image provider statuses
  const [channelsStatus, setChannelsStatus] = useState<ChannelsStatusResponse>({
    publishChannels: [],
    imageProviders: [],
    aiProviders: [],
  });
  const [channelsLoading, setChannelsLoading] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<PublishPlatformId[]>([]);

  // Publishing state
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishResults, setPublishResults] = useState<PublishResultItem[]>([]);
  const [publishError, setPublishError] = useState<string | null>(null);
  const canvasExporterRef = useRef<(() => string | null) | null>(null);

  // Firestore library & logs
  const [campaigns, setCampaigns] = useState<CampaignData[]>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [publishLogs, setPublishLogs] = useState<PublishLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const fetchChannelsStatus = useCallback(async () => {
    setChannelsLoading(true);
    try {
      const resp = await fetch('/api/channels/status');
      if (resp.ok) {
        const data = (await resp.json()) as ChannelsStatusResponse;
        setChannelsStatus(data);
        setSelectedPlatforms((prev) => {
          if (prev.length > 0) {
            return prev.filter((id) =>
              data.publishChannels.some((c) => c.id === id && c.configured)
            );
          }
          return data.publishChannels.filter((c) => c.configured).map((c) => c.id);
        });
      }
    } finally {
      setChannelsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchChannelsStatus();
  }, [fetchChannelsStatus]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshUserData = useCallback(async (uid: string) => {
    setCampaignsLoading(true);
    setLogsLoading(true);
    try {
      const [camps, logs] = await Promise.all([
        listUserCampaigns(uid),
        listUserPublishLogs(uid),
      ]);
      setCampaigns(camps);
      setPublishLogs(logs);
    } finally {
      setCampaignsLoading(false);
      setLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (user?.uid) {
      void refreshUserData(user.uid);
    } else {
      setCampaigns([]);
      setPublishLogs([]);
    }
  }, [authReady, user?.uid, refreshUserData]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in was cancelled.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setPublishResults([]);
  };

  const handleGenerateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.status === 'archived') return;
    setGenerateError(null);
    setPublishResults([]);
    setIsGenerating(true);

    try {
      const resp = await fetch('/api/seo/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: draft.topic,
          audience: draft.audience,
          tone: draft.tone,
          primaryKeyword: draft.primaryKeyword,
          brandHandle: draft.visualConfig.brandHandle || '@rankpulse',
          provider: aiProvider,
        }),
      });
      const data = (await resp.json()) as GeneratedSeoBundle & {
        generatedBy?: string;
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to generate SEO campaign.');
      }

      setGeneratedByLabel(data.generatedBy || null);

      setDraft((prev) => ({
        ...prev,
        primaryKeyword: data.primaryKeyword,
        secondaryKeywords: data.secondaryKeywords,
        seoTitle: data.seoTitle,
        metaDescription: data.metaDescription,
        urlSlug: data.urlSlug,
        articleMarkdown: data.articleMarkdown,
        hashtags: data.hashtags,
        socialCopy: data.socialCopy,
        visualConfig: {
          ...data.visualConfig,
          aspectRatio: prev.visualConfig.aspectRatio,
        },
        status: prev.status === 'published' ? 'published' : 'ready',
      }));
      setPhotoSearchQuery(data.photoSearchQuery);
      setHfImagePrompt(data.hfImagePrompt);
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveCampaign = async (): Promise<string | null> => {
    if (!user) {
      await handleSignIn();
      return null;
    }
    if (draft.status === 'archived') return draft.id ?? null;

    setIsSaving(true);
    setSaveFeedback(null);
    try {
      const savedId = await saveCampaignToFirestore(
        {
          topic: draft.topic,
          audience: draft.audience,
          tone: draft.tone,
          primaryKeyword: draft.primaryKeyword,
          secondaryKeywords: draft.secondaryKeywords,
          seoTitle: draft.seoTitle,
          metaDescription: draft.metaDescription,
          urlSlug: draft.urlSlug,
          articleMarkdown: draft.articleMarkdown,
          hashtags: draft.hashtags,
          socialCopy: draft.socialCopy,
          visualConfig: draft.visualConfig,
          status: draft.status,
        },
        draft.id
      );
      setDraft((prev) => ({ ...prev, id: savedId }));
      setSaveFeedback('Saved');
      window.setTimeout(() => setSaveFeedback(null), 2200);
      await refreshUserData(user.uid);
      return savedId;
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublishSelected = async () => {
    setPublishError(null);
    setPublishResults([]);

    if (!user) {
      await handleSignIn();
      return;
    }
    if (selectedPlatforms.length === 0) {
      setPublishError('Select at least one configured channel before publishing.');
      return;
    }

    setIsPublishing(true);
    try {
      // Ensure campaign exists in Firestore so publishLogs referential rule passes
      let campaignId = draft.id;
      if (!campaignId) {
        campaignId = (await handleSaveCampaign()) ?? undefined;
      }
      if (!campaignId) {
        throw new Error('Could not save campaign before publishing.');
      }

      const idToken = await user.getIdToken();
      const renderedImage = canvasExporterRef.current ? canvasExporterRef.current() : null;

      const resp = await fetch('/api/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          platforms: selectedPlatforms,
          seoTitle: draft.seoTitle,
          metaDescription: draft.metaDescription,
          urlSlug: draft.urlSlug,
          articleMarkdown: draft.articleMarkdown,
          hashtags: draft.hashtags,
          socialCopy: draft.socialCopy,
          imageDataUrl: renderedImage || undefined,
          externalImageUrl: draft.visualConfig.externalImageUrl || undefined,
        }),
      });
      const data = (await resp.json()) as { results?: PublishResultItem[]; error?: string };
      if (!resp.ok) {
        throw new Error(data.error || 'Auto-publish request failed.');
      }

      const results = data.results ?? [];
      setPublishResults(results);

      await Promise.all(
        results.map((item) =>
          recordPublishLog({
            campaignId: campaignId!,
            campaignTopic: draft.topic,
            platform: item.platform,
            status: item.status,
            publishedUrl: item.publishedUrl,
            message: item.message,
          })
        )
      );

      if (results.some((r) => r.status === 'published') && draft.status !== 'archived') {
        await updateCampaignStatus(campaignId, 'published');
        setDraft((prev) => ({ ...prev, status: 'published' }));
      }

      await refreshUserData(user.uid);
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Publishing failed.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleExportBundle = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      topic: draft.topic,
      seo: {
        primaryKeyword: draft.primaryKeyword,
        secondaryKeywords: draft.secondaryKeywords,
        title: draft.seoTitle,
        metaDescription: draft.metaDescription,
        slug: draft.urlSlug,
      },
      hashtags: draft.hashtags,
      socialCopy: draft.socialCopy,
      articleMarkdown: draft.articleMarkdown,
      visualConfig: draft.visualConfig,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draft.urlSlug || 'campaign'}-bundle.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenSavedCampaign = (camp: CampaignData) => {
    setDraft({
      id: camp.id,
      topic: camp.topic,
      audience: camp.audience,
      tone: camp.tone,
      primaryKeyword: camp.primaryKeyword,
      secondaryKeywords: camp.secondaryKeywords,
      seoTitle: camp.seoTitle,
      metaDescription: camp.metaDescription,
      urlSlug: camp.urlSlug,
      articleMarkdown: camp.articleMarkdown,
      hashtags: camp.hashtags,
      socialCopy: camp.socialCopy,
      visualConfig: camp.visualConfig,
      status: camp.status,
    });
    setPhotoSearchQuery(camp.primaryKeyword || camp.topic);
    setPublishResults([]);
    setPublishError(null);
    setNavView('studio');
  };

  const handleCreateNew = () => {
    setDraft(createInitialDraft());
    setPublishResults([]);
    setPublishError(null);
    setNavView('studio');
  };

  const handleArchiveCampaign = async (campaignId: string) => {
    await updateCampaignStatus(campaignId, 'archived');
    if (draft.id === campaignId) {
      setDraft((prev) => ({ ...prev, status: 'archived' }));
    }
    if (user?.uid) {
      await refreshUserData(user.uid);
    }
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    await deleteCampaignById(campaignId);
    if (draft.id === campaignId) {
      setDraft(createInitialDraft());
    }
    if (user?.uid) {
      await refreshUserData(user.uid);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    await deletePublishLogById(logId);
    if (user?.uid) {
      await refreshUserData(user.uid);
    }
  };

  const togglePlatform = (id: PublishPlatformId) => {
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const isArchived = draft.status === 'archived';
  const configuredChannelsCount = channelsStatus.publishChannels.filter((c) => c.configured).length;

  const navItems: Array<{ id: NavView; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'studio', label: 'Campaign Studio', icon: <Layers className="w-4 h-4" /> },
    {
      id: 'campaigns',
      label: 'Saved Campaigns',
      icon: <FolderKanban className="w-4 h-4" />,
      count: campaigns.length,
    },
    {
      id: 'channels',
      label: 'Free API Channels',
      icon: <Plug className="w-4 h-4" />,
      count: configuredChannelsCount,
    },
    {
      id: 'history',
      label: 'Publish History',
      icon: <History className="w-4 h-4" />,
      count: publishLogs.length,
    },
  ];

  const breadcrumbMap: Record<NavView, string> = {
    studio: 'Campaign Studio',
    campaigns: 'Saved Campaigns',
    channels: 'Free API Channels',
    history: 'Publish History',
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => setNavView('studio')}
            className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap"
          >
            RankPulse Studio
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {navItems.map((item) => {
            const active = navView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setNavView(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span className={active ? 'text-blue-700' : 'text-slate-400'}>{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Account Footer */}
        <div className="p-4 border-t border-slate-200">
          {user ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 truncate">
                  {user.displayName || 'Workspace User'}
                </div>
                <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign in with Google
            </button>
          )}
          {authError && <p className="text-[11px] text-red-700 mt-2">{authError}</p>}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                RankPulse Studio
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setNavView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg ${
                    navView === item.id
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                </button>
              ))}
            </nav>
            <div className="p-4 border-t border-slate-200">
              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out ({user.displayName?.split(' ')[0] || 'Account'})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign in with Google
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Contextual Breadcrumb + 1-2 Actions) */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-6 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">Workspace</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {breadcrumbMap[navView]}
              </span>
              {navView === 'studio' && draft.id && (
                <>
                  <span className="text-slate-300 hidden md:inline">/</span>
                  <span className="text-xs font-mono text-slate-500 hidden md:inline capitalize">
                    {draft.status}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {navView === 'studio' && (
              <>
                <button
                  type="button"
                  disabled={isSaving || isArchived}
                  onClick={() => void handleSaveCampaign()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {isSaving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : saveFeedback ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  {saveFeedback || (draft.id ? 'Save Changes' : 'Save Campaign')}
                </button>
                <button
                  type="button"
                  onClick={handleCreateNew}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  New Draft
                </button>
              </>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {navView === 'studio' && (
            <div className="space-y-6">
              {isArchived && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700">
                  <span>
                    This campaign is archived and locked for editing. Start a new draft to create fresh SEO copy.
                  </span>
                  <button
                    type="button"
                    onClick={handleCreateNew}
                    className="font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap"
                  >
                    Create New Draft
                  </button>
                </div>
              )}

              {/* Step 1: SEO Campaign Brief Form */}
              <form
                onSubmit={handleGenerateCampaign}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-bold text-slate-900">
                      SEO & Social Campaign Generator
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                      Generate search-optimized articles, 13 platform-native social posts (WhatsApp, Threads, Tumblr, Pinterest, Instagram, Facebook & more), and social graphics using Gemini, Grok, DeepSeek, Groq, OpenRouter, or a custom AI API.
                    </p>
                  </div>

                  {/* Quick-Fill Example Presets */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-400">Presets:</span>
                    {SAMPLE_BRIEFS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={isArchived}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            topic: preset.topic,
                            audience: preset.audience,
                            primaryKeyword: preset.keyword,
                            tone: preset.tone,
                          }))
                        }
                        className="text-slate-600 hover:text-blue-700 underline decoration-slate-300 underline-offset-4 transition-colors whitespace-nowrap"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-6">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Campaign Topic or Working Title
                    </label>
                    <input
                      type="text"
                      required
                      disabled={isArchived}
                      maxLength={200}
                      value={draft.topic}
                      onChange={(e) => setDraft((prev) => ({ ...prev, topic: e.target.value }))}
                      placeholder="e.g., Technical SEO checklist for Next.js e-commerce stores"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Primary SEO Keyword (Optional)
                    </label>
                    <input
                      type="text"
                      disabled={isArchived}
                      maxLength={100}
                      value={draft.primaryKeyword}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, primaryKeyword: e.target.value }))
                      }
                      placeholder="Auto-selected if blank"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Editorial Tone
                    </label>
                    <select
                      disabled={isArchived}
                      value={draft.tone}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, tone: e.target.value as ToneOption }))
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    >
                      <option value="editorial">Editorial</option>
                      <option value="authoritative">Authoritative</option>
                      <option value="technical">Technical</option>
                      <option value="conversational">Conversational</option>
                      <option value="concise">Concise</option>
                    </select>
                  </div>

                  <div className="lg:col-span-6">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Target Audience
                    </label>
                    <input
                      type="text"
                      disabled={isArchived}
                      maxLength={160}
                      value={draft.audience}
                      onChange={(e) => setDraft((prev) => ({ ...prev, audience: e.target.value }))}
                      placeholder="Who are you writing for?"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-slate-700">AI Content Engine</label>
                      <button
                        type="button"
                        onClick={() => setNavView('channels')}
                        className="text-[11px] text-blue-700 hover:text-blue-900 font-medium"
                      >
                        Configure APIs
                      </button>
                    </div>
                    <select
                      disabled={isArchived}
                      value={aiProvider}
                      onChange={(e) => setAiProvider(e.target.value as AiProviderId)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    >
                      {(channelsStatus.aiProviders.length > 0
                        ? channelsStatus.aiProviders
                        : [
                            { id: 'gemini' as AiProviderId, name: 'Gemini (Default)', configured: true },
                            { id: 'grok' as AiProviderId, name: 'Grok (xAI)', configured: false },
                            { id: 'deepseek' as AiProviderId, name: 'DeepSeek', configured: false },
                            { id: 'groq' as AiProviderId, name: 'Groq (Free Tier)', configured: false },
                            { id: 'openrouter' as AiProviderId, name: 'OpenRouter (Free Models)', configured: false },
                            { id: 'custom' as AiProviderId, name: 'Custom OpenAI-Compatible API', configured: false },
                          ]
                      ).map((prov) => (
                        <option key={prov.id} value={prov.id}>
                          {prov.name} {prov.configured ? '(Ready)' : '(Needs Secret)'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-3 flex items-end">
                    <button
                      type="submit"
                      disabled={isGenerating || isArchived}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {isGenerating ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      {isGenerating ? 'Generating...' : 'Generate Campaign'}
                    </button>
                  </div>
                </div>

                {generatedByLabel && !generateError && (
                  <p className="text-xs text-slate-500 font-mono">
                    Last generated with {generatedByLabel}
                  </p>
                )}

                {generateError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                    {generateError}
                  </p>
                )}
              </form>

              {/* Step 2: SEO, Social Posts & Visual Studio Tabs */}
              <SeoAndSocialEditor
                primaryKeyword={draft.primaryKeyword}
                secondaryKeywords={draft.secondaryKeywords}
                seoTitle={draft.seoTitle}
                metaDescription={draft.metaDescription}
                urlSlug={draft.urlSlug}
                articleMarkdown={draft.articleMarkdown}
                hashtags={draft.hashtags}
                socialCopy={draft.socialCopy}
                visualConfig={draft.visualConfig}
                photoSearchQuery={photoSearchQuery}
                hfImagePrompt={hfImagePrompt}
                imageProviders={channelsStatus.imageProviders}
                disabled={isArchived}
                onFieldChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
                onCanvasReady={(exporter) => {
                  canvasExporterRef.current = exporter;
                }}
              />

              {/* Step 3: Multi-Platform Auto-Publish Dispatch */}
              <AutoPublishPanel
                channels={channelsStatus.publishChannels}
                selectedPlatforms={selectedPlatforms}
                onTogglePlatform={togglePlatform}
                onPublish={() => void handlePublishSelected()}
                onExportBundle={handleExportBundle}
                onOpenChannelsGuide={() => setNavView('channels')}
                onSignIn={() => void handleSignIn()}
                isSignedIn={Boolean(user)}
                isPublishing={isPublishing}
                disabled={isArchived}
                lastResults={publishResults}
                publishError={publishError}
              />
            </div>
          )}

          {navView === 'campaigns' && (
            <CampaignsLibrary
              campaigns={campaigns}
              loading={campaignsLoading}
              isSignedIn={Boolean(user)}
              onSignIn={() => void handleSignIn()}
              onOpenCampaign={handleOpenSavedCampaign}
              onCreateNew={handleCreateNew}
              onArchive={(id) => void handleArchiveCampaign(id)}
              onDelete={(id) => void handleDeleteCampaign(id)}
            />
          )}

          {navView === 'channels' && (
            <ChannelsDirectory
              publishChannels={channelsStatus.publishChannels}
              imageProviders={channelsStatus.imageProviders}
              aiProviders={channelsStatus.aiProviders}
              onRefresh={() => void fetchChannelsStatus()}
              isRefreshing={channelsLoading}
            />
          )}

          {navView === 'history' && (
            <PublishHistoryView
              logs={publishLogs}
              loading={logsLoading}
              isSignedIn={Boolean(user)}
              onSignIn={() => void handleSignIn()}
              onDeleteLog={(id) => void handleDeleteLog(id)}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioWorkspace />
    </ErrorBoundary>
  );
}
