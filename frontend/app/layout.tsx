import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { SessionProvider } from "@/components/SessionContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "LearnPulse AI — Teacher Assessment Workspace",
  description:
    "Barrier-aware Misconception Analysis for teachers — educational assessment support, not a medical diagnosis system.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <SessionProvider>
          <DashboardShell>{children}</DashboardShell>
        </SessionProvider>
      </body>
    </html>
  );
}
