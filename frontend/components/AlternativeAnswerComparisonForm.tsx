"use client";

import { ErrorMessage } from "@/components/ErrorMessage";
import { LoadingState } from "@/components/LoadingState";

const MAX_ANSWER_LENGTH = 4000;

interface AlternativeAnswerComparisonFormProps {
  originalStudentAnswer: string;
  alternativeQuestionReady: boolean;
  alternativeAnswer: string;
  analyzing: boolean;
  validationError: string | null;
  apiError: { title: string; message: string; code?: string } | null;
  onChangeAlternativeAnswer: (value: string) => void;
  onAnalyzeBoth: () => void;
  onDismissError: () => void;
}

export function AlternativeAnswerComparisonForm({
  originalStudentAnswer,
  alternativeQuestionReady,
  alternativeAnswer,
  analyzing,
  validationError,
  apiError,
  onChangeAlternativeAnswer,
  onAnalyzeBoth,
  onDismissError,
}: AlternativeAnswerComparisonFormProps) {
  const canSubmit =
    alternativeQuestionReady &&
    alternativeAnswer.trim().length > 0 &&
    !analyzing;

  return (
    <div className="lp-paper-sheet space-y-5 p-6">
      <div>
        <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
          Step 2 of 4
        </span>
        <h3 className="mt-1 font-display text-[22px] font-medium text-[#15231D]">
          Compare Both Student Responses
        </h3>
        <p className="mt-1 text-[14px] text-[#55655C]">
          Record the student&apos;s answer to the alternative-format question
          beside the original response.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col rounded-[16px] border border-[#E9E0CB] bg-[#FAF6EC] p-5">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
            Original Student Answer (Reference)
          </span>
          <p className="mt-2.5 flex-1 whitespace-pre-wrap text-[16px] leading-[1.65] text-[#15231D]">
            {originalStudentAnswer}
          </p>
        </div>

        <div className="flex flex-col space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="alternative-student-answer"
              className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#15231D]"
            >
              Alternative-Format Answer <span className="text-[#B3322B]">*</span>
            </label>
            <span className="lp-num text-[12px] text-[#55655C]">
              {alternativeAnswer.length.toLocaleString()} /{" "}
              {MAX_ANSWER_LENGTH.toLocaleString()}
            </span>
          </div>
          <textarea
            id="alternative-student-answer"
            rows={5}
            maxLength={MAX_ANSWER_LENGTH}
            value={alternativeAnswer}
            onChange={(e) => onChangeAlternativeAnswer(e.target.value)}
            disabled={!alternativeQuestionReady || analyzing}
            placeholder={
              alternativeQuestionReady
                ? "Enter the student's response to the alternative-format question (no names or PII)..."
                : "Generate an alternative-format question in Step 1 first."
            }
            className="lp-input flex-1"
          />
        </div>
      </div>

      {validationError && (
        <p className="text-[14px] font-semibold text-[#B3322B]" role="alert">
          {validationError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E0CB] pt-4">
        <p className="text-[13px] text-[#55655C]">
          Evaluates both answers against the same rubric and learning objective.
        </p>
        <button
          type="button"
          onClick={onAnalyzeBoth}
          disabled={!canSubmit}
          className="lp-btn-green"
        >
          {analyzing ? "Analyzing..." : "Analyze Both Responses"}
        </button>
      </div>

      {analyzing && (
        <LoadingState
          title="Comparing original and alternative responses..."
          description="Weighing rubric evidence, comparability, and uncertainty."
          stages={[
            "Reviewing both answers",
            "Comparing rubric criteria",
            "Weighing possible format barrier",
          ]}
        />
      )}

      {apiError && (
        <ErrorMessage
          title={apiError.title}
          message={apiError.message}
          code={apiError.code}
          onDismiss={onDismissError}
        />
      )}
    </div>
  );
}
