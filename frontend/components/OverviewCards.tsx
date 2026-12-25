"use client";

import { motion } from "framer-motion";
import { Reveal } from "@/components/Reveal";
import { VERDICT_META } from "@/components/VerdictBadge";
import type { BarrierClassificationCode } from "@/lib/types";

const VERDICTS: {
  code: BarrierClassificationCode;
  line: string;
  ring: string;
  tint: string;
  iconBg: string;
}[] = [
  {
    code: "concept_gap",
    line: "Both answers miss the same idea.",
    ring: "hover:border-[#E5484D]/60",
    tint: "from-red-50",
    iconBg: "bg-red-50 text-[#B4232A]",
  },
  {
    code: "possible_format_barrier",
    line: "The idea appears once the wording changes.",
    ring: "hover:border-emerald-400",
    tint: "from-emerald-50",
    iconBg: "bg-emerald-50 text-emerald-700",
  },
  {
    code: "both",
    line: "Clearer wording helps, but a gap remains.",
    ring: "hover:border-[#F2A93B]",
    tint: "from-amber-50",
    iconBg: "bg-amber-50 text-[#8A5300]",
  },
  {
    code: "unclear_teacher_review_required",
    line: "Not enough evidence. You decide.",
    ring: "hover:border-slate-400",
    tint: "from-slate-100",
    iconBg: "bg-slate-100 text-slate-700",
  },
];

export function OverviewCards() {
  return (
    <section
      aria-labelledby="verdicts-heading"
      className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-28"
    >
      <Reveal className="max-w-2xl">
        <p className="lp-eyebrow">Four possible outcomes</p>
        <h2
          id="verdicts-heading"
          className="mt-4 text-4xl font-extrabold tracking-[-0.035em] text-slate-900 sm:text-5xl"
        >
          Every comparison ends in a clear signal.
        </h2>
      </Reveal>

      <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {VERDICTS.map((v, i) => {
          const meta = VERDICT_META[v.code];
          return (
            <Reveal key={v.code} delay={i * 0.08}>
              <motion.article
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 320, damping: 24 }}
                className={`group relative h-full overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition-[border-color,box-shadow] duration-300 hover:shadow-lg ${v.ring}`}
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${v.tint} to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
                />
                <div className="relative">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 ${v.iconBg}`}
                  >
                    {meta.icon("h-6 w-6")}
                  </span>
                  <h3 className={`mt-6 text-xl font-extrabold ${meta.textClass}`}>
                    {meta.label}
                  </h3>
                  <p className="mt-2 text-base leading-relaxed text-slate-600">
                    {v.line}
                  </p>
                </div>
              </motion.article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
