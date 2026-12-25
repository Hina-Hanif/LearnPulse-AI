"use client";

import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LP_EASE } from "@/components/MotionProvider";

interface Step {
  key: string;
  title: string;
  line: string;
}

const STEPS: Step[] = [
  {
    key: "assess",
    title: "Assess",
    line: "Score the answer against your rubric, with the student's own words as evidence.",
  },
  {
    key: "compare",
    title: "Compare",
    line: "Ask the same question in simpler English and compare both answers.",
  },
  {
    key: "support",
    title: "Support",
    line: "Get a clear explanation and three practice questions.",
  },
  {
    key: "reassess",
    title: "Reassess",
    line: "Check progress honestly — and make the final call yourself.",
  },
];

/** Four-step scroll story. Visuals are illustrative only. */
export function WorkflowPathSection() {
  const [active, setActive] = useState(0);

  return (
    <section
      id="how-it-works"
      aria-labelledby="story-heading"
      className="relative mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8 lg:py-32"
    >
      <div className="max-w-2xl">
        <p className="lp-eyebrow">How it works</p>
        <h2
          id="story-heading"
          className="mt-4 text-4xl font-extrabold tracking-[-0.035em] text-slate-900 sm:text-5xl"
        >
          One answer. Four calm steps.
        </h2>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-20">
        {/* Sticky illustrative visual (desktop) */}
        <div className="hidden lg:block">
          <div className="sticky top-28">
            <StoryVisual index={active} />
          </div>
        </div>

        <ol className="space-y-8 lg:space-y-0">
          {STEPS.map((step, i) => (
            <StoryStep
              key={step.key}
              index={i}
              step={step}
              active={active === i}
              onActive={() => setActive(i)}
            />
          ))}
        </ol>
      </div>
    </section>
  );
}

function StoryStep({
  index,
  step,
  active,
  onActive,
}: {
  index: number;
  step: Step;
  active: boolean;
  onActive: () => void;
}) {
  const ref = useRef<HTMLLIElement | null>(null);
  const inView = useInView(ref, { amount: 0.6 });
  const reduce = useReducedMotion();

  useEffect(() => {
    if (inView) onActive();
  }, [inView, onActive]);

  return (
    <li
      ref={ref}
      className="flex flex-col justify-center lg:min-h-[68vh]"
    >
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.6, ease: LP_EASE }}
        className={`rounded-3xl p-1 transition-opacity duration-500 lg:p-0 ${
          active ? "lg:opacity-100" : "lg:opacity-35"
        }`}
      >
        <span className="text-sm font-bold tabular-nums text-indigo-600">
          0{index + 1}
        </span>
        <h3 className="mt-3 text-4xl font-extrabold tracking-[-0.035em] text-slate-900 sm:text-5xl">
          {step.title}
        </h3>
        <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-600">
          {step.line}
        </p>
        <div className="mt-8 lg:hidden">
          <StoryVisual index={index} />
        </div>
      </motion.div>
    </li>
  );
}

function StoryVisual({ index }: { index: number }) {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="lp-dot-grid absolute -inset-6 rounded-[2.5rem] opacity-70"
      />
      <div className="relative overflow-hidden rounded-[28px] border border-slate-200 bg-white p-7 shadow-xl sm:p-9">
        <div className="mb-6 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
            Step {index + 1} of 4
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
            Illustrative example
          </span>
        </div>
        <div className="min-h-[260px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.98 }}
              transition={{ duration: 0.4, ease: LP_EASE }}
            >
              {VISUALS[index]}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Line({ w, tone = "bg-slate-100" }: { w: string; tone?: string }) {
  return <div className={`h-3 rounded-full ${tone}`} style={{ width: w }} />;
}

const VISUALS: ReactNode[] = [
  // Assess
  <div key="a" className="space-y-5">
    <div className="rounded-2xl border border-slate-200 p-5">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
        Rubric
      </p>
      <div className="mt-4 space-y-3">
        {["Energy source", "Product made", "Inputs used"].map((c, i) => (
          <div key={c} className="flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-slate-800">{c}</span>
            <span
              className={`h-2.5 w-24 rounded-full ${
                i === 0 ? "bg-indigo-500" : "bg-slate-200"
              }`}
            />
          </div>
        ))}
      </div>
    </div>
    <div className="rounded-2xl bg-slate-50 p-5">
      <p className="text-sm italic text-slate-700">
        &ldquo;Plants use{" "}
        <mark className="rounded bg-indigo-100 px-1 font-semibold not-italic text-indigo-800">
          sunlight
        </mark>{" "}
        in leaves.&rdquo;
      </p>
    </div>
  </div>,
  // Compare
  <div key="c" className="grid grid-cols-2 gap-4">
    <div className="rounded-2xl border border-slate-200 p-5">
      <p className="text-xs font-bold text-slate-500">Original</p>
      <div className="mt-4 space-y-2.5">
        <Line w="95%" />
        <Line w="80%" />
        <Line w="60%" />
      </div>
      <div className="mt-6 inline-flex rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-[#B4232A]">
        Unclear answer
      </div>
    </div>
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
      <p className="text-xs font-bold text-emerald-700">Simpler English</p>
      <div className="mt-4 space-y-2.5">
        <Line w="90%" tone="bg-emerald-200/70" />
        <Line w="70%" tone="bg-emerald-200/70" />
        <Line w="85%" tone="bg-emerald-200/70" />
      </div>
      <div className="mt-6 inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
        Clearer answer
      </div>
    </div>
  </div>,
  // Support
  <div key="s" className="space-y-3">
    {[1, 2, 3].map((n) => (
      <div
        key={n}
        className="flex items-center gap-4 rounded-2xl border border-slate-200 p-4"
        style={{ marginLeft: `${(n - 1) * 14}px` }}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-extrabold text-indigo-700">
          {n}
        </span>
        <div className="flex-1 space-y-2">
          <Line w="85%" />
          <Line w="55%" />
        </div>
      </div>
    ))}
  </div>,
  // Reassess
  <div key="r" className="flex flex-col items-center gap-6 py-4">
    <div className="flex items-center gap-6">
      <div className="flex h-24 w-24 items-center justify-center rounded-full border-[6px] border-slate-200 text-sm font-bold text-slate-500">
        Before
      </div>
      <svg
        className="h-6 w-6 text-slate-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2.4}
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12l-7.5 7.5M21 12H3" />
      </svg>
      <div className="flex h-24 w-24 items-center justify-center rounded-full border-[6px] border-indigo-500 text-sm font-bold text-indigo-700">
        After
      </div>
    </div>
    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-5 py-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
        T
      </span>
      <span className="text-sm font-semibold text-slate-800">
        Teacher makes the final call
      </span>
    </div>
  </div>,
];
