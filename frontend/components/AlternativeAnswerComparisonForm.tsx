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
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
          Step 2 of 4
        </span>
        <h3 className="mt-0.5 text-base font-semibold text-slate-900">
          Enter Alternative-Format Student Answer
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          After administering the alternative-format question, record the
          student&apos;s response alongside the original answer to compare
          conceptual understanding.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Original Student Answer (Reference)
          </span>
          <p className="mt-2 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
            {originalStudentAnswer}
          </p>
        </div>

        <div className="flex flex-col space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="alternative-student-answer"
              className="text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Alternative-Format Student Answer{" "}
              <span className="text-rose-600">*</span>
            </label>
            <span className="text-xs text-slate-500">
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
                ? "Enter the student's response to the alternative-format question (no student names or PII)..."
                : "Generate an alternative-format question in Step 1 first."
            }
            className="w-full flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-100"
          />
        </div>
      </div>

      {validationError && (
        <p className="text-xs font-medium text-rose-700" role="alert">
          {validationError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-500">
          Compares both answers against the same rubric and learning objective.
        </p>
        <button
          type="button"
          onClick={onAnalyzeBoth}
          disabled={!canSubmit}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {analyzing ? "Analyzing Both Responses..." : "Analyze Both Responses"}
        </button>
      </div>

      {analyzing && (
        <LoadingState
          title="Comparing original and alternative responses..."
          description="Examining rubric criteria, evidence from both answers, comparability, and uncertainty."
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
