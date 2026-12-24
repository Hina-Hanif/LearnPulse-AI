"use client";

import Link from "next/link";
import { formatClassificationLabel } from "@/components/BarrierAnalysisResultCard";
import { formatImprovementStatusLabel } from "@/components/ReassessmentResultCard";
import { useSessionRecords } from "@/components/SessionContext";

export default function AssessmentHistoryPage() {
  const { records, clearRecords } = useSessionRecords();

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm text-indigo-950">
        <p className="font-semibold">
          Temporary In-Memory Session History (Demo MVP — No Database)
        </p>
        <p className="mt-1 text-xs leading-relaxed text-indigo-900 sm:text-sm">
          LearnPulse AI does not store student records in a database in this
          MVP. Assessments completed during this browser session appear below
          and will clear automatically when you refresh or close the page.
        </p>
      </div>

      {records.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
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
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            No assessments recorded in this session
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Completed worksheet assessments from the current session will be
            listed here for quick review. No fabricated or historical student
            records are displayed.
          </p>
          <div className="mt-6">
            <Link
              href="/assessment"
              className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              Go to Worksheet Assessment
            </Link>
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Current Session Assessments ({records.length})
            </h2>
            <button
              type="button"
              onClick={clearRecords}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Clear Session History
            </button>
          </div>

          <div className="space-y-4">
            {records.map((entry) => {
              const { assessment, selected_question } = entry.response;
              return (
                <article
                  key={entry.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          Live API Result
                        </span>
                        <span className="text-xs text-slate-500">
                          {entry.filename}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <time className="text-xs text-slate-500">
                          {new Date(entry.createdAt).toLocaleTimeString()}
                        </time>
                      </div>
                      <h3 className="mt-2 text-sm font-semibold text-slate-900">
                        {assessment.learning_objective}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        Question: {selected_question}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-right">
                      <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        Rubric Score
                      </span>
                      <span className="text-lg font-bold text-slate-900">
                        {assessment.score} / {assessment.max_score}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-700">
                    {assessment.summary}
                  </p>

                  {(entry.barrierComparison ||
                    entry.teacherDecision ||
                    entry.reassessmentResult ||
                    entry.interventionReview ||
                    entry.finalReview) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
                      {entry.barrierComparison && (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-200">
                          Barrier Analysis:{" "}
                          {formatClassificationLabel(
                            entry.barrierComparison.classification
                          )}{" "}
                          ({entry.barrierComparison.confidence_score}%)
                        </span>
                      )}
                      {entry.teacherDecision && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          {entry.teacherDecision.reviewed
                            ? "Teacher Reviewed"
                            : "Teacher Decision Saved"}
                          {entry.teacherDecision.furtherAssessmentRequired
                            ? " · Follow-up Flagged"
                            : ""}
                        </span>
                      )}
                      {entry.reassessmentResult && (
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                          Reassessment:{" "}
                          {formatImprovementStatusLabel(
                            entry.reassessmentResult.improvement_status
                          )}{" "}
                          ({entry.reassessmentResult.reassessment_score}/
                          {entry.reassessmentResult.reassessment_max_score})
                        </span>
                      )}
                      {entry.interventionReview && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                          {entry.interventionReview.reviewed
                            ? "Intervention Reviewed"
                            : "Intervention Notes Saved"}
                        </span>
                      )}
                      {entry.finalReview && (
                        <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-semibold text-white">
                          {entry.finalReview.workflowReviewed
                            ? "Complete Workflow Reviewed"
                            : "Final Notes Saved"}
                        </span>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
