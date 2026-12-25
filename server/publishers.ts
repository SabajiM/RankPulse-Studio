import type {
  ChannelStatusInfo,
  PublishPlatformId,
  PublishResultItem,
  SocialCopyMap,
} from '../src/types.ts';
import { storeTempMedia } from './tempMedia.ts';
import { assertSafeDiscordWebhookUrl, assertSafeHttpsOrigin } from './urlGuard.ts';

export interface PublishPayload {
  platforms: PublishPlatformId[];
  seoTitle: string;
  metaDescription: string;
  urlSlug: string;
  articleMarkdown: string;
  hashtags: string[];
  socialCopy: SocialCopyMap;
  imageDataUrl?: string;
  externalImageUrl?: string;
}

export function getPublishChannelStatuses(): ChannelStatusInfo[] {
  const mastodonHost = (() => {
    try {
      return process.env.MASTODON_INSTANCE_URL
        ? new URL(process.env.MASTODON_INSTANCE_URL).hostname
        : undefined;
    } catch {
      return undefined;
    }
  })();

  const wpHost = (() => {
    try {
      return process.env.WORDPRESS_SITE_URL
        ? new URL(process.env.WORDPRESS_SITE_URL).hostname
        : undefined;
    } catch {
      return undefined;
    }
  })();

  return [
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      category: 'Community',
      configured: Boolean(
        process.env.WHATSAPP_PHONE_NUMBER_ID &&
          process.env.WHATSAPP_ACCESS_TOKEN &&
          process.env.WHATSAPP_RECIPIENT_PHONE
      ),
      supportsImage: true,
      freeTierSummary: 'Free Meta WhatsApp Cloud API tier (1,000 service conversations/mo) with image + caption.',
      docsUrl: 'https://developers.facebook.com/docs/whatsapp/cloud-api',
      envVars: ['WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_RECIPIENT_PHONE'],
      maxChars: 1024,
    },
    {
      id: 'threads',
      name: 'Threads',
      category: 'Social Network',
      configured: Boolean(process.env.THREADS_USER_ID && process.env.THREADS_ACCESS_TOKEN),
      supportsImage: true,
      freeTierSummary: 'Free Meta Threads API supporting conversational posts and image attachments.',
      docsUrl: 'https://developers.facebook.com/docs/threads',
      envVars: ['THREADS_USER_ID', 'THREADS_ACCESS_TOKEN'],
      maxChars: 500,
    },
    {
      id: 'tumblr',
      name: 'Tumblr',
      category: 'Social Network',
      configured: Boolean(process.env.TUMBLR_BLOG_IDENTIFIER && process.env.TUMBLR_ACCESS_TOKEN),
      supportsImage: true,
      freeTierSummary: 'Free Tumblr API v2 (Neue Post Format) with rich editorial text, tags, and visuals.',
      docsUrl: 'https://www.tumblr.com/oauth/apps',
      envVars: ['TUMBLR_BLOG_IDENTIFIER', 'TUMBLR_ACCESS_TOKEN'],
      maxChars: 2000,
      accountHint: process.env.TUMBLR_BLOG_IDENTIFIER || undefined,
    },
    {
      id: 'pinterest',
      name: 'Pinterest',
      category: 'Social Network',
      configured: Boolean(process.env.PINTEREST_ACCESS_TOKEN && process.env.PINTEREST_BOARD_ID),
      supportsImage: true,
      freeTierSummary: 'Free Pinterest API v5 for direct Pin image uploads with SEO titles and descriptions.',
      docsUrl: 'https://developers.pinterest.com/apps/',
      envVars: ['PINTEREST_ACCESS_TOKEN', 'PINTEREST_BOARD_ID'],
      maxChars: 500,
    },
    {
      id: 'instagram',
      name: 'Instagram',
      category: 'Social Network',
      configured: Boolean(
        process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID && process.env.INSTAGRAM_ACCESS_TOKEN
      ),
      supportsImage: true,
      freeTierSummary: 'Free Meta Instagram Graph API for Business & Creator accounts (photo + caption).',
      docsUrl: 'https://developers.facebook.com/docs/instagram-platform/instagram-graph-api',
      envVars: ['INSTAGRAM_BUSINESS_ACCOUNT_ID', 'INSTAGRAM_ACCESS_TOKEN'],
      maxChars: 2200,
    },
    {
      id: 'facebook',
      name: 'Facebook Page',
      category: 'Social Network',
      configured: Boolean(process.env.FACEBOOK_PAGE_ID && process.env.FACEBOOK_PAGE_ACCESS_TOKEN),
      supportsImage: true,
      freeTierSummary: 'Free Meta Pages Graph API supporting native photo posts and feed updates.',
      docsUrl: 'https://developers.facebook.com/apps/',
      envVars: ['FACEBOOK_PAGE_ID', 'FACEBOOK_PAGE_ACCESS_TOKEN'],
      maxChars: 2200,
    },
    {
      id: 'x',
      name: 'X (Twitter)',
      category: 'Social Network',
      configured: Boolean(process.env.X_ACCESS_TOKEN),
      supportsImage: false,
      freeTierSummary: 'Free X API v2 write tier for publishing organic short-form posts.',
      docsUrl: 'https://developer.x.com/',
      envVars: ['X_ACCESS_TOKEN'],
      maxChars: 280,
    },
    {
      id: 'reddit',
      name: 'Reddit',
      category: 'Community',
      configured: Boolean(process.env.REDDIT_ACCESS_TOKEN && process.env.REDDIT_SUBREDDIT),
      supportsImage: false,
      freeTierSummary: 'Free non-commercial Reddit OAuth API for submitting posts to your subreddit.',
      docsUrl: 'https://www.reddit.com/prefs/apps',
      envVars: ['REDDIT_ACCESS_TOKEN', 'REDDIT_SUBREDDIT'],
      maxChars: 2500,
      accountHint: process.env.REDDIT_SUBREDDIT ? `r/${process.env.REDDIT_SUBREDDIT.replace(/^r\//, '')}` : undefined,
    },
    {
      id: 'bluesky',
      name: 'Bluesky',
      category: 'Social Network',
      configured: Boolean(process.env.BLUESKY_HANDLE && process.env.BLUESKY_APP_PASSWORD),
      supportsImage: true,
      freeTierSummary: '100% free official AT Protocol API with image attachments.',
      docsUrl: 'https://bsky.app/settings/app-passwords',
      envVars: ['BLUESKY_HANDLE', 'BLUESKY_APP_PASSWORD'],
      maxChars: 300,
      accountHint: process.env.BLUESKY_HANDLE || undefined,
    },
    {
      id: 'mastodon',
      name: 'Mastodon',
      category: 'Social Network',
      configured: Boolean(process.env.MASTODON_INSTANCE_URL && process.env.MASTODON_ACCESS_TOKEN),
      supportsImage: true,
      freeTierSummary: '100% free open REST API on any Mastodon instance with media uploads.',
      docsUrl: 'https://docs.joinmastodon.org/client/token/',
      envVars: ['MASTODON_INSTANCE_URL', 'MASTODON_ACCESS_TOKEN'],
      maxChars: 500,
      accountHint: mastodonHost,
    },
    {
      id: 'medium',
      name: 'Medium',
      category: 'Developer Blog',
      configured: Boolean(process.env.MEDIUM_INTEGRATION_TOKEN && process.env.MEDIUM_AUTHOR_ID),
      supportsImage: false,
      freeTierSummary: 'Free Medium Integration API for publishing full SEO Markdown articles and tags.',
      docsUrl: 'https://medium.com/me/settings/security',
      envVars: ['MEDIUM_INTEGRATION_TOKEN', 'MEDIUM_AUTHOR_ID'],
      maxChars: null,
    },
    {
      id: 'devto',
      name: 'Dev.to (Forem)',
      category: 'Developer Blog',
      configured: Boolean(process.env.DEVTO_API_KEY),
      supportsImage: false,
      freeTierSummary: 'Free Forem API for publishing full SEO Markdown articles and tags.',
      docsUrl: 'https://dev.to/settings/extensions',
      envVars: ['DEVTO_API_KEY'],
      maxChars: null,
    },
    {
      id: 'hashnode',
      name: 'Hashnode',
      category: 'Developer Blog',
      configured: Boolean(process.env.HASHNODE_TOKEN && process.env.HASHNODE_PUBLICATION_ID),
      supportsImage: false,
      freeTierSummary: 'Free GraphQL API with custom SEO titles, slugs, and meta descriptions.',
      docsUrl: 'https://hashnode.com/settings/developer',
      envVars: ['HASHNODE_TOKEN', 'HASHNODE_PUBLICATION_ID'],
      maxChars: null,
    },
    {
      id: 'telegram',
      name: 'Telegram Channel',
      category: 'Community',
      configured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
      supportsImage: true,
      freeTierSummary: 'Free Bot API via @BotFather supporting rich photo + caption broadcasts.',
      docsUrl: 'https://core.telegram.org/bots#how-do-i-create-a-bot',
      envVars: ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'],
      maxChars: 1024,
      accountHint: process.env.TELEGRAM_CHAT_ID || undefined,
    },
    {
      id: 'discord',
      name: 'Discord Webhook',
      category: 'Community',
      configured: Boolean(process.env.DISCORD_WEBHOOK_URL),
      supportsImage: true,
      freeTierSummary: 'Free channel webhook with SEO rich embeds and image attachments.',
      docsUrl: 'https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks',
      envVars: ['DISCORD_WEBHOOK_URL'],
      maxChars: 2000,
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      category: 'Social Network',
      configured: Boolean(process.env.LINKEDIN_ACCESS_TOKEN && process.env.LINKEDIN_PERSON_URN),
      supportsImage: false,
      freeTierSummary: 'Free LinkedIn Developer tier ("Share on LinkedIn") for organic posts.',
      docsUrl: 'https://www.linkedin.com/developers/',
      envVars: ['LINKEDIN_ACCESS_TOKEN', 'LINKEDIN_PERSON_URN'],
      maxChars: 3000,
    },
    {
      id: 'wordpress',
      name: 'WordPress REST',
      category: 'CMS',
      configured: Boolean(
        process.env.WORDPRESS_SITE_URL &&
          process.env.WORDPRESS_USERNAME &&
          process.env.WORDPRESS_APP_PASSWORD
      ),
      supportsImage: true,
      freeTierSummary: 'Free built-in WordPress Application Passwords for articles + featured media.',
      docsUrl: 'https://make.wordpress.org/core/2020/11/05/application-passwords-integration-guide/',
      envVars: ['WORDPRESS_SITE_URL', 'WORDPRESS_USERNAME', 'WORDPRESS_APP_PASSWORD'],
      maxChars: null,
      accountHint: wpHost,
    },
  ];
}

function decodeImageDataUrl(dataUrl?: string): { buffer: Buffer; mimeType: string; ext: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.byteLength === 0 || buffer.byteLength > 6 * 1024 * 1024) {
    return null;
  }
  const ext = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/webp' ? 'webp' : 'png';
  return { buffer, mimeType, ext };
}

function sanitizeDevtoTags(hashtags: string[]): string[] {
  return hashtags
    .map((h) => h.replace(/[^a-zA-Z0-9]/g, '').toLowerCase())
    .filter((t) => t.length >= 2 && t.length <= 24)
    .slice(0, 4);
}

async function publishBluesky(payload: PublishPayload): Promise<PublishResultItem> {
  const identifier = process.env.BLUESKY_HANDLE;
  const password = process.env.BLUESKY_APP_PASSWORD;
  if (!identifier || !password) {
    return {
      platform: 'bluesky',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure BLUESKY_HANDLE and BLUESKY_APP_PASSWORD in Settings > Secrets.',
    };
  }

  const sessionResp = await fetch('https://bsky.social/xrpc/com.atproto.server.createSession', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password }),
  });
  if (!sessionResp.ok) {
    return {
      platform: 'bluesky',
      status: 'failed',
      publishedUrl: '',
      message: `Bluesky authentication failed (HTTP ${sessionResp.status}). Verify handle and App Password.`,
    };
  }
  const session = (await sessionResp.json()) as { accessJwt: string; did: string; handle: string };

  const text = (payload.socialCopy.bluesky || payload.seoTitle).slice(0, 300);
  const record: Record<string, unknown> = {
    $type: 'app.bsky.feed.post',
    text,
    createdAt: new Date().toISOString(),
  };

  const decoded = decodeImageDataUrl(payload.imageDataUrl);
  if (decoded && decoded.buffer.byteLength <= 975 * 1024) {
    const blobResp = await fetch('https://bsky.social/xrpc/com.atproto.repo.uploadBlob', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.accessJwt}`,
        'Content-Type': decoded.mimeType,
      },
      body: new Uint8Array(decoded.buffer),
    });
    if (blobResp.ok) {
      const blobJson = (await blobResp.json()) as { blob?: unknown };
      if (blobJson.blob) {
        record.embed = {
          $type: 'app.bsky.embed.images',
          images: [{ alt: payload.seoTitle.slice(0, 120), image: blobJson.blob }],
        };
      }
    }
  }

  const createResp = await fetch('https://bsky.social/xrpc/com.atproto.repo.createRecord', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.accessJwt}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      repo: session.did,
      collection: 'app.bsky.feed.post',
      record,
    }),
  });
  if (!createResp.ok) {
    return {
      platform: 'bluesky',
      status: 'failed',
      publishedUrl: '',
      message: `Bluesky post failed (HTTP ${createResp.status}).`,
    };
  }
  const created = (await createResp.json()) as { uri?: string };
  const rkey = created.uri?.split('/').pop();
  const publishedUrl = rkey ? `https://bsky.app/profile/${session.handle}/post/${rkey}` : '';
  return {
    platform: 'bluesky',
    status: 'published',
    publishedUrl,
    message: 'Published to Bluesky with AT Protocol.',
  };
}

async function publishMastodon(payload: PublishPayload): Promise<PublishResultItem> {
  const rawOrigin = process.env.MASTODON_INSTANCE_URL;
  const token = process.env.MASTODON_ACCESS_TOKEN;
  if (!rawOrigin || !token) {
    return {
      platform: 'mastodon',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure MASTODON_INSTANCE_URL and MASTODON_ACCESS_TOKEN in Settings > Secrets.',
    };
  }

  const originUrl = assertSafeHttpsOrigin(rawOrigin, 'MASTODON_INSTANCE_URL');
  const base = originUrl.origin;
  const mediaIds: string[] = [];

  const decoded = decodeImageDataUrl(payload.imageDataUrl);
  if (decoded) {
    const form = new FormData();
    form.append(
      'file',
      new Blob([new Uint8Array(decoded.buffer)], { type: decoded.mimeType }),
      `social-graphic.${decoded.ext}`
    );
    form.append('description', payload.seoTitle.slice(0, 140));

    const mediaResp = await fetch(`${base}/api/v2/media`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    if (mediaResp.ok) {
      const mediaData = (await mediaResp.json()) as { id?: string };
      if (mediaData.id) mediaIds.push(mediaData.id);
    }
  }

  const statusResp = await fetch(`${base}/api/v1/statuses`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      status: (payload.socialCopy.mastodon || payload.seoTitle).slice(0, 500),
      visibility: 'public',
      ...(mediaIds.length > 0 ? { media_ids: mediaIds } : {}),
    }),
  });

  if (!statusResp.ok) {
    return {
      platform: 'mastodon',
      status: 'failed',
      publishedUrl: '',
      message: `Mastodon API returned HTTP ${statusResp.status}.`,
    };
  }
  const statusData = (await statusResp.json()) as { url?: string };
  return {
    platform: 'mastodon',
    status: 'published',
    publishedUrl: typeof statusData.url === 'string' && statusData.url.startsWith('https://') ? statusData.url : '',
    message: `Published to ${originUrl.hostname}.`,
  };
}

async function publishDevto(payload: PublishPayload): Promise<PublishResultItem> {
  const apiKey = process.env.DEVTO_API_KEY;
  if (!apiKey) {
    return {
      platform: 'devto',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure DEVTO_API_KEY in Settings > Secrets.',
    };
  }

  const resp = await fetch('https://dev.to/api/articles', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      article: {
        title: payload.seoTitle.slice(0, 150),
        published: true,
        description: payload.metaDescription.slice(0, 300),
        body_markdown: payload.articleMarkdown,
        tags: sanitizeDevtoTags(payload.hashtags),
      },
    }),
  });

  if (!resp.ok) {
    return {
      platform: 'devto',
      status: 'failed',
      publishedUrl: '',
      message: `Dev.to API returned HTTP ${resp.status}.`,
    };
  }
  const data = (await resp.json()) as { url?: string };
  return {
    platform: 'devto',
    status: 'published',
    publishedUrl: typeof data.url === 'string' && data.url.startsWith('https://') ? data.url : '',
    message: 'Published SEO article to Dev.to.',
  };
}

async function publishHashnode(payload: PublishPayload): Promise<PublishResultItem> {
  const token = process.env.HASHNODE_TOKEN;
  const publicationId = process.env.HASHNODE_PUBLICATION_ID;
  if (!token || !publicationId) {
    return {
      platform: 'hashnode',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure HASHNODE_TOKEN and HASHNODE_PUBLICATION_ID in Settings > Secrets.',
    };
  }

  const mutation = `
    mutation PublishPost($input: PublishPostInput!) {
      publishPost(input: $input) {
        post {
          url
        }
      }
    }
  `;

  const resp = await fetch('https://gql.hashnode.com', {
    method: 'POST',
    headers: {
      Authorization: token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query: mutation,
      variables: {
        input: {
          publicationId,
          title: payload.seoTitle.slice(0, 150),
          slug: payload.urlSlug.slice(0, 100),
          contentMarkdown: payload.articleMarkdown,
          metaTags: {
            title: payload.seoTitle.slice(0, 150),
            description: payload.metaDescription.slice(0, 300),
          },
        },
      },
    }),
  });

  if (!resp.ok) {
    return {
      platform: 'hashnode',
      status: 'failed',
      publishedUrl: '',
      message: `Hashnode API returned HTTP ${resp.status}.`,
    };
  }
  const json = (await resp.json()) as {
    data?: { publishPost?: { post?: { url?: string } } };
    errors?: Array<{ message?: string }>;
  };
  if (json.errors?.length) {
    return {
      platform: 'hashnode',
      status: 'failed',
      publishedUrl: '',
      message: json.errors[0]?.message?.slice(0, 220) || 'Hashnode GraphQL error.',
    };
  }
  const url = json.data?.publishPost?.post?.url || '';
  return {
    platform: 'hashnode',
    status: 'published',
    publishedUrl: url.startsWith('https://') ? url : '',
    message: 'Published SEO post to Hashnode.',
  };
}

async function publishTelegram(payload: PublishPayload): Promise<PublishResultItem> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) {
    return {
      platform: 'telegram',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in Settings > Secrets.',
    };
  }

  const text = (payload.socialCopy.telegram || payload.seoTitle).slice(0, 1024);
  const decoded = decodeImageDataUrl(payload.imageDataUrl);

  let resp: Response;
  if (decoded) {
    const form = new FormData();
    form.append('chat_id', chatId);
    form.append('caption', text);
    form.append(
      'photo',
      new Blob([new Uint8Array(decoded.buffer)], { type: decoded.mimeType }),
      `graphic.${decoded.ext}`
    );
    resp = await fetch(`https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendPhoto`, {
      method: 'POST',
      body: form,
    });
  } else {
    resp = await fetch(`https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
  }

  if (!resp.ok) {
    return {
      platform: 'telegram',
      status: 'failed',
      publishedUrl: '',
      message: `Telegram Bot API returned HTTP ${resp.status}.`,
    };
  }
  const data = (await resp.json()) as { ok?: boolean; result?: { message_id?: number } };
  const publicChannel = chatId.startsWith('@') ? chatId.slice(1) : '';
  const publishedUrl =
    publicChannel && data.result?.message_id
      ? `https://t.me/${publicChannel}/${data.result.message_id}`
      : '';
  return {
    platform: 'telegram',
    status: 'published',
    publishedUrl,
    message: 'Broadcast sent to Telegram channel.',
  };
}

async function publishDiscord(payload: PublishPayload): Promise<PublishResultItem> {
  const webhookRaw = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookRaw) {
    return {
      platform: 'discord',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure DISCORD_WEBHOOK_URL in Settings > Secrets.',
    };
  }

  const webhookUrl = assertSafeDiscordWebhookUrl(webhookRaw);
  const decoded = decodeImageDataUrl(payload.imageDataUrl);
  const content = (payload.socialCopy.discord || payload.seoTitle).slice(0, 1900);

  const embed: Record<string, unknown> = {
    title: payload.seoTitle.slice(0, 240),
    description: payload.metaDescription.slice(0, 400),
    color: 0x1d4ed8,
    footer: { text: payload.hashtags.slice(0, 5).join(' ') },
  };

  let resp: Response;
  if (decoded) {
    const filename = `campaign-visual.${decoded.ext}`;
    embed.image = { url: `attachment://${filename}` };
    const form = new FormData();
    form.append('payload_json', JSON.stringify({ content, embeds: [embed] }));
    form.append(
      'files[0]',
      new Blob([new Uint8Array(decoded.buffer)], { type: decoded.mimeType }),
      filename
    );
    resp = await fetch(webhookUrl, { method: 'POST', body: form });
  } else {
    resp = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, embeds: [embed] }),
    });
  }

  if (!resp.ok) {
    return {
      platform: 'discord',
      status: 'failed',
      publishedUrl: '',
      message: `Discord webhook returned HTTP ${resp.status}.`,
    };
  }
  return {
    platform: 'discord',
    status: 'published',
    publishedUrl: '',
    message: 'Posted embed and visual to Discord channel.',
  };
}

async function publishLinkedIn(payload: PublishPayload): Promise<PublishResultItem> {
  const token = process.env.LINKEDIN_ACCESS_TOKEN;
  const personUrn = process.env.LINKEDIN_PERSON_URN;
  if (!token || !personUrn) {
    return {
      platform: 'linkedin',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure LINKEDIN_ACCESS_TOKEN and LINKEDIN_PERSON_URN in Settings > Secrets.',
    };
  }

  const resp = await fetch('https://api.linkedin.com/v2/ugcPosts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: JSON.stringify({
      author: personUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: {
            text: (payload.socialCopy.linkedin || payload.seoTitle).slice(0, 2900),
          },
          shareMediaCategory: 'NONE',
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
      },
    }),
  });

  if (!resp.ok) {
    return {
      platform: 'linkedin',
      status: 'failed',
      publishedUrl: '',
      message: `LinkedIn API returned HTTP ${resp.status}.`,
    };
  }
  const data = (await resp.json()) as { id?: string };
  const publishedUrl = data.id ? `https://www.linkedin.com/feed/update/${data.id}` : '';
  return {
    platform: 'linkedin',
    status: 'published',
    publishedUrl,
    message: 'Published organic post to LinkedIn.',
  };
}

async function publishWordPress(payload: PublishPayload): Promise<PublishResultItem> {
  const siteUrlRaw = process.env.WORDPRESS_SITE_URL;
  const username = process.env.WORDPRESS_USERNAME;
  const appPassword = process.env.WORDPRESS_APP_PASSWORD;
  if (!siteUrlRaw || !username || !appPassword) {
    return {
      platform: 'wordpress',
      status: 'failed',
      publishedUrl: '',
      message:
        'Configure WORDPRESS_SITE_URL, WORDPRESS_USERNAME, and WORDPRESS_APP_PASSWORD in Settings > Secrets.',
    };
  }

  const originUrl = assertSafeHttpsOrigin(siteUrlRaw, 'WORDPRESS_SITE_URL');
  const base = originUrl.origin;
  const basicAuth = Buffer.from(`${username}:${appPassword}`).toString('base64');

  let featuredMediaId: number | undefined;
  const decoded = decodeImageDataUrl(payload.imageDataUrl);
  if (decoded) {
    const mediaResp = await fetch(`${base}/wp-json/wp/v2/media`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': decoded.mimeType,
        'Content-Disposition': `attachment; filename="${payload.urlSlug || 'campaign'}.${decoded.ext}"`,
      },
      body: new Uint8Array(decoded.buffer),
    });
    if (mediaResp.ok) {
      const mediaData = (await mediaResp.json()) as { id?: number };
      if (typeof mediaData.id === 'number') {
        featuredMediaId = mediaData.id;
      }
    }
  }

  const postResp = await fetch(`${base}/wp-json/wp/v2/posts`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: payload.seoTitle.slice(0, 160),
      slug: payload.urlSlug.slice(0, 100),
      excerpt: payload.metaDescription.slice(0, 300),
      content: payload.articleMarkdown,
      status: 'publish',
      ...(featuredMediaId ? { featured_media: featuredMediaId } : {}),
    }),
  });

  if (!postResp.ok) {
    return {
      platform: 'wordpress',
      status: 'failed',
      publishedUrl: '',
      message: `WordPress REST API returned HTTP ${postResp.status}.`,
    };
  }
  const postData = (await postResp.json()) as { link?: string };
  return {
    platform: 'wordpress',
    status: 'published',
    publishedUrl: typeof postData.link === 'string' && postData.link.startsWith('https://') ? postData.link : '',
    message: `Published article to ${originUrl.hostname}.`,
  };
}

async function publishPinterest(payload: PublishPayload): Promise<PublishResultItem> {
  const token = process.env.PINTEREST_ACCESS_TOKEN;
  const boardId = process.env.PINTEREST_BOARD_ID;
  if (!token || !boardId) {
    return {
      platform: 'pinterest',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure PINTEREST_ACCESS_TOKEN and PINTEREST_BOARD_ID in Settings > Secrets.',
    };
  }

  const decoded = decodeImageDataUrl(payload.imageDataUrl);
  let mediaSource: Record<string, unknown>;
  if (decoded) {
    mediaSource = {
      source_type: 'image_base64',
      content_type: decoded.mimeType === 'image/png' ? 'image/png' : 'image/jpeg',
      data: decoded.buffer.toString('base64'),
    };
  } else if (payload.externalImageUrl && payload.externalImageUrl.startsWith('https://')) {
    mediaSource = {
      source_type: 'image_url',
      url: payload.externalImageUrl,
    };
  } else {
    return {
      platform: 'pinterest',
      status: 'failed',
      publishedUrl: '',
      message: 'Pinterest requires an image graphic. Open Visual Studio to ensure the canvas is rendered.',
    };
  }

  const resp = await fetch('https://api.pinterest.com/v5/pins', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      board_id: boardId,
      title: payload.seoTitle.slice(0, 100),
      description: (payload.socialCopy.pinterest || payload.metaDescription || payload.seoTitle).slice(0, 800),
      alt_text: payload.seoTitle.slice(0, 500),
      media_source: mediaSource,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    return {
      platform: 'pinterest',
      status: 'failed',
      publishedUrl: '',
      message: `Pinterest API v5 returned HTTP ${resp.status}${errText ? `: ${errText.slice(0, 160)}` : ''}`,
    };
  }

  const data = (await resp.json()) as { id?: string };
  const publishedUrl = data.id ? `https://www.pinterest.com/pin/${encodeURIComponent(data.id)}/` : '';
  return {
    platform: 'pinterest',
    status: 'published',
    publishedUrl,
    message: 'Published Pin graphic to Pinterest board.',
  };
}

async function publishFacebook(payload: PublishPayload): Promise<PublishResultItem> {
  const pageId = process.env.FACEBOOK_PAGE_ID;
  const accessToken = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
  if (!pageId || !accessToken) {
    return {
      platform: 'facebook',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure FACEBOOK_PAGE_ID and FACEBOOK_PAGE_ACCESS_TOKEN in Settings > Secrets.',
    };
  }

  const message = (payload.socialCopy.facebook || payload.seoTitle).slice(0, 2900);
  const decoded = decodeImageDataUrl(payload.imageDataUrl);

  let resp: Response;
  if (decoded) {
    const form = new FormData();
    form.append(
      'source',
      new Blob([new Uint8Array(decoded.buffer)], { type: decoded.mimeType }),
      `campaign-post.${decoded.ext}`
    );
    form.append('message', message);
    form.append('access_token', accessToken);
    resp = await fetch(`https://graph.facebook.com/v22.0/${encodeURIComponent(pageId)}/photos`, {
      method: 'POST',
      body: form,
    });
  } else {
    resp = await fetch(`https://graph.facebook.com/v22.0/${encodeURIComponent(pageId)}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, access_token: accessToken }),
    });
  }

  if (!resp.ok) {
    const errData = (await resp.json().catch(() => ({}))) as { error?: { message?: string } };
    return {
      platform: 'facebook',
      status: 'failed',
      publishedUrl: '',
      message:
        errData.error?.message?.slice(0, 220) ||
        `Facebook Graph API returned HTTP ${resp.status}.`,
    };
  }

  const data = (await resp.json()) as { id?: string; post_id?: string };
  const targetId = data.post_id || data.id || '';
  const publishedUrl = targetId ? `https://www.facebook.com/${encodeURIComponent(targetId)}` : '';
  return {
    platform: 'facebook',
    status: 'published',
    publishedUrl,
    message: decoded ? 'Published photo post to Facebook Page.' : 'Published update to Facebook Page.',
  };
}

async function publishInstagram(payload: PublishPayload): Promise<PublishResultItem> {
  const igAccountId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;
  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!igAccountId || !accessToken) {
    return {
      platform: 'instagram',
      status: 'failed',
      publishedUrl: '',
      message:
        'Configure INSTAGRAM_BUSINESS_ACCOUNT_ID and INSTAGRAM_ACCESS_TOKEN in Settings > Secrets.',
    };
  }

  let publicImageUrl = '';
  const appUrlRaw = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  const decoded = decodeImageDataUrl(payload.imageDataUrl);

  if (decoded && appUrlRaw.startsWith('https://')) {
    const token = storeTempMedia(decoded.buffer, decoded.mimeType);
    publicImageUrl = `${appUrlRaw}/api/temp-media/${token}`;
  } else if (payload.externalImageUrl && payload.externalImageUrl.startsWith('https://')) {
    publicImageUrl = payload.externalImageUrl;
  }

  if (!publicImageUrl) {
    return {
      platform: 'instagram',
      status: 'failed',
      publishedUrl: '',
      message:
        'Instagram Graph API requires a public HTTPS image URL (ensure APP_URL is configured or select a stock photo).',
    };
  }

  const caption = (payload.socialCopy.instagram || payload.seoTitle).slice(0, 2200);

  // Step 1: Create media container
  const createResp = await fetch(
    `https://graph.facebook.com/v22.0/${encodeURIComponent(igAccountId)}/media`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_url: publicImageUrl,
        caption,
        access_token: accessToken,
      }),
    }
  );

  if (!createResp.ok) {
    const errData = (await createResp.json().catch(() => ({}))) as { error?: { message?: string } };
    return {
      platform: 'instagram',
      status: 'failed',
      publishedUrl: '',
      message:
        errData.error?.message?.slice(0, 220) ||
        `Instagram container creation failed (HTTP ${createResp.status}).`,
    };
  }

  const container = (await createResp.json()) as { id?: string };
  if (!container.id) {
    return {
      platform: 'instagram',
      status: 'failed',
      publishedUrl: '',
      message: 'Instagram did not return a media container ID.',
    };
  }

  // Step 2: Publish media container
  const publishResp = await fetch(
    `https://graph.facebook.com/v22.0/${encodeURIComponent(igAccountId)}/media_publish`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        creation_id: container.id,
        access_token: accessToken,
      }),
    }
  );

  if (!publishResp.ok) {
    const errData = (await publishResp.json().catch(() => ({}))) as { error?: { message?: string } };
    return {
      platform: 'instagram',
      status: 'failed',
      publishedUrl: '',
      message:
        errData.error?.message?.slice(0, 220) ||
        `Instagram media publish failed (HTTP ${publishResp.status}).`,
    };
  }

  const published = (await publishResp.json()) as { id?: string };
  let permalink = '';
  if (published.id) {
    try {
      const linkResp = await fetch(
        `https://graph.facebook.com/v22.0/${encodeURIComponent(published.id)}?fields=permalink&access_token=${encodeURIComponent(accessToken)}`
      );
      if (linkResp.ok) {
        const linkData = (await linkResp.json()) as { permalink?: string };
        if (typeof linkData.permalink === 'string' && linkData.permalink.startsWith('https://')) {
          permalink = linkData.permalink;
        }
      }
    } catch {
      // Optional permalink lookup
    }
  }

  return {
    platform: 'instagram',
    status: 'published',
    publishedUrl: permalink,
    message: 'Published image post to Instagram Business account.',
  };
}

async function publishThreads(payload: PublishPayload): Promise<PublishResultItem> {
  const userId = process.env.THREADS_USER_ID;
  const accessToken = process.env.THREADS_ACCESS_TOKEN;
  if (!userId || !accessToken) {
    return {
      platform: 'threads',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure THREADS_USER_ID and THREADS_ACCESS_TOKEN in Settings > Secrets.',
    };
  }

  const text = (payload.socialCopy.threads || payload.seoTitle).slice(0, 500);
  let publicImageUrl = '';
  const appUrlRaw = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  const decoded = decodeImageDataUrl(payload.imageDataUrl);
  if (decoded && appUrlRaw.startsWith('https://')) {
    const token = storeTempMedia(decoded.buffer, decoded.mimeType);
    publicImageUrl = `${appUrlRaw}/api/temp-media/${token}`;
  } else if (payload.externalImageUrl && payload.externalImageUrl.startsWith('https://')) {
    publicImageUrl = payload.externalImageUrl;
  }

  const containerParams: Record<string, string> = {
    media_type: publicImageUrl ? 'IMAGE' : 'TEXT',
    text,
    access_token: accessToken,
  };
  if (publicImageUrl) {
    containerParams.image_url = publicImageUrl;
  }

  const createResp = await fetch(
    `https://graph.threads.net/v1.0/${encodeURIComponent(userId)}/threads`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(containerParams),
    }
  );
  if (!createResp.ok) {
    const errData = (await createResp.json().catch(() => ({}))) as { error?: { message?: string } };
    return {
      platform: 'threads',
      status: 'failed',
      publishedUrl: '',
      message:
        errData.error?.message?.slice(0, 220) ||
        `Threads container creation failed (HTTP ${createResp.status}).`,
    };
  }
  const container = (await createResp.json()) as { id?: string };
  if (!container.id) {
    return {
      platform: 'threads',
      status: 'failed',
      publishedUrl: '',
      message: 'Threads API did not return a creation container ID.',
    };
  }

  const publishResp = await fetch(
    `https://graph.threads.net/v1.0/${encodeURIComponent(userId)}/threads_publish`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        creation_id: container.id,
        access_token: accessToken,
      }),
    }
  );
  if (!publishResp.ok) {
    const errData = (await publishResp.json().catch(() => ({}))) as { error?: { message?: string } };
    return {
      platform: 'threads',
      status: 'failed',
      publishedUrl: '',
      message:
        errData.error?.message?.slice(0, 220) ||
        `Threads publish failed (HTTP ${publishResp.status}).`,
    };
  }

  const published = (await publishResp.json()) as { id?: string };
  let permalink = '';
  if (published.id) {
    try {
      const linkResp = await fetch(
        `https://graph.threads.net/v1.0/${encodeURIComponent(published.id)}?fields=permalink&access_token=${encodeURIComponent(accessToken)}`
      );
      if (linkResp.ok) {
        const linkData = (await linkResp.json()) as { permalink?: string };
        if (typeof linkData.permalink === 'string' && linkData.permalink.startsWith('https://')) {
          permalink = linkData.permalink;
        }
      }
    } catch {
      // Optional permalink lookup
    }
  }

  return {
    platform: 'threads',
    status: 'published',
    publishedUrl: permalink,
    message: publicImageUrl ? 'Published image post to Threads.' : 'Published text post to Threads.',
  };
}

async function publishTumblr(payload: PublishPayload): Promise<PublishResultItem> {
  const blogIdentifier = process.env.TUMBLR_BLOG_IDENTIFIER;
  const accessToken = process.env.TUMBLR_ACCESS_TOKEN;
  if (!blogIdentifier || !accessToken) {
    return {
      platform: 'tumblr',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure TUMBLR_BLOG_IDENTIFIER and TUMBLR_ACCESS_TOKEN in Settings > Secrets.',
    };
  }

  const contentBlocks: Array<Record<string, unknown>> = [
    {
      type: 'text',
      subtype: 'heading1',
      text: payload.seoTitle.slice(0, 160),
    },
  ];

  let publicImageUrl = '';
  const appUrlRaw = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  const decoded = decodeImageDataUrl(payload.imageDataUrl);
  if (decoded && appUrlRaw.startsWith('https://')) {
    const token = storeTempMedia(decoded.buffer, decoded.mimeType);
    publicImageUrl = `${appUrlRaw}/api/temp-media/${token}`;
  } else if (payload.externalImageUrl && payload.externalImageUrl.startsWith('https://')) {
    publicImageUrl = payload.externalImageUrl;
  }

  if (publicImageUrl) {
    contentBlocks.push({
      type: 'image',
      media: [{ url: publicImageUrl }],
      alt_text: payload.seoTitle.slice(0, 140),
    });
  }

  const bodyText = (payload.socialCopy.tumblr || payload.metaDescription || payload.seoTitle).slice(
    0,
    2500
  );
  for (const para of bodyText.split(/\n{2,}/).filter((p) => p.trim().length > 0)) {
    contentBlocks.push({ type: 'text', text: para.trim() });
  }

  const tags = payload.hashtags
    .map((h) => h.replace(/^#/, '').trim())
    .filter(Boolean)
    .slice(0, 10)
    .join(',');

  const resp = await fetch(
    `https://api.tumblr.com/v2/blog/${encodeURIComponent(blogIdentifier)}/posts`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content: contentBlocks,
        tags,
        state: 'published',
      }),
    }
  );

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    return {
      platform: 'tumblr',
      status: 'failed',
      publishedUrl: '',
      message: `Tumblr API v2 returned HTTP ${resp.status}${errText ? `: ${errText.slice(0, 150)}` : ''}`,
    };
  }

  const data = (await resp.json()) as { response?: { id?: string | number } };
  const postId = data.response?.id ? String(data.response.id) : '';
  const blogSlug = blogIdentifier.replace(/\.tumblr\.com$/i, '');
  const publishedUrl = postId
    ? `https://www.tumblr.com/${encodeURIComponent(blogSlug)}/${encodeURIComponent(postId)}`
    : '';
  return {
    platform: 'tumblr',
    status: 'published',
    publishedUrl,
    message: `Published NPF post to ${blogIdentifier}.`,
  };
}

async function publishX(payload: PublishPayload): Promise<PublishResultItem> {
  const token = process.env.X_ACCESS_TOKEN;
  if (!token) {
    return {
      platform: 'x',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure X_ACCESS_TOKEN in Settings > Secrets.',
    };
  }

  const text = (payload.socialCopy.x || payload.seoTitle).slice(0, 280);
  const resp = await fetch('https://api.x.com/2/tweets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    return {
      platform: 'x',
      status: 'failed',
      publishedUrl: '',
      message: `X API v2 returned HTTP ${resp.status}${errText ? `: ${errText.slice(0, 150)}` : ''}`,
    };
  }

  const data = (await resp.json()) as { data?: { id?: string } };
  const publishedUrl = data.data?.id ? `https://x.com/i/web/status/${encodeURIComponent(data.data.id)}` : '';
  return {
    platform: 'x',
    status: 'published',
    publishedUrl,
    message: 'Published post to X (Twitter).',
  };
}

async function publishReddit(payload: PublishPayload): Promise<PublishResultItem> {
  const token = process.env.REDDIT_ACCESS_TOKEN;
  const rawSub = process.env.REDDIT_SUBREDDIT;
  if (!token || !rawSub) {
    return {
      platform: 'reddit',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure REDDIT_ACCESS_TOKEN and REDDIT_SUBREDDIT in Settings > Secrets.',
    };
  }

  const subreddit = rawSub.trim().replace(/^\/?r\//i, '').replace(/[^a-zA-Z0-9_]/g, '');
  if (!subreddit) {
    return {
      platform: 'reddit',
      status: 'failed',
      publishedUrl: '',
      message: 'REDDIT_SUBREDDIT must be a valid subreddit name.',
    };
  }

  const resp = await fetch('https://oauth.reddit.com/api/submit', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'User-Agent': 'RankPulseStudio/1.0 (SEO & Social Publisher)',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      api_type: 'json',
      kind: 'self',
      sr: subreddit,
      title: payload.seoTitle.slice(0, 290),
      text: (payload.socialCopy.reddit || payload.articleMarkdown).slice(0, 10000),
    }),
  });

  if (!resp.ok) {
    return {
      platform: 'reddit',
      status: 'failed',
      publishedUrl: '',
      message: `Reddit API returned HTTP ${resp.status}.`,
    };
  }

  const data = (await resp.json()) as {
    json?: { errors?: Array<string[]>; data?: { url?: string } };
  };
  if (data.json?.errors && data.json.errors.length > 0) {
    return {
      platform: 'reddit',
      status: 'failed',
      publishedUrl: '',
      message: data.json.errors[0].join(': ').slice(0, 220),
    };
  }

  const url = data.json?.data?.url || '';
  return {
    platform: 'reddit',
    status: 'published',
    publishedUrl: url.startsWith('https://') ? url : '',
    message: `Submitted discussion post to r/${subreddit}.`,
  };
}

async function publishMedium(payload: PublishPayload): Promise<PublishResultItem> {
  const token = process.env.MEDIUM_INTEGRATION_TOKEN;
  const authorId = process.env.MEDIUM_AUTHOR_ID;
  if (!token || !authorId) {
    return {
      platform: 'medium',
      status: 'failed',
      publishedUrl: '',
      message: 'Configure MEDIUM_INTEGRATION_TOKEN and MEDIUM_AUTHOR_ID in Settings > Secrets.',
    };
  }

  const tags = payload.hashtags
    .map((h) => h.replace(/^#/, '').trim())
    .filter(Boolean)
    .slice(0, 5);

  const resp = await fetch(
    `https://api.medium.com/v1/users/${encodeURIComponent(authorId)}/posts`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        title: payload.seoTitle.slice(0, 160),
        contentFormat: 'markdown',
        content: `# ${payload.seoTitle}\n\n${payload.articleMarkdown}`,
        tags,
        publishStatus: 'public',
      }),
    }
  );

  if (!resp.ok) {
    return {
      platform: 'medium',
      status: 'failed',
      publishedUrl: '',
      message: `Medium API returned HTTP ${resp.status}.`,
    };
  }

  const data = (await resp.json()) as { data?: { url?: string } };
  const url = data.data?.url || '';
  return {
    platform: 'medium',
    status: 'published',
    publishedUrl: url.startsWith('https://') ? url : '',
    message: 'Published SEO Markdown article to Medium.',
  };
}

async function publishWhatsApp(payload: PublishPayload): Promise<PublishResultItem> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const rawRecipient = process.env.WHATSAPP_RECIPIENT_PHONE;
  if (!phoneNumberId || !accessToken || !rawRecipient) {
    return {
      platform: 'whatsapp',
      status: 'failed',
      publishedUrl: '',
      message:
        'Configure WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN, and WHATSAPP_RECIPIENT_PHONE in Settings > Secrets.',
    };
  }

  const recipient = rawRecipient.replace(/[^0-9]/g, '');
  if (recipient.length < 7 || recipient.length > 15) {
    return {
      platform: 'whatsapp',
      status: 'failed',
      publishedUrl: '',
      message: 'WHATSAPP_RECIPIENT_PHONE must be a valid E.164 phone number (digits only with country code).',
    };
  }

  const messageText = (payload.socialCopy.whatsapp || payload.seoTitle).slice(0, 1024);
  let publicImageUrl = '';
  const appUrlRaw = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  const decoded = decodeImageDataUrl(payload.imageDataUrl);
  if (decoded && appUrlRaw.startsWith('https://')) {
    const token = storeTempMedia(decoded.buffer, decoded.mimeType);
    publicImageUrl = `${appUrlRaw}/api/temp-media/${token}`;
  } else if (payload.externalImageUrl && payload.externalImageUrl.startsWith('https://')) {
    publicImageUrl = payload.externalImageUrl;
  }

  const bodyPayload = publicImageUrl
    ? {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipient,
        type: 'image',
        image: {
          link: publicImageUrl,
          caption: messageText,
        },
      }
    : {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipient,
        type: 'text',
        text: {
          preview_url: true,
          body: messageText,
        },
      };

  const resp = await fetch(
    `https://graph.facebook.com/v22.0/${encodeURIComponent(phoneNumberId)}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(bodyPayload),
    }
  );

  if (!resp.ok) {
    const errData = (await resp.json().catch(() => ({}))) as { error?: { message?: string } };
    return {
      platform: 'whatsapp',
      status: 'failed',
      publishedUrl: '',
      message:
        errData.error?.message?.slice(0, 220) ||
        `WhatsApp Cloud API returned HTTP ${resp.status}.`,
    };
  }

  return {
    platform: 'whatsapp',
    status: 'published',
    publishedUrl: '',
    message: publicImageUrl
      ? 'Sent image broadcast via WhatsApp Cloud API.'
      : 'Sent text message via WhatsApp Cloud API.',
  };
}

const HANDLERS: Record<PublishPlatformId, (payload: PublishPayload) => Promise<PublishResultItem>> = {
  whatsapp: publishWhatsApp,
  threads: publishThreads,
  tumblr: publishTumblr,
  pinterest: publishPinterest,
  instagram: publishInstagram,
  facebook: publishFacebook,
  x: publishX,
  reddit: publishReddit,
  bluesky: publishBluesky,
  mastodon: publishMastodon,
  linkedin: publishLinkedIn,
  medium: publishMedium,
  devto: publishDevto,
  hashnode: publishHashnode,
  telegram: publishTelegram,
  discord: publishDiscord,
  wordpress: publishWordPress,
};

export async function dispatchAutoPublish(payload: PublishPayload): Promise<PublishResultItem[]> {
  const uniquePlatforms = Array.from(new Set(payload.platforms)).filter(
    (p): p is PublishPlatformId => p in HANDLERS
  );

  const results = await Promise.all(
    uniquePlatforms.map(async (platform) => {
      try {
        return await HANDLERS[platform](payload);
      } catch (err) {
        return {
          platform,
          status: 'failed' as const,
          publishedUrl: '',
          message: err instanceof Error ? err.message.slice(0, 280) : 'Unexpected publishing error.',
        };
      }
    })
  );

  return results;
}
