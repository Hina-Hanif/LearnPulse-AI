/**
 * Shared TypeScript domain contracts mirroring backend/schemas/common.py.
 */

export type VerdictType =
  | "concept_gap"
  | "possible_format_barrier"
  | "both"
  | "unclear_teacher_review";

export type BarrierFormat =
  | "simplified_wording"
  | "urdu_language"
  | "hindi_language"
  | "visual_or_spoken_style";

export type ConfidenceLevel = "high" | "medium" | "low";

export type TeacherReviewStatus = "pending" | "accepted" | "overridden";

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  gemini_configured: boolean;
  storage_mode: string;
}

export interface ErrorResponse {
  error_code: string;
  message: string;
  details?: Record<string, unknown> | null;
}
