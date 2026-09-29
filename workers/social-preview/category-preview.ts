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

export interface CategoryPreviewData {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
}

export function parseCategoryIdFromPath(pathname: string): string | null {
  return parseNumericIdFromPath(pathname, 'categories');
}

export async function fetchCategoryPreview(
  categoryId: string
): Promise<CategoryPreviewData | null> {
  const raw = await fetchStoreEntity(`/api/store/categories/${categoryId}`);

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
    description: String(raw['description'] ?? '').trim(),
    imageUrl: String(raw['imageUrl'] ?? '').trim(),
  };
}

export function buildCategoryPreviewHtml(category: CategoryPreviewData): string {
  const pageUrl = `${SITE_URL}/categories/${category.id}`;

  return buildSocialPreviewHtml({
    pageUrl,
    title: `${category.name} | ${SITE_NAME}`,
    description: truncateDescription(category.description || SITE_NAME),
    image: toAbsoluteImageUrl(category.imageUrl) || DEFAULT_OG_IMAGE,
    imageAlt: category.name || SITE_NAME,
    ogType: 'website',
    heading: category.name || SITE_NAME,
  });
}
