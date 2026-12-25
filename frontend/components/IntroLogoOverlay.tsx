"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { LP_EASE } from "@/components/MotionProvider";

const STORAGE_KEY = "learnpulse_intro_seen_v1";

/**
 * Once-per-session editorial intro (<1.5s):
 * A pencil line draws the LearnPulse pulse mark, then lifts away cleanly.
 */
export function IntroLogoOverlay({ onDone }: { onDone?: () => void }) {
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduce) {
      onDone?.();
      return;
    }
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") {
        onDone?.();
        return;
      }
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // sessionStorage may be unavailable; still run once safely
    }

    setVisible(true);
    const exitTimer = window.setTimeout(() => {
      setVisible(false);
      onDone?.();
    }, 1050);

    return () => window.clearTimeout(exitTimer);
  }, [reduce, onDone]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="lp-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -18 }}
          transition={{ duration: 0.42, ease: LP_EASE }}
          aria-hidden="true"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#10261F]"
        >
          <div className="flex flex-col items-center gap-4">
            <svg
              width="76"
              height="48"
              viewBox="0 0 76 48"
              fill="none"
              className="text-[#F2B632]"
            >
              <motion.path
                d="M4 26 H19 L27 8 L38 40 L48 16 L54 26 H72"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.72, ease: LP_EASE }}
              />
            </svg>
            <motion.span
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.35, ease: LP_EASE }}
              className="font-display text-xl font-medium tracking-[-0.02em] text-[#F4EFE0]"
            >
              LearnPulse AI
            </motion.span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
