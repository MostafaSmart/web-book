import {
  buildAuthorPreviewHtml,
  fetchAuthorPreview,
  parseAuthorIdFromPath,
} from './author-preview';
import {
  buildBookPreviewHtml,
  fetchBookPreview,
  parseBookIdFromPath,
} from './book-preview';
import {
  buildCategoryPreviewHtml,
  fetchCategoryPreview,
  parseCategoryIdFromPath,
} from './category-preview';
import { isSocialCrawler } from './crawlers';

export interface Env {
  ASSETS: {
    fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return env.ASSETS.fetch(request);
    }

    const userAgent = request.headers.get('user-agent');

    if (!isSocialCrawler(userAgent)) {
      return env.ASSETS.fetch(request);
    }

    const url = new URL(request.url);
    const html = await resolvePreviewHtml(url.pathname);

    if (!html) {
      return env.ASSETS.fetch(request);
    }

    return new Response(request.method === 'HEAD' ? null : html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      },
    });
  },
};

async function resolvePreviewHtml(pathname: string): Promise<string | null> {
  try {
    const bookId = parseBookIdFromPath(pathname);

    if (bookId) {
      const book = await fetchBookPreview(bookId);
      return book?.title ? buildBookPreviewHtml(book) : null;
    }

    const authorId = parseAuthorIdFromPath(pathname);

    if (authorId) {
      const author = await fetchAuthorPreview(authorId);
      return author?.name ? buildAuthorPreviewHtml(author) : null;
    }

    const categoryId = parseCategoryIdFromPath(pathname);

    if (categoryId) {
      const category = await fetchCategoryPreview(categoryId);
      return category?.name ? buildCategoryPreviewHtml(category) : null;
    }

    return null;
  } catch {
    return null;
  }
}
