import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { AppLanguage } from '../models/app-language.type';
import { SeoMetadata } from '../models/seo-metadata.model';

const SITE_URL = 'https://novarabook.com';
const SITE_NAME = {
  ar: 'متجر نوفارا بوك',
  en: 'Novara Book Store'
} as const;
const DEFAULT_DESCRIPTION = {
  ar: 'متجر نوفارا بوك لشراء الكتب الورقية، تصفح أحدث الإضافات والأقسام واكتشف كتبك القادمة بسهولة.',
  en: 'Novara Book Store for printed books, fresh arrivals, organized categories, and an elegant reading-first shopping experience.'
} as const;
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-default.svg`;
const LOGO_URL = `${SITE_URL}/brand/logo_lite.png`;

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly document = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  get siteUrl() {
    return SITE_URL;
  }

  get defaultOgImage() {
    return DEFAULT_OG_IMAGE;
  }

  getStoreName(language: AppLanguage) {
    return SITE_NAME[language];
  }

  getDefaultDescription(language: AppLanguage) {
    return DEFAULT_DESCRIPTION[language];
  }

  buildAbsoluteUrl(path: string) {
    if (!path || path === '/') {
      return SITE_URL;
    }

    return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  }

  truncateDescription(value: string, maxLength = 160) {
    const normalized = value.replace(/\s+/g, ' ').trim();

    if (normalized.length <= maxLength) {
      return normalized;
    }

    return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
  }

  setPageSeo(metadata: SeoMetadata) {
    const canonicalUrl = this.buildAbsoluteUrl(metadata.canonicalPath);
    const description = metadata.description.trim() || this.getDefaultDescription(metadata.language);
    const image = metadata.image ?? DEFAULT_OG_IMAGE;
    const robots = metadata.robots ?? 'index,follow';
    const locale = metadata.language === 'ar' ? 'ar_AR' : 'en_US';

    this.title.setTitle(metadata.title);
    this.updateNameTag('description', description);
    this.updateNameTag('robots', robots);
    this.updatePropertyTag('og:title', metadata.title);
    this.updatePropertyTag('og:description', description);
    this.updatePropertyTag('og:type', metadata.ogType ?? 'website');
    this.updatePropertyTag('og:url', canonicalUrl);
    this.updatePropertyTag('og:image', image);
    this.updatePropertyTag('og:image:alt', metadata.title);
    this.updatePropertyTag('og:site_name', this.getStoreName(metadata.language));
    this.updatePropertyTag('og:locale', locale);
    this.updateNameTag('twitter:card', 'summary_large_image');
    this.updateNameTag('twitter:title', metadata.title);
    this.updateNameTag('twitter:description', description);
    this.updateNameTag('twitter:image', image);
    this.updateCanonical(canonicalUrl);
    this.updateStructuredData(
      metadata.includeSiteSchemas === false
        ? metadata.structuredData ?? []
        : [...this.buildSiteSchemas(metadata.language), ...(metadata.structuredData ?? [])]
    );
  }

  buildBookStructuredData(
    language: AppLanguage,
    book: {
      id: number | string;
      title: string;
      description: string;
      authorName: string;
      categoryName: string;
      coverImage: string;
      price: number;
      currency: string;
      rating: number;
      ratingCount: number;
    }
  ) {
    return {
      '@context': 'https://schema.org',
      '@type': 'Book',
      '@id': this.buildAbsoluteUrl(`/books/${book.id}`),
      url: this.buildAbsoluteUrl(`/books/${book.id}`),
      inLanguage: language,
      name: book.title,
      description: this.truncateDescription(book.description, 220),
      image: [book.coverImage || DEFAULT_OG_IMAGE],
      author: {
        '@type': 'Person',
        name: book.authorName
      },
      genre: book.categoryName,
      offers: {
        '@type': 'Offer',
        price: book.price,
        priceCurrency: book.currency,
        availability: 'https://schema.org/InStock',
        url: this.buildAbsoluteUrl(`/books/${book.id}`)
      },
      aggregateRating:
        book.ratingCount > 0
          ? {
              '@type': 'AggregateRating',
              ratingValue: book.rating,
              reviewCount: book.ratingCount
            }
          : undefined
    };
  }

  buildAuthorStructuredData(
    language: AppLanguage,
    author: {
      id: number | string;
      name: string;
      bio: string;
      photoUrl: string;
    }
  ) {
    return {
      '@context': 'https://schema.org',
      '@type': 'Person',
      '@id': this.buildAbsoluteUrl(`/authors/${author.id}`),
      url: this.buildAbsoluteUrl(`/authors/${author.id}`),
      inLanguage: language,
      name: author.name,
      description: this.truncateDescription(author.bio || author.name, 220),
      image: author.photoUrl || DEFAULT_OG_IMAGE
    };
  }

  private updateNameTag(name: string, content: string) {
    this.meta.updateTag({ name, content }, `name='${name}'`);
  }

  private updatePropertyTag(property: string, content: string) {
    this.meta.updateTag({ property, content }, `property='${property}'`);
  }

  private updateCanonical(url: string) {
    let canonical = this.document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;

    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      this.document.head.appendChild(canonical);
    }

    canonical.setAttribute('href', url);
  }

  private updateStructuredData(structuredData: Record<string, unknown>[]) {
    this.document
      .querySelectorAll("script[data-seo-structured='true']")
      .forEach((element) => element.remove());

    structuredData
      .filter(Boolean)
      .forEach((schema) => {
        const script = this.document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-seo-structured', 'true');
        script.text = JSON.stringify(this.removeUndefinedValues(schema));
        this.document.head.appendChild(script);
      });
  }

  private buildSiteSchemas(language: AppLanguage): Record<string, unknown>[] {
    const storeName = this.getStoreName(language);

    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${SITE_URL}#organization`,
        name: storeName,
        url: SITE_URL,
        logo: LOGO_URL,
        image: DEFAULT_OG_IMAGE
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${SITE_URL}#website`,
        url: SITE_URL,
        name: storeName,
        inLanguage: language,
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/search?q={search_term_string}`
          },
          'query-input': 'required name=search_term_string'
        }
      }
    ];
  }

  private removeUndefinedValues(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.removeUndefinedValues(item));
    }

    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value)
          .filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')
          .map(([key, entry]) => [key, this.removeUndefinedValues(entry)])
      );
    }

    return value;
  }
}
