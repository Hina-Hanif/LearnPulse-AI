"use client";

import { ScoreRing } from "@/components/ScoreRing";
import { getVerdictMeta, VerdictBadge } from "@/components/VerdictBadge";
import type {
  BarrierClassificationCode,
  BarrierComparisonResponse,
} from "@/lib/types";

export function formatClassificationLabel(
  code: BarrierClassificationCode
): string {
  return getVerdictMeta(code).label;
}

const RING_TONE_MAP: Record<
  BarrierClassificationCode,
  "green" | "concept" | "both" | "unclear"
> = {
  concept_gap: "concept",
  possible_format_barrier: "green",
  both: "both",
  unclear_teacher_review_required: "unclear",
};

export function BarrierAnalysisResultCard({
  result,
}: {
  result: BarrierComparisonResponse;
}) {
  const meta = getVerdictMeta(result.classification);

  return (
    <div
      className="lp-paper-sheet overflow-hidden"
      aria-labelledby="barrier-result-heading"
    >
      <div
        className="h-1.5 w-full"
        style={{ backgroundColor: meta.hex }}
        aria-hidden="true"
      />

      <div className="space-y-7 p-6 sm:p-8">
        {/* Stamp Verdict & Evidence Confidence Ring */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#E9E0CB] pb-6 sm:flex-row sm:items-center">
          <div className="max-w-2xl space-y-3">
            <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
              Barrier Analysis Result
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <div id="barrier-result-heading">
                <VerdictBadge
                  classification={result.classification}
                  variant="stamp"
                  animated
                />
              </div>
              {!result.questions_comparable && (
                <span className="rounded-full border border-[#B3322B]/35 bg-[#FBF1F0] px-3 py-1 text-[12px] font-semibold text-[#B3322B]">
                  Comparability Flagged
                </span>
              )}
            </div>
            <p className="text-[16px] leading-[1.65] text-[#15231D]">
              {result.short_explanation}
            </p>
          </div>

          <div className="shrink-0 self-start text-center sm:self-center">
            <ScoreRing
              score={result.confidence_score}
              maxScore={100}
              asPercent
              label="Evidence Clarity"
              tone={RING_TONE_MAP[result.classification]}
            />
            <p className="mt-1 max-w-[140px] text-[11px] text-[#55655C]">
              Not diagnostic proof
            </p>
          </div>
        </div>

        {/* Side-by-side Evidence */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[16px] border border-[#E9E0CB] bg-[#FAF6EC] p-5">
            <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
              Original Answer Evidence
            </h4>
            {result.original_answer_evidence.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {result.original_answer_evidence.map((item, idx) => (
                  <li
                    key={`orig-${idx}`}
                    className="rounded-[12px] border border-[#E9E0CB] bg-[#FFFDF8] px-3.5 py-2.5 text-[14px] leading-relaxed text-[#15231D]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[14px] text-[#55655C]">
                No specific evidence statements returned for the original answer.
              </p>
            )}
          </div>

          <div className="rounded-[16px] border border-[#1F6F5B]/30 bg-[#EEF5F2]/70 p-5">
            <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
              Alternative Answer Evidence
            </h4>
            {result.alternative_answer_evidence.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {result.alternative_answer_evidence.map((item, idx) => (
                  <li
                    key={`alt-${idx}`}
                    className="rounded-[12px] border border-[#1F6F5B]/20 bg-[#FFFDF8] px-3.5 py-2.5 text-[14px] leading-relaxed text-[#15231D]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[14px] text-[#55655C]">
                No specific evidence statements returned for the alternative
                answer.
              </p>
            )}
          </div>
        </div>

        {/* Rubric Comparison Table */}
        <div className="space-y-3">
          <h4 className="font-display text-[20px] font-medium text-[#15231D]">
            Rubric Comparison
          </h4>
          {result.rubric_comparison.length > 0 ? (
            <div className="overflow-x-auto rounded-[14px] border border-[#E9E0CB]">
              <table className="min-w-full divide-y divide-[#E9E0CB] text-left text-[14px]">
                <thead className="bg-[#FAF6EC] text-[#55655C]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Criterion</th>
                    <th className="px-4 py-3 font-semibold">Original Answer</th>
                    <th className="px-4 py-3 font-semibold">Alternative Answer</th>
                    <th className="px-4 py-3 font-semibold">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8D6] bg-[#FFFDF8] text-[#15231D]">
                  {result.rubric_comparison.map((row, idx) => (
                    <tr key={`${row.criterion_id}-${idx}`}>
                      <td className="px-4 py-3 font-semibold">{row.criterion_id}</td>
                      <td className="px-4 py-3">{row.original_status}</td>
                      <td className="px-4 py-3">{row.alternative_status}</td>
                      <td className="px-4 py-3 text-[#55655C]">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-[12px] border border-dashed border-[#CFC3A6] p-4 text-[14px] text-[#55655C]">
              No criterion-by-criterion comparison rows were returned.
            </p>
          )}
        </div>

        {/* Uncertainty & Teacher Review */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[16px] border border-[#7A4E00]/25 bg-[#FAF2E1]/80 p-5">
            <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#7A4E00]">
              Uncertainty Notes
            </h4>
            {result.uncertainty_notes.length > 0 ? (
              <ul className="mt-2.5 space-y-1.5 text-[14px] leading-relaxed text-[#593900]">
                {result.uncertainty_notes.map((note, idx) => (
                  <li key={`unc-${idx}`}>• {note}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[14px] text-[#593900]">
                Treat this signal as possible evidence subject to teacher review.
              </p>
            )}
          </div>

          <div className="rounded-[16px] border border-[#1F6F5B]/25 bg-[#EEF5F2]/80 p-5">
            <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
              Teacher Review Recommendation
            </h4>
            <p className="mt-2 text-[14px] leading-relaxed text-[#15231D]">
              {result.teacher_review_recommendation}
            </p>
          </div>
        </div>

        <p className="rounded-[12px] border border-[#E9E0CB] bg-[#FAF6EC] px-4 py-3 text-[13px] text-[#55655C]">
          {result.disclaimer}
        </p>
      </div>
    </div>
  );
}
