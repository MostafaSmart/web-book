export const MAX_LIST_PAGES = 3;

export function canLoadMorePages(currentPage: number, apiHasMore: boolean): boolean {
  return apiHasMore && currentPage < MAX_LIST_PAGES;
}
