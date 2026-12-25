"use client";

import type { InterventionRecommendation } from "@/lib/types";

export function LearningGuidanceCard({
  recommendation,
}: {
  recommendation: InterventionRecommendation;
}) {
  return (
    <div className="lp-paper-sheet space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E9E0CB] pb-4">
        <div>
          <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
            Step 2 of 5
          </span>
          <h3 className="mt-1 font-display text-[22px] font-medium text-[#15231D]">
            Personalized Learning Guidance
          </h3>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-[12px] font-semibold ${
            recommendation.barrier_analysis_available
              ? "border-[#1F6F5B]/35 bg-[#EEF5F2] text-[#1F6F5B]"
              : "border-[#E9E0CB] bg-[#FAF6EC] text-[#55655C]"
          }`}
        >
          {recommendation.barrier_analysis_available
            ? `Basis: ${recommendation.classification_basis}`
            : "Assessment-Only Basis"}
        </span>
      </div>

      {recommendation.barrier_analysis_note && (
        <div
          className={`rounded-[12px] border px-4 py-3 text-[14px] ${
            recommendation.barrier_analysis_available
              ? "border-[#1F6F5B]/25 bg-[#EEF5F2]/70 text-[#15231D]"
              : "border-[#7A4E00]/25 bg-[#FAF2E1] text-[#593900]"
          }`}
        >
          {recommendation.barrier_analysis_note}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-5">
          <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
            Simple Explanation
          </h4>
          <p className="mt-2 text-[15px] leading-[1.65] text-[#15231D]">
            {recommendation.simple_explanation || recommendation.targeted_explanation}
          </p>
        </div>

        <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-5">
          <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
            Recommended Activity
          </h4>
          <p className="mt-2 text-[15px] leading-[1.65] text-[#15231D]">
            {recommendation.next_learning_activity}
          </p>
        </div>
      </div>

      {recommendation.step_by_step_guidance.length > 0 && (
        <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FFFDF8] p-5">
          <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
            Step-by-Step Guidance
          </h4>
          <ol className="mt-3 space-y-2.5 text-[15px] text-[#15231D]">
            {recommendation.step_by_step_guidance.map((step, idx) => (
              <li key={`step-${idx}`} className="flex items-start gap-3">
                <span className="lp-num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#183A2F] text-[12px] font-bold text-[#F4EFE0]">
                  {idx + 1}
                </span>
                <span className="leading-[1.6]">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-[14px] border border-[#1F6F5B]/30 bg-[#EEF5F2]/70 p-5">
          <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
            Expected Learning Outcome
          </h4>
          <p className="mt-2 text-[15px] text-[#15231D]">
            {recommendation.expected_learning_outcome}
          </p>
        </div>

        <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-5">
          <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
            Reassessment Approach
          </h4>
          <p className="mt-2 text-[15px] text-[#15231D]">
            {recommendation.reassessment_recommendation}
          </p>
        </div>
      </div>

      <div className="rounded-[12px] border border-[#E9E0CB] bg-[#FAF6EC] px-4 py-3 text-[14px] text-[#55655C]">
        <strong className="font-semibold text-[#15231D]">Teacher Guidance:</strong>{" "}
        {recommendation.teacher_guidance}
      </div>
    </div>
  );
}
