"use client";

import { useState } from "react";
import { AlternativeAnswerComparisonForm } from "@/components/AlternativeAnswerComparisonForm";
import { AlternativeFormatPanel } from "@/components/AlternativeFormatPanel";
import { BarrierAnalysisResultCard } from "@/components/BarrierAnalysisResultCard";
import { useSessionRecords } from "@/components/SessionContext";
import { TeacherDecisionPanel } from "@/components/TeacherDecisionPanel";
import {
  compareBarrierResponses,
  formatApiErrorMessage,
  generateAlternativeQuestion,
} from "@/lib/api";
import type {
  BarrierComparisonResponse,
  RubricCriterion,
  TeacherDecisionRecord,
  WorksheetAnalysisResponse,
} from "@/lib/types";

interface UiError {
  title: string;
  message: string;
  code?: string;
}

interface BarrierWorkflowSectionProps {
  analysisResult: WorksheetAnalysisResponse;
  submittedRubric: RubricCriterion[];
  originalStudentAnswer: string;
  onBarrierResultSaved?: (result: BarrierComparisonResponse) => void;
  onTeacherDecisionSaved?: (decision: TeacherDecisionRecord) => void;
}

export function BarrierWorkflowSection({
  analysisResult,
  submittedRubric,
  originalStudentAnswer,
  onBarrierResultSaved,
  onTeacherDecisionSaved,
}: BarrierWorkflowSectionProps) {
  const { activeWorkflow, patchActiveWorkflow } = useSessionRecords();

  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<UiError | null>(null);

  const [compareValidationError, setCompareValidationError] = useState<
    string | null
  >(null);
  const [comparing, setComparing] = useState(false);
  const [compareError, setCompareError] = useState<UiError | null>(null);

  const handleGenerateAlternative = async () => {
    if (generating) return;
    setGenerating(true);
    setGenerateError(null);
    setCompareError(null);

    try {
      const response = await generateAlternativeQuestion({
        original_question: analysisResult.selected_question,
        learning_objective: analysisResult.assessment.learning_objective,
        rubric: submittedRubric,
        preferred_format: activeWorkflow.preferredFormat,
        target_language: "en",
      });
      // Update session state only after the API call succeeds so errors never erase prior results.
      patchActiveWorkflow({
        generatedAlternative: response,
        editedAlternativeQuestion: response.alternative_question,
      });
    } catch (err) {
      setGenerateError(formatApiErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleAnalyzeBoth = async () => {
    if (comparing) return;
    const trimmedAltQuestion = activeWorkflow.editedAlternativeQuestion.trim();
    const trimmedAltAnswer = activeWorkflow.alternativeAnswer.trim();

    if (!trimmedAltQuestion) {
      setCompareValidationError(
        "Generate or enter an alternative-format question in Step 1 before comparing."
      );
      return;
    }
    if (!trimmedAltAnswer) {
      setCompareValidationError(
        "Enter the student's response to the alternative-format question before analyzing."
      );
      return;
    }

    setCompareValidationError(null);
    setCompareError(null);
    setComparing(true);

    try {
      const response = await compareBarrierResponses({
        original_question: analysisResult.selected_question,
        alternative_question: trimmedAltQuestion,
        learning_objective: analysisResult.assessment.learning_objective,
        original_student_answer: originalStudentAnswer,
        alternative_student_answer: trimmedAltAnswer,
        rubric: submittedRubric,
        original_assessment_result: analysisResult.assessment,
        format_type:
          activeWorkflow.generatedAlternative?.format_type ??
          activeWorkflow.preferredFormat,
        equivalence_confident:
          activeWorkflow.generatedAlternative?.equivalence_confident ?? true,
      });
      patchActiveWorkflow({
        barrierResult: response,
        barrierDecision: null,
      });
      onBarrierResultSaved?.(response);
    } catch (err) {
      setCompareError(formatApiErrorMessage(err));
    } finally {
      setComparing(false);
    }
  };

  const handleSaveTeacherDecision = (record: TeacherDecisionRecord) => {
    patchActiveWorkflow({ barrierDecision: record });
    onTeacherDecisionSaved?.(record);
  };

  return (
    <section
      id="stage-barrier"
      aria-labelledby="barrier-workflow-heading"
      className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 shadow-sm sm:p-6"
    >
      <div className="border-b border-slate-200 pb-4">
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
          Stages 3–5 · Optional Barrier-Aware Investigation
        </span>
        <h2
          id="barrier-workflow-heading"
          className="mt-2 text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
        >
          Alternative Format &amp; Barrier Analysis
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Test whether an equivalent alternative presentation helps the student
          demonstrate the same learning objective, or skip directly to
          Personalized Learning &amp; Intervention below.
        </p>
      </div>

      {/* Step 1 */}
      <AlternativeFormatPanel
        originalQuestion={analysisResult.selected_question}
        learningObjective={analysisResult.assessment.learning_objective}
        preferredFormat={activeWorkflow.preferredFormat}
        generating={generating}
        error={generateError}
        generated={activeWorkflow.generatedAlternative}
        editedAlternativeQuestion={activeWorkflow.editedAlternativeQuestion}
        onChangeFormat={(format) =>
          patchActiveWorkflow({ preferredFormat: format })
        }
        onGenerate={() => void handleGenerateAlternative()}
        onEditAlternativeQuestion={(value) =>
          patchActiveWorkflow({ editedAlternativeQuestion: value })
        }
        onDismissError={() => setGenerateError(null)}
      />

      {/* Step 2 */}
      <AlternativeAnswerComparisonForm
        originalStudentAnswer={originalStudentAnswer}
        alternativeQuestionReady={
          activeWorkflow.editedAlternativeQuestion.trim().length > 0
        }
        alternativeAnswer={activeWorkflow.alternativeAnswer}
        analyzing={comparing}
        validationError={compareValidationError}
        apiError={compareError}
        onChangeAlternativeAnswer={(val) => {
          patchActiveWorkflow({ alternativeAnswer: val });
          if (compareValidationError) setCompareValidationError(null);
        }}
        onAnalyzeBoth={() => void handleAnalyzeBoth()}
        onDismissError={() => setCompareError(null)}
      />

      {/* Step 3 & Step 4 */}
      {activeWorkflow.barrierResult && (
        <>
          <BarrierAnalysisResultCard result={activeWorkflow.barrierResult} />
          <TeacherDecisionPanel
            savedDecision={activeWorkflow.barrierDecision}
            onSaveDecision={handleSaveTeacherDecision}
          />
        </>
      )}
    </section>
  );
}
