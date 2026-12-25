"use client";

import { motion } from "framer-motion";
import type { ActiveWorkflowState } from "@/components/SessionContext";
import { LP_SPRING } from "@/components/MotionProvider";

export type FocusedStepKey =
  | "upload"
  | "setup"
  | "result"
  | "compare"
  | "support";

interface StepConfig {
  key: FocusedStepKey;
  number: number;
  label: string;
  done: boolean;
  unlocked: boolean;
  skipped?: boolean;
}

interface WorkflowProgressBarProps {
  workflow: ActiveWorkflowState;
  activeStep: FocusedStepKey;
  onSelectStep: (step: FocusedStepKey) => void;
  onResetSession: () => void;
}

export function WorkflowProgressBar({
  workflow,
  activeStep,
  onSelectStep,
  onResetSession,
}: WorkflowProgressBarProps) {
  const hasUpload = Boolean(workflow.extractedWorksheet);
  const hasAssessment = Boolean(workflow.analysisResult);
  const hasBarrier = Boolean(workflow.barrierResult);
  const hasIntervention = Boolean(workflow.interventionRecommendation);
  const hasFinalReview = Boolean(workflow.finalReview?.workflowReviewed);
  const barrierSkipped = hasIntervention && !hasBarrier;

  const steps: StepConfig[] = [
    {
      key: "upload",
      number: 1,
      label: "Upload",
      done: hasUpload,
      unlocked: true,
    },
    {
      key: "setup",
      number: 2,
      label: "Rubric & Answer",
      done: hasAssessment,
      unlocked: true,
    },
    {
      key: "result",
      number: 3,
      label: "Initial Result",
      done: hasAssessment,
      unlocked: hasAssessment,
    },
    {
      key: "compare",
      number: 4,
      label: "Compare",
      done: hasBarrier,
      unlocked: hasAssessment,
      skipped: barrierSkipped,
    },
    {
      key: "support",
      number: 5,
      label: "Support & Sign-Off",
      done: hasFinalReview,
      unlocked: hasAssessment,
    },
  ];

  const activeIdx = Math.max(
    0,
    steps.findIndex((s) => s.key === activeStep)
  );
  const progressPercent = (activeIdx / (steps.length - 1)) * 100;

  return (
    <nav
      aria-label="Assessment workflow steps"
      className="lp-paper-sheet p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="lp-num text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
            Step {activeIdx + 1} of {steps.length}
          </span>
          <span className="text-[13px] text-[#55655C]">
            Temporary session — earlier inputs stay saved as you move
          </span>
        </div>

        {(hasUpload || hasAssessment) && (
          <button
            type="button"
            onClick={onResetSession}
            className="rounded-full border border-[#E9E0CB] bg-[#FAF6EC] px-3.5 py-1.5 text-[12px] font-semibold text-[#15231D] hover:bg-[#EFE8D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6F5B]"
          >
            Start New Session
          </button>
        )}
      </div>

      {/* Animated Progress Track */}
      <div className="relative mb-4 hidden h-[3px] w-full overflow-hidden rounded-full bg-[#EFE8D6] sm:block">
        <motion.div
          className="h-full rounded-full bg-[#1F6F5B]"
          initial={false}
          animate={{ width: `${progressPercent}%` }}
          transition={LP_SPRING}
        />
      </div>

      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {steps.map((step) => {
          const isCurrent = step.key === activeStep;
          return (
            <li key={step.key}>
              <button
                type="button"
                disabled={!step.unlocked}
                onClick={() => onSelectStep(step.key)}
                aria-current={isCurrent ? "step" : undefined}
                className={`relative flex w-full items-center gap-2.5 rounded-[12px] border px-3 py-2.5 text-left text-[13px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6F5B] disabled:cursor-not-allowed disabled:opacity-50 ${
                  isCurrent
                    ? "border-[#183A2F] bg-[#183A2F] font-semibold text-[#F4EFE0]"
                    : step.done
                      ? "border-[#1F6F5B]/35 bg-[#EEF5F2] font-semibold text-[#1F6F5B] hover:bg-[#DCEBE3]"
                      : step.unlocked
                        ? "border-[#E9E0CB] bg-[#FAF6EC] font-medium text-[#15231D] hover:bg-[#EFE8D6]"
                        : "border-[#E9E0CB] bg-[#FAF6EC]/60 font-medium text-[#55655C]"
                }`}
              >
                <span
                  className={`lp-num flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    isCurrent
                      ? "bg-[#F2B632] text-[#10261F]"
                      : step.done
                        ? "bg-[#1F6F5B] text-[#FFFDF8]"
                        : "border border-[#CFC3A6] bg-[#FFFDF8] text-[#55655C]"
                  }`}
                >
                  {step.done && !isCurrent ? "✓" : step.number}
                </span>
                <span className="truncate">
                  {step.label}
                  {step.skipped ? " (Skip)" : ""}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
