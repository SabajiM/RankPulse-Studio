import net from 'node:net';

const ALLOWED_IMAGE_PROXY_HOSTS = new Set([
  'images.pexels.com',
  'cdn.pixabay.com',
  'pixabay.com',
  'images.unsplash.com',
]);

const ALLOWED_DISCORD_WEBHOOK_HOSTS = new Set([
  'discord.com',
  'discordapp.com',
  'ptb.discord.com',
  'canary.discord.com',
]);

function isPrivateOrLoopbackIp(host: string): boolean {
  const cleanHost = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (
    cleanHost === 'localhost' ||
    cleanHost === '::1' ||
    cleanHost === '0.0.0.0' ||
    cleanHost.endsWith('.local') ||
    cleanHost.endsWith('.internal') ||
    cleanHost.endsWith('.localhost')
  ) {
    return true;
  }

  const ipVersion = net.isIP(cleanHost);
  if (ipVersion === 4) {
    const parts = cleanHost.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }

  if (ipVersion === 6) {
    if (
      cleanHost === '::1' ||
      cleanHost.startsWith('fc') ||
      cleanHost.startsWith('fd') ||
      cleanHost.startsWith('fe80') ||
      cleanHost.startsWith('::ffff:127.') ||
      cleanHost.startsWith('::ffff:10.') ||
      cleanHost.startsWith('::ffff:192.168.') ||
      cleanHost.startsWith('::ffff:169.254.')
    ) {
      return true;
    }
  }

  return false;
}

export function assertSafeHttpsOrigin(rawUrl: string, label: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(`${label} is not a valid URL.`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`${label} must use https://.`);
  }
  if (!parsed.hostname || isPrivateOrLoopbackIp(parsed.hostname)) {
    throw new Error(`${label} cannot point to a private or local address.`);
  }
  return parsed;
}

export function assertAllowedImageProxyUrl(rawUrl: string): URL {
  const parsed = assertSafeHttpsOrigin(rawUrl, 'Image URL');
  if (!ALLOWED_IMAGE_PROXY_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Host "${parsed.hostname}" is not in the allowed stock image host list.`);
  }
  return parsed;
}

export function assertSafeDiscordWebhookUrl(rawUrl: string): URL {
  const parsed = assertSafeHttpsOrigin(rawUrl, 'DISCORD_WEBHOOK_URL');
  if (
    !ALLOWED_DISCORD_WEBHOOK_HOSTS.has(parsed.hostname.toLowerCase()) ||
    !parsed.pathname.startsWith('/api/webhooks/')
  ) {
    throw new Error('DISCORD_WEBHOOK_URL must be an official Discord webhook URL.');
  }
  return parsed;
}
