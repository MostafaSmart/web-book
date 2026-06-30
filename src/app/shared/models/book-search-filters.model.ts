import { BookSortOption } from './book-sort-option.type';

export interface BookSearchFilters {
  categoryId: string;
  sort: BookSortOption;
}
