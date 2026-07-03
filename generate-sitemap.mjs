import { writeFile } from 'node:fs/promises';
import { initializeApp } from 'firebase/app';
import {
  collection,
  getDocs,
  getFirestore,
  orderBy,
  query,
  where
} from 'firebase/firestore/lite';

const SITE_URL = 'https://novarabook.com';
const OUTPUT_PATH = new URL('./public/sitemap.xml', import.meta.url);
const firebaseConfig = {
  apiKey: 'AIzaSyD0vNdjlkE1oATbcPVx21U9IMn0e2ZrMFk',
  authDomain: 'book-store-712dc.firebaseapp.com',
  projectId: 'book-store-712dc',
  storageBucket: 'book-store-712dc.firebasestorage.app',
  messagingSenderId: '463371166131',
  appId: '1:463371166131:web:c849e77cb231f1f330ebc6',
  measurementId: 'G-W73JCETY77'
};

const staticEntries = [
  {
    url: `${SITE_URL}/`,
    lastmod: new Date().toISOString().split('T')[0]
  },
  {
    url: `${SITE_URL}/books/recent`,
    lastmod: new Date().toISOString().split('T')[0]
  },
  {
    url: `${SITE_URL}/categories`,
    lastmod: new Date().toISOString().split('T')[0]
  }
];

generateSitemap().catch((error) => {
  console.error('Failed to generate sitemap.xml', error);
  process.exitCode = 1;
});

async function generateSitemap() {
  const firestore = getFirestore(initializeApp(firebaseConfig));
  const [categoriesResult, booksResult] = await Promise.allSettled([
    getDocs(
      query(collection(firestore, 'categories'), where('active', '==', true), orderBy('sortOrder', 'asc'))
    ),
    getDocs(query(collection(firestore, 'books'), where('status', '==', 'active')))
  ]);

  const categoryEntries =
    categoriesResult.status === 'fulfilled'
      ? categoriesResult.value.docs.map((doc) => ({
          url: `${SITE_URL}/categories/${doc.id}`,
          lastmod: resolveDate(doc.data().updatedAt ?? doc.data().createdAt)
        }))
      : [];
  const bookEntries =
    booksResult.status === 'fulfilled'
      ? booksResult.value.docs.map((doc) => ({
          url: `${SITE_URL}/books/${doc.id}`,
          lastmod: resolveDate(doc.data().updatedAt ?? doc.data().createdAt)
        }))
      : [];
  const urlEntries = [...staticEntries, ...categoryEntries, ...bookEntries];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.url)}</loc>
    <lastmod>${entry.lastmod}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  await writeFile(OUTPUT_PATH, xml, 'utf8');

  if (categoriesResult.status === 'rejected' || booksResult.status === 'rejected') {
    console.warn('Sitemap generated with static fallback only for the failed collections.');
  } else {
    console.log(`Sitemap generated with ${urlEntries.length} URLs.`);
  }
}

function resolveDate(value) {
  if (!value) {
    return new Date().toISOString().split('T')[0];
  }

  if (typeof value?.toDate === 'function') {
    return value.toDate().toISOString().split('T')[0];
  }

  if (typeof value === 'string') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? new Date().toISOString().split('T')[0] : date.toISOString().split('T')[0];
  }

  if (value instanceof Date) {
    return value.toISOString().split('T')[0];
  }

  return new Date().toISOString().split('T')[0];
}

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
