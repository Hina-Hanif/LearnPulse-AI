"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import type {
  SessionAssessmentRecord,
  WorksheetAnalysisResponse,
} from "@/lib/types";

interface SessionContextValue {
  records: SessionAssessmentRecord[];
  addRecord: (filename: string, response: WorksheetAnalysisResponse) => void;
  clearRecords: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<SessionAssessmentRecord[]>([]);

  const addRecord = useCallback(
    (filename: string, response: WorksheetAnalysisResponse) => {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `session-${Date.now()}`;
      setRecords((prev) => [
        {
          id,
          createdAt: new Date().toISOString(),
          filename,
          response,
        },
        ...prev,
      ]);
    },
    []
  );

  const clearRecords = useCallback(() => {
    setRecords([]);
  }, []);

  return (
    <SessionContext.Provider value={{ records, addRecord, clearRecords }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSessionRecords(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSessionRecords must be used within SessionProvider");
  }
  return ctx;
}
