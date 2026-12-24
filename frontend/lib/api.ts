/**
 * Typed REST client for communicating with the LearnPulse AI FastAPI backend.
 * Uses NEXT_PUBLIC_API_BASE_URL and never holds or transmits AI API keys.
 */

import type {
  AlternativeQuestionGenerateRequest,
  AlternativeQuestionResponse,
  BarrierComparisonRequest,
  BarrierComparisonResponse,
  ConfigStatusResponse,
  ErrorResponse,
  HealthResponse,
  InterventionRecommendation,
  InterventionRequest,
  ReassessmentRequest,
  ReassessmentResult,
  WorksheetAnalysisResponse,
  WorksheetAnalyzePayload,
  WorksheetUploadResponse,
} from "@/lib/types";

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

function parseErrorPayload(raw: unknown): ErrorResponse | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const candidate = raw as Partial<ErrorResponse> & { detail?: unknown };
  if (
    typeof candidate.error_code === "string" &&
    typeof candidate.message === "string"
  ) {
    return {
      error_code: candidate.error_code,
      message: candidate.message,
      details: candidate.details ?? null,
    };
  }
  if (typeof candidate.detail === "string") {
    return {
      error_code: "VALIDATION_ERROR",
      message: candidate.detail,
      details: null,
    };
  }
  if (Array.isArray(candidate.detail) && candidate.detail.length > 0) {
    const first = candidate.detail[0] as { msg?: string; loc?: unknown[] };
    const field =
      Array.isArray(first?.loc) && first.loc.length > 0
        ? String(first.loc[first.loc.length - 1])
        : "request";
    return {
      error_code: "VALIDATION_ERROR",
      message: first?.msg
        ? `Invalid ${field}: ${first.msg}`
        : "One or more request fields failed validation.",
      details: null,
    };
  }
  return null;
}

export function formatApiErrorMessage(err: unknown): {
  title: string;
  message: string;
  code?: string;
} {
  if (err instanceof ApiClientError) {
    if (err.errorCode === "GEMINI_NOT_CONFIGURED" || err.status === 503) {
      return {
        title: "Gemini API key not configured on backend",
        message:
          "The LearnPulse AI backend is running, but GEMINI_API_KEY is not set in backend/.env. Configure a valid Gemini API key on the backend server and restart it to run AI features.",
        code: err.errorCode,
      };
    }
    if (err.errorCode === "NETWORK_ERROR") {
      return {
        title: "Unable to reach the LearnPulse AI backend",
        message: `Could not connect to ${getApiBaseUrl()}. Make sure the FastAPI backend server is running and accessible.`,
        code: err.errorCode,
      };
    }
    if (err.status >= 500) {
      return {
        title: "Backend service issue",
        message:
          err.message ||
          "The backend encountered an error while processing this request. Please try again.",
        code: err.errorCode,
      };
    }
    return {
      title: "Request could not be completed",
      message: err.message,
      code: err.errorCode,
    };
  }

  return {
    title: "Unexpected error",
    message:
      "Something went wrong while communicating with the server. Please check your connection and try again.",
  };
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const url = `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const isFormData =
    typeof FormData !== "undefined" && init?.body instanceof FormData;

  const headers = new Headers(init?.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (isFormData && headers.has("Content-Type")) {
    headers.delete("Content-Type");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers,
    });
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      `Unable to reach the backend API at ${getApiBaseUrl()}.`
    );
  }

  if (!response.ok) {
    let parsed: ErrorResponse | null = null;
    try {
      const json: unknown = await response.json();
      parsed = parseErrorPayload(json);
    } catch {
      parsed = null;
    }

    throw new ApiClientError(
      response.status,
      parsed?.error_code ?? "HTTP_ERROR",
      parsed?.message ?? `Request failed with status ${response.status}.`,
      parsed?.details ?? null
    );
  }

  return (await response.json()) as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/api/health", { method: "GET" });
}

export async function fetchConfigStatus(): Promise<ConfigStatusResponse> {
  return apiRequest<ConfigStatusResponse>("/api/config/status", {
    method: "GET",
  });
}

export function uploadWorksheet(
  file: File,
  onProgress?: (percent: number) => void
): Promise<WorksheetUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  if (typeof XMLHttpRequest !== "undefined" && onProgress) {
    return new Promise<WorksheetUploadResponse>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const url = `${getApiBaseUrl()}/api/worksheet/upload`;
      xhr.open("POST", url, true);
      xhr.setRequestHeader("Accept", "application/json");

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress(
            Math.min(100, Math.round((event.loaded / event.total) * 100))
          );
        }
      };

      xhr.onload = () => {
        let json: unknown = null;
        try {
          json = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
          json = null;
        }

        if (xhr.status >= 200 && xhr.status < 300 && json) {
          onProgress(100);
          resolve(json as WorksheetUploadResponse);
          return;
        }

        const parsed = parseErrorPayload(json);
        reject(
          new ApiClientError(
            xhr.status,
            parsed?.error_code ?? "HTTP_ERROR",
            parsed?.message ??
              `Worksheet upload failed with status ${xhr.status}.`,
            parsed?.details ?? null
          )
        );
      };

      xhr.onerror = () => {
        reject(
          new ApiClientError(
            0,
            "NETWORK_ERROR",
            `Unable to reach the backend API at ${getApiBaseUrl()}.`
          )
        );
      };

      xhr.send(formData);
    });
  }

  return apiRequest<WorksheetUploadResponse>("/api/worksheet/upload", {
    method: "POST",
    body: formData,
  });
}

export async function analyzeWorksheet(
  payload: WorksheetAnalyzePayload
): Promise<WorksheetAnalysisResponse> {
  const formData = new FormData();
  formData.append("file", payload.file);
  formData.append("learning_objective", payload.learningObjective.trim());
  formData.append("rubric", JSON.stringify(payload.rubric));
  formData.append("student_answer", payload.studentAnswer.trim());

  if (payload.questionTextOverride && payload.questionTextOverride.trim()) {
    formData.append("question_text_override", payload.questionTextOverride.trim());
  } else if (
    payload.selectedQuestionNumber &&
    payload.selectedQuestionNumber.trim()
  ) {
    formData.append(
      "selected_question_number",
      payload.selectedQuestionNumber.trim()
    );
  }

  return apiRequest<WorksheetAnalysisResponse>("/api/worksheet/analyze", {
    method: "POST",
    body: formData,
  });
}

export async function generateAlternativeQuestion(
  payload: AlternativeQuestionGenerateRequest
): Promise<AlternativeQuestionResponse> {
  return apiRequest<AlternativeQuestionResponse>(
    "/api/barrier/generate-alternative",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
}

export async function compareBarrierResponses(
  payload: BarrierComparisonRequest
): Promise<BarrierComparisonResponse> {
  return apiRequest<BarrierComparisonResponse>("/api/barrier/compare", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function recommendIntervention(
  payload: InterventionRequest
): Promise<InterventionRecommendation> {
  return apiRequest<InterventionRecommendation>("/api/intervention/recommend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function reassessLearningProgress(
  payload: ReassessmentRequest
): Promise<ReassessmentResult> {
  return apiRequest<ReassessmentResult>("/api/intervention/reassess", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
