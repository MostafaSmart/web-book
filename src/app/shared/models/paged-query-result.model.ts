export interface PagedQueryResult<T, TCursor = unknown> {
  items: T[];
  nextCursor: TCursor | null;
  hasMore: boolean;
}
