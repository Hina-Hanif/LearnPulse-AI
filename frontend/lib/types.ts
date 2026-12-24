/**
 * Shared TypeScript domain contracts matching backend/schemas/*.py.
 */

export type ClassificationOutcome =
  | "Concept Gap"
  | "Possible Format Barrier"
  | "Both"
  | "Unclear — Teacher Review Required";

export type BarrierClassificationCode =
  | "concept_gap"
  | "possible_format_barrier"
  | "both"
  | "unclear_teacher_review_required";

export type ImprovementStatus =
  | "improved"
  | "partially_improved"
  | "no_clear_improvement"
  | "insufficient_evidence";

export type AlternativeFormatType =
  | "shorter_separated_instructions"
  | "step_by_step"
  | "structured_bullets"
  | "visual_friendly_description"
  | "audio_friendly_wording";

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

export interface AlternativeQuestionGenerateRequest {
  original_question: string;
  learning_objective: string;
  rubric?: RubricCriterion[];
  preferred_format: AlternativeFormatType;
  target_language?: string;
}

export interface AlternativeQuestionResponse {
  original_question: string;
  alternative_question: string;
  format_type: AlternativeFormatType;
  format_description: string;
  learning_objective: string;
  equivalence_explanation: string;
  equivalence_confident: boolean;
  teacher_review_warning: string | null;
  disclaimer: string;
}

export interface RubricComparisonItem {
  criterion_id: string;
  original_status: string;
  alternative_status: string;
  note: string;
}

export interface BarrierComparisonRequest {
  original_question: string;
  alternative_question: string;
  learning_objective: string;
  original_student_answer: string;
  alternative_student_answer: string;
  rubric: RubricCriterion[];
  original_assessment_result?: AssessmentResult | null;
  format_type?: AlternativeFormatType | null;
  equivalence_confident?: boolean;
}

export interface BarrierComparisonResponse {
  classification: BarrierClassificationCode;
  short_explanation: string;
  original_answer_evidence: string[];
  alternative_answer_evidence: string[];
  rubric_comparison: RubricComparisonItem[];
  confidence_score: number;
  uncertainty_notes: string[];
  teacher_review_recommendation: string;
  questions_comparable: boolean;
  teacher_review_required: boolean;
  disclaimer: string;
}

export interface PracticeQuestion {
  question_number: number;
  question_text: string;
  difficulty_level: string;
  expected_answer: string;
  key_concepts: string[];
  explanation: string;
}

export interface StudentPracticeAnswer {
  question_number: number;
  answer_text: string;
}

export interface InterventionRequest {
  learning_objective: string;
  assessment_result: AssessmentResult;
  barrier_comparison?: BarrierComparisonResponse | null;
  original_question?: string | null;
  rubric?: RubricCriterion[];
  original_student_answer?: string | null;
  teacher_notes?: string | null;
}

export interface InterventionRecommendation {
  learning_objective: string;
  classification_basis: ClassificationOutcome;
  concepts_needing_improvement: string[];
  concepts_already_understood: string[];
  simple_explanation: string;
  step_by_step_guidance: string[];
  next_learning_activity: string;
  targeted_explanation: string;
  practice_question: string;
  practice_questions: PracticeQuestion[];
  expected_learning_outcome: string;
  reassessment_recommendation: string;
  teacher_guidance: string;
  barrier_analysis_available: boolean;
  barrier_analysis_note: string;
  evidence_basis: string[];
  confidence: ConfidenceLevel;
  disclaimer: string;
}

export interface ReassessmentRequest {
  learning_objective: string;
  original_assessment_result: AssessmentResult;
  intervention_recommendation: InterventionRecommendation;
  practice_questions: PracticeQuestion[];
  student_new_answers: StudentPracticeAnswer[];
  rubric: RubricCriterion[];
  comparable_conditions?: boolean;
}

export interface ReassessmentResult {
  learning_objective: string;
  original_score: number;
  original_max_score: number;
  reassessment_score: number;
  reassessment_max_score: number;
  concepts_demonstrated: string[];
  concepts_still_needing_support: string[];
  comparison_with_original: string;
  improvement_status: ImprovementStatus;
  evidence_from_new_answers: string[];
  recommended_next_step: string;
  comparable_to_original: boolean;
  uncertainty_notes: string[];
  teacher_review_required: boolean;
  disclaimer: string;
}

export interface TeacherDecisionRecord {
  reviewed: boolean;
  decision: string;
  notes: string;
  furtherAssessmentRequired: boolean;
  updatedAt: string;
}

export interface InterventionTeacherReviewRecord {
  reviewed: boolean;
  recommendFurtherPractice: boolean;
  anotherReassessmentNeeded: boolean;
  notes: string;
  updatedAt: string;
}

export interface FinalWorkflowReviewRecord {
  workflowReviewed: boolean;
  furtherPracticeRecommended: boolean;
  anotherReassessmentRecommended: boolean;
  consolidatedNotes: string;
  completedAt: string;
}

export interface SessionAssessmentRecord {
  id: string;
  createdAt: string;
  filename: string;
  response: WorksheetAnalysisResponse;
  barrierComparison?: BarrierComparisonResponse;
  teacherDecision?: TeacherDecisionRecord;
  interventionRecommendation?: InterventionRecommendation;
  reassessmentResult?: ReassessmentResult;
  interventionReview?: InterventionTeacherReviewRecord;
  finalReview?: FinalWorkflowReviewRecord;
}
