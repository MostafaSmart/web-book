export interface ExternalSearchResult {
  bookUid: string;
  title: string;
}

export interface ExternalSearchResponse {
  success: boolean;
  results: ExternalSearchResult[];
}

export interface ExternalAuthorSearchResult {
  authorUid: string;
  name: string;
}

export interface ExternalAuthorSearchResponse {
  success: boolean;
  results: ExternalAuthorSearchResult[];
}
