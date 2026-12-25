"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { LP_EASE } from "@/components/MotionProvider";
import { VERDICT_META } from "@/components/VerdictBadge";
import type { BarrierClassificationCode } from "@/lib/types";

interface VerdictExample {
  code: BarrierClassificationCode;
  original: string;
  simpler: string;
  finding: string;
  nextStep: string;
}

const EXAMPLES: VerdictExample[] = [
  {
    code: "concept_gap",
    original: "Plants breathe in sunlight to stay warm.",
    simpler: "Sunlight warms up the leaves so they don't freeze.",
    finding:
      "Both wording formats show the same misconception: sunlight as warmth rather than energy used to build glucose.",
    nextStep:
      "Reteach the core energy-to-food link with a short visual example and three guided checks.",
  },
  {
    code: "possible_format_barrier",
    original: "Plants use sunlight in leaves.",
    simpler:
      "Sunlight gives the leaf energy. The leaf combines water and carbon dioxide to make glucose.",
    finding:
      "Clearer understanding appears in simpler English — a signal that dense wording may have held back the answer.",
    nextStep:
      "Check understanding orally once to confirm, then practice answering grade-level prompts.",
  },
  {
    code: "both",
    original: "Leaves take sun and water.",
    simpler:
      "Sunlight gives energy to the leaf to turn water into oxygen.",
    finding:
      "Simpler wording surfaced the energy idea, yet the link to glucose production is still missing.",
    nextStep:
      "Reinforce the missing product concept while offering structured sentence stems.",
  },
  {
    code: "unclear_teacher_review_required",
    original: "Sun.",
    simpler: "I'm not sure.",
    finding:
      "There is too little evidence across both attempts to draw a responsible conclusion.",
    nextStep:
      "Pause automatic conclusions and check in directly with the student during class.",
  },
];

/**
 * Paper section (#FAF6EC): Four large interactive verdict stamps.
 * Selecting one swaps the illustrative classroom example and next step.
 */
export function LandingVerdictsSection() {
  const prefersReduced = useReducedMotion();
  const [selected, setSelected] = useState<BarrierClassificationCode>(
    "possible_format_barrier"
  );

  const activeExample =
    EXAMPLES.find((e) => e.code === selected) ?? EXAMPLES[1];
  const meta = VERDICT_META[selected];

  return (
    <section
      aria-labelledby="verdicts-heading"
      className="relative bg-[#FAF6EC] py-24 text-[#15231D] sm:py-32 lg:py-40"
    >
      <div aria-hidden="true" className="lp-grain-overlay absolute inset-0" />

      <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#55655C]">
              Four honest outcomes
            </p>
            <h2
              id="verdicts-heading"
              style={{ fontSize: "clamp(2.2rem, 4.4vw, 4.2rem)" }}
              className="mt-2 font-display font-medium leading-[1.04] tracking-[-0.03em] text-[#15231D]"
            >
              Every comparison ends with clarity, not guesswork.
            </h2>
          </div>
          <span className="inline-flex self-start rounded-full border border-[#E9E0CB] bg-[#FFFDF8] px-3.5 py-1 text-[12px] font-semibold text-[#55655C] lg:self-end">
            Illustrative example — select a stamp
          </span>
        </div>

        {/* Interactive Stamp Selector */}
        <div
          role="tablist"
          aria-label="Inspect the four verdict types"
          className="mt-12 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {EXAMPLES.map((item) => {
            const m = VERDICT_META[item.code];
            const active = selected === item.code;
            return (
              <button
                key={item.code}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSelected(item.code)}
                className={`group flex items-center gap-3 rounded-[16px] border-2 p-4 text-left transition-all duration-300 ease-classroom focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6F5B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF6EC] ${
                  active
                    ? "bg-[#FFFDF8] shadow-sheet"
                    : "border-[#E9E0CB] bg-[#F5EFE0]/70 hover:bg-[#FFFDF8]"
                }`}
                style={{ borderColor: active ? m.hex : undefined }}
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border"
                  style={{
                    borderColor: `${m.hex}55`,
                    color: m.hex,
                    backgroundColor: active ? `${m.hex}12` : "#FFFDF8",
                  }}
                >
                  {m.icon("h-5 w-5")}
                </span>
                <span
                  className={`font-display text-[17px] font-medium leading-tight ${m.textClass}`}
                >
                  {m.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Example Sheet */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selected}
            role="tabpanel"
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.38, ease: LP_EASE }}
            className="lp-paper-sheet mt-8 overflow-hidden"
          >
            {/* Accent rule matching active verdict */}
            <div
              className="h-1 w-full"
              style={{ backgroundColor: meta.hex }}
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 gap-8 p-7 sm:p-10 lg:grid-cols-12 lg:gap-12">
              {/* Left: Side-by-side illustrative answers */}
              <div className="space-y-4 lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-[10px] border-2 px-3 py-1.5" style={{ borderColor: meta.hex, color: meta.hex }}>
                  {meta.icon("h-4 w-4")}
                  <span className="text-[12px] font-extrabold uppercase tracking-[0.1em]">
                    {meta.label}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-5">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
                      Original wording answer
                    </span>
                    <p className="mt-2 text-[16px] italic leading-[1.6] text-[#15231D]">
                      &ldquo;{activeExample.original}&rdquo;
                    </p>
                  </div>
                  <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-5">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
                      Simpler English answer
                    </span>
                    <p className="mt-2 text-[16px] italic leading-[1.6] text-[#15231D]">
                      &ldquo;{activeExample.simpler}&rdquo;
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Finding + recommended teacher next step */}
              <div className="flex flex-col justify-between gap-6 border-t border-[#E9E0CB] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                <div>
                  <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
                    Why this signal fits
                  </span>
                  <p className="mt-2 text-[16px] leading-[1.65] text-[#15231D]">
                    {activeExample.finding}
                  </p>
                </div>

                <div className="rounded-[14px] bg-[#FAF6EC] p-5">
                  <span
                    className="text-[12px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: meta.hex }}
                  >
                    Suggested next step
                  </span>
                  <p className="mt-1.5 text-[15px] leading-[1.6] text-[#15231D]">
                    {activeExample.nextStep}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
