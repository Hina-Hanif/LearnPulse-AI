"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { LP_STAMP_EASE } from "@/components/MotionProvider";
import type { BarrierClassificationCode } from "@/lib/types";

export interface VerdictStyleMeta {
  code: BarrierClassificationCode;
  label: string;
  shortLabel: string;
  summary: string;
  hex: string;
  textClass: string;
  pillClass: string;
  stampClass: string;
  panelClass: string;
  icon: (className?: string) => ReactNode;
}

export const VERDICT_META: Record<BarrierClassificationCode, VerdictStyleMeta> =
  {
    concept_gap: {
      code: "concept_gap",
      label: "Concept Gap",
      shortLabel: "Concept Gap",
      summary:
        "Both responses point to the same missing idea or misconception.",
      hex: "#B3322B",
      textClass: "text-[#B3322B]",
      pillClass: "border-[#B3322B]/35 bg-[#FBF1F0] text-[#B3322B]",
      stampClass: "border-[#B3322B] bg-[#FFFDF8] text-[#B3322B]",
      panelClass: "border-[#B3322B]/30 bg-[#FBF1F0]/75",
      icon: (className = "h-4 w-4") => (
        <svg
          className={className}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
          />
        </svg>
      ),
    },
    possible_format_barrier: {
      code: "possible_format_barrier",
      label: "Possible Format Barrier",
      shortLabel: "Possible Format Barrier",
      summary:
        "Clearer understanding appears in the simpler wording — a signal for teacher review, never proof.",
      hex: "#1F6F5B",
      textClass: "text-[#1F6F5B]",
      pillClass: "border-[#1F6F5B]/35 bg-[#EEF5F2] text-[#1F6F5B]",
      stampClass: "border-[#1F6F5B] bg-[#FFFDF8] text-[#1F6F5B]",
      panelClass: "border-[#1F6F5B]/30 bg-[#EEF5F2]/80",
      icon: (className = "h-4 w-4") => (
        <svg
          className={className}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5"
          />
        </svg>
      ),
    },
    both: {
      code: "both",
      label: "Both",
      shortLabel: "Both",
      summary:
        "Simpler wording helps the student express more, while key conceptual gaps remain.",
      hex: "#7A4E00",
      textClass: "text-[#7A4E00]",
      pillClass: "border-[#7A4E00]/35 bg-[#FAF2E1] text-[#7A4E00]",
      stampClass: "border-[#7A4E00] bg-[#FFFDF8] text-[#7A4E00]",
      panelClass: "border-[#7A4E00]/30 bg-[#FAF2E1]/80",
      icon: (className = "h-4 w-4") => (
        <svg
          className={className}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.429 9.75L2.25 12l4.179 2.25m0-4.5l5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0l4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0l-5.571 3-5.571-3"
          />
        </svg>
      ),
    },
    unclear_teacher_review_required: {
      code: "unclear_teacher_review_required",
      label: "Unclear — Teacher Review",
      shortLabel: "Unclear",
      summary:
        "Questions are not comparable, evidence is brief, or signals conflict — routed to your judgment.",
      hex: "#4E5D6C",
      textClass: "text-[#4E5D6C]",
      pillClass: "border-[#4E5D6C]/35 bg-[#F1F3F5] text-[#4E5D6C]",
      stampClass: "border-[#4E5D6C] bg-[#FFFDF8] text-[#4E5D6C]",
      panelClass: "border-[#4E5D6C]/30 bg-[#F1F3F5]/80",
      icon: (className = "h-4 w-4") => (
        <svg
          className={className}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
          />
        </svg>
      ),
    },
  };

export function getVerdictMeta(
  classification: BarrierClassificationCode
): VerdictStyleMeta {
  return (
    VERDICT_META[classification] ?? VERDICT_META.unclear_teacher_review_required
  );
}

interface VerdictBadgeProps {
  classification: BarrierClassificationCode;
  variant?: "pill" | "stamp";
  size?: "sm" | "md" | "lg";
  animated?: boolean;
  className?: string;
}

export function VerdictBadge({
  classification,
  variant = "pill",
  size = "md",
  animated = false,
  className = "",
}: VerdictBadgeProps) {
  const meta = getVerdictMeta(classification);

  if (variant === "stamp") {
    const content = (
      <span
        className={`inline-flex items-center gap-2 rounded-[10px] border-2 px-3.5 py-2 shadow-sm ${meta.stampClass} ${className}`}
      >
        <span
          className="inline-flex items-center gap-2 border border-dashed px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-[0.1em] sm:text-[13px]"
          style={{ borderColor: `${meta.hex}66` }}
        >
          {meta.icon("h-4 w-4 shrink-0")}
          <span>{meta.label}</span>
        </span>
      </span>
    );

    if (!animated) return content;

    return (
      <motion.span
        initial={{ opacity: 0, scale: 1.25, rotate: -6 }}
        animate={{ opacity: 1, scale: 1, rotate: -2 }}
        transition={LP_STAMP_EASE}
        className="inline-block"
      >
        {content}
      </motion.span>
    );
  }

  const sizeClass =
    size === "sm"
      ? "px-2.5 py-0.5 text-xs gap-1.5"
      : size === "lg"
        ? "px-4 py-1.5 text-sm gap-2"
        : "px-3 py-1 text-xs gap-1.5";

  return (
    <span
      className={`inline-flex items-center rounded-full border font-semibold ${sizeClass} ${meta.pillClass} ${className}`}
    >
      {meta.icon(size === "lg" ? "h-4 w-4 shrink-0" : "h-3.5 w-3.5 shrink-0")}
      <span>{meta.label}</span>
    </span>
  );
}
