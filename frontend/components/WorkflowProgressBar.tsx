"use client";

import type { ActiveWorkflowState } from "@/components/SessionContext";

interface StageItem {
  number: number;
  label: string;
  anchor: string;
  status: "completed" | "skipped" | "available" | "locked";
}

interface WorkflowProgressBarProps {
  workflow: ActiveWorkflowState;
  onResetSession: () => void;
}

export function WorkflowProgressBar({
  workflow,
  onResetSession,
}: WorkflowProgressBarProps) {
  const hasUpload = Boolean(workflow.extractedWorksheet);
  const hasAssessment = Boolean(workflow.analysisResult);
  const hasAltQuestion =
    workflow.editedAlternativeQuestion.trim().length > 0;
  const hasAltAnswer = workflow.alternativeAnswer.trim().length > 0;
  const hasBarrier = Boolean(workflow.barrierResult);
  const hasIntervention = Boolean(workflow.interventionRecommendation);
  const hasPracticeQs =
    (workflow.interventionRecommendation?.practice_questions.length ?? 0) === 3;
  const answeredPracticeCount = Object.values(workflow.practiceAnswers).filter(
    (v) => v.trim().length > 0
  ).length;
  const hasPracticeAnswers = hasPracticeQs && answeredPracticeCount > 0;
  const hasReassessment = Boolean(workflow.reassessmentResult);
  const hasFinalReview = Boolean(workflow.finalReview?.workflowReviewed);

  const barrierSkipped = hasIntervention && !hasBarrier;

  const stages: StageItem[] = [
    {
      number: 1,
      label: "Worksheet Upload",
      anchor: "#stage-upload",
      status: hasUpload ? "completed" : "available",
    },
    {
      number: 2,
      label: "Initial Assessment",
      anchor: "#stage-assessment",
      status: hasAssessment ? "completed" : hasUpload ? "available" : "locked",
    },
    {
      number: 3,
      label: "Alternative Format",
      anchor: "#stage-barrier",
      status: hasAltQuestion
        ? "completed"
        : barrierSkipped
          ? "skipped"
          : hasAssessment
            ? "available"
            : "locked",
    },
    {
      number: 4,
      label: "Alternative Answer",
      anchor: "#stage-barrier",
      status: hasAltAnswer
        ? "completed"
        : barrierSkipped
          ? "skipped"
          : hasAltQuestion
            ? "available"
            : "locked",
    },
    {
      number: 5,
      label: "Barrier Analysis",
      anchor: "#stage-barrier",
      status: hasBarrier
        ? "completed"
        : barrierSkipped
          ? "skipped"
          : hasAltAnswer
            ? "available"
            : "locked",
    },
    {
      number: 6,
      label: "Intervention",
      anchor: "#stage-intervention",
      status: hasIntervention
        ? "completed"
        : hasAssessment
          ? "available"
          : "locked",
    },
    {
      number: 7,
      label: "3 Practice Qs",
      anchor: "#stage-intervention",
      status: hasPracticeQs
        ? "completed"
        : hasIntervention
          ? "available"
          : "locked",
    },
    {
      number: 8,
      label: "Practice Answers",
      anchor: "#stage-intervention",
      status: hasPracticeAnswers
        ? "completed"
        : hasPracticeQs
          ? "available"
          : "locked",
    },
    {
      number: 9,
      label: "Reassessment",
      anchor: "#stage-intervention",
      status: hasReassessment
        ? "completed"
        : hasPracticeAnswers
          ? "available"
          : "locked",
    },
    {
      number: 10,
      label: "Final Review",
      anchor: "#stage-final-review",
      status: hasFinalReview
        ? "completed"
        : hasIntervention
          ? "available"
          : "locked",
    },
  ];

  const completedCount = stages.filter((s) => s.status === "completed").length;

  return (
    <nav
      aria-label="Assessment workflow stages"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            End-to-End Assessment Workflow
          </h2>
          <p className="text-xs text-slate-500">
            {completedCount} of 10 stages completed in this session · Session
            state is temporary (no database)
          </p>
        </div>

        {(hasUpload || hasAssessment) && (
          <button
            type="button"
            onClick={onResetSession}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Start New Session
          </button>
        )}
      </div>

      <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {stages.map((stage) => {
          const isInteractive = stage.status !== "locked";
          const pillStyles =
            stage.status === "completed"
              ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
              : stage.status === "skipped"
                ? "border-slate-200 bg-slate-100/80 text-slate-600"
                : stage.status === "available"
                  ? "border-indigo-200 bg-indigo-50/50 text-indigo-900"
                  : "border-slate-200 bg-slate-50 text-slate-400";

          const badgeStyles =
            stage.status === "completed"
              ? "bg-emerald-600 text-white"
              : stage.status === "skipped"
                ? "bg-slate-400 text-white"
                : stage.status === "available"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-200 text-slate-500";

          const content = (
            <div
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${pillStyles}`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${badgeStyles}`}
              >
                {stage.status === "completed" ? "✓" : stage.number}
              </span>
              <span className="truncate font-medium">
                {stage.label}
                {stage.status === "skipped" ? " (Skipped)" : ""}
              </span>
            </div>
          );

          return (
            <li key={stage.number}>
              {isInteractive ? (
                <a
                  href={stage.anchor}
                  className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  {content}
                </a>
              ) : (
                content
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
