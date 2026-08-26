import { DocumentData } from 'firebase/firestore';
import { coerceFirestoreDate } from '../../core/utils/firestore-date';
import { BookDetails } from '../../shared/models/book-details.model';
import { BookListItem } from '../../shared/models/book-list-item.model';

function resolveReferenceId(value: unknown): string {
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id;
    return typeof id === 'string' ? id : '';
  }

  if (typeof value === 'string') {
    const parts = value.split('/');
    return parts[parts.length - 1] ?? '';
  }

  return '';
}

export function mapBookDetails(id: string, data: DocumentData): BookDetails {
  return {
    id,
    authorId: resolveReferenceId(data['authorRef']),
    authorName: '',
    categoryId: String(data['categoryId'] ?? ''),
    categoryName: String(data['categoryName'] ?? ''),
    categorySortKey: String(data['categorySortKey'] ?? ''),
    coverImage: String(data['coverImage'] ?? ''),
    createdAt: coerceFirestoreDate(data['createdAt']),
    currency: String(data['currency'] ?? 'YER'),
    description: String(data['description'] ?? ''),
    featured: Boolean(data['featured']),
    images: Array.isArray(data['images']) ? data['images'].map(String) : [],
    price: Number(data['price'] ?? 0),
    quantity: Number(data['quantity'] ?? 0),
    rating: Number(data['rating'] ?? 0),
    ratingCount: Number(data['ratingCount'] ?? 0),
    status: String(data['status'] ?? ''),
    tags: Array.isArray(data['tags']) ? data['tags'].map(String) : [],
    title: String(data['title'] ?? ''),
    titleSearch: String(data['titleSearch'] ?? ''),
    updatedAt: coerceFirestoreDate(data['updatedAt'])
  };
}

export function mapBookListItem(id: string, data: DocumentData): BookListItem {
  const book = mapBookDetails(id, data);

  return {
    id: book.id,
    coverImage: book.coverImage,
    title: book.title,
    authorId: book.authorId,
    authorName: book.authorName,
    categoryId: book.categoryId,
    currency: book.currency,
    price: book.price,
    rating: book.rating,
    ratingCount: book.ratingCount,
    createdAt: book.createdAt
  };
}
