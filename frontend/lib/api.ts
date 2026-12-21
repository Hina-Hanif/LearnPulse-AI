/**
 * Typed REST client for communicating with the LearnPulse AI FastAPI backend.
 */

import type { ErrorResponse, HealthResponse } from "@/lib/types";

const DEFAULT_API_BASE_URL = "http://localhost:8000";

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  return (configured || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly errorCode: string;
  public readonly details?: Record<string, unknown> | null;

  constructor(
    status: number,
    errorCode: string,
    message: string,
    details?: Record<string, unknown> | null
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.errorCode = errorCode;
    this.details = details;
  }
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const url = `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let parsed: ErrorResponse | null = null;
    try {
      parsed = (await response.json()) as ErrorResponse;
    } catch {
      parsed = null;
    }

    throw new ApiClientError(
      response.status,
      parsed?.error_code ?? "HTTP_ERROR",
      parsed?.message ?? `Request failed with status ${response.status}`,
      parsed?.details ?? null
    );
  }

  return (await response.json()) as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/api/health", { method: "GET" });
}
