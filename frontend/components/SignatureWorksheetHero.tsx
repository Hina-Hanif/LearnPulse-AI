"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { LP_EASE } from "@/components/MotionProvider";

/**
 * Static, clearly labelled illustration. It never calls an API and never
 * touches session state.
 *
 * Beats: 0 original · 1 red cross · 2 simpler wording · 3 new answer types in
 *        4 evidence highlighted · 5 verdict badge pops in
 */
type Beat = 0 | 1 | 2 | 3 | 4 | 5;

const ORIGINAL_QUESTION =
  "Explain the biochemical role of solar irradiance in foliar glucose synthesis.";
const ORIGINAL_ANSWER = "Plants use sunlight in leaves.";
const SIMPLE_QUESTION =
  "What does sunlight give a leaf? What does the leaf make with it?";

const NEW_ANSWER: { text: string; evidence: boolean }[] = [
  { text: "Sunlight ", evidence: false },
  { text: "gives the leaf energy", evidence: true },
  { text: ". The leaf uses it with water and air to ", evidence: false },
  { text: "make sugar (glucose)", evidence: true },
  { text: ".", evidence: false },
];
const NEW_ANSWER_TEXT = NEW_ANSWER.map((s) => s.text).join("");

export function SignatureWorksheetHero() {
  const reduce = useReducedMotion();
  const [beat, setBeat] = useState<Beat>(0);
  const [run, setRun] = useState(0);
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (reduce) {
      setBeat(5);
      setTyped(NEW_ANSWER_TEXT.length);
      return;
    }
    setBeat(0);
    setTyped(0);
    const t = [
      window.setTimeout(() => setBeat(1), 900),
      window.setTimeout(() => setBeat(2), 2300),
      window.setTimeout(() => setBeat(3), 3500),
      window.setTimeout(() => setBeat(4), 5700),
      window.setTimeout(() => setBeat(5), 6700),
    ];
    return () => t.forEach((id) => window.clearTimeout(id));
  }, [run, reduce]);

  useEffect(() => {
    if (beat !== 3 || reduce) {
      if (beat >= 4) setTyped(NEW_ANSWER_TEXT.length);
      return;
    }
    setTyped(0);
    const id = window.setInterval(() => {
      setTyped((p) => {
        if (p + 2 >= NEW_ANSWER_TEXT.length) {
          window.clearInterval(id);
          return NEW_ANSWER_TEXT.length;
        }
        return p + 2;
      });
    }, 32);
    return () => window.clearInterval(id);
  }, [beat, reduce]);

  const simplified = beat >= 2;
  const showNewAnswer = beat >= 3;

  return (
    <div className="relative mx-auto w-full max-w-[520px]">
      {/* Soft accent glow behind the sheet */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-10 rounded-[3rem] bg-[radial-gradient(closest-side,rgba(139,92,246,0.22),rgba(91,76,240,0.10),transparent)] blur-2xl"
      />

      {/* Back sheet for depth */}
      <div
        aria-hidden="true"
        className="absolute inset-x-6 -bottom-4 top-6 rotate-[3deg] rounded-[28px] border border-slate-200 bg-white/70 shadow-lg"
      />

      <div className="lp-float relative">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30, rotate: -4 }}
          animate={{ opacity: 1, y: 0, rotate: -1.5 }}
          transition={{ duration: 0.9, ease: LP_EASE }}
          className="relative overflow-hidden rounded-[28px] border border-slate-200/90 bg-white shadow-xl"
        >
          {/* Sheet header */}
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              <span className="ml-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                Science · Question 2
              </span>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              Illustrative example
            </span>
          </div>

          <div className="space-y-5 px-6 pb-6 pt-5">
            {/* Question that rewrites itself */}
            <div className="min-h-[112px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={simplified ? "simple" : "original"}
                  initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
                  transition={{ duration: 0.45, ease: LP_EASE }}
                >
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      simplified
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {simplified ? "Simpler English" : "Original wording"}
                  </span>
                  <p className="mt-2.5 text-lg font-bold leading-snug text-slate-900">
                    {simplified ? SIMPLE_QUESTION : ORIGINAL_QUESTION}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Answer area */}
            <div className="relative min-h-[118px] rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                Student answer
              </span>

              <AnimatePresence mode="wait" initial={false}>
                {!showNewAnswer ? (
                  <motion.div
                    key="old"
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.3 }}
                    className="relative mt-2"
                  >
                    <p className="text-base italic text-slate-700">
                      &ldquo;{ORIGINAL_ANSWER}&rdquo;
                    </p>
                    {beat >= 1 && (
                      <svg
                        viewBox="0 0 120 70"
                        fill="none"
                        aria-hidden="true"
                        className="absolute -top-6 right-0 h-20 w-28 text-[#E5484D]"
                      >
                        <motion.path
                          d="M14 10 C40 28, 72 46, 106 62"
                          stroke="currentColor"
                          strokeWidth="6"
                          strokeLinecap="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 0.3, ease: "easeOut" }}
                        />
                        <motion.path
                          d="M104 8 C78 26, 46 46, 16 62"
                          stroke="currentColor"
                          strokeWidth="6"
                          strokeLinecap="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{
                            duration: 0.3,
                            delay: 0.28,
                            ease: "easeOut",
                          }}
                        />
                      </svg>
                    )}
                  </motion.div>
                ) : (
                  <motion.p
                    key="new"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-2 text-base leading-relaxed text-slate-900"
                  >
                    {beat >= 4 ? (
                      NEW_ANSWER.map((seg, i) =>
                        seg.evidence ? (
                          <motion.mark
                            key={i}
                            initial={{ backgroundSize: "0% 100%" }}
                            animate={{ backgroundSize: "100% 100%" }}
                            transition={{
                              duration: 0.55,
                              delay: i * 0.15,
                              ease: LP_EASE,
                            }}
                            style={{
                              backgroundImage:
                                "linear-gradient(90deg, rgba(20,184,166,0.28), rgba(20,184,166,0.22))",
                              backgroundRepeat: "no-repeat",
                              boxDecorationBreak: "clone",
                              WebkitBoxDecorationBreak: "clone",
                            }}
                            className="rounded-md bg-transparent px-1 font-semibold text-emerald-800"
                          >
                            {seg.text}
                          </motion.mark>
                        ) : (
                          <span key={i}>{seg.text}</span>
                        )
                      )
                    ) : (
                      <>
                        {NEW_ANSWER_TEXT.slice(0, typed)}
                        <span
                          aria-hidden="true"
                          className="ml-0.5 inline-block h-5 w-[2px] translate-y-1 animate-pulse bg-indigo-500"
                        />
                      </>
                    )}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Verdict badge */}
            <div className="flex min-h-[64px] items-center justify-between gap-4">
              <AnimatePresence>
                {beat >= 5 ? (
                  <motion.div
                    key="badge"
                    initial={{ opacity: 0, scale: 0.6, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 480, damping: 20 }}
                    className="flex flex-wrap items-center gap-3"
                  >
                    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-800 shadow-sm">
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.4}
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5"
                        />
                      </svg>
                      Possible Format Barrier
                    </span>
                    <span className="text-sm text-slate-600">
                      May have been a wording barrier.
                    </span>
                  </motion.div>
                ) : (
                  <motion.span
                    key="wait"
                    exit={{ opacity: 0 }}
                    className="text-sm text-slate-500"
                  >
                    {beat <= 1
                      ? "Marked wrong on the first try…"
                      : beat === 2
                        ? "Same question, simpler English…"
                        : "Comparing evidence…"}
                  </motion.span>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={() => setRun((n) => n + 1)}
                aria-label="Replay illustration"
                className="shrink-0 rounded-full border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
                  />
                </svg>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
