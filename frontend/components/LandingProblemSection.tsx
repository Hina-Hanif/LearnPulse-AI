"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

/**
 * Paper section (#FAF6EC): Large editorial words reveal on scroll,
 * then a real intersecting red X draws one stroke after the other and
 * splits cleanly into "Concept gap" and "Possible format barrier".
 */
export function LandingProblemSection() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".lp-prob-word", {
        opacity: 0.22,
        y: 10,
        stagger: 0.06,
        duration: 0.55,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".lp-prob-statement",
          start: "top 86%",
          end: "bottom 62%",
          scrub: 0.4,
        },
      });

      // Sequence:
      // 1. First red stroke draws top-left -> bottom-right
      // 2. Second red stroke draws top-right -> bottom-left (intersects as a real X)
      // 3. Pause briefly so the red X is unmistakably clear
      // 4. Both strokes glide apart over "Concept gap" & "Possible format barrier"
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: ".lp-cross-split",
          start: "top 82%",
          end: "bottom 42%",
          scrub: 0.45,
        },
      });

      tl.fromTo(
        ".lp-stroke-a",
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 0.32, ease: "none" }
      )
        .fromTo(
          ".lp-stroke-b",
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.32, ease: "none" }
        )
        .to({}, { duration: 0.18 })
        .to(".lp-stroke-a", {
          x: -102,
          stroke: "#B3322B",
          duration: 0.45,
          ease: "power2.inOut",
        })
        .to(
          ".lp-stroke-b",
          {
            x: 102,
            stroke: "#1F6F5B",
            duration: 0.45,
            ease: "power2.inOut",
          },
          "<"
        )
        .from(
          ".lp-branch-label",
          {
            opacity: 0.35,
            y: 10,
            duration: 0.4,
            stagger: 0.08,
            ease: "power2.out",
          },
          "-=0.32"
        );
    }, el);

    return () => ctx.revert();
  }, []);

  const words = ["One", "red", "mark", "treats", "every", "mistake", "the", "same."];

  return (
    <section
      ref={sectionRef}
      aria-labelledby="problem-heading"
      className="relative overflow-x-clip bg-[#FAF6EC] py-24 text-[#15231D] sm:py-32 lg:py-44"
    >
      <div aria-hidden="true" className="lp-grain-overlay absolute inset-0" />

      <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 items-start gap-14 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#55655C]">
              The problem
            </p>
            <p className="lp-margin-note mt-3 text-[24px] text-[#B3322B]">
              Two very different causes.
            </p>
          </div>

          <div className="lg:col-span-9">
            <h2
              id="problem-heading"
              style={{ fontSize: "clamp(2.25rem, 5vw, 4.75rem)" }}
              className="lp-prob-statement max-w-4xl font-display font-medium leading-[1.06] tracking-[-0.03em] text-[#15231D]"
            >
              {words.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  className="lp-prob-word mr-[0.26em] inline-block"
                >
                  {word === "same." ? (
                    <em className="italic text-[#B3322B]">{word}</em>
                  ) : (
                    word
                  )}
                </span>
              ))}
            </h2>

            <p className="mt-7 max-w-xl text-[17px] leading-[1.65] text-[#55655C] sm:text-[18px]">
              When a student misses a question, teachers need to know whether to
              reteach the idea or simply reframe the wording.
            </p>

            {/* Contained Intersecting Red X -> Split Diagram */}
            <div className="lp-cross-split mt-14 overflow-hidden rounded-[20px] border border-[#E9E0CB] bg-[#FFFDF8] p-6 shadow-sheet sm:p-12">
              <div className="flex flex-col items-center">
                <svg
                  viewBox="0 0 420 120"
                  fill="none"
                  className="h-24 w-full max-w-[420px] sm:h-28"
                  aria-hidden="true"
                >
                  {/* Both strokes cross at the exact center (210, 60) */}
                  <line
                    x1="176"
                    y1="26"
                    x2="244"
                    y2="94"
                    pathLength="1"
                    strokeDasharray="1"
                    strokeDashoffset="0"
                    stroke="#B3322B"
                    strokeWidth="7"
                    strokeLinecap="round"
                    className="lp-stroke-a"
                  />
                  <line
                    x1="244"
                    y1="26"
                    x2="176"
                    y2="94"
                    pathLength="1"
                    strokeDasharray="1"
                    strokeDashoffset="0"
                    stroke="#B3322B"
                    strokeWidth="7"
                    strokeLinecap="round"
                    className="lp-stroke-b"
                  />
                </svg>

                <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-8">
                  <div className="lp-branch-label rounded-[16px] border border-[#B3322B]/30 bg-[#FBF1F0]/80 p-5">
                    <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#B3322B]">
                      Concept gap
                    </span>
                    <p className="mt-2 text-[16px] leading-[1.6] text-[#15231D]">
                      The core idea still needs clear teaching and guided
                      practice.
                    </p>
                  </div>

                  <div className="lp-branch-label rounded-[16px] border border-[#1F6F5B]/30 bg-[#EEF5F2]/85 p-5">
                    <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
                      Possible format barrier
                    </span>
                    <p className="mt-2 text-[16px] leading-[1.6] text-[#15231D]">
                      The wording may have stood in the way of what the student
                      knows.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
