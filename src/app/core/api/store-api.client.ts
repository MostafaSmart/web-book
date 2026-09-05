import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiClientError, ApiMeta, ApiResponse } from './api-response.model';

export interface ApiRequestOptions {
  params?: Record<string, string | number | boolean | null | undefined>;
  auth?: boolean;
}

export interface ApiResult<T> {
  data: T;
  meta: ApiMeta | null;
}

@Injectable({ providedIn: 'root' })
export class StoreApiClient {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.storeApiBaseUrl.replace(/\/$/, '');

  get<T>(path: string, options?: ApiRequestOptions): Promise<ApiResult<T>> {
    return this.request<T>('GET', path, undefined, options);
  }

  post<T>(path: string, body?: unknown, options?: ApiRequestOptions): Promise<ApiResult<T>> {
    return this.request<T>('POST', path, body, options);
  }

  private async request<T>(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
    options?: ApiRequestOptions
  ): Promise<ApiResult<T>> {
    const url = `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    const params = this.toHttpParams(options?.params);

    try {
      const response = await firstValueFrom(
        method === 'GET'
          ? this.http.get<Partial<ApiResponse<T>>>(url, { params })
          : this.http.post<Partial<ApiResponse<T>>>(url, body ?? {}, { params })
      );

      if (!response || response.success !== true) {
        const message = this.resolveErrorMessage(response?.error) || 'Request failed';
        throw new ApiClientError(message, 0, response);
      }

      return {
        data: response.data as T,
        meta: response.meta ?? null
      };
    } catch (error) {
      if (error instanceof ApiClientError) {
        throw error;
      }

      if (error instanceof HttpErrorResponse) {
        const payload = error.error as Partial<ApiResponse<unknown>> | null;
        const message =
          this.resolveErrorMessage(payload?.error) || error.message || 'Request failed';
        throw new ApiClientError(message, error.status, error.error);
      }

      throw new ApiClientError('Request failed');
    }
  }

  private toHttpParams(
    params?: Record<string, string | number | boolean | null | undefined>
  ): HttpParams | undefined {
    if (!params) {
      return undefined;
    }

    let httpParams = new HttpParams();

    for (const [key, value] of Object.entries(params)) {
      if (value === null || value === undefined || value === '') {
        continue;
      }

      httpParams = httpParams.set(key, String(value));
    }

    return httpParams;
  }

  private resolveErrorMessage(error: ApiResponse<unknown>['error'] | undefined): string {
    if (!error) {
      return '';
    }

    if (typeof error === 'string') {
      return error;
    }

    if (typeof error.message === 'string' && error.message.trim()) {
      return error.message.trim();
    }

    return '';
  }
}
