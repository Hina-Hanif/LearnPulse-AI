"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { DashboardHeader, PageTitleBanner } from "@/components/DashboardHeader";
import { LP_EASE } from "@/components/MotionProvider";
import { Sidebar } from "@/components/Sidebar";

export function DashboardShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  if (pathname === "/") {
    return <>{children}</>;
  }

  return (
    <div className="relative min-h-screen bg-[#FAF6EC] text-[#15231D]">
      <div aria-hidden="true" className="lp-grain-overlay fixed inset-0 z-0" />
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="relative z-10 flex min-h-screen flex-col lg:pl-[264px]">
        <DashboardHeader onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1180px] flex-1 px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: LP_EASE }}
          >
            <PageTitleBanner />
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
