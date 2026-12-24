"use client";

import { useState } from "react";
import { formatClassificationLabel } from "@/components/BarrierAnalysisResultCard";
import { ErrorMessage } from "@/components/ErrorMessage";
import { InterventionTeacherReviewPanel } from "@/components/InterventionTeacherReviewPanel";
import { LearningGuidanceCard } from "@/components/LearningGuidanceCard";
import { LoadingState } from "@/components/LoadingState";
import { PracticeQuestionsPanel } from "@/components/PracticeQuestionsPanel";
import { ReassessmentResultCard } from "@/components/ReassessmentResultCard";
import { useSessionRecords } from "@/components/SessionContext";
import {
  formatApiErrorMessage,
  reassessLearningProgress,
  recommendIntervention,
} from "@/lib/api";
import type {
  BarrierComparisonResponse,
  InterventionRecommendation,
  InterventionTeacherReviewRecord,
  ReassessmentResult,
  RubricCriterion,
  WorksheetAnalysisResponse,
} from "@/lib/types";

interface UiError {
  title: string;
  message: string;
  code?: string;
}

interface InterventionWorkflowSectionProps {
  analysisResult: WorksheetAnalysisResponse;
  submittedRubric: RubricCriterion[];
  originalStudentAnswer: string;
  barrierResult: BarrierComparisonResponse | null;
  teacherNotes?: string;
  onRecommendationSaved?: (rec: InterventionRecommendation) => void;
  onReassessmentSaved?: (res: ReassessmentResult) => void;
  onReviewSaved?: (review: InterventionTeacherReviewRecord) => void;
}

export function InterventionWorkflowSection({
  analysisResult,
  submittedRubric,
  originalStudentAnswer,
  barrierResult,
  teacherNotes,
  onRecommendationSaved,
  onReassessmentSaved,
  onReviewSaved,
}: InterventionWorkflowSectionProps) {
  const { activeWorkflow, patchActiveWorkflow } = useSessionRecords();
  const { assessment, selected_question } = analysisResult;

  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<UiError | null>(null);

  const [reassessValidationError, setReassessValidationError] = useState<
    string | null
  >(null);
  const [reassessing, setReassessing] = useState(false);
  const [reassessError, setReassessError] = useState<UiError | null>(null);

  const recommendation = activeWorkflow.interventionRecommendation;
  const reassessmentResult = activeWorkflow.reassessmentResult;

  const handleGeneratePlan = async () => {
    if (generating) return;
    setGenerating(true);
    setGenerateError(null);
    setReassessError(null);

    try {
      const response = await recommendIntervention({
        learning_objective: assessment.learning_objective,
        assessment_result: assessment,
        barrier_comparison: barrierResult,
        original_question: selected_question,
        rubric: submittedRubric,
        original_student_answer: originalStudentAnswer,
        teacher_notes: teacherNotes || null,
      });
      // Only update session state after success so API failures never destroy prior results.
      patchActiveWorkflow({
        interventionRecommendation: response,
        practiceAnswers: { 1: "", 2: "", 3: "" },
        reassessmentResult: null,
        interventionReview: null,
      });
      onRecommendationSaved?.(response);
    } catch (err) {
      setGenerateError(formatApiErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleEvaluateProgress = async () => {
    if (reassessing || !recommendation) return;

    const answersList = recommendation.practice_questions
      .map((q) => ({
        question_number: q.question_number,
        answer_text: (activeWorkflow.practiceAnswers[q.question_number] || "").trim(),
      }))
      .filter((a) => a.answer_text.length > 0);

    if (answersList.length === 0) {
      setReassessValidationError(
        "Enter at least one student practice answer before evaluating learning progress."
      );
      return;
    }

    setReassessValidationError(null);
    setReassessError(null);
    setReassessing(true);

    try {
      const response = await reassessLearningProgress({
        learning_objective: assessment.learning_objective,
        original_assessment_result: assessment,
        intervention_recommendation: recommendation,
        practice_questions: recommendation.practice_questions,
        student_new_answers: answersList,
        rubric: submittedRubric,
        comparable_conditions: true,
      });
      patchActiveWorkflow({ reassessmentResult: response });
      onReassessmentSaved?.(response);
    } catch (err) {
      setReassessError(formatApiErrorMessage(err));
    } finally {
      setReassessing(false);
    }
  };

  const handleSaveReview = (review: InterventionTeacherReviewRecord) => {
    patchActiveWorkflow({ interventionReview: review });
    onReviewSaved?.(review);
  };

  return (
    <section
      id="stage-intervention"
      aria-labelledby="intervention-workflow-heading"
      className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 shadow-sm sm:p-6"
    >
      <div className="border-b border-slate-200 pb-4">
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
          Stages 6–9 · Targeted Instructional Support &amp; Reassessment
        </span>
        <h2
          id="intervention-workflow-heading"
          className="mt-2 text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
        >
          Personalized Learning &amp; Intervention
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Generate evidence-based learning guidance and three targeted practice
          questions aligned to the learning objective, then reassess student
          progress.
        </p>
      </div>

      {/* Step 1 — Generate Learning Plan */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              Step 1 of 5
            </span>
            <h3 className="mt-0.5 text-base font-semibold text-slate-900">
              Generate Personalized Learning Plan
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Uses the rubric assessment summary and, when available, the
              barrier analysis classification.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleGeneratePlan()}
            disabled={generating}
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {generating
              ? "Generating Learning Plan..."
              : "Generate Personalized Learning Plan"}
          </button>
        </div>

        {/* Context Summary */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Assessment Summary
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-800">
              {assessment.summary}
            </p>
            <p className="mt-2 text-xs font-semibold text-slate-700">
              Original Score: {assessment.score} / {assessment.max_score}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Barrier Analysis Status
            </p>
            {barrierResult ? (
              <div className="mt-1.5 space-y-1">
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-200">
                  {formatClassificationLabel(barrierResult.classification)} (
                  {barrierResult.confidence_score}%)
                </span>
                <p className="text-xs text-slate-600">
                  {barrierResult.short_explanation}
                </p>
              </div>
            ) : (
              <p className="mt-1.5 text-xs leading-relaxed text-amber-900">
                Barrier analysis was not performed yet. Recommendations will be
                generated using the original rubric assessment evidence only.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-900">
              Concepts Needing Improvement
            </p>
            {assessment.concepts_missing.length > 0 ? (
              <ul className="mt-1.5 space-y-1 text-xs text-amber-950">
                {assessment.concepts_missing.map((c, idx) => (
                  <li key={`cm-${idx}`}>• {c}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-xs text-amber-900/80">
                No specific missing concepts listed in initial assessment.
              </p>
            )}
          </div>

          <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-900">
              Concepts Already Demonstrated
            </p>
            {assessment.concepts_demonstrated.length > 0 ? (
              <ul className="mt-1.5 space-y-1 text-xs text-emerald-950">
                {assessment.concepts_demonstrated.map((c, idx) => (
                  <li key={`cd-${idx}`}>• {c}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-xs text-emerald-900/80">
                No demonstrated concepts recorded in initial assessment.
              </p>
            )}
          </div>
        </div>

        {generating && (
          <LoadingState
            title="Generating personalized learning guidance and three practice questions..."
            description="Aligning explanations, activities, and reassessment prompts to observed student evidence."
          />
        )}

        {generateError && (
          <ErrorMessage
            title={generateError.title}
            message={generateError.message}
            code={generateError.code}
            onDismiss={() => setGenerateError(null)}
          />
        )}
      </div>

      {/* Steps 2, 3, 4, and 5 */}
      {recommendation && (
        <>
          <LearningGuidanceCard recommendation={recommendation} />

          {recommendation.practice_questions.length > 0 && (
            <PracticeQuestionsPanel
              questions={recommendation.practice_questions}
              answers={activeWorkflow.practiceAnswers}
              evaluating={reassessing}
              validationError={reassessValidationError}
              apiError={reassessError}
              onChangeAnswer={(num, val) => {
                patchActiveWorkflow({
                  practiceAnswers: {
                    ...activeWorkflow.practiceAnswers,
                    [num]: val,
                  },
                });
                if (reassessValidationError) setReassessValidationError(null);
              }}
              onEvaluateProgress={() => void handleEvaluateProgress()}
              onDismissError={() => setReassessError(null)}
            />
          )}

          {reassessmentResult && (
            <ReassessmentResultCard result={reassessmentResult} />
          )}

          <InterventionTeacherReviewPanel
            savedReview={activeWorkflow.interventionReview}
            onSaveReview={handleSaveReview}
          />
        </>
      )}
    </section>
  );
}
