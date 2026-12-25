"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { LP_EASE } from "@/components/MotionProvider";

interface LoadingStateProps {
  title: string;
  description?: string;
  /** Real XHR upload progress only — never fabricated percentages. */
  progress?: number | null;
  stages?: string[];
}

export function LoadingState({
  title,
  description,
  progress,
  stages,
}: LoadingStateProps) {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    setStageIndex(0);
    if (!stages || stages.length <= 1) return;
    const id = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1 < stages.length ? prev + 1 : prev));
    }, 2400);
    return () => window.clearInterval(id);
  }, [stages]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: LP_EASE }}
      className="relative overflow-hidden rounded-[20px] border border-[#E9E0CB] bg-[#FFFDF8] p-5 shadow-sheet"
      role="status"
      aria-live="polite"
    >
      {/* Top pencil progress glide (indeterminate, transform only) */}
      <div
        className="absolute inset-x-0 top-0 h-[3px] overflow-hidden bg-[#EFE8D6]"
        aria-hidden="true"
      >
        <motion.div
          className="h-full w-1/3 bg-[#1F6F5B]"
          initial={{ x: "-100%" }}
          animate={{ x: "320%" }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="flex items-start gap-4 pt-1">
        <div
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E9E0CB] bg-[#FAF6EC]"
          aria-hidden="true"
        >
          <svg
            className="h-4 w-4 animate-spin text-[#1F6F5B]"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className="opacity-90"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
            />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-semibold text-[#15231D]">{title}</p>
          {description && (
            <p className="mt-1 text-sm text-[#55655C]">{description}</p>
          )}

          {stages && stages.length > 0 && (
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap gap-2">
                {stages.map((label, idx) => {
                  const done = idx < stageIndex;
                  const active = idx === stageIndex;
                  return (
                    <span
                      key={label}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-medium ${
                        active
                          ? "border-[#1F6F5B]/45 bg-[#EEF5F2] text-[#1F6F5B]"
                          : done
                            ? "border-[#1F6F5B]/25 bg-[#FAF6EC] text-[#1F6F5B]"
                            : "border-[#E9E0CB] bg-[#FAF6EC] text-[#55655C]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          active
                            ? "bg-[#1F6F5B]"
                            : done
                              ? "bg-[#1F6F5B]/60"
                              : "bg-[#B8B09C]"
                        }`}
                        aria-hidden="true"
                      />
                      {label}
                    </span>
                  );
                })}
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={stages[stageIndex]}
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.2 }}
                  className="lp-margin-note text-lg text-[#1F6F5B]"
                >
                  {stages[stageIndex]}...
                </motion.p>
              </AnimatePresence>
            </div>
          )}

          {typeof progress === "number" && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1F6F5B]">
                <span>Uploading worksheet</span>
                <span className="lp-num">{progress}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E9E0CB]">
                <div
                  className="h-full rounded-full bg-[#1F6F5B] transition-all duration-150"
                  style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
