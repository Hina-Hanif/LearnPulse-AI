"use client";

import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { LoadingState } from "@/components/LoadingState";
import type { PracticeQuestion } from "@/lib/types";

interface PracticeQuestionsPanelProps {
  questions: PracticeQuestion[];
  answers: Record<number, string>;
  evaluating: boolean;
  validationError: string | null;
  apiError: { title: string; message: string; code?: string } | null;
  onChangeAnswer: (questionNumber: number, value: string) => void;
  onEvaluateProgress: () => void;
  onDismissError: () => void;
}

export function PracticeQuestionsPanel({
  questions,
  answers,
  evaluating,
  validationError,
  apiError,
  onChangeAnswer,
  onEvaluateProgress,
  onDismissError,
}: PracticeQuestionsPanelProps) {
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  const toggleReveal = (questionNumber: number) => {
    setRevealed((prev) => ({
      ...prev,
      [questionNumber]: !prev[questionNumber],
    }));
  };

  const hasAtLeastOneAnswer = questions.some(
    (q) => (answers[q.question_number] || "").trim().length > 0
  );

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
          Step 3 of 5
        </span>
        <h3 className="mt-0.5 text-base font-semibold text-slate-900">
          Targeted Practice Questions ({questions.length})
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          Expected answers remain hidden until you reveal them for teacher
          review. Enter the student&apos;s practice answers below, then run
          reassessment against the original rubric.
        </p>
      </div>

      <div className="space-y-4">
        {questions.map((question) => {
          const isRevealed = Boolean(revealed[question.question_number]);
          const value = answers[question.question_number] ?? "";

          return (
            <article
              key={question.question_number}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-6 items-center rounded-md bg-indigo-600 px-2 text-xs font-bold text-white">
                    Practice {question.question_number}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600 ring-1 ring-slate-200">
                    {question.difficulty_level}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleReveal(question.question_number)}
                  aria-expanded={isRevealed}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  {isRevealed
                    ? "Hide Expected Answer"
                    : "Reveal Expected Answer (Teacher Review)"}
                </button>
              </div>

              <p className="whitespace-pre-wrap text-sm font-medium leading-relaxed text-slate-900">
                {question.question_text}
              </p>

              {isRevealed && (
                <div className="space-y-2 rounded-lg border border-indigo-200 bg-indigo-50/60 p-3.5 text-xs text-indigo-950">
                  <div>
                    <strong className="font-semibold">Expected Answer:</strong>{" "}
                    <span>{question.expected_answer}</span>
                  </div>
                  {question.key_concepts.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <strong className="font-semibold">Key Concepts:</strong>
                      {question.key_concepts.map((concept, idx) => (
                        <span
                          key={`${concept}-${idx}`}
                          className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-indigo-800 ring-1 ring-indigo-200"
                        >
                          {concept}
                        </span>
                      ))}
                    </div>
                  )}
                  <div>
                    <strong className="font-semibold">Explanation:</strong>{" "}
                    <span>{question.explanation}</span>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor={`practice-answer-${question.question_number}`}
                  className="block text-xs font-semibold text-slate-700"
                >
                  Student Answer — Practice {question.question_number}
                </label>
                <textarea
                  id={`practice-answer-${question.question_number}`}
                  rows={3}
                  maxLength={4000}
                  value={value}
                  disabled={evaluating}
                  onChange={(e) =>
                    onChangeAnswer(question.question_number, e.target.value)
                  }
                  placeholder="Enter the student's response to this practice question (no names or PII)..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-100"
                />
              </div>
            </article>
          );
        })}
      </div>

      {validationError && (
        <p className="text-xs font-medium text-rose-700" role="alert">
          {validationError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-500">
          Evaluates new answers against the original rubric and learning
          objective via the backend Intervention Agent.
        </p>
        <button
          type="button"
          onClick={onEvaluateProgress}
          disabled={!hasAtLeastOneAnswer || evaluating || questions.length !== 3}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {evaluating
            ? "Evaluating Learning Progress..."
            : "Evaluate Learning Progress"}
        </button>
      </div>

      {evaluating && (
        <LoadingState
          title="Evaluating student's new practice responses..."
          description="Comparing new evidence against the original rubric and assessment score."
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
