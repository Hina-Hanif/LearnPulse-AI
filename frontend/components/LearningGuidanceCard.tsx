"use client";

import type { InterventionRecommendation } from "@/lib/types";

interface LearningGuidanceCardProps {
  recommendation: InterventionRecommendation;
}

export function LearningGuidanceCard({
  recommendation,
}: LearningGuidanceCardProps) {
  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Step 2 of 5
          </span>
          <h3 className="mt-0.5 text-base font-semibold text-slate-900">
            Personalized Learning Guidance
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Grounded in observed student responses and anchored to the approved
            learning objective.
          </p>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            recommendation.barrier_analysis_available
              ? "bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-200"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          {recommendation.barrier_analysis_available
            ? `Basis: ${recommendation.classification_basis}`
            : "Assessment-Only Basis"}
        </span>
      </div>

      {recommendation.barrier_analysis_note && (
        <div
          className={`rounded-lg border px-3.5 py-2.5 text-xs ${
            recommendation.barrier_analysis_available
              ? "border-indigo-200 bg-indigo-50/50 text-indigo-950"
              : "border-amber-200 bg-amber-50/70 text-amber-950"
          }`}
        >
          {recommendation.barrier_analysis_note}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Simple Explanation
          </h4>
          <p className="mt-2 text-sm leading-relaxed text-slate-800">
            {recommendation.simple_explanation ||
              recommendation.targeted_explanation}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Recommended Learning Activity
          </h4>
          <p className="mt-2 text-sm leading-relaxed text-slate-800">
            {recommendation.next_learning_activity}
          </p>
        </div>
      </div>

      {/* Step-by-step guidance */}
      {recommendation.step_by_step_guidance.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Step-by-Step Guidance
          </h4>
          <ol className="mt-3 space-y-2 text-sm text-slate-800">
            {recommendation.step_by_step_guidance.map((step, idx) => (
              <li key={`step-${idx}`} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                  {idx + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Expected Outcome & Reassessment Approach */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
            Expected Learning Outcome
          </h4>
          <p className="mt-2 text-sm leading-relaxed text-emerald-950">
            {recommendation.expected_learning_outcome}
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-indigo-900">
            Suggested Reassessment Approach
          </h4>
          <p className="mt-2 text-sm leading-relaxed text-indigo-950">
            {recommendation.reassessment_recommendation}
          </p>
        </div>
      </div>

      {/* Teacher Facilitation Note */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-700">
        <strong className="font-semibold text-slate-900">
          Teacher Guidance:
        </strong>{" "}
        {recommendation.teacher_guidance}
      </div>
    </div>
  );
}
