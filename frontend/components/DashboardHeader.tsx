"use client";

import { usePathname } from "next/navigation";

interface PageMeta {
  title: string;
  description: string;
}

function getPageMeta(pathname: string): PageMeta {
  if (pathname.startsWith("/assessment")) {
    return {
      title: "Worksheet Assessment",
      description:
        "Upload a worksheet PDF, define your learning objective and rubric, and evaluate a student answer.",
    };
  }
  if (pathname.startsWith("/history")) {
    return {
      title: "Assessment History",
      description:
        "Temporary in-memory session record. Results are not persisted to a database.",
    };
  }
  if (pathname.startsWith("/settings")) {
    return {
      title: "Settings & System Status",
      description:
        "Inspect live backend connectivity, Gemini readiness, and workspace architecture constraints.",
    };
  }
  return {
    title: "Overview",
    description:
      "Barrier-aware educational assessment workspace designed to support teacher judgment.",
  };
}

interface DashboardHeaderProps {
  onOpenMobileMenu: () => void;
}

export function DashboardHeader({ onOpenMobileMenu }: DashboardHeaderProps) {
  const pathname = usePathname();
  const meta = getPageMeta(pathname);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 lg:hidden"
            aria-label="Open navigation menu"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
              />
            </svg>
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
              {meta.title}
            </h1>
            <p className="hidden truncate text-xs text-slate-500 sm:block sm:text-sm">
              {meta.description}
            </p>
          </div>
        </div>

        <div
          className="flex shrink-0 items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-3"
          title="Demo workspace — authentication is not enabled in this MVP"
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700"
            aria-hidden="true"
          >
            DT
          </span>
          <div className="hidden text-left sm:block">
            <span className="block text-xs font-semibold leading-tight text-slate-800">
              Demo Teacher
            </span>
            <span className="block text-[10px] font-medium leading-tight text-slate-500">
              Demo Profile · No Login
            </span>
          </div>
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 sm:hidden">
            Demo
          </span>
        </div>
      </div>
    </header>
  );
}
