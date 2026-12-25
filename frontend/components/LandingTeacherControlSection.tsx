"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { BrandMark } from "@/components/LandingNav";
import { MagneticButton } from "@/components/MagneticButton";
import { LP_EASE } from "@/components/MotionProvider";

export function LandingTeacherControlSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      aria-labelledby="teacher-control-heading"
      className="relative bg-[#183A2F] py-24 text-[#F4EFE0] sm:py-32 lg:py-40"
    >
      <div aria-hidden="true" className="lp-grain-overlay absolute inset-0" />

      <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#F2B632]">
              Responsible AI
            </p>
            <motion.h2
              id="teacher-control-heading"
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, ease: LP_EASE }}
              style={{ fontSize: "clamp(2.4rem, 5vw, 4.75rem)" }}
              className="mt-3 font-display font-medium leading-[1.03] tracking-[-0.03em] text-[#F4EFE0]"
            >
              Your judgment comes <em className="italic text-[#F2B632]">first.</em>
            </motion.h2>
            <p className="mt-6 max-w-xl text-[18px] leading-[1.65] text-[#A9BDB1]">
              LearnPulse is educational assessment support — never a diagnosis.
              Every signal is a cautious starting point, and teachers hold the
              final decision at every step.
            </p>
          </div>

          <div className="space-y-6 border-t border-[#2E5244] pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-2">
            {[
              {
                label: "Not a diagnosis",
                text: "Never identifies dyslexia, ADHD, or any medical condition.",
              },
              {
                label: "Evidence before verdicts",
                text: "Unclear or non-comparable answers are flagged for teacher review.",
              },
              {
                label: "Session-only privacy",
                text: "Uploaded worksheets stay in memory and clear when you leave.",
              },
            ].map((item) => (
              <div key={item.label} className="border-b border-[#2E5244] pb-5 last:border-b-0 last:pb-0">
                <h3 className="font-display text-[22px] font-medium text-[#F4EFE0]">
                  {item.label}
                </h3>
                <p className="mt-1.5 text-[15px] leading-[1.6] text-[#A9BDB1]">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingClosingFooter() {
  const prefersReduced = useReducedMotion();

  return (
    <>
      <section className="relative bg-[#FAF6EC] py-24 text-center text-[#15231D] sm:py-32 lg:py-40">
        <div aria-hidden="true" className="lp-grain-overlay absolute inset-0" />
        <div className="relative mx-auto max-w-4xl px-5 sm:px-8">
          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, ease: LP_EASE }}
            className="lp-margin-note text-[28px] text-[#1F6F5B]"
          >
            Ready for the next worksheet?
          </motion.p>
          <motion.h2
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, delay: 0.08, ease: LP_EASE }}
            style={{ fontSize: "clamp(2.5rem, 5.4vw, 5.2rem)" }}
            className="mt-3 font-display font-medium leading-[1.02] tracking-[-0.03em] text-[#15231D]"
          >
            Look past the red mark.
          </motion.h2>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <MagneticButton>
              <Link href="/assessment" className="lp-btn-green !px-8 !py-4 !text-[16px]">
                Start new assessment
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
          </div>
        </div>
      </section>

      <footer className="bg-[#10261F] text-[#A9BDB1]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 border-t border-[#2E5244] px-5 py-8 text-[14px] sm:flex-row sm:px-8 lg:px-10">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-5 w-6" />
            <span className="font-display text-[16px] font-medium text-[#F4EFE0]">
              LearnPulse AI
            </span>
          </div>
          <p className="text-center sm:text-right">
            Educational assessment support only — not a medical diagnosis.
          </p>
        </div>
      </footer>
    </>
  );
}
