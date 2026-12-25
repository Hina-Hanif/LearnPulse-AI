"use client";

import { useState, type FormEvent } from "react";
import { formatClassificationLabel } from "@/components/BarrierAnalysisResultCard";
import { formatImprovementStatusLabel } from "@/components/ReassessmentResultCard";
import type { ActiveWorkflowState } from "@/components/SessionContext";
import type { FinalWorkflowReviewRecord } from "@/lib/types";

export function FinalTeacherReviewCard({
  workflow,
  onSaveFinalReview,
}: {
  workflow: ActiveWorkflowState;
  onSaveFinalReview: (record: FinalWorkflowReviewRecord) => void;
}) {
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

  const [workflowReviewed, setWorkflowReviewed] = useState(
    workflow.finalReview?.workflowReviewed ?? false
  );
  const [furtherPracticeRecommended, setFurtherPracticeRecommended] = useState(
    workflow.finalReview?.furtherPracticeRecommended ??
      workflow.interventionReview?.recommendFurtherPractice ??
      false
  );
  const [anotherReassessmentRecommended, setAnotherReassessmentRecommended] =
    useState(
      workflow.finalReview?.anotherReassessmentRecommended ??
        workflow.interventionReview?.anotherReassessmentNeeded ??
        workflow.barrierDecision?.furtherAssessmentRequired ??
        false
    );
  const [consolidatedNotes, setConsolidatedNotes] = useState(
    workflow.finalReview?.consolidatedNotes ?? existingNotes
  );

  if (!analysisResult) return null;

  const totalPractice = recommendation?.practice_questions.length ?? 0;
  const answeredPractice = Object.values(workflow.practiceAnswers).filter(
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
      className="lp-paper-sheet overflow-hidden border-[#183A2F]/35"
    >
      <div className="bg-[#183A2F] px-6 py-5 text-[#F4EFE0] sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#F2B632]">
              Final Teacher Review
            </span>
            <h2
              id="final-review-heading"
              className="mt-1 font-display text-[26px] font-medium text-[#F4EFE0] sm:text-[30px]"
            >
              Consolidated Session Sign-Off
            </h2>
          </div>

          {workflow.finalReview && (
            <span className="rounded-full bg-[#F2B632] px-3.5 py-1 text-[12px] font-bold text-[#10261F]">
              {workflow.finalReview.workflowReviewed
                ? "Workflow Signed Off"
                : "Notes Saved"}{" "}
              ({new Date(workflow.finalReview.completedAt).toLocaleTimeString()})
            </span>
          )}
        </div>
      </div>

      <div className="space-y-6 p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
              Worksheet &amp; Question
            </h3>
            <p className="mt-1 text-[13px] font-semibold text-[#1F6F5B]">
              {analysisResult.worksheet.filename}
            </p>
            <p className="mt-1.5 text-[15px] text-[#15231D]">
              {analysisResult.selected_question}
            </p>
          </div>

          <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
                Initial Assessment
              </h3>
              <span className="lp-num rounded-full border border-[#E9E0CB] bg-[#FFFDF8] px-2.5 py-0.5 text-[12px] font-bold text-[#15231D]">
                {analysisResult.assessment.score} / {analysisResult.assessment.max_score}
              </span>
            </div>
            <p className="mt-2 text-[14px] text-[#15231D]">
              {analysisResult.assessment.summary}
            </p>
          </div>

          <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
              Barrier Classification
            </h3>
            {barrier ? (
              <div className="mt-2 space-y-1">
                <span className="inline-flex rounded-full border border-[#1F6F5B]/35 bg-[#EEF5F2] px-3 py-0.5 text-[12px] font-semibold text-[#1F6F5B]">
                  {formatClassificationLabel(barrier.classification)} ({barrier.confidence_score}%)
                </span>
                <p className="text-[13px] text-[#55655C]">{barrier.short_explanation}</p>
              </div>
            ) : (
              <p className="mt-2 text-[14px] text-[#55655C]">
                Skipped in this session.
              </p>
            )}
          </div>

          <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
                Practice &amp; Reassessment
              </h3>
              {reassessment && (
                <span className="lp-num rounded-full border border-[#1F6F5B]/30 bg-[#EEF5F2] px-2.5 py-0.5 text-[12px] font-bold text-[#1F6F5B]">
                  {reassessment.reassessment_score} / {reassessment.reassessment_max_score}
                </span>
              )}
            </div>
            <p className="mt-2 text-[14px] text-[#15231D]">
              Practice answered:{" "}
              <strong className="lp-num">
                {answeredPractice} of {totalPractice}
              </strong>
            </p>
            {reassessment && (
              <p className="mt-1 text-[13px] font-semibold text-[#1F6F5B]">
                Status: {formatImprovementStatusLabel(reassessment.improvement_status)}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-[14px] border border-[#7A4E00]/25 bg-[#FAF2E1]/80 p-4">
          <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#7A4E00]">
            Remaining Learning Gaps
          </h3>
          {remainingGaps.length > 0 ? (
            <ul className="mt-2 space-y-1 text-[14px] text-[#593900]">
              {remainingGaps.map((gap, i) => (
                <li key={`fgap-${i}`}>• {gap}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[14px] text-[#593900]">
              No remaining conceptual gaps reported.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 border-t border-[#E9E0CB] pt-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2.5">
              {[
                {
                  checked: workflowReviewed,
                  onChange: setWorkflowReviewed,
                  label: "Mark complete workflow as reviewed",
                },
                {
                  checked: furtherPracticeRecommended,
                  onChange: setFurtherPracticeRecommended,
                  label: "Further practice recommended",
                },
                {
                  checked: anotherReassessmentRecommended,
                  onChange: setAnotherReassessmentRecommended,
                  label: "Another reassessment recommended",
                },
              ].map((opt) => (
                <label
                  key={opt.label}
                  className="flex cursor-pointer items-center gap-3 rounded-[12px] border border-[#E9E0CB] bg-[#FAF6EC] px-4 py-3 text-[14px] font-medium text-[#15231D]"
                >
                  <input
                    type="checkbox"
                    checked={opt.checked}
                    onChange={(e) => opt.onChange(e.target.checked)}
                    className="h-4 w-4 accent-[#1F6F5B]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <div>
              <label
                htmlFor="final-consolidated-teacher-notes"
                className="block text-[13px] font-semibold text-[#15231D]"
              >
                Final Consolidated Notes
              </label>
              <textarea
                id="final-consolidated-teacher-notes"
                rows={4}
                maxLength={1500}
                value={consolidatedNotes}
                onChange={(e) => setConsolidatedNotes(e.target.value)}
                placeholder="Summarize your final instructional takeaways..."
                className="lp-input mt-1.5"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E0CB] pt-4">
            <p className="text-[13px] text-[#55655C]">
              Temporary session notice: data clears after page refresh or server
              restart.
            </p>
            <button type="submit" className="lp-btn-green">
              Save Final Teacher Review
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
