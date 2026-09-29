import assert from 'node:assert/strict';
import {
  buildAuthorPreviewHtml,
  parseAuthorIdFromPath,
} from './author-preview';
import { buildBookPreviewHtml, parseBookIdFromPath } from './book-preview';
import {
  buildCategoryPreviewHtml,
  parseCategoryIdFromPath,
} from './category-preview';
import { isSocialCrawler } from './crawlers';
import { SITE_ICON_URL } from './shared';

assert.equal(parseBookIdFromPath('/books/902'), '902');
assert.equal(parseBookIdFromPath('/books/902/'), '902');
assert.equal(parseBookIdFromPath('/books/abc'), null);
assert.equal(parseBookIdFromPath('/books/'), null);
assert.equal(parseBookIdFromPath('/authors/1'), null);
assert.equal(parseBookIdFromPath('/books/902/edit'), null);

assert.equal(parseAuthorIdFromPath('/authors/311'), '311');
assert.equal(parseAuthorIdFromPath('/authors/311/'), '311');
assert.equal(parseAuthorIdFromPath('/authors/abc'), null);
assert.equal(parseAuthorIdFromPath('/books/311'), null);

assert.equal(parseCategoryIdFromPath('/categories/9'), '9');
assert.equal(parseCategoryIdFromPath('/categories/9/'), '9');
assert.equal(parseCategoryIdFromPath('/categories/abc'), null);
assert.equal(parseCategoryIdFromPath('/authors/9'), null);

assert.equal(isSocialCrawler('WhatsApp/2.0'), true);
assert.equal(isSocialCrawler('facebookexternalhit/1.1'), true);
assert.equal(isSocialCrawler('Mozilla/5.0 (Windows NT 10.0) Chrome/120'), false);
assert.equal(isSocialCrawler(null), false);

const bookHtml = buildBookPreviewHtml({
  id: 902,
  title: 'كتاب <تجريبي>',
  description: 'وصف طويل جداً '.repeat(40),
  authorName: 'مؤلف & شريك',
  coverImage: 'https://cdn.example.com/cover.jpg',
});

assert.match(bookHtml, /og:title/);
assert.match(bookHtml, /og:type" content="book"/);
assert.match(bookHtml, /og:image" content="https:\/\/cdn\.example\.com\/cover\.jpg"/);
assert.match(bookHtml, /canonical" href="https:\/\/novarabook\.com\/books\/902"/);
assert.match(bookHtml, new RegExp(`rel="icon"[^>]+href="${SITE_ICON_URL.replaceAll('/', '\\/')}"`));
assert.match(bookHtml, new RegExp(`rel="apple-touch-icon"[^>]+href="${SITE_ICON_URL.replaceAll('/', '\\/')}"`));
assert.doesNotMatch(bookHtml, /<تجريبي>/);
assert.match(bookHtml, /&lt;تجريبي&gt;/);
assert.match(bookHtml, /مؤلف &amp; شريك/);

const relativeImageHtml = buildBookPreviewHtml({
  id: 1,
  title: 'عنوان',
  description: 'وصف',
  authorName: '',
  coverImage: '/covers/1.jpg',
});
assert.match(relativeImageHtml, /og:image" content="https:\/\/novarabook\.com\/covers\/1\.jpg"/);

const emptyCoverHtml = buildBookPreviewHtml({
  id: 2,
  title: 'عنوان',
  description: 'وصف',
  authorName: '',
  coverImage: '',
});
assert.match(emptyCoverHtml, /og:image" content="https:\/\/novarabook\.com\/og-default\.svg"/);

const authorHtml = buildAuthorPreviewHtml({
  id: 311,
  name: 'مؤلف <تجريبي>',
  bio: 'نبذة عن المؤلف '.repeat(20),
  photoUrl: 'https://cdn.example.com/author.jpg',
});
assert.match(authorHtml, /og:type" content="profile"/);
assert.match(authorHtml, /canonical" href="https:\/\/novarabook\.com\/authors\/311"/);
assert.match(authorHtml, /og:image" content="https:\/\/cdn\.example\.com\/author\.jpg"/);
assert.match(authorHtml, /&lt;تجريبي&gt;/);

const categoryHtml = buildCategoryPreviewHtml({
  id: 9,
  name: 'قسم & تجريبي',
  description: 'وصف القسم',
  imageUrl: '/categories/9.jpg',
});
assert.match(categoryHtml, /og:type" content="website"/);
assert.match(categoryHtml, /canonical" href="https:\/\/novarabook\.com\/categories\/9"/);
assert.match(categoryHtml, /og:image" content="https:\/\/novarabook\.com\/categories\/9\.jpg"/);
assert.match(categoryHtml, /قسم &amp; تجريبي/);

console.log('social-preview sanity checks passed');
