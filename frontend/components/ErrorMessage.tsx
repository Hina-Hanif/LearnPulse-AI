"use client";

import { motion } from "framer-motion";
import { LP_EASE } from "@/components/MotionProvider";

interface ErrorMessageProps {
  title: string;
  message: string;
  code?: string;
  onDismiss?: () => void;
}

export function ErrorMessage({
  title,
  message,
  code,
  onDismiss,
}: ErrorMessageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: LP_EASE }}
      className="relative overflow-hidden rounded-[16px] border border-[#B3322B]/35 bg-[#FBF1F0] p-4 pl-5 text-[#15231D]"
      role="alert"
    >
      <span
        className="absolute inset-y-0 left-0 w-1 bg-[#B3322B]"
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <svg
            className="mt-0.5 h-5 w-5 shrink-0 text-[#B3322B]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
            />
          </svg>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-bold text-[#B3322B]">{title}</h3>
              {code && (
                <span className="rounded border border-[#B3322B]/25 bg-[#FFFDF8] px-2 py-0.5 font-mono text-[11px] font-medium text-[#B3322B]">
                  {code}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-[#5C1F1C]">
              {message}
            </p>
          </div>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg p-1.5 text-[#B3322B] transition-colors hover:bg-[#B3322B]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6F5B]"
            aria-label="Dismiss error message"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>
    </motion.div>
  );
}
