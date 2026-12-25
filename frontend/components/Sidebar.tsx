"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { BrandMark } from "@/components/LandingNav";
import { LP_EASE, LP_SPRING } from "@/components/MotionProvider";

interface NavItem {
  label: string;
  href: string;
  subtitle: string;
  icon: (active: boolean) => ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Overview",
    href: "/",
    subtitle: "Product story",
    icon: (active) => (
      <svg
        className={`h-5 w-5 shrink-0 ${active ? "text-[#F2B632]" : "text-[#A9BDB1]"}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75"
        />
      </svg>
    ),
  },
  {
    label: "Assessment",
    href: "/assessment",
    subtitle: "Upload & evaluate",
    icon: (active) => (
      <svg
        className={`h-5 w-5 shrink-0 ${active ? "text-[#F2B632]" : "text-[#A9BDB1]"}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
        />
      </svg>
    ),
  },
  {
    label: "History",
    href: "/history",
    subtitle: "This session",
    icon: (active) => (
      <svg
        className={`h-5 w-5 shrink-0 ${active ? "text-[#F2B632]" : "text-[#A9BDB1]"}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  },
  {
    label: "Settings",
    href: "/settings",
    subtitle: "Connection status",
    icon: (active) => (
      <svg
        className={`h-5 w-5 shrink-0 ${active ? "text-[#F2B632]" : "text-[#A9BDB1]"}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75"
        />
      </svg>
    ),
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  const renderContent = (id: "desktop" | "mobile") => (
    <div className="flex h-full flex-col border-r border-[#2E5244] bg-[#183A2F] text-[#F4EFE0]">
      <div className="flex h-20 items-center justify-between border-b border-[#2E5244] px-6">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B632]"
        >
          <BrandMark className="h-6 w-7" />
          <div>
            <span className="block font-display text-[17px] font-medium leading-tight text-[#F4EFE0]">
              LearnPulse
            </span>
            <span className="block text-[11px] font-medium text-[#A9BDB1]">
              Teacher Desk
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-[#A9BDB1] hover:bg-[#10261F] hover:text-[#F4EFE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B632] lg:hidden"
          aria-label="Close navigation menu"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 px-4 py-6" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              aria-current={active ? "page" : undefined}
              className={`group relative flex items-center gap-3 rounded-[14px] px-3.5 py-3 text-[15px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B632] ${
                active
                  ? "font-semibold text-[#F4EFE0]"
                  : "font-medium text-[#A9BDB1] hover:bg-[#10261F]/45 hover:text-[#F4EFE0]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`sidebar-pill-${id}`}
                  transition={LP_SPRING}
                  className="absolute inset-0 rounded-[14px] border border-[#2E5244] bg-[#10261F]"
                  aria-hidden="true"
                />
              )}
              {active && (
                <motion.span
                  layoutId={`sidebar-bar-${id}`}
                  transition={LP_SPRING}
                  className="absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-r-full bg-[#F2B632]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{item.icon(active)}</span>
              <div className="relative z-10 min-w-0">
                <span className="block truncate leading-tight">{item.label}</span>
                <span className="block truncate text-[12px] font-normal text-[#A9BDB1]">
                  {item.subtitle}
                </span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#2E5244] p-5">
        <div className="rounded-[14px] border border-[#2E5244] bg-[#10261F]/65 p-4">
          <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#F2B632]">
            Responsible AI
          </p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#A9BDB1]">
            Educational support only — not a diagnosis. The teacher always has
            the final say.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[264px] shrink-0 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">
        {renderContent("desktop")}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#10261F]/60"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.32, ease: LP_EASE }}
              className="relative z-10 w-[280px] max-w-[85vw] shadow-xl"
            >
              {renderContent("mobile")}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
