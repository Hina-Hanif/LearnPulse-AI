"use client";

import { motion } from "framer-motion";
import { LP_EASE } from "@/components/MotionProvider";
import { ScoreRing } from "@/components/ScoreRing";
import type { RubricCriterion, WorksheetAnalysisResponse } from "@/lib/types";

interface AssessmentResultCardProps {
  result: WorksheetAnalysisResponse;
  submittedRubric: RubricCriterion[];
}

function formatQuestionSource(source: string): string {
  switch (source) {
    case "teacher_provided":
      return "Teacher-provided";
    case "selected_question_number":
      return "Selected from worksheet";
    case "first_detected_question":
      return "First detected question";
    case "full_extracted_text":
      return "Full worksheet text";
    default:
      return source;
  }
}

export function AssessmentResultCard({
  result,
  submittedRubric,
}: AssessmentResultCardProps) {
  const { assessment, selected_question, question_source, warnings } = result;
  const hasScore =
    typeof assessment.score === "number" &&
    typeof assessment.max_score === "number" &&
    assessment.max_score > 0;

  return (
    <section
      aria-labelledby="assessment-results-heading"
      className="lp-paper-sheet space-y-8 p-6 sm:p-8"
    >
      {/* Header & Animated Score Ring */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#E9E0CB] pb-6 sm:flex-row sm:items-center">
        <div className="max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1F6F5B]/35 bg-[#EEF5F2] px-3 py-0.5 text-[12px] font-semibold text-[#1F6F5B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1F6F5B]" />
              Live Backend Evaluation
            </span>
            <span className="rounded-full border border-[#E9E0CB] bg-[#FAF6EC] px-3 py-0.5 text-[12px] font-medium capitalize text-[#55655C]">
              Confidence: {assessment.confidence}
            </span>
            {assessment.teacher_review_required && (
              <span className="rounded-full border border-[#7A4E00]/35 bg-[#FAF2E1] px-3 py-0.5 text-[12px] font-semibold text-[#7A4E00]">
                Teacher Review Recommended
              </span>
            )}
          </div>

          <h2
            id="assessment-results-heading"
            className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-[#15231D] sm:text-[36px]"
          >
            Rubric Evaluation Summary
          </h2>
          <p className="text-[15px] text-[#55655C]">
            Initial evidence-based review. Barrier classification happens in the
            next step if you choose to test an alternative format.
          </p>
        </div>

        {hasScore && (
          <div className="shrink-0 self-start sm:self-center">
            <ScoreRing
              score={assessment.score}
              maxScore={assessment.max_score}
              label="Rubric Score"
              tone="green"
            />
          </div>
        )}
      </div>

      {/* Question & Learning Objective */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-[16px] border border-[#E9E0CB] bg-[#FAF6EC] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
              Selected Question
            </h3>
            <span className="rounded-full border border-[#E9E0CB] bg-[#FFFDF8] px-2.5 py-0.5 text-[11px] font-medium text-[#55655C]">
              {formatQuestionSource(question_source)}
            </span>
          </div>
          <p className="mt-2.5 whitespace-pre-wrap text-[16px] leading-[1.6] text-[#15231D]">
            {selected_question}
          </p>
        </div>

        <div className="rounded-[16px] border border-[#E9E0CB] bg-[#FAF6EC] p-5">
          <h3 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
            Learning Objective
          </h3>
          <p className="mt-2.5 text-[16px] leading-[1.6] text-[#15231D]">
            {assessment.learning_objective}
          </p>
        </div>
      </div>

      {/* Explanation */}
      <div className="rounded-[16px] border border-[#E9E0CB] bg-[#FFFDF8] p-6">
        <h3 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
          Teacher-Facing Explanation
        </h3>
        <p className="mt-2 text-[16px] leading-[1.7] text-[#15231D]">
          {assessment.summary}
        </p>
      </div>

      {/* Concepts demonstrated vs needing improvement */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-[16px] border border-[#1F6F5B]/30 bg-[#EEF5F2]/70 p-5">
          <h3 className="text-[13px] font-bold uppercase tracking-[0.1em] text-[#1F6F5B]">
            Concepts Demonstrated
          </h3>
          {assessment.concepts_demonstrated.length > 0 ? (
            <ul className="mt-3 space-y-2 text-[15px] text-[#15231D]">
              {assessment.concepts_demonstrated.map((concept, idx) => (
                <li key={`${concept}-${idx}`} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1F6F5B]" aria-hidden="true" />
                  <span>{concept}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[14px] text-[#55655C]">
              No demonstrated concepts were identified in this response.
            </p>
          )}
        </div>

        <div className="rounded-[16px] border border-[#B3322B]/25 bg-[#FBF1F0]/70 p-5">
          <h3 className="text-[13px] font-bold uppercase tracking-[0.1em] text-[#B3322B]">
            Concepts Needing Improvement
          </h3>
          {assessment.concepts_missing.length > 0 ? (
            <ul className="mt-3 space-y-2 text-[15px] text-[#15231D]">
              {assessment.concepts_missing.map((concept, idx) => (
                <li key={`${concept}-${idx}`} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B3322B]" aria-hidden="true" />
                  <span>{concept}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[14px] text-[#55655C]">
              No missing concepts were reported against the submitted rubric.
            </p>
          )}
        </div>
      </div>

      {/* Verbatim Evidence Quotations with highlighter sweep */}
      <div className="space-y-3">
        <h3 className="font-display text-[22px] font-medium text-[#15231D]">
          Evidence Quotations
        </h3>
        {assessment.evidence.length > 0 ? (
          <div className="space-y-3">
            {assessment.evidence.map((item, idx) => (
              <div
                key={`${item.quote}-${idx}`}
                className="rounded-[16px] border border-[#E9E0CB] bg-[#FAF6EC] p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${
                      item.supports_concept
                        ? "border-[#1F6F5B]/35 bg-[#EEF5F2] text-[#1F6F5B]"
                        : "border-[#7A4E00]/35 bg-[#FAF2E1] text-[#7A4E00]"
                    }`}
                  >
                    {item.supports_concept ? "Supports Concept" : "Needs Attention"}
                  </span>
                  {item.criterion_id && (
                    <span className="rounded-full border border-[#E9E0CB] bg-[#FFFDF8] px-2.5 py-0.5 text-[12px] font-medium text-[#55655C]">
                      Criterion: {item.criterion_id}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-[16px] leading-[1.7] text-[#15231D]">
                  <motion.mark
                    initial={{ backgroundSize: "0% 56%" }}
                    animate={{ backgroundSize: "100% 56%" }}
                    transition={{ duration: 0.55, delay: idx * 0.1, ease: LP_EASE }}
                    style={{
                      backgroundImage: item.supports_concept
                        ? "linear-gradient(90deg, rgba(242,182,50,0.40), rgba(242,182,50,0.30))"
                        : "linear-gradient(90deg, rgba(179,50,43,0.16), rgba(179,50,43,0.12))",
                      backgroundRepeat: "no-repeat",
                      backgroundPosition: "0 82%",
                      boxDecorationBreak: "clone",
                      WebkitBoxDecorationBreak: "clone",
                    }}
                    className="rounded-sm bg-transparent px-1 italic text-[#15231D]"
                  >
                    &ldquo;{item.quote}&rdquo;
                  </motion.mark>
                </p>

                <p className="mt-2 text-[14px] text-[#55655C]">{item.note}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-[14px] border border-dashed border-[#CFC3A6] bg-[#FAF6EC] p-4 text-[14px] text-[#55655C]">
            No verbatim evidence quotations were returned for this response.
          </p>
        )}
      </div>

      {/* Rubric Table */}
      {submittedRubric.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
            Rubric Applied ({submittedRubric.length}{" "}
            {submittedRubric.length === 1 ? "criterion" : "criteria"})
          </h3>
          <div className="overflow-x-auto rounded-[14px] border border-[#E9E0CB]">
            <table className="min-w-full divide-y divide-[#E9E0CB] text-left text-[14px]">
              <thead className="bg-[#FAF6EC] text-[#55655C]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Criterion</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 text-right font-semibold">Max Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8D6] bg-[#FFFDF8] text-[#15231D]">
                {submittedRubric.map((criterion) => (
                  <tr key={criterion.criterion_id}>
                    <td className="px-4 py-3 font-semibold">{criterion.criterion_id}</td>
                    <td className="px-4 py-3 text-[#55655C]">{criterion.description}</td>
                    <td className="lp-num px-4 py-3 text-right font-semibold">
                      {criterion.max_points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="rounded-[14px] border border-[#7A4E00]/25 bg-[#FAF2E1] p-4">
          <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#7A4E00]">
            Processing Notes
          </h3>
          <ul className="mt-2 space-y-1 text-[14px] text-[#593900]">
            {warnings.map((warning, idx) => (
              <li key={`${warning}-${idx}`}>• {warning}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
