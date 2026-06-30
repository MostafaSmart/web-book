import { BookListItem } from '../../shared/models/book-list-item.model';
import { BookSortOption } from '../../shared/models/book-sort-option.type';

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
        return (right.createdAt?.getTime() ?? 0) - (left.createdAt?.getTime() ?? 0);
    }
  });
}
