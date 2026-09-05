import { BookListItem } from '../../shared/models/book-list-item.model';
import { BookSortOption } from '../../shared/models/book-sort-option.type';

function createdAtTime(value: string | null): number {
  if (!value) {
    return 0;
  }

  const time = Date.parse(value);
  return Number.isFinite(time) ? time : 0;
}

export function sortBooksByOption(books: BookListItem[], sort: BookSortOption): BookListItem[] {
  return [...books].sort((left, right) => {
    switch (sort) {
      case 'topRated':
        return right.rating - left.rating || right.ratingCount - left.ratingCount;
      case 'priceLow':
        return left.price - right.price;
      case 'priceHigh':
        return right.price - left.price;
      case 'newest':
      default:
        return createdAtTime(right.createdAt) - createdAtTime(left.createdAt);
    }
  });
}
