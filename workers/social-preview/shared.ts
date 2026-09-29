export const SITE_URL = 'https://novarabook.com';
export const SITE_NAME = 'متجر نوفارا بوك';
export const STORE_API_BASE = 'https://backend.novarabook.com';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-default.svg`;
export const SITE_ICON_URL = `${SITE_URL}/brand/logo_lite.png`;
export const DESCRIPTION_MAX_LENGTH = 160;

export interface StoreApiEntityResponse {
  success?: boolean;
  data?: Record<string, unknown> | null;
}

export interface SocialPreviewMeta {
  pageUrl: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  ogType: string;
  heading: string;
  subheading?: string;
}

export function truncateDescription(
  value: string,
  maxLength = DESCRIPTION_MAX_LENGTH
): string {
  const normalized = value.replace(/\s+/g, ' ').trim();

  if (normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

export function toAbsoluteImageUrl(value: string): string {
  if (!value) {
    return '';
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  if (value.startsWith('//')) {
    return `https:${value}`;
  }

  if (value.startsWith('/')) {
    return `${SITE_URL}${value}`;
  }

  return value;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function escapeAttr(value: string): string {
  return escapeHtml(value);
}

export function parseNumericIdFromPath(
  pathname: string,
  segment: 'books' | 'authors' | 'categories'
): string | null {
  const match = pathname.match(new RegExp(`^/${segment}/(\\d+)/?$`));
  return match?.[1] ?? null;
}

export async function fetchStoreEntity(
  path: string
): Promise<Record<string, unknown> | null> {
  const response = await fetch(`${STORE_API_BASE}${path}`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as StoreApiEntityResponse;

  if (!payload?.success || !payload.data || typeof payload.data !== 'object') {
    return null;
  }

  return payload.data;
}

export function buildSocialPreviewHtml(meta: SocialPreviewMeta): string {
  const title = escapeAttr(meta.title);
  const description = escapeAttr(meta.description);
  const pageUrl = escapeAttr(meta.pageUrl);
  const image = escapeAttr(meta.image);
  const imageAlt = escapeAttr(meta.imageAlt);
  const icon = escapeAttr(SITE_ICON_URL);

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(meta.title)}</title>
  <meta name="description" content="${description}">
  <meta name="robots" content="index,follow">
  <link rel="canonical" href="${pageUrl}">
  <link rel="icon" type="image/png" href="${icon}">
  <link rel="apple-touch-icon" href="${icon}">
  <meta property="og:site_name" content="${escapeAttr(SITE_NAME)}">
  <meta property="og:locale" content="ar_AR">
  <meta property="og:type" content="${escapeAttr(meta.ogType)}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${pageUrl}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:alt" content="${imageAlt}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${image}">
</head>
<body>
  <h1>${escapeHtml(meta.heading)}</h1>
  ${meta.subheading ? `<p>${escapeHtml(meta.subheading)}</p>` : ''}
  <p>${escapeHtml(meta.description)}</p>
  <p><a href="${pageUrl}">${escapeHtml(meta.pageUrl)}</a></p>
</body>
</html>`;
}
