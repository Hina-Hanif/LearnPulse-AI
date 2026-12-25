"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LP_EASE } from "@/components/MotionProvider";

gsap.registerPlugin(ScrollTrigger);

interface JourneyStop {
  id: string;
  num: string;
  title: string;
  line: string;
  note: string;
  visual: ReactNode;
}

const JOURNEY_STOPS: JourneyStop[] = [
  {
    id: "assess",
    num: "01",
    title: "Assess",
    line: "Score the student's answer against your rubric using exact quotes as evidence.",
    note: "Grounded in their own words",
    visual: (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#E9E0CB] pb-3">
          <span className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#55655C]">
            Initial evaluation
          </span>
          <span className="lp-num rounded-full bg-[#FAF6EC] px-3 py-0.5 text-[13px] font-bold text-[#15231D]">
            1 / 4
          </span>
        </div>
        <blockquote className="border-l-2 border-[#F2B632] pl-4 text-[17px] italic text-[#15231D]">
          &ldquo;Plants use{" "}
          <span className="bg-[#F2B632]/30 px-1 not-italic font-semibold">
            sunlight
          </span>{" "}
          in leaves.&rdquo;
        </blockquote>
        <div className="grid grid-cols-2 gap-3 pt-1 text-[13px]">
          <div className="rounded-[12px] border border-[#1F6F5B]/25 bg-[#EEF5F2] p-3 text-[#1F6F5B]">
            <span className="block font-bold">Shown</span>
            Sunlight &amp; leaf role
          </div>
          <div className="rounded-[12px] border border-[#B3322B]/25 bg-[#FBF1F0] p-3 text-[#B3322B]">
            <span className="block font-bold">Missing</span>
            Energy → glucose link
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "compare",
    num: "02",
    title: "Compare",
    line: "Reframe the same question in simpler English and read both answers side by side.",
    note: "Same concept, clearer phrasing",
    visual: (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#55655C]">
            Original wording
          </span>
          <p className="mt-2 text-[14px] italic text-[#15231D]">
            &ldquo;Plants use sunlight in leaves.&rdquo;
          </p>
        </div>
        <div className="rounded-[14px] border border-[#1F6F5B]/35 bg-[#EEF5F2] p-4">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#1F6F5B]">
            Simpler English
          </span>
          <p className="mt-2 text-[14px] font-medium text-[#15231D]">
            &ldquo;Sunlight gives the leaf energy to make glucose.&rdquo;
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "classify",
    num: "03",
    title: "Classify",
    line: "Weigh both responses into one of four honest classroom signals — never a diagnosis.",
    note: "Evidence, not assumptions",
    visual: (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5 text-[12px] font-semibold">
          <div className="rounded-[12px] border border-[#E9E0CB] px-3 py-2.5 text-[#B3322B]">
            Concept Gap
          </div>
          <div className="rounded-[12px] border-2 border-[#1F6F5B] bg-[#EEF5F2] px-3 py-2.5 text-[#1F6F5B]">
            Possible Format Barrier
          </div>
          <div className="rounded-[12px] border border-[#E9E0CB] px-3 py-2.5 text-[#7A4E00]">
            Both
          </div>
          <div className="rounded-[12px] border border-[#E9E0CB] px-3 py-2.5 text-[#4E5D6C]">
            Unclear — Review
          </div>
        </div>
        <p className="text-[13px] text-[#55655C]">
          When evidence is brief or mixed, LearnPulse routes directly to teacher
          review.
        </p>
      </div>
    ),
  },
  {
    id: "support",
    num: "04",
    title: "Support",
    line: "Receive a plain-language explanation and three targeted practice questions with teacher-only answers.",
    note: "Hidden until you reveal them",
    visual: (
      <div className="space-y-2.5">
        {[
          { n: "1", label: "Warm-up prompt", state: "Answer hidden" },
          { n: "2", label: "Core concept check", state: "Answer hidden" },
          { n: "3", label: "Explain in your own words", state: "Answer hidden" },
        ].map((item) => (
          <div
            key={item.n}
            className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E9E0CB] bg-[#FAF6EC] px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <span className="lp-num flex h-7 w-7 items-center justify-center rounded-full bg-[#183A2F] text-[12px] font-bold text-[#F4EFE0]">
                {item.n}
              </span>
              <span className="text-[14px] font-semibold text-[#15231D]">
                {item.label}
              </span>
            </div>
            <span className="text-[12px] font-medium text-[#55655C]">
              {item.state}
            </span>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "reassess",
    num: "05",
    title: "Reassess",
    line: "Check new answers against the original rubric and sign off with your final teaching decision.",
    note: "Teacher has the final say",
    visual: (
      <div className="flex items-center justify-between gap-6">
        <div className="space-y-1">
          <span className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#55655C]">
            Progress check
          </span>
          <p className="font-display text-[22px] font-medium text-[#15231D]">
            Before → After
          </p>
          <p className="text-[13px] text-[#55655C]">
            Honest rubric comparison — never fabricated gains.
          </p>
        </div>
        <div className="shrink-0 rounded-full border-2 border-[#1F6F5B] bg-[#EEF5F2] px-4 py-2 text-[12px] font-bold uppercase tracking-[0.08em] text-[#1F6F5B]">
          Signed off
        </div>
      </div>
    ),
  },
];

/**
 * Dark chalkboard Journey section:
 * - Desktop: pinned scroll storytelling with self-drawing yellow pencil line.
 * - Mobile / Tablet / Reduced motion: clean vertical stack (no pinning).
 */
export function LandingJourneySection() {
  const prefersReduced = useReducedMotion();
  const wrapperRef = useRef<HTMLElement | null>(null);
  const progressLineRef = useRef<SVGLineElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || prefersReduced) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const trigger = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "+=2600",
        pin: true,
        scrub: 0.4,
        onUpdate: (self) => {
          const p = self.progress;
          if (progressLineRef.current) {
            progressLineRef.current.style.strokeDashoffset = String(1 - p);
          }
          const idx = Math.min(
            JOURNEY_STOPS.length - 1,
            Math.floor(p * JOURNEY_STOPS.length)
          );
          setActiveIndex(idx);
        },
      });
      return () => trigger.kill();
    });

    return () => mm.revert();
  }, [prefersReduced]);

  const current = JOURNEY_STOPS[activeIndex];

  return (
    <section
      ref={wrapperRef}
      id="how-it-works"
      aria-labelledby="journey-heading"
      className="lp-chalk-surface relative scroll-mt-20 py-24 text-[#F4EFE0] sm:py-28 lg:flex lg:min-h-[100svh] lg:items-center lg:py-16"
    >
      <div aria-hidden="true" className="lp-grain-overlay absolute inset-0" />

      <div className="relative mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-10">
        {/* Heading row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#F2B632]">
              The journey
            </p>
            <h2
              id="journey-heading"
              style={{ fontSize: "clamp(2.2rem, 4.4vw, 4rem)" }}
              className="mt-2 font-display font-medium leading-[1.04] tracking-[-0.03em] text-[#F4EFE0]"
            >
              Five deliberate steps.
            </h2>
          </div>
          <span className="inline-flex self-start rounded-full border border-[#2E5244] bg-[#183A2F]/60 px-3 py-1 text-[12px] font-medium text-[#A9BDB1] sm:self-end">
            Illustrative example
          </span>
        </div>

        {/* DESKTOP — Pinned interactive horizontal pencil track */}
        <div className="mt-14 hidden lg:block">
          {/* Pencil line SVG across 5 stops */}
          <div className="relative mb-12">
            <svg
              viewBox="0 0 1000 16"
              fill="none"
              preserveAspectRatio="none"
              className="h-4 w-full"
              aria-hidden="true"
            >
              <line
                x1="0"
                y1="8"
                x2="1000"
                y2="8"
                stroke="#2E5244"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
              <line
                ref={progressLineRef}
                x1="0"
                y1="8"
                x2="1000"
                y2="8"
                stroke="#F2B632"
                strokeWidth="3"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset={prefersReduced ? 0 : 1}
              />
            </svg>

            <div className="mt-4 grid grid-cols-5 gap-4">
              {JOURNEY_STOPS.map((stop, idx) => {
                const isActive = idx === activeIndex;
                const isPast = idx < activeIndex;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-current={isActive ? "step" : undefined}
                    className={`group flex flex-col items-start rounded-xl px-2 py-2 text-left transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B632] ${
                      isActive ? "text-[#F4EFE0]" : "text-[#A9BDB1] hover:text-[#F4EFE0]"
                    }`}
                  >
                    <span
                      className={`lp-num text-[12px] font-bold tracking-[0.12em] ${
                        isActive
                          ? "text-[#F2B632]"
                          : isPast
                            ? "text-[#F4EFE0]"
                            : "text-[#A9BDB1]"
                      }`}
                    >
                      {stop.num}
                    </span>
                    <span className="mt-1 font-display text-[22px] font-medium">
                      {stop.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active stop editorial split */}
          <div className="grid grid-cols-12 items-center gap-12">
            <div className="col-span-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.45, ease: LP_EASE }}
                >
                  <span className="lp-num text-[13px] font-bold uppercase tracking-[0.14em] text-[#F2B632]">
                    Step {current.num} of 05
                  </span>
                  <h3 className="mt-3 font-display text-[48px] font-medium leading-[1.04] tracking-[-0.03em] text-[#F4EFE0]">
                    {current.title}
                  </h3>
                  <p className="mt-4 text-[18px] leading-[1.65] text-[#A9BDB1]">
                    {current.line}
                  </p>
                  <p className="lp-margin-note mt-5 text-[26px] text-[#F2B632]">
                    {current.note}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`vis-${current.id}`}
                  initial={prefersReduced ? false : { opacity: 0, y: 18, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 0.985 }}
                  transition={{ duration: 0.5, ease: LP_EASE }}
                  className="lp-paper-sheet p-8 text-[#15231D] shadow-chalk-sheet"
                >
                  {current.visual}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* MOBILE / TABLET — Clean stacked flow without pinning */}
        <ol className="mt-12 space-y-6 lg:hidden">
          {JOURNEY_STOPS.map((stop) => (
            <li
              key={stop.id}
              className="rounded-[20px] border border-[#2E5244] bg-[#183A2F]/55 p-6"
            >
              <div className="flex items-baseline gap-3">
                <span className="lp-num text-[12px] font-bold text-[#F2B632]">
                  {stop.num}
                </span>
                <h3 className="font-display text-[28px] font-medium text-[#F4EFE0]">
                  {stop.title}
                </h3>
              </div>
              <p className="mt-2 text-[16px] leading-[1.6] text-[#A9BDB1]">
                {stop.line}
              </p>
              <div className="lp-paper-sheet mt-5 p-5 text-[#15231D]">
                {stop.visual}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
