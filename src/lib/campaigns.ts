import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  CampaignData,
  CampaignStatus,
  PublishLogEntry,
  PublishPlatformId,
  SocialCopyMap,
  ToneOption,
  VisualConfig,
} from '../types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const VALID_TONES: ToneOption[] = [
  'authoritative',
  'editorial',
  'conversational',
  'technical',
  'concise',
];

const VALID_TEMPLATES = ['editorial', 'minimal-stat', 'bold-poster', 'quote-card'] as const;
const VALID_RATIOS = ['1:1', '16:9', '4:5', '2:3', '9:16'] as const;

export function generateSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function sanitizeSlug(raw: string, fallback: string): string {
  const slug = (raw || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 110)
    .replace(/^-|-$/g, '');
  return slug || 'seo-campaign';
}

function sanitizeOptionalHttpsUrl(raw: string, maxLen: number): string {
  const trimmed = (raw || '').trim().slice(0, maxLen);
  return trimmed.startsWith('https://') ? trimmed : '';
}

function sanitizeHex(raw: string): string {
  return /^#[0-9a-fA-F]{6}$/.test((raw || '').trim()) ? raw.trim() : '#1D4ED8';
}

function sanitizeSocialCopy(sc: Partial<SocialCopyMap> | undefined): SocialCopyMap {
  return {
    whatsapp: String(sc?.whatsapp || '').slice(0, 2000),
    threads: String(sc?.threads || '').slice(0, 1000),
    tumblr: String(sc?.tumblr || '').slice(0, 3000),
    pinterest: String(sc?.pinterest || '').slice(0, 1000),
    instagram: String(sc?.instagram || '').slice(0, 2500),
    facebook: String(sc?.facebook || '').slice(0, 3000),
    x: String(sc?.x || '').slice(0, 600),
    reddit: String(sc?.reddit || '').slice(0, 3000),
    bluesky: String(sc?.bluesky || '').slice(0, 600),
    mastodon: String(sc?.mastodon || '').slice(0, 1000),
    linkedin: String(sc?.linkedin || '').slice(0, 3000),
    telegram: String(sc?.telegram || '').slice(0, 2000),
    discord: String(sc?.discord || '').slice(0, 2000),
  };
}

function sanitizeVisualConfig(vc: VisualConfig): VisualConfig {
  return {
    template: (VALID_TEMPLATES as readonly string[]).includes(vc.template)
      ? vc.template
      : 'editorial',
    backdropId: String(vc.backdropId || 'slate').slice(0, 64),
    accentHex: sanitizeHex(vc.accentHex),
    kicker: String(vc.kicker || '').slice(0, 60),
    headline: String(vc.headline || '').slice(0, 140),
    subline: String(vc.subline || '').slice(0, 220),
    brandHandle: String(vc.brandHandle || '').slice(0, 60),
    aspectRatio: (VALID_RATIOS as readonly string[]).includes(vc.aspectRatio)
      ? vc.aspectRatio
      : '16:9',
    externalImageUrl: sanitizeOptionalHttpsUrl(vc.externalImageUrl, 500),
    imageCredit: String(vc.imageCredit || '').slice(0, 120),
  };
}

function toDateOrNull(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

export async function listUserCampaigns(uid: string): Promise<CampaignData[]> {
  const path = 'campaigns';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: data.ownerId,
        topic: data.topic,
        audience: data.audience,
        tone: data.tone,
        primaryKeyword: data.primaryKeyword,
        secondaryKeywords: data.secondaryKeywords ?? [],
        seoTitle: data.seoTitle,
        metaDescription: data.metaDescription,
        urlSlug: data.urlSlug,
        articleMarkdown: data.articleMarkdown,
        hashtags: data.hashtags ?? [],
        socialCopy: sanitizeSocialCopy(data.socialCopy),
        visualConfig: data.visualConfig,
        status: data.status,
        createdAt: toDateOrNull(data.createdAt),
        updatedAt: toDateOrNull(data.updatedAt),
      } as CampaignData;
    });
  } catch (error) {
    // Fallback without orderBy if composite index is still initializing
    try {
      const fallbackQ = query(collection(db, path), where('ownerId', '==', uid), limit(40));
      const snap = await getDocs(fallbackQ);
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            topic: data.topic,
            audience: data.audience,
            tone: data.tone,
            primaryKeyword: data.primaryKeyword,
            secondaryKeywords: data.secondaryKeywords ?? [],
            seoTitle: data.seoTitle,
            metaDescription: data.metaDescription,
            urlSlug: data.urlSlug,
            articleMarkdown: data.articleMarkdown,
            hashtags: data.hashtags ?? [],
            socialCopy: sanitizeSocialCopy(data.socialCopy),
            visualConfig: data.visualConfig,
            status: data.status,
            createdAt: toDateOrNull(data.createdAt),
            updatedAt: toDateOrNull(data.updatedAt),
          } as CampaignData;
        })
        .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function saveCampaignToFirestore(
  campaign: Omit<CampaignData, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in with Google to save campaigns.');
  }

  const campaignId = existingId && /^[a-zA-Z0-9_\-]+$/.test(existingId) ? existingId : generateSafeId('camp');
  const docPath = `campaigns/${campaignId}`;

  const cleanTopic = String(campaign.topic || '').trim().slice(0, 200);
  if (cleanTopic.length < 2) {
    throw new Error('Campaign topic must be at least 2 characters.');
  }

  const cleanPrimaryKeyword =
    String(campaign.primaryKeyword || cleanTopic).trim().slice(0, 100) || 'seo';
  const cleanSeoTitle = String(campaign.seoTitle || cleanTopic).trim().slice(0, 160) || cleanTopic;
  const cleanTone: ToneOption = VALID_TONES.includes(campaign.tone) ? campaign.tone : 'editorial';

  const basePayload = {
    topic: cleanTopic,
    audience: String(campaign.audience || '').trim().slice(0, 160),
    tone: cleanTone,
    primaryKeyword: cleanPrimaryKeyword,
    secondaryKeywords: (campaign.secondaryKeywords ?? [])
      .map((k) => String(k).trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 10),
    seoTitle: cleanSeoTitle,
    metaDescription: String(campaign.metaDescription || '').trim().slice(0, 320),
    urlSlug: sanitizeSlug(campaign.urlSlug, cleanTopic),
    articleMarkdown: String(campaign.articleMarkdown || '').slice(0, 12000),
    hashtags: (campaign.hashtags ?? [])
      .map((h) => String(h).trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 15),
    socialCopy: sanitizeSocialCopy(campaign.socialCopy),
    visualConfig: sanitizeVisualConfig(campaign.visualConfig),
  };

  if (existingId) {
    const allowedStatus: CampaignStatus =
      campaign.status === 'ready' ||
      campaign.status === 'published' ||
      campaign.status === 'archived'
        ? campaign.status
        : 'draft';
    try {
      await updateDoc(doc(db, 'campaigns', campaignId), {
        ...basePayload,
        status: allowedStatus,
        updatedAt: serverTimestamp(),
      });
      return campaignId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    const createStatus: 'draft' | 'ready' = campaign.status === 'ready' ? 'ready' : 'draft';
    try {
      await setDoc(doc(db, 'campaigns', campaignId), {
        ownerId: uid,
        ...basePayload,
        status: createStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return campaignId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }
}

export async function updateCampaignStatus(
  campaignId: string,
  status: CampaignStatus
): Promise<void> {
  const docPath = `campaigns/${campaignId}`;
  try {
    await updateDoc(doc(db, 'campaigns', campaignId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteCampaignById(campaignId: string): Promise<void> {
  const docPath = `campaigns/${campaignId}`;
  try {
    await deleteDoc(doc(db, 'campaigns', campaignId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function recordPublishLog(entry: {
  campaignId: string;
  campaignTopic: string;
  platform: PublishPlatformId;
  status: 'published' | 'failed';
  publishedUrl: string;
  message: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in with Google to record publish logs.');
  }
  const logId = generateSafeId('pub');
  const docPath = `publishLogs/${logId}`;
  try {
    await setDoc(doc(db, 'publishLogs', logId), {
      ownerId: uid,
      campaignId: entry.campaignId,
      campaignTopic: String(entry.campaignTopic || 'Untitled Campaign').trim().slice(0, 200),
      platform: entry.platform,
      status: entry.status,
      publishedUrl: sanitizeOptionalHttpsUrl(entry.publishedUrl, 500),
      message: String(entry.message || '').trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
    return logId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function listUserPublishLogs(uid: string): Promise<PublishLogEntry[]> {
  const path = 'publishLogs';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: data.ownerId,
        campaignId: data.campaignId,
        campaignTopic: data.campaignTopic,
        platform: data.platform,
        status: data.status,
        publishedUrl: data.publishedUrl ?? '',
        message: data.message ?? '',
        createdAt: toDateOrNull(data.createdAt),
      } as PublishLogEntry;
    });
  } catch {
    try {
      const fallbackQ = query(collection(db, path), where('ownerId', '==', uid), limit(60));
      const snap = await getDocs(fallbackQ);
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            campaignId: data.campaignId,
            campaignTopic: data.campaignTopic,
            platform: data.platform,
            status: data.status,
            publishedUrl: data.publishedUrl ?? '',
            message: data.message ?? '',
            createdAt: toDateOrNull(data.createdAt),
          } as PublishLogEntry;
        })
        .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function deletePublishLogById(logId: string): Promise<void> {
  const docPath = `publishLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'publishLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
