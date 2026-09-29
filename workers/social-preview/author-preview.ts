import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  buildSocialPreviewHtml,
  fetchStoreEntity,
  parseNumericIdFromPath,
  toAbsoluteImageUrl,
  truncateDescription,
} from './shared';

export interface AuthorPreviewData {
  id: number;
  name: string;
  bio: string;
  photoUrl: string;
}

export function parseAuthorIdFromPath(pathname: string): string | null {
  return parseNumericIdFromPath(pathname, 'authors');
}

export async function fetchAuthorPreview(
  authorId: string
): Promise<AuthorPreviewData | null> {
  const raw = await fetchStoreEntity(`/api/store/authors/${authorId}`);

  if (!raw) {
    return null;
  }

  const id = Number(raw['id']);

  if (!Number.isFinite(id)) {
    return null;
  }

  return {
    id,
    name: String(raw['name'] ?? '').trim(),
    bio: String(raw['bio'] ?? '').trim(),
    photoUrl: String(raw['photoUrl'] ?? '').trim(),
  };
}

export function buildAuthorPreviewHtml(author: AuthorPreviewData): string {
  const pageUrl = `${SITE_URL}/authors/${author.id}`;

  return buildSocialPreviewHtml({
    pageUrl,
    title: `${author.name} | ${SITE_NAME}`,
    description: truncateDescription(author.bio || SITE_NAME),
    image: toAbsoluteImageUrl(author.photoUrl) || DEFAULT_OG_IMAGE,
    imageAlt: author.name || SITE_NAME,
    ogType: 'profile',
    heading: author.name || SITE_NAME,
  });
}
