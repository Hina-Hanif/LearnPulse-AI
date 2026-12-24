"use client";

import type { ImprovementStatus, ReassessmentResult } from "@/lib/types";

interface StatusStyle {
  label: string;
  badgeClasses: string;
  borderClasses: string;
}

const IMPROVEMENT_STYLES: Record<ImprovementStatus, StatusStyle> = {
  improved: {
    label: "Improved",
    badgeClasses:
      "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
    borderClasses: "border-emerald-200",
  },
  partially_improved: {
    label: "Partially Improved",
    badgeClasses:
      "bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-200",
    borderClasses: "border-indigo-200",
  },
  no_clear_improvement: {
    label: "No Clear Improvement",
    badgeClasses: "bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200",
    borderClasses: "border-rose-200",
  },
  insufficient_evidence: {
    label: "Insufficient Evidence",
    badgeClasses:
      "bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-300",
    borderClasses: "border-amber-300",
  },
};

export function formatImprovementStatusLabel(status: ImprovementStatus): string {
  return IMPROVEMENT_STYLES[status].label;
}

interface ReassessmentResultCardProps {
  result: ReassessmentResult;
}

export function ReassessmentResultCard({
  result,
}: ReassessmentResultCardProps) {
  const style = IMPROVEMENT_STYLES[result.improvement_status];

  return (
    <div
      className={`space-y-6 rounded-xl border ${style.borderClasses} bg-white p-5 sm:p-6`}
      aria-labelledby="reassessment-result-heading"
    >
      {/* Header & Score Comparison */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start">
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Step 4 of 5 · Reassessment Result
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <h3
              id="reassessment-result-heading"
              className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-bold ${style.badgeClasses}`}
            >
              {style.label}
            </h3>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
              {result.improvement_status}
            </span>
            {result.teacher_review_required && (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                Teacher Review Recommended
              </span>
            )}
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            {result.comparison_with_original}
          </p>
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Original Score
            </span>
            <span className="mt-1 block text-xl font-bold text-slate-900">
              {result.original_score}{" "}
              <span className="text-xs font-medium text-slate-500">
                / {result.original_max_score}
              </span>
            </span>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-center">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
              Reassessment
            </span>
            <span className="mt-1 block text-xl font-bold text-slate-900">
              {result.reassessment_score}{" "}
              <span className="text-xs font-medium text-slate-500">
                / {result.reassessment_max_score}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Concepts Improved vs Remaining Gaps */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
            Concepts Demonstrated / Improved
          </h4>
          {result.concepts_demonstrated.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5 text-sm text-emerald-950">
              {result.concepts_demonstrated.map((item, idx) => (
                <li key={`demo-${idx}`} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-emerald-800/80">
              No newly demonstrated concepts were confirmed in the new answers.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-950">
            Remaining Learning Gaps
          </h4>
          {result.concepts_still_needing_support.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5 text-sm text-amber-950">
              {result.concepts_still_needing_support.map((item, idx) => (
                <li key={`rem-${idx}`} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-amber-900/80">
              No remaining rubric gaps were reported.
            </p>
          )}
        </div>
      </div>

      {/* Evidence from New Answers */}
      <div className="space-y-2.5">
        <h4 className="text-sm font-semibold text-slate-900">
          Evidence from New Answers
        </h4>
        {result.evidence_from_new_answers.length > 0 ? (
          <ul className="space-y-2">
            {result.evidence_from_new_answers.map((ev, idx) => (
              <li
                key={`newev-${idx}`}
                className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-800"
              >
                {ev}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500">
            No specific evidence statements were extracted from the new answers.
          </p>
        )}
      </div>

      {/* Suggested Next Step & Uncertainty Notes */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-indigo-900">
            Suggested Next Step
          </h4>
          <p className="mt-2 text-xs leading-relaxed text-indigo-950">
            {result.recommended_next_step}
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-900">
            Uncertainty Notes
          </h4>
          {result.uncertainty_notes.length > 0 ? (
            <ul className="mt-2 space-y-1 text-xs leading-relaxed text-amber-950">
              {result.uncertainty_notes.map((note, idx) => (
                <li key={`runc-${idx}`}>• {note}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-amber-900">
              Confirm retention with an independent follow-up check.
            </p>
          )}
        </div>
      </div>

      <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
        {result.disclaimer}
      </p>
    </div>
  );
}
