"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

/** Shared editorial classroom easing: cubic-bezier(0.16, 1, 0.3, 1) */
export const LP_EASE = [0.16, 1, 0.3, 1] as const;

export const LP_DURATION = {
  micro: 0.3,
  standard: 0.8,
  hero: 1.2,
} as const;

/** Calm, non-bouncy spring used sparingly for active nav/stepper sliders */
export const LP_SPRING = {
  type: "spring" as const,
  stiffness: 320,
  damping: 36,
  mass: 0.95,
};

/** Controlled stamp settle (deliberate, zero bouncy overshoot) */
export const LP_STAMP_EASE = {
  duration: 0.36,
  ease: LP_EASE,
};

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: LP_DURATION.micro, ease: LP_EASE }}
    >
      {children}
    </MotionConfig>
  );
}
