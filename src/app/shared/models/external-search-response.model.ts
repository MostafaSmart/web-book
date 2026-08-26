export interface ExternalSearchResult {
  bookUid: string;
  title: string;
}

export interface ExternalSearchResponse {
  success: boolean;
  results: ExternalSearchResult[];
}
