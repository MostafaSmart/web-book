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

export interface BookPreviewData {
  id: number;
  title: string;
  description: string;
  authorName: string;
  coverImage: string;
}

export function parseBookIdFromPath(pathname: string): string | null {
  return parseNumericIdFromPath(pathname, 'books');
}

export async function fetchBookPreview(bookId: string): Promise<BookPreviewData | null> {
  const raw = await fetchStoreEntity(`/api/store/books/${bookId}`);

  if (!raw) {
    return null;
  }

  const id = Number(raw['id']);

  if (!Number.isFinite(id)) {
    return null;
  }

  const authorName =
    typeof raw['author'] === 'string'
      ? raw['author']
      : typeof raw['authorName'] === 'string'
        ? raw['authorName']
        : '';

  return {
    id,
    title: String(raw['title'] ?? '').trim(),
    description: String(raw['description'] ?? '').trim(),
    authorName: authorName.trim(),
    coverImage: String(raw['coverImage'] ?? '').trim(),
  };
}

export function buildBookPreviewHtml(book: BookPreviewData): string {
  const pageUrl = `${SITE_URL}/books/${book.id}`;
  const title = book.authorName
    ? `${book.title} · ${book.authorName} | ${SITE_NAME}`
    : `${book.title} | ${SITE_NAME}`;

  const descriptionParts: string[] = [];

  if (book.description) {
    descriptionParts.push(book.description);
  }

  if (book.authorName) {
    descriptionParts.push(`الكاتب: ${book.authorName}`);
  }

  return buildSocialPreviewHtml({
    pageUrl,
    title,
    description: truncateDescription(descriptionParts.join(' ').trim() || SITE_NAME),
    image: toAbsoluteImageUrl(book.coverImage) || DEFAULT_OG_IMAGE,
    imageAlt: book.title || SITE_NAME,
    ogType: 'book',
    heading: book.title || SITE_NAME,
    subheading: book.authorName || undefined,
  });
}
