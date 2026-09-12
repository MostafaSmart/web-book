import { Book, BookTag, ImageItem } from '../../shared/models/book.model';
import { BookListItem } from '../../shared/models/book-list-item.model';


function mapImages(value: unknown): ImageItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!item || typeof item !== 'object') {
        return null;
      }

      const raw = item as Record<string, unknown>;
      const id = Number(raw['id']);

      if (!Number.isFinite(id)) {
        return null;
      }

      return {
        id,
        url: String(raw['url'] ?? ''),
        sortOrder: raw['sortOrder'],
      };
    })
    .filter((item): item is ImageItem => Boolean(item));
}


function mapTags(value: unknown): BookTag[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!item || typeof item !== 'object') {
        return null;
      }

      const raw = item as Record<string, unknown>;
      const id = Number(raw['id']);

      if (!Number.isFinite(id)) {
        return null;
      }

      return {
        id,
        name: String(raw['name'] ?? '')
      };
    })
    .filter((item): item is BookTag => Boolean(item));
}

export function mapBook(value: unknown): Book | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const raw = value as Record<string, unknown>;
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
    title: String(raw['title'] ?? ''),
    description: String(raw['description'] ?? ''),
    categoryId: Number(raw['categoryId'] ?? 0) || 0,
    categoryName: String(raw['categoryName'] ?? ''),
    authorId: Number(raw['authorId'] ?? 0) || 0,
    authorName,
    price: Number(raw['price'] ?? 0) || 0,
    currency: String(raw['currency'] ?? ''),
    quantity: Number(raw['quantity'] ?? 0) || 0,
    status: String(raw['status'] ?? ''),
    rating: Number(raw['rating'] ?? 0) || 0,
    isFavorite: Number(raw['isFavorite'] ?? 0) || 0,
    ratingCount: Number(raw['ratingCount'] ?? 0) || 0,
    coverImage: String(raw['coverImage'] ?? ''),
    images: mapImages(raw['images']),
    tags: mapTags(raw['tags']),
    createdAt: typeof raw['createdAt'] === 'string' ? raw['createdAt'] : null,
    updatedAt: typeof raw['updatedAt'] === 'string' ? raw['updatedAt'] : null
  };
}

export function mapBookListItem(value: unknown): BookListItem | null {
  const book = mapBook(value);

  if (!book) {
    return null;
  }

  return {
    id: book.id,
    coverImage: book.coverImage,
    title: book.title,
    authorId: book.authorId,
    authorName: book.authorName,
    categoryId: book.categoryId,
    categoryName: book.categoryName,
    currency: book.currency,
    price: book.price,
    rating: book.rating,
    ratingCount: book.ratingCount,
    quantity: book.quantity,
    status: book.status,
    tags: book.tags,
    isFavorite: book.isFavorite,
    createdAt: book.createdAt
  };
}

export function mapBookListItems(values: unknown): BookListItem[] {
  if (!Array.isArray(values)) {
    return [];
  }

  return values.map(mapBookListItem).filter((item): item is BookListItem => Boolean(item));
}
