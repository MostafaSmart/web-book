/** User-Agent substrings used by social / link-preview crawlers. */
const CRAWLER_PATTERNS = [
  'whatsapp',
  'facebookexternalhit',
  'facebot',
  'twitterbot',
  'linkedinbot',
  'slackbot',
  'discordbot',
  'telegrambot',
  'skypeuripreview',
  'embedly',
  'pinterest',
  'redditbot',
  'meta-externalagent',
  'meta-externalfetcher',
] as const;

export function isSocialCrawler(userAgent: string | null): boolean {
  if (!userAgent) {
    return false;
  }

  const normalized = userAgent.toLowerCase();
  return CRAWLER_PATTERNS.some((pattern) => normalized.includes(pattern));
}
