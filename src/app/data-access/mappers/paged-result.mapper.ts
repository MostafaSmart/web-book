import { ApiMeta } from '../../core/api/api-response.model';
import { PagedResult } from '../../shared/models/paged-result.model';

export function toPagedResult<T>(items: T[], meta: ApiMeta | null): PagedResult<T> {
  const page = meta?.page ?? 1;
  const limit = meta?.limit ?? items.length;
  const total = meta?.total ?? items.length;
  const totalPages = meta?.totalPages ?? 1;

  return {
    items,
    page,
    limit,
    total,
    totalPages,
    hasMore: page < totalPages
  };
}
