"use client";

import { useState, type FormEvent } from "react";
import { formatClassificationLabel } from "@/components/BarrierAnalysisResultCard";
import { formatImprovementStatusLabel } from "@/components/ReassessmentResultCard";
import type { ActiveWorkflowState } from "@/components/SessionContext";
import type { FinalWorkflowReviewRecord } from "@/lib/types";

interface FinalTeacherReviewCardProps {
  workflow: ActiveWorkflowState;
  onSaveFinalReview: (record: FinalWorkflowReviewRecord) => void;
}

export function FinalTeacherReviewCard({
  workflow,
  onSaveFinalReview,
}: FinalTeacherReviewCardProps) {
  const analysisResult = workflow.analysisResult;
  const recommendation = workflow.interventionRecommendation;
  const reassessment = workflow.reassessmentResult;
  const barrier = workflow.barrierResult;

  const existingNotes = [
    workflow.barrierDecision?.notes,
    workflow.interventionReview?.notes,
  ]
    .filter(Boolean)
    .join("\n");

  const [workflowReviewed, setWorkflowReviewed] = useState<boolean>(
    workflow.finalReview?.workflowReviewed ?? false
  );
  const [furtherPracticeRecommended, setFurtherPracticeRecommended] =
    useState<boolean>(
      workflow.finalReview?.furtherPracticeRecommended ??
        workflow.interventionReview?.recommendFurtherPractice ??
        false
    );
  const [anotherReassessmentRecommended, setAnotherReassessmentRecommended] =
    useState<boolean>(
      workflow.finalReview?.anotherReassessmentRecommended ??
        workflow.interventionReview?.anotherReassessmentNeeded ??
        workflow.barrierDecision?.furtherAssessmentRequired ??
        false
    );
  const [consolidatedNotes, setConsolidatedNotes] = useState<string>(
    workflow.finalReview?.consolidatedNotes ?? existingNotes
  );

  if (!analysisResult) {
    return null;
  }

  const totalPracticeQuestions =
    recommendation?.practice_questions.length ?? 0;
  const answeredPracticeCount = Object.values(workflow.practiceAnswers).filter(
    (v) => v.trim().length > 0
  ).length;

  const remainingGaps =
    reassessment?.concepts_still_needing_support ??
    recommendation?.concepts_needing_improvement ??
    analysisResult.assessment.concepts_missing;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSaveFinalReview({
      workflowReviewed,
      furtherPracticeRecommended,
      anotherReassessmentRecommended,
      consolidatedNotes: consolidatedNotes.trim(),
      completedAt: new Date().toISOString(),
    });
  };

  return (
    <section
      id="stage-final-review"
      aria-labelledby="final-review-heading"
      className="space-y-6 rounded-2xl border border-slate-300 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white">
            Stage 10 · Final Teacher Review
          </span>
          <h2
            id="final-review-heading"
            className="mt-2 text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
          >
            Consolidated Session Summary &amp; Final Sign-Off
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Review every stage from worksheet upload through reassessment before
            recording your final instructional decision.
          </p>
        </div>

        {workflow.finalReview && (
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
            {workflow.finalReview.workflowReviewed
              ? "Complete Workflow Reviewed"
              : "Final Notes Saved"}{" "}
            ({new Date(workflow.finalReview.completedAt).toLocaleTimeString()})
          </span>
        )}
      </div>

      {/* Consolidated Summary Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Worksheet & Selected Question */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Worksheet &amp; Selected Question
          </h3>
          <p className="mt-1 text-xs font-medium text-indigo-700">
            {analysisResult.worksheet.filename} (
            {analysisResult.worksheet.page_count}{" "}
            {analysisResult.worksheet.page_count === 1 ? "page" : "pages"})
          </p>
          <p className="mt-1.5 text-sm text-slate-800">
            {analysisResult.selected_question}
          </p>
        </div>

        {/* Initial Assessment Summary */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Initial Assessment Summary
            </h3>
            <span className="rounded bg-white px-2 py-0.5 text-xs font-bold text-slate-900 ring-1 ring-slate-200">
              {analysisResult.assessment.score} /{" "}
              {analysisResult.assessment.max_score}
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-800">
            {analysisResult.assessment.summary}
          </p>
        </div>

        {/* Barrier Classification */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Barrier Classification
          </h3>
          {barrier ? (
            <div className="mt-2 space-y-1.5">
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-200">
                {formatClassificationLabel(barrier.classification)} (
                {barrier.confidence_score}%)
              </span>
              <p className="text-xs leading-relaxed text-slate-700">
                {barrier.short_explanation}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-600">
              Skipped — Barrier analysis was not performed in this session.
            </p>
          )}
        </div>

        {/* Personalized Intervention Summary */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Personalized Intervention Summary
          </h3>
          {recommendation ? (
            <div className="mt-2 space-y-1.5 text-xs text-slate-700">
              <p className="font-medium text-slate-900">
                {recommendation.next_learning_activity}
              </p>
              <p>
                Practice completion:{" "}
                <strong className="text-slate-900">
                  {answeredPracticeCount} of {totalPracticeQuestions}
                </strong>{" "}
                practice questions answered
              </p>
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-600">
              Not yet generated.
            </p>
          )}
        </div>

        {/* Reassessment Result */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Reassessment Result
            </h3>
            {reassessment && (
              <span className="rounded bg-white px-2 py-0.5 text-xs font-bold text-indigo-800 ring-1 ring-indigo-200">
                {reassessment.reassessment_score} /{" "}
                {reassessment.reassessment_max_score}
              </span>
            )}
          </div>
          {reassessment ? (
            <div className="mt-2 space-y-1.5">
              <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                {formatImprovementStatusLabel(reassessment.improvement_status)}
              </span>
              <p className="text-xs leading-relaxed text-slate-700">
                {reassessment.comparison_with_original}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-600">
              Reassessment has not been evaluated yet.
            </p>
          )}
        </div>

        {/* Remaining Learning Gaps */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-amber-900">
            Remaining Learning Gaps
          </h3>
          {remainingGaps.length > 0 ? (
            <ul className="mt-2 space-y-1 text-xs text-amber-950">
              {remainingGaps.map((gap, idx) => (
                <li key={`fgap-${idx}`}>• {gap}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-amber-900/80">
              No remaining conceptual gaps reported.
            </p>
          )}
        </div>
      </div>

      {/* Final Sign-Off Form */}
      <form onSubmit={handleSubmit} className="space-y-4 border-t border-slate-200 pt-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2.5">
            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <input
                type="checkbox"
                checked={workflowReviewed}
                onChange={(e) => setWorkflowReviewed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs text-slate-800">
                <strong className="block font-semibold text-slate-900">
                  Mark complete workflow as reviewed
                </strong>
                Confirm final review of assessment, barrier findings,
                intervention, and reassessment evidence.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <input
                type="checkbox"
                checked={furtherPracticeRecommended}
                onChange={(e) =>
                  setFurtherPracticeRecommended(e.target.checked)
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs text-slate-800">
                <strong className="block font-semibold text-slate-900">
                  Further practice recommended
                </strong>
                Student would benefit from additional guided practice.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <input
                type="checkbox"
                checked={anotherReassessmentRecommended}
                onChange={(e) =>
                  setAnotherReassessmentRecommended(e.target.checked)
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs text-slate-800">
                <strong className="block font-semibold text-slate-900">
                  Another reassessment recommended
                </strong>
                Schedule an independent follow-up check in a future lesson.
              </span>
            </label>
          </div>

          <div>
            <label
              htmlFor="final-consolidated-teacher-notes"
              className="block text-xs font-semibold text-slate-700"
            >
              Final Consolidated Teacher Notes
            </label>
            <textarea
              id="final-consolidated-teacher-notes"
              rows={5}
              maxLength={1500}
              value={consolidatedNotes}
              onChange={(e) => setConsolidatedNotes(e.target.value)}
              placeholder="Summarize final instructional takeaways and classroom follow-up..."
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-500">
            Temporary session notice: All workflow results and teacher decisions
            exist only in the current browser session and will not persist after
            a page refresh or backend restart.
          </p>
          <button
            type="submit"
            className="inline-flex items-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            Save Final Teacher Review
          </button>
        </div>
      </form>
    </section>
  );
}
