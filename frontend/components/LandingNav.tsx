"use client";

import { useMotionValueEvent, useScroll } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { MagneticButton } from "@/components/MagneticButton";

export function BrandMark({
  className = "h-7 w-7",
  color = "#F2B632",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 36 28"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 15 H9.5 L13.5 5 L18.5 23 L23.5 9.5 L26.5 15 H34"
        stroke={color}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const NAV_LINKS = [
  { label: "Assessment", href: "/assessment" },
  { label: "History", href: "/history" },
  { label: "Settings", href: "/settings" },
];

export function LandingNav() {
  const { scrollY } = useScroll();
  const [condensed, setCondensed] = useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setCondensed(latest > 48);
  });

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 flex justify-center transition-[padding] duration-500 ease-classroom ${
        condensed ? "px-4 pt-3 sm:px-6" : "px-0 pt-0"
      }`}
    >
      <div
        className={`flex w-full items-center justify-between gap-2 transition-[max-width,padding,background-color,border-color,border-radius,box-shadow] duration-500 ease-classroom ${
          condensed
            ? "max-w-[760px] rounded-full border border-[#2E5244] bg-[#10261F]/95 px-3.5 py-2 shadow-pill sm:px-5"
            : "max-w-[1280px] rounded-none border border-transparent bg-transparent px-4 py-4 sm:px-8 sm:py-5 lg:px-10"
        }`}
      >
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-0.5 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B632] sm:gap-2 sm:px-1"
        >
          <BrandMark className="h-5 w-6 sm:h-6 sm:w-7" />
          <span className="font-display text-[15px] font-medium tracking-[-0.02em] text-[#F4EFE0] sm:text-[17px]">
            LearnPulse
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex shrink-0 items-center gap-0.5 sm:gap-2"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-2 py-1.5 text-[12.5px] font-medium text-[#A9BDB1] transition-colors duration-200 hover:bg-[#183A2F] hover:text-[#F4EFE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B632] sm:px-3.5 sm:text-[14px]"
            >
              {item.label}
            </Link>
          ))}

          <MagneticButton strength={0.16} className="ml-1 hidden sm:inline-block">
            <Link
              href="/assessment"
              className={`inline-flex items-center rounded-full bg-[#F2B632] font-bold text-[#10261F] transition-[padding,background-color] duration-300 ease-classroom hover:bg-[#F5C14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B632] focus-visible:ring-offset-2 focus-visible:ring-offset-[#10261F] ${
                condensed ? "px-4 py-1.5 text-[13px]" : "px-5 py-2.5 text-[14px]"
              }`}
            >
              Start new assessment
            </Link>
          </MagneticButton>
        </nav>
      </div>
    </header>
  );
}
