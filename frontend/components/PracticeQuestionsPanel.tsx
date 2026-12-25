"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { LoadingState } from "@/components/LoadingState";
import { LP_EASE } from "@/components/MotionProvider";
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
  const hasAnswer = questions.some(
    (q) => (answers[q.question_number] || "").trim().length > 0
  );

  return (
    <div className="lp-paper-sheet space-y-5 p-6">
      <div>
        <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
          Step 3 of 5
        </span>
        <h3 className="mt-1 font-display text-[22px] font-medium text-[#15231D]">
          Targeted Practice Questions ({questions.length})
        </h3>
        <p className="mt-1 text-[14px] text-[#55655C]">
          Expected answers stay hidden until you reveal them. Enter new student
          responses to evaluate progress honestly.
        </p>
      </div>

      <div className="space-y-4">
        {questions.map((q) => {
          const isRevealed = Boolean(revealed[q.question_number]);
          return (
            <article
              key={q.question_number}
              className="space-y-3.5 rounded-[16px] border border-[#E9E0CB] bg-[#FAF6EC] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="lp-num rounded-full bg-[#183A2F] px-3 py-0.5 text-[12px] font-bold text-[#F4EFE0]">
                    Practice {q.question_number}
                  </span>
                  <span className="rounded-full border border-[#E9E0CB] bg-[#FFFDF8] px-2.5 py-0.5 text-[12px] capitalize text-[#55655C]">
                    {q.difficulty_level}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setRevealed((p) => ({
                      ...p,
                      [q.question_number]: !p[q.question_number],
                    }))
                  }
                  aria-expanded={isRevealed}
                  className="rounded-full border border-[#E9E0CB] bg-[#FFFDF8] px-3.5 py-1 text-[12px] font-semibold text-[#15231D] hover:bg-[#EFE8D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6F5B]"
                >
                  {isRevealed
                    ? "Hide Expected Answer"
                    : "Reveal Expected Answer (Teacher Review)"}
                </button>
              </div>

              <p className="whitespace-pre-wrap text-[16px] font-medium leading-[1.6] text-[#15231D]">
                {q.question_text}
              </p>

              <AnimatePresence initial={false}>
                {isRevealed && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.28, ease: LP_EASE }}
                    className="space-y-2 rounded-[12px] border border-[#1F6F5B]/30 bg-[#EEF5F2] p-4 text-[14px] text-[#15231D]"
                  >
                    <p>
                      <strong className="font-semibold text-[#1F6F5B]">
                        Expected Answer:
                      </strong>{" "}
                      {q.expected_answer}
                    </p>
                    {q.key_concepts.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="font-semibold text-[#1F6F5B]">
                          Key Concepts:
                        </strong>
                        {q.key_concepts.map((c, i) => (
                          <span
                            key={`${c}-${i}`}
                            className="rounded-full border border-[#1F6F5B]/25 bg-[#FFFDF8] px-2.5 py-0.5 text-[12px] text-[#1F6F5B]"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    )}
                    <p>
                      <strong className="font-semibold text-[#1F6F5B]">
                        Explanation:
                      </strong>{" "}
                      {q.explanation}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label
                  htmlFor={`practice-answer-${q.question_number}`}
                  className="block text-[13px] font-semibold text-[#15231D]"
                >
                  Student Answer — Practice {q.question_number}
                </label>
                <textarea
                  id={`practice-answer-${q.question_number}`}
                  rows={3}
                  maxLength={4000}
                  value={answers[q.question_number] ?? ""}
                  disabled={evaluating}
                  onChange={(e) => onChangeAnswer(q.question_number, e.target.value)}
                  placeholder="Enter the student's response to this practice question (no names or PII)..."
                  className="lp-input mt-1.5"
                />
              </div>
            </article>
          );
        })}
      </div>

      {validationError && (
        <p className="text-[14px] font-semibold text-[#B3322B]" role="alert">
          {validationError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E0CB] pt-4">
        <p className="text-[13px] text-[#55655C]">
          Compares new responses directly against the original rubric.
        </p>
        <button
          type="button"
          onClick={onEvaluateProgress}
          disabled={!hasAnswer || evaluating || questions.length !== 3}
          className="lp-btn-green"
        >
          {evaluating ? "Evaluating..." : "Evaluate Learning Progress"}
        </button>
      </div>

      {evaluating && (
        <LoadingState
          title="Evaluating practice responses..."
          description="Comparing new evidence against the original rubric and score."
          stages={[
            "Checking new answers",
            "Comparing with initial rubric",
            "Drafting honest progress summary",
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
