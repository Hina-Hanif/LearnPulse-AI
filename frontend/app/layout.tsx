import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { MotionProvider } from "@/components/MotionProvider";
import { SessionProvider } from "@/components/SessionContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "LearnPulse AI — Barrier-Aware Assessment for Teachers",
  description:
    "A wrong answer doesn't mean a student doesn't know. Educational assessment support for teachers — not a diagnosis.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Fraunces:ital,opsz,wght@0,9..144,400..800;1,9..144,400..600&family=Manrope:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#FAF6EC] font-sans text-[#15231D]">
        <MotionProvider>
          <SessionProvider>
            <DashboardShell>{children}</DashboardShell>
          </SessionProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
