import { DocumentData } from 'firebase/firestore';
import { coerceFirestoreDate } from '../../core/utils/firestore-date';
import { BookDetails } from '../../shared/models/book-details.model';
import { BookListItem } from '../../shared/models/book-list-item.model';

export function mapBookDetails(id: string, data: DocumentData): BookDetails {
  return {
    id,
    author: String(data['author'] ?? ''),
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
    author: book.author,
    currency: book.currency,
    price: book.price,
    rating: book.rating,
    ratingCount: book.ratingCount,
    createdAt: book.createdAt
  };
}
