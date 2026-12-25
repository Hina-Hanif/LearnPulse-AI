"use client";

import { usePathname } from "next/navigation";

function getPageMeta(pathname: string) {
  if (pathname.startsWith("/assessment")) {
    return {
      title: "Worksheet Assessment",
      subtitle: "One focused step at a time, from upload to teacher sign-off.",
    };
  }
  if (pathname.startsWith("/history")) {
    return {
      title: "Session History",
      subtitle: "Temporary in-memory timeline — clears when you refresh.",
    };
  }
  if (pathname.startsWith("/settings")) {
    return {
      title: "Settings",
      subtitle: "Live connection health, AI readiness, and privacy.",
    };
  }
  return { title: "Overview", subtitle: "" };
}

export function DashboardHeader({
  onOpenMobileMenu,
}: {
  onOpenMobileMenu: () => void;
}) {
  const pathname = usePathname();
  const meta = getPageMeta(pathname);

  return (
    <header className="sticky top-0 z-20 border-b border-[#E9E0CB] bg-[#FAF6EC]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex items-center justify-center rounded-full border border-[#E9E0CB] bg-[#FFFDF8] p-2 text-[#15231D] hover:bg-[#EFE8D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6F5B] lg:hidden"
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
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>

          <p className="truncate text-[14px] font-medium text-[#55655C]">
            Teacher Desk <span className="mx-1.5 text-[#CFC3A6]">/</span>
            <span className="font-semibold text-[#15231D]">{meta.title}</span>
          </p>
        </div>

        <div
          className="flex shrink-0 items-center gap-2.5 rounded-full border border-[#E9E0CB] bg-[#FFFDF8] p-1 sm:py-1 sm:pl-1 sm:pr-3.5"
          title="Demo workspace — session-only, no account required"
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#183A2F] text-[11px] font-bold text-[#F4EFE0]"
            aria-hidden="true"
          >
            DT
          </span>
          <span className="hidden text-[13px] font-semibold text-[#15231D] sm:inline">
            Demo Teacher
          </span>
        </div>
      </div>
    </header>
  );
}

export function PageTitleBanner() {
  const pathname = usePathname();
  const meta = getPageMeta(pathname);
  return (
    <div className="mb-8 border-b border-[#E9E0CB] pb-6">
      <h1 className="font-display text-[34px] font-medium leading-[1.08] tracking-[-0.025em] text-[#15231D] sm:text-[44px]">
        {meta.title}
      </h1>
      {meta.subtitle && (
        <p className="mt-2 text-[16px] text-[#55655C]">{meta.subtitle}</p>
      )}
    </div>
  );
}
