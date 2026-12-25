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
  const [reassessValidationError, setReassessValidationError] = useState<string | null>(null);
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

  return (
    <section
      id="stage-intervention"
      aria-labelledby="intervention-workflow-heading"
      className="space-y-6"
    >
      <div className="border-b border-[#E9E0CB] pb-4">
        <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
          Targeted Support &amp; Reassessment
        </span>
        <h2
          id="intervention-workflow-heading"
          className="mt-1 font-display text-[30px] font-medium text-[#15231D]"
        >
          Personalized Learning &amp; Intervention
        </h2>
        <p className="mt-1 text-[16px] text-[#55655C]">
          Build evidence-based learning guidance and three practice questions
          tied to the learning objective.
        </p>
      </div>

      {/* Step 1 */}
      <div className="lp-paper-sheet space-y-5 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
              Step 1 of 5
            </span>
            <h3 className="mt-1 font-display text-[22px] font-medium text-[#15231D]">
              Generate Personalized Learning Plan
            </h3>
            <p className="mt-1 text-[14px] text-[#55655C]">
              Draws on the rubric evaluation and, if completed, the barrier
              analysis.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleGeneratePlan()}
            disabled={generating}
            className="lp-btn-green shrink-0"
          >
            {generating ? "Generating..." : "Generate Personalized Learning Plan"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
              Assessment Summary
            </p>
            <p className="mt-1.5 text-[14px] text-[#15231D]">{assessment.summary}</p>
            <p className="lp-num mt-2 text-[13px] font-semibold text-[#15231D]">
              Original Score: {assessment.score} / {assessment.max_score}
            </p>
          </div>

          <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
              Barrier Analysis Status
            </p>
            {barrierResult ? (
              <div className="mt-2 space-y-1.5">
                <span className="inline-flex rounded-full border border-[#1F6F5B]/35 bg-[#EEF5F2] px-3 py-0.5 text-[12px] font-semibold text-[#1F6F5B]">
                  {formatClassificationLabel(barrierResult.classification)} (
                  {barrierResult.confidence_score}%)
                </span>
                <p className="text-[13px] text-[#55655C]">
                  {barrierResult.short_explanation}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-[14px] text-[#593900]">
                Barrier analysis skipped. Recommendations will rely on the
                initial rubric evaluation.
              </p>
            )}
          </div>
        </div>

        {generating && (
          <LoadingState
            title="Building personalized guidance and 3 practice questions..."
            description="Aligning explanations and practice to observed student evidence."
            stages={[
              "Reviewing identified gaps",
              "Drafting plain-language explanation",
              "Writing 3 targeted practice items",
            ]}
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
                  practiceAnswers: { ...activeWorkflow.practiceAnswers, [num]: val },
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
            onSaveReview={(rev) => {
              patchActiveWorkflow({ interventionReview: rev });
              onReviewSaved?.(rev);
            }}
          />
        </>
      )}
    </section>
  );
}
