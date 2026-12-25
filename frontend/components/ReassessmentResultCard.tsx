"use client";

import { ScoreRing } from "@/components/ScoreRing";
import type { ImprovementStatus, ReassessmentResult } from "@/lib/types";

interface StatusStyle {
  label: string;
  hex: string;
  badgeClasses: string;
  ringTone: "green" | "both" | "concept" | "unclear";
}

const IMPROVEMENT_STYLES: Record<ImprovementStatus, StatusStyle> = {
  improved: {
    label: "Improved",
    hex: "#1F6F5B",
    badgeClasses: "border-[#1F6F5B]/40 bg-[#EEF5F2] text-[#1F6F5B]",
    ringTone: "green",
  },
  partially_improved: {
    label: "Partially Improved",
    hex: "#7A4E00",
    badgeClasses: "border-[#7A4E00]/40 bg-[#FAF2E1] text-[#7A4E00]",
    ringTone: "both",
  },
  no_clear_improvement: {
    label: "No Clear Improvement",
    hex: "#B3322B",
    badgeClasses: "border-[#B3322B]/40 bg-[#FBF1F0] text-[#B3322B]",
    ringTone: "concept",
  },
  insufficient_evidence: {
    label: "Insufficient Evidence",
    hex: "#4E5D6C",
    badgeClasses: "border-[#4E5D6C]/40 bg-[#F1F3F5] text-[#4E5D6C]",
    ringTone: "unclear",
  },
};

export function formatImprovementStatusLabel(status: ImprovementStatus): string {
  return IMPROVEMENT_STYLES[status].label;
}

export function ReassessmentResultCard({
  result,
}: {
  result: ReassessmentResult;
}) {
  const style = IMPROVEMENT_STYLES[result.improvement_status];

  return (
    <div
      className="lp-paper-sheet overflow-hidden"
      aria-labelledby="reassessment-result-heading"
    >
      <div className="h-1.5 w-full" style={{ backgroundColor: style.hex }} aria-hidden="true" />

      <div className="space-y-7 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#E9E0CB] pb-6 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-3">
            <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
              Reassessment Result
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3
                id="reassessment-result-heading"
                className={`inline-flex items-center rounded-full border px-3.5 py-1 text-[14px] font-bold ${style.badgeClasses}`}
              >
                {style.label}
              </h3>
              {result.teacher_review_required && (
                <span className="rounded-full border border-[#7A4E00]/35 bg-[#FAF2E1] px-3 py-1 text-[12px] font-semibold text-[#7A4E00]">
                  Teacher Review Recommended
                </span>
              )}
            </div>
            <p className="text-[16px] leading-[1.65] text-[#15231D]">
              {result.comparison_with_original}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-6">
            <ScoreRing
              score={result.original_score}
              maxScore={result.original_max_score}
              size={104}
              label="Original"
              tone="unclear"
            />
            <span className="text-xl text-[#55655C]" aria-hidden="true">→</span>
            <ScoreRing
              score={result.reassessment_score}
              maxScore={result.reassessment_max_score}
              size={104}
              label="Reassessment"
              tone={style.ringTone}
            />
          </div>
        </div>

        {/* Concepts Demonstrated vs Remaining Gaps */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[16px] border border-[#1F6F5B]/30 bg-[#EEF5F2]/70 p-5">
            <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
              Concepts Demonstrated / Improved
            </h4>
            {result.concepts_demonstrated.length > 0 ? (
              <ul className="mt-2.5 space-y-1.5 text-[15px] text-[#15231D]">
                {result.concepts_demonstrated.map((item, idx) => (
                  <li key={`demo-${idx}`}>• {item}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[14px] text-[#55655C]">
                No newly demonstrated concepts were confirmed.
              </p>
            )}
          </div>

          <div className="rounded-[16px] border border-[#B3322B]/25 bg-[#FBF1F0]/70 p-5">
            <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#B3322B]">
              Remaining Learning Gaps
            </h4>
            {result.concepts_still_needing_support.length > 0 ? (
              <ul className="mt-2.5 space-y-1.5 text-[15px] text-[#15231D]">
                {result.concepts_still_needing_support.map((item, idx) => (
                  <li key={`rem-${idx}`}>• {item}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[14px] text-[#55655C]">
                No remaining rubric gaps were reported.
              </p>
            )}
          </div>
        </div>

        {/* Evidence from New Answers */}
        <div className="space-y-2.5">
          <h4 className="font-display text-[20px] font-medium text-[#15231D]">
            Evidence from New Answers
          </h4>
          {result.evidence_from_new_answers.length > 0 ? (
            <ul className="space-y-2">
              {result.evidence_from_new_answers.map((ev, idx) => (
                <li
                  key={`newev-${idx}`}
                  className="rounded-[12px] border border-[#E9E0CB] bg-[#FAF6EC] px-4 py-3 text-[15px] text-[#15231D]"
                >
                  {ev}
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-[12px] border border-dashed border-[#CFC3A6] p-4 text-[14px] text-[#55655C]">
              No specific evidence statements were extracted from the new answers.
            </p>
          )}
        </div>

        {/* Next Step & Uncertainty */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[16px] border border-[#1F6F5B]/25 bg-[#EEF5F2]/80 p-5">
            <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
              Suggested Next Step
            </h4>
            <p className="mt-2 text-[14px] leading-relaxed text-[#15231D]">
              {result.recommended_next_step}
            </p>
          </div>
          <div className="rounded-[16px] border border-[#7A4E00]/25 bg-[#FAF2E1]/80 p-5">
            <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#7A4E00]">
              Uncertainty Notes
            </h4>
            {result.uncertainty_notes.length > 0 ? (
              <ul className="mt-2 space-y-1 text-[14px] text-[#593900]">
                {result.uncertainty_notes.map((note, idx) => (
                  <li key={`runc-${idx}`}>• {note}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[14px] text-[#593900]">
                Confirm retention with an independent follow-up check.
              </p>
            )}
          </div>
        </div>

        <p className="rounded-[12px] border border-[#E9E0CB] bg-[#FAF6EC] px-4 py-3 text-[13px] text-[#55655C]">
          {result.disclaimer}
        </p>
      </div>
    </div>
  );
}
