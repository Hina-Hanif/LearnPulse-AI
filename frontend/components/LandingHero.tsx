"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import gsap from "gsap";
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import SplitType from "split-type";
import { MagneticButton } from "@/components/MagneticButton";
import { LP_EASE } from "@/components/MotionProvider";

/**
 * Hero choreography (static illustrative example, English only):
 * 0 = Original question + weak answer
 * 1 = Red pen crosses it out
 * 2 = Question rewrites in Simpler English
 * 3 = Better answer types in
 * 4 = Highlighter sweeps the evidence
 * 5 = "Possible Format Barrier" stamp lands
 */
type HeroBeat = 0 | 1 | 2 | 3 | 4 | 5;

const ORIGINAL_QUESTION =
  "Explain the biochemical role of solar irradiance in foliar glucose synthesis.";
const ORIGINAL_ANSWER = "Plants use sunlight in leaves.";

const SIMPLE_QUESTION =
  "What does sunlight give a leaf? What food does the leaf make with it?";

const IMPROVED_SEGMENTS: { text: string; highlight: boolean }[] = [
  { text: "Sunlight ", highlight: false },
  { text: "gives the leaf energy", highlight: true },
  { text: ". The leaf uses it with ", highlight: false },
  { text: "water and carbon dioxide", highlight: true },
  { text: " to ", highlight: false },
  { text: "make glucose (sugar)", highlight: true },
  { text: ".", highlight: false },
];

const IMPROVED_FULL = IMPROVED_SEGMENTS.map((s) => s.text).join("");

export function LandingHero() {
  const prefersReduced = useReducedMotion();
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const tiltWrapRef = useRef<HTMLDivElement | null>(null);

  const [beat, setBeat] = useState<HeroBeat>(0);
  const [runId, setRunId] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [tiltEnabled, setTiltEnabled] = useState(false);

  // Subtle 3D tilt (desktop fine-pointer only; zero tilt on mobile / reduced motion)
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 150, damping: 24, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 150, damping: 24, mass: 0.6 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [5.5, -5.5]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-7, 7]);

  useEffect(() => {
    if (prefersReduced) {
      setTiltEnabled(false);
      return;
    }
    const check = () => {
      setTiltEnabled(
        window.matchMedia("(pointer: fine)").matches && window.innerWidth >= 1024
      );
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [prefersReduced]);

  // SplitType line-by-line masked headline reveal
  useEffect(() => {
    const el = headlineRef.current;
    if (!el || prefersReduced) return;

    let split: SplitType | null = null;
    let ctx: gsap.Context | null = null;

    const timer = window.setTimeout(() => {
      if (!headlineRef.current) return;
      split = new SplitType(headlineRef.current, { types: "lines" });
      if (!split.lines || split.lines.length === 0) return;

      split.lines.forEach((line) => {
        const wrapper = document.createElement("span");
        wrapper.className = "lp-split-line-mask block";
        line.parentNode?.insertBefore(wrapper, line);
        wrapper.appendChild(line);
      });

      ctx = gsap.context(() => {
        gsap.from(split?.lines ?? [], {
          yPercent: 108,
          opacity: 0,
          duration: 1.05,
          stagger: 0.09,
          ease: "power4.out",
          clearProps: "transform",
        });
      }, el);
    }, 80);

    return () => {
      window.clearTimeout(timer);
      ctx?.revert();
      split?.revert();
    };
  }, [prefersReduced]);

  // Autoplay worksheet sequence:
  // On initial load, wait until the page is loaded and visible, then pause 1.5s before starting.
  // Clicking Replay starts immediately from beat 0.
  useEffect(() => {
    if (prefersReduced) {
      setBeat(5);
      setTypedCount(IMPROVED_FULL.length);
      return;
    }

    setBeat(0);
    setTypedCount(0);

    let timers: number[] = [];
    let cancelled = false;

    const scheduleSequence = (leadDelayMs: number) => {
      timers = [
        window.setTimeout(() => setBeat(1), leadDelayMs),
        window.setTimeout(() => setBeat(2), leadDelayMs + 1400),
        window.setTimeout(() => setBeat(3), leadDelayMs + 2400),
        window.setTimeout(() => setBeat(4), leadDelayMs + 4500),
        window.setTimeout(() => setBeat(5), leadDelayMs + 5550),
      ];
    };

    if (runId > 0) {
      scheduleSequence(450);
      return () => timers.forEach((id) => window.clearTimeout(id));
    }

    const startAfterReady = () => {
      if (cancelled) return;
      if (document.visibilityState === "visible") {
        scheduleSequence(1500);
      } else {
        const onVisible = () => {
          if (document.visibilityState === "visible") {
            document.removeEventListener("visibilitychange", onVisible);
            if (!cancelled) {
              scheduleSequence(1500);
            }
          }
        };
        document.addEventListener("visibilitychange", onVisible);
      }
    };

    if (document.readyState === "complete") {
      startAfterReady();
    } else {
      window.addEventListener("load", startAfterReady, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", startAfterReady);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [runId, prefersReduced]);

  // Smooth answer typing in beat 3
  useEffect(() => {
    if (beat < 3) {
      setTypedCount(0);
      return;
    }
    if (prefersReduced || beat >= 4) {
      setTypedCount(IMPROVED_FULL.length);
      return;
    }
    setTypedCount(0);
    const id = window.setInterval(() => {
      setTypedCount((prev) => {
        if (prev + 2 >= IMPROVED_FULL.length) {
          window.clearInterval(id);
          return IMPROVED_FULL.length;
        }
        return prev + 2;
      });
    }, 34);
    return () => window.clearInterval(id);
  }, [beat, prefersReduced]);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!tiltEnabled || !tiltWrapRef.current) return;
    const rect = tiltWrapRef.current.getBoundingClientRect();
    mx.set(Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5)));
    my.set(Math.max(-0.5, Math.min(0.5, (event.clientY - rect.top) / rect.height - 0.5)));
  };

  const handleMouseLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const simplified = beat >= 2;
  const showImproved = beat >= 3;

  return (
    <section
      aria-labelledby="hero-headline"
      className="lp-chalk-surface relative overflow-x-clip pb-20 pt-28 text-[#F4EFE0] sm:pb-28 sm:pt-32 lg:flex lg:min-h-[100svh] lg:items-center lg:pb-20 lg:pt-28"
    >
      {/* 3% subtle tactile grain */}
      <div aria-hidden="true" className="lp-grain-overlay absolute inset-0" />

      <div className="relative mx-auto grid w-full max-w-[1280px] grid-cols-1 items-center gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:px-10">
        {/* LEFT — Editorial headline, one short subline, primary action */}
        <div className="lg:col-span-6">
          <h1
            ref={headlineRef}
            id="hero-headline"
            style={{ fontSize: "clamp(2.5rem, 5.1vw, 5.3rem)" }}
            className="font-display font-medium leading-[1.02] tracking-[-0.03em] text-[#F4EFE0]"
          >
            A wrong answer doesn&apos;t mean a student{" "}
            <em className="italic text-[#F2B632]">doesn&apos;t know.</em>
          </h1>

          {/* Hand-drawn pencil underline */}
          <svg
            viewBox="0 0 280 14"
            fill="none"
            aria-hidden="true"
            className="mt-4 h-3 w-48 text-[#F2B632] sm:w-64"
          >
            <motion.path
              d="M3 10 C75 3, 195 3, 277 9"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.9, delay: 0.55, ease: LP_EASE }}
            />
          </svg>

          <p className="mt-6 max-w-md text-[17px] leading-[1.65] text-[#A9BDB1] sm:text-[18px]">
            Separate a concept gap from a possible format barrier — grounded in
            the student&apos;s own words, guided by your judgment.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-5">
            <MagneticButton>
              <Link href="/assessment" className="lp-btn-pencil">
                <span>Start new assessment</span>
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
                    d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                  />
                </svg>
              </Link>
            </MagneticButton>

            <a
              href="#how-it-works"
              className="group inline-flex items-center gap-2 border-b border-[#2E5244] pb-1 text-[15px] font-medium text-[#F4EFE0] transition-colors duration-200 hover:border-[#F2B632] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B632]"
            >
              <span>See how it works</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-300 ease-classroom group-hover:translate-y-0.5"
              >
                ↓
              </span>
            </a>
          </div>
        </div>

        {/* RIGHT — Large tilted worksheet sheet */}
        <div
          ref={tiltWrapRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="relative lg:col-span-6"
          style={{ perspective: tiltEnabled ? "1400px" : undefined }}
        >
          <motion.div
            style={
              tiltEnabled
                ? { rotateX, rotateY, transformStyle: "preserve-3d" }
                : undefined
            }
            initial={prefersReduced ? false : { opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, delay: 0.18, ease: LP_EASE }}
            className="relative mx-auto w-full max-w-[540px]"
          >
            {/* Second paper sheet underneath for physical depth */}
            <div
              aria-hidden="true"
              className="absolute inset-x-4 -bottom-3 top-3 hidden rotate-[-2.2deg] rounded-[20px] border border-[#E9E0CB] bg-[#EFE8D6] shadow-chalk-sheet sm:block"
            />

            <article className="lp-sheet-lines relative overflow-hidden rounded-[20px] border border-[#E9E0CB] text-[#15231D] shadow-chalk-sheet lg:rotate-[1.2deg]">
              {/* Subtle notebook margin line */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-6 w-px bg-[#B3322B]/25 sm:left-8"
              />

              {/* Sheet header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9E0CB] bg-[#FFFDF8]/95 px-5 py-3.5 pl-9 sm:px-7 sm:pl-12">
                <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#55655C]">
                  Science · Question 2
                </span>
                <span className="rounded-full border border-[#E9E0CB] bg-[#FAF6EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#55655C]">
                  Illustrative example
                </span>
              </div>

              {/* Sheet body */}
              <div className="relative space-y-5 p-6 pl-9 sm:p-8 sm:pl-12">
                {/* Question slot */}
                <div className="min-h-[108px]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={simplified ? "simple" : "orig"}
                      initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.45, ease: LP_EASE }}
                    >
                      <span
                        className={`inline-block text-[11px] font-bold uppercase tracking-[0.12em] ${
                          simplified ? "text-[#1F6F5B]" : "text-[#55655C]"
                        }`}
                      >
                        {simplified ? "Simpler English" : "Original wording"}
                      </span>
                      <p className="mt-2 font-display text-[20px] font-medium leading-[1.3] text-[#15231D] sm:text-[22px]">
                        &ldquo;{simplified ? SIMPLE_QUESTION : ORIGINAL_QUESTION}&rdquo;
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Answer box */}
                <div className="relative min-h-[132px] rounded-[14px] border border-[#E9E0CB] bg-[#FFFDF8] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
                      Student response
                    </span>
                    {beat >= 4 && (
                      <span className="lp-margin-note text-lg font-semibold text-[#1F6F5B]">
                        Key concepts shown
                      </span>
                    )}
                  </div>

                  <AnimatePresence mode="wait" initial={false}>
                    {!showImproved ? (
                      <motion.div
                        key={`weak-${runId}`}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.3, ease: LP_EASE }}
                        className="relative mt-2.5"
                      >
                        <p className="text-[17px] italic text-[#15231D]">
                          &ldquo;{ORIGINAL_ANSWER}&rdquo;
                        </p>

                        {/* Drawn red-pen cross */}
                        {beat >= 1 && (
                          <svg
                            viewBox="0 0 110 72"
                            fill="none"
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-6 right-1 h-20 w-28 text-[#B3322B]"
                          >
                            <motion.path
                              d="M14 10 C38 26, 68 44, 96 62"
                              stroke="currentColor"
                              strokeWidth="5"
                              strokeLinecap="round"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.34, ease: LP_EASE }}
                            />
                            <motion.path
                              d="M94 9 C70 27, 42 46, 16 63"
                              stroke="currentColor"
                              strokeWidth="5"
                              strokeLinecap="round"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{
                                duration: 0.34,
                                delay: 0.28,
                                ease: LP_EASE,
                              }}
                            />
                          </svg>
                        )}
                      </motion.div>
                    ) : (
                      <motion.p
                        key={`better-${runId}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.3 }}
                        className="mt-2.5 text-[16px] leading-[1.7] text-[#15231D] sm:text-[17px]"
                      >
                        {beat >= 4 ? (
                          IMPROVED_SEGMENTS.map((seg, i) =>
                            seg.highlight ? (
                              <motion.mark
                                key={i}
                                initial={
                                  prefersReduced
                                    ? { backgroundSize: "100% 62%" }
                                    : { backgroundSize: "0% 62%" }
                                }
                                animate={{ backgroundSize: "100% 62%" }}
                                transition={{
                                  duration: 0.5,
                                  delay: i * 0.12,
                                  ease: LP_EASE,
                                }}
                                style={{
                                  backgroundImage:
                                    "linear-gradient(90deg, rgba(242,182,50,0.42), rgba(242,182,50,0.34))",
                                  backgroundRepeat: "no-repeat",
                                  backgroundPosition: "0 80%",
                                  boxDecorationBreak: "clone",
                                  WebkitBoxDecorationBreak: "clone",
                                }}
                                className="rounded-sm bg-transparent px-0.5 font-semibold text-[#15231D]"
                              >
                                {seg.text}
                              </motion.mark>
                            ) : (
                              <span key={i}>{seg.text}</span>
                            )
                          )
                        ) : (
                          <>
                            {IMPROVED_FULL.slice(0, typedCount)}
                            <span
                              aria-hidden="true"
                              className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-[#1F6F5B]"
                            />
                          </>
                        )}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                {/* Stamp & Replay footer */}
                <div className="flex min-h-[64px] flex-wrap items-center justify-between gap-3 border-t border-[#E9E0CB] pt-4">
                  <div className="min-w-0 flex-1">
                    {beat >= 5 ? (
                      <motion.div
                        key={`stamp-${runId}`}
                        initial={
                          prefersReduced
                            ? { opacity: 1, scale: 1, rotate: -2 }
                            : { opacity: 0, scale: 1.24, rotate: -6 }
                        }
                        animate={{ opacity: 1, scale: 1, rotate: -2 }}
                        transition={{ duration: 0.42, ease: LP_EASE }}
                        className="inline-flex flex-col items-start gap-1.5"
                      >
                        <span className="inline-flex items-center rounded-[10px] border-2 border-[#1F6F5B] bg-[#FFFDF8] px-3 py-1.5 shadow-sm">
                          <span className="inline-flex items-center gap-1.5 border border-dashed border-[#1F6F5B]/55 px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-[0.09em] text-[#1F6F5B]">
                            <svg
                              className="h-3.5 w-3.5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2.2}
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
                        </span>
                        <span className="text-[12px] text-[#55655C]">
                          Signal for review — teacher makes the final call.
                        </span>
                      </motion.div>
                    ) : (
                      <span className="text-[13px] text-[#55655C]">
                        {beat === 0 && "Original answer under review"}
                        {beat === 1 && "Marked incomplete on paper alone"}
                        {beat === 2 && "Rewriting in simpler English"}
                        {beat === 3 && "Reading second response"}
                        {beat === 4 && "Checking rubric evidence"}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setRunId((n) => n + 1)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E9E0CB] bg-[#FAF6EC] px-3.5 py-2 text-[13px] font-semibold text-[#15231D] transition-colors duration-200 hover:bg-[#EFE8D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6F5B]"
                  >
                    <svg
                      className="h-3.5 w-3.5 text-[#1F6F5B]"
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
                    Replay
                  </button>
                </div>
              </div>
            </article>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
