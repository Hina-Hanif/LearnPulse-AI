"use client";

import { motion } from "framer-motion";
import { LP_EASE } from "@/components/MotionProvider";

type RingTone = "green" | "concept" | "both" | "unclear" | "pencil";

const STROKE_MAP: Record<RingTone, string> = {
  green: "#1F6F5B",
  concept: "#B3322B",
  both: "#7A4E00",
  unclear: "#4E5D6C",
  pencil: "#F2B632",
};

interface ScoreRingProps {
  score: number;
  maxScore: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  tone?: RingTone;
  asPercent?: boolean;
}

export function ScoreRing({
  score,
  maxScore,
  size = 112,
  strokeWidth = 8,
  label = "Rubric score",
  tone = "green",
  asPercent = false,
}: ScoreRingProps) {
  const safeMax = maxScore > 0 ? maxScore : 0;
  const ratio = safeMax > 0 ? Math.max(0, Math.min(1, score / safeMax)) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className="inline-flex flex-col items-center"
      role="img"
      aria-label={
        asPercent
          ? `${label}: ${score}%`
          : `${label}: ${score} out of ${maxScore}`
      }
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E9E0CB"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={STROKE_MAP[tone]}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference * (1 - ratio) }}
            transition={{ duration: 0.9, ease: LP_EASE }}
          />
        </svg>
        <div
          className="absolute inset-0 flex flex-col items-center justify-center text-center"
          aria-hidden="true"
        >
          <span className="lp-num font-display text-2xl font-semibold leading-none text-[#15231D]">
            {asPercent ? `${score}%` : score}
          </span>
          {!asPercent && (
            <span className="lp-num mt-1 text-xs font-medium text-[#55655C]">
              of {maxScore}
            </span>
          )}
        </div>
      </div>
      {label && (
        <span className="mt-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#55655C]">
          {label}
        </span>
      )}
    </div>
  );
}
