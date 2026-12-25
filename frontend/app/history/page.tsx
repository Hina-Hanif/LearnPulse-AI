"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { formatClassificationLabel } from "@/components/BarrierAnalysisResultCard";
import { LP_EASE } from "@/components/MotionProvider";
import { formatImprovementStatusLabel } from "@/components/ReassessmentResultCard";
import { useSessionRecords } from "@/components/SessionContext";

export default function AssessmentHistoryPage() {
  const { records, clearRecords } = useSessionRecords();

  return (
    <div className="space-y-6">
      <div className="rounded-[18px] border border-[#E9E0CB] bg-[#FFFDF8] px-5 py-4 text-[15px] text-[#55655C]">
        <strong className="font-semibold text-[#15231D]">Session-only timeline.</strong>{" "}
        No database is active — assessments listed here clear automatically when
        you refresh or close this tab.
      </div>

      {records.length === 0 ? (
        <section className="lp-paper-sheet px-6 py-20 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E9E0CB] bg-[#FAF6EC] text-[#1F6F5B]">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h2 className="mt-5 font-display text-[28px] font-medium text-[#15231D]">
            No assessments in this session yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[16px] text-[#55655C]">
            When you evaluate a worksheet, it will appear on this timeline for
            quick review. Nothing is fabricated.
          </p>
          <Link href="/assessment" className="lp-btn-green mt-7">
            Start new assessment
          </Link>
        </section>
      ) : (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-[24px] font-medium text-[#15231D]">
              This Session ({records.length})
            </h2>
            <button
              type="button"
              onClick={clearRecords}
              className="lp-btn-paper !py-2 !text-[14px]"
            >
              Clear Session History
            </button>
          </div>

          <ol className="relative space-y-5 border-l border-[#E9E0CB] pl-6">
            {records.map((entry, idx) => {
              const { assessment, selected_question } = entry.response;
              return (
                <motion.li
                  key={entry.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: idx * 0.05, ease: LP_EASE }}
                  className="relative"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[31px] top-6 h-3 w-3 rounded-full border-2 border-[#FAF6EC] bg-[#1F6F5B]"
                  />

                  <article className="lp-paper-sheet p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#55655C]">
                          <span className="rounded-full border border-[#1F6F5B]/30 bg-[#EEF5F2] px-2.5 py-0.5 text-[12px] font-semibold text-[#1F6F5B]">
                            Backend Result
                          </span>
                          <span className="truncate font-medium text-[#15231D]">
                            {entry.filename}
                          </span>
                          <span>·</span>
                          <time className="lp-num">
                            {new Date(entry.createdAt).toLocaleTimeString()}
                          </time>
                        </div>
                        <h3 className="mt-2.5 font-display text-[22px] font-medium text-[#15231D]">
                          {assessment.learning_objective}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-[15px] text-[#55655C]">
                          {selected_question}
                        </p>
                      </div>

                      <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] px-4 py-2.5 text-right">
                        <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#55655C]">
                          Score
                        </span>
                        <span className="lp-num font-display text-[24px] font-semibold text-[#15231D]">
                          {assessment.score} / {assessment.max_score}
                        </span>
                      </div>
                    </div>

                    <p className="mt-4 border-t border-[#E9E0CB] pt-4 text-[15px] leading-relaxed text-[#15231D]">
                      {assessment.summary}
                    </p>

                    {(entry.barrierComparison ||
                      entry.teacherDecision ||
                      entry.reassessmentResult ||
                      entry.interventionReview ||
                      entry.finalReview) && (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E9E0CB] pt-4 text-[12px]">
                        {entry.barrierComparison && (
                          <span className="rounded-full border border-[#1F6F5B]/35 bg-[#EEF5F2] px-3 py-1 font-semibold text-[#1F6F5B]">
                            {formatClassificationLabel(entry.barrierComparison.classification)}{" "}
                            ({entry.barrierComparison.confidence_score}%)
                          </span>
                        )}
                        {entry.teacherDecision && (
                          <span className="rounded-full border border-[#E9E0CB] bg-[#FAF6EC] px-3 py-1 font-semibold text-[#15231D]">
                            {entry.teacherDecision.reviewed
                              ? "Teacher Reviewed"
                              : "Decision Saved"}
                          </span>
                        )}
                        {entry.reassessmentResult && (
                          <span className="rounded-full border border-[#1F6F5B]/35 bg-[#EEF5F2] px-3 py-1 font-semibold text-[#1F6F5B]">
                            Reassessment:{" "}
                            {formatImprovementStatusLabel(
                              entry.reassessmentResult.improvement_status
                            )}{" "}
                            ({entry.reassessmentResult.reassessment_score}/
                            {entry.reassessmentResult.reassessment_max_score})
                          </span>
                        )}
                        {entry.finalReview && (
                          <span className="rounded-full bg-[#183A2F] px-3 py-1 font-semibold text-[#F4EFE0]">
                            {entry.finalReview.workflowReviewed
                              ? "Workflow Signed Off"
                              : "Final Notes Saved"}
                          </span>
                        )}
                      </div>
                    )}
                  </article>
                </motion.li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
