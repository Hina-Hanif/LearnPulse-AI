import Link from "next/link";
import { OverviewCards } from "@/components/OverviewCards";

const WORKFLOW_STEPS = [
  {
    step: "1",
    title: "Upload Worksheet & Assess",
    detail:
      "Extract PDF worksheet questions in memory, align your learning objective and rubric, and score the student's original response with verbatim evidence.",
  },
  {
    step: "2",
    title: "Test Alternative Format",
    detail:
      "Generate an equivalent alternative-format question preserving rigor, enter the student's second attempt, and run four-way barrier analysis (or skip if not needed).",
  },
  {
    step: "3",
    title: "Deliver Targeted Intervention",
    detail:
      "Generate simple learning guidance, a recommended activity, and exactly three progressive practice questions with teacher-only answer reveal.",
  },
  {
    step: "4",
    title: "Reassess & Sign Off",
    detail:
      "Compare new practice answers against the original rubric and record your final teacher review in temporary session state.",
  },
];

const BARRIER_CLASSIFICATIONS = [
  {
    code: "concept_gap",
    title: "Concept Gap",
    badgeClasses:
      "bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-200",
    description:
      "Both original and alternative responses point toward the same missing concept or misconception.",
  },
  {
    code: "possible_format_barrier",
    title: "Possible Format Barrier",
    badgeClasses: "bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200",
    description:
      "Understanding appears clearer in the alternative format, suggesting presentation or wording may have obstructed expression (never treated as proof).",
  },
  {
    code: "both",
    title: "Both",
    badgeClasses:
      "bg-violet-50 text-violet-800 ring-1 ring-inset ring-violet-200",
    description:
      "Partial improvement appears in the alternative format while meaningful conceptual gaps still remain.",
  },
  {
    code: "unclear_teacher_review_required",
    title: "Unclear — Teacher Review Required",
    badgeClasses:
      "bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-300",
    description:
      "Questions are not confidently comparable, evidence is brief, or results conflict—explicitly routed to teacher judgment.",
  },
];

export default function OverviewPage() {
  return (
    <div className="space-y-8">
      {/* Welcome hero */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
              Teacher Assessment Workspace · MVP
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              A wrong answer doesn&apos;t always mean a student doesn&apos;t know.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              LearnPulse AI helps teachers distinguish between conceptual gaps
              and possible presentation or format barriers using rubric-grounded
              evidence, equivalent alternative questions, targeted practice, and
              teacher-controlled review.
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
            <Link
              href="/assessment"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              <span>Start New Assessment</span>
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
                  d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                />
              </svg>
            </Link>
            <Link
              href="/settings"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              Check Backend Status
            </Link>
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900 sm:text-sm">
          <strong className="font-semibold">Educational support only:</strong>{" "}
          LearnPulse AI does not diagnose learning disabilities or medical
          conditions. All classifications represent possible evidence subject to
          teacher review, and session data clears on page refresh.
        </div>
      </section>

      {/* Workflow explanation */}
      <section
        aria-labelledby="workflow-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="workflow-heading"
            className="text-base font-semibold text-slate-900"
          >
            End-to-End Teacher Workflow
          </h2>
          <p className="text-xs text-slate-500">
            Session-only state · No student database
          </p>
        </div>

        <ol className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => (
            <li
              key={item.step}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                {item.step}
              </span>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {item.detail}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Four Barrier-Aware Classifications */}
      <section
        aria-labelledby="classifications-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="classifications-heading"
            className="text-base font-semibold text-slate-900"
          >
            Four Barrier-Aware Classifications
          </h2>
          <p className="text-xs text-slate-500">
            Evidence-grounded hypotheses · Teacher remains final decision-maker
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {BARRIER_CLASSIFICATIONS.map((item) => (
            <div
              key={item.code}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${item.badgeClasses}`}
                >
                  {item.title}
                </span>
                <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-500 ring-1 ring-slate-200">
                  {item.code}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Three stat-free feature cards */}
      <OverviewCards />
    </div>
  );
}
