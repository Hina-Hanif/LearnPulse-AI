"use client";

import type {
  BarrierClassificationCode,
  BarrierComparisonResponse,
} from "@/lib/types";

interface ClassificationStyle {
  label: string;
  badgeClasses: string;
  borderClasses: string;
  barClasses: string;
}

const CLASSIFICATION_STYLES: Record<
  BarrierClassificationCode,
  ClassificationStyle
> = {
  concept_gap: {
    label: "Concept Gap",
    badgeClasses:
      "bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-200",
    borderClasses: "border-indigo-200",
    barClasses: "bg-indigo-600",
  },
  possible_format_barrier: {
    label: "Possible Format Barrier",
    badgeClasses: "bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200",
    borderClasses: "border-teal-200",
    barClasses: "bg-teal-600",
  },
  both: {
    label: "Both (Concept Gap & Possible Format Barrier)",
    badgeClasses:
      "bg-violet-50 text-violet-800 ring-1 ring-inset ring-violet-200",
    borderClasses: "border-violet-200",
    barClasses: "bg-violet-600",
  },
  unclear_teacher_review_required: {
    label: "Unclear — Teacher Review Required",
    badgeClasses:
      "bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-300",
    borderClasses: "border-amber-300",
    barClasses: "bg-amber-500",
  },
};

export function formatClassificationLabel(
  code: BarrierClassificationCode
): string {
  return CLASSIFICATION_STYLES[code].label;
}

interface BarrierAnalysisResultCardProps {
  result: BarrierComparisonResponse;
}

export function BarrierAnalysisResultCard({
  result,
}: BarrierAnalysisResultCardProps) {
  const style = CLASSIFICATION_STYLES[result.classification];

  return (
    <div
      className={`space-y-6 rounded-xl border ${style.borderClasses} bg-white p-5 sm:p-6`}
      aria-labelledby="barrier-result-heading"
    >
      {/* Header & Confidence */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start">
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Step 3 of 4 · Barrier Analysis Result
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <h3
              id="barrier-result-heading"
              className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-bold ${style.badgeClasses}`}
            >
              {style.label}
            </h3>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
              {result.classification}
            </span>
            {!result.questions_comparable && (
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                Comparability Flagged
              </span>
            )}
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            {result.short_explanation}
          </p>
        </div>

        <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:min-w-[175px]">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Evidence Confidence
          </span>
          <span className="mt-1 block text-2xl font-bold text-slate-900">
            {result.confidence_score}%
          </span>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full ${style.barClasses}`}
              style={{
                width: `${Math.max(0, Math.min(100, result.confidence_score))}%`,
              }}
            />
          </div>
          <span className="mt-1.5 block text-[11px] text-slate-500">
            Evidence clarity only — not diagnostic proof
          </span>
        </div>
      </div>

      {/* Side-by-side Evidence */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Original Answer Evidence
          </h4>
          {result.original_answer_evidence.length > 0 ? (
            <ul className="mt-2.5 space-y-2 text-sm text-slate-800">
              {result.original_answer_evidence.map((item, idx) => (
                <li
                  key={`orig-${idx}`}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed"
                >
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              No specific evidence statements returned for the original answer.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Alternative Answer Evidence
          </h4>
          {result.alternative_answer_evidence.length > 0 ? (
            <ul className="mt-2.5 space-y-2 text-sm text-slate-800">
              {result.alternative_answer_evidence.map((item, idx) => (
                <li
                  key={`alt-${idx}`}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed"
                >
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              No specific evidence statements returned for the alternative
              answer.
            </p>
          )}
        </div>
      </div>

      {/* Rubric Comparison Table */}
      <div className="space-y-2.5">
        <h4 className="text-sm font-semibold text-slate-900">
          Rubric Comparison
        </h4>
        {result.rubric_comparison.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Criterion</th>
                  <th className="px-4 py-2.5 font-semibold">Original Answer</th>
                  <th className="px-4 py-2.5 font-semibold">
                    Alternative Answer
                  </th>
                  <th className="px-4 py-2.5 font-semibold">Comparison Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                {result.rubric_comparison.map((row, idx) => (
                  <tr key={`${row.criterion_id}-${idx}`}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      {row.criterion_id}
                    </td>
                    <td className="px-4 py-2.5">{row.original_status}</td>
                    <td className="px-4 py-2.5">{row.alternative_status}</td>
                    <td className="px-4 py-2.5">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500">
            No criterion-by-criterion comparison rows were returned.
          </p>
        )}
      </div>

      {/* Uncertainty Notes & Teacher Review Recommendation */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-900">
            Uncertainty Notes & Limitations
          </h4>
          {result.uncertainty_notes.length > 0 ? (
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-amber-950">
              {result.uncertainty_notes.map((note, idx) => (
                <li key={`unc-${idx}`} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600"
                    aria-hidden="true"
                  />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-amber-900">
              Treat this classification as possible evidence subject to teacher
              confirmation.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-indigo-900">
            Teacher Review Recommendation
          </h4>
          <p className="mt-2 text-xs leading-relaxed text-indigo-950">
            {result.teacher_review_recommendation}
          </p>
        </div>
      </div>

      {/* Mandatory Non-Diagnostic Disclaimer */}
      <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
        {result.disclaimer}
      </p>
    </div>
  );
}
