/**
 * Shared TypeScript domain contracts matching backend/schemas/*.py.
 */

export type ClassificationOutcome =
  | "Concept Gap"
  | "Possible Format Barrier"
  | "Both"
  | "Unclear — Teacher Review Required";

export type BarrierFormat =
  | "simplified_wording"
  | "urdu_language"
  | "hindi_language"
  | "visual_or_spoken_style";

export type ConfidenceLevel = "high" | "medium" | "low";

export type TeacherReviewStatus = "pending" | "accepted" | "overridden";

export type ExtractionStatus =
  | "success"
  | "needs_teacher_review"
  | "no_extractable_text_ocr_unsupported";

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  gemini_configured: boolean;
  storage_mode: string;
}

export interface ConfigStatusResponse {
  service: string;
  environment: string;
  gemini_configured: boolean;
  gemini_model: string;
  ready_for_ai_requests: boolean;
  storage_mode: string;
  orchestrator_enabled: boolean;
  agents_registered: string[];
  message: string;
}

export interface ErrorResponse {
  error_code: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface RubricCriterion {
  criterion_id: string;
  description: string;
  max_points: number;
  expected_concepts: string[];
}

export interface EvidenceItem {
  quote: string;
  criterion_id: string | null;
  supports_concept: boolean;
  note: string;
}

export interface AssessmentResult {
  student_id: string;
  question: string;
  learning_objective: string;
  score: number;
  max_score: number;
  concepts_demonstrated: string[];
  concepts_missing: string[];
  evidence: EvidenceItem[];
  summary: string;
  confidence: ConfidenceLevel;
  teacher_review_required: boolean;
}

export interface WorksheetPage {
  page_number: number;
  text: string;
  has_images: boolean;
}

export interface WorksheetQuestion {
  question_number: string;
  label: string;
  text: string;
  page_number: number | null;
}

export interface ExtractedWorksheet {
  filename: string;
  page_count: number;
  extracted_text: string;
  pages: WorksheetPage[];
  questions: WorksheetQuestion[];
  extraction_status: ExtractionStatus;
  segmentation_uncertain: boolean;
  teacher_review_required: boolean;
  warnings: string[];
}

export interface WorksheetUploadResponse extends ExtractedWorksheet {
  message: string;
}

export interface WorksheetAnalyzePayload {
  file: File;
  learningObjective: string;
  rubric: RubricCriterion[];
  studentAnswer: string;
  selectedQuestionNumber?: string | null;
  questionTextOverride?: string | null;
}

export interface WorksheetAnalysisResponse {
  worksheet: ExtractedWorksheet;
  selected_question: string;
  question_source: string;
  assessment: AssessmentResult;
  warnings: string[];
}

export interface SessionAssessmentRecord {
  id: string;
  createdAt: string;
  filename: string;
  response: WorksheetAnalysisResponse;
}
