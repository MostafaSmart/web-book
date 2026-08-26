import { AppLanguage } from './app-language.type';

export interface SeoMetadata {
  title: string;
  description: string;
  canonicalPath: string;
  language: AppLanguage;
  robots?: string;
  ogType?: 'website' | 'book' | 'profile';
  image?: string;
  structuredData?: Record<string, unknown>[];
  includeSiteSchemas?: boolean;
}
