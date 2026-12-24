import Link from "next/link";
import { OverviewCards } from "@/components/OverviewCards";

const WORKFLOW_STEPS = [
  {
    step: "1",
    title: "Upload Worksheet PDF",
    detail:
      "Extract page text and detect numbered questions in memory—uploaded files are never saved permanently.",
  },
  {
    step: "2",
    title: "Define Objective & Rubric",
    detail:
      "Specify the learning objective and one or more weighted rubric criteria that define conceptual mastery.",
  },
  {
    step: "3",
    title: "Enter Student Answer",
    detail:
      "Paste an anonymized student response without names or personal identifying information.",
  },
  {
    step: "4",
    title: "Review Evidence-Based Evaluation",
    detail:
      "Inspect rubric scores, demonstrated and missing concepts, and verbatim quotes from the student's work.",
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
              LearnPulse AI helps teachers analyze student worksheet responses
              against approved rubrics with transparent verbatim evidence,
              laying the foundation for barrier-aware misconception analysis.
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
          conditions. All evaluations are intended to inform teacher review.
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
            Worksheet Assessment Workflow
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

      {/* Three stat-free feature cards */}
      <OverviewCards />
    </div>
  );
}
