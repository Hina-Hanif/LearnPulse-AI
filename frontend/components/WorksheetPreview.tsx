"use client";

import { useState } from "react";
import type { WorksheetUploadResponse } from "@/lib/types";

interface WorksheetPreviewProps {
  worksheet: WorksheetUploadResponse;
}

export function WorksheetPreview({ worksheet }: WorksheetPreviewProps) {
  const [expanded, setExpanded] = useState<boolean>(
    worksheet.questions.length === 0
  );

  const statusBadge = (() => {
    if (worksheet.extraction_status === "success") {
      return {
        label: "Extracted Successfully",
        classes:
          "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
      };
    }
    if (worksheet.extraction_status === "needs_teacher_review") {
      return {
        label: "Teacher Review Recommended",
        classes:
          "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
      };
    }
    return {
      label: "No Extractable Text (OCR Unsupported)",
      classes: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
    };
  })();

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge.classes}`}
          >
            {statusBadge.label}
          </span>
          <span className="text-xs font-medium text-slate-600">
            {worksheet.page_count}{" "}
            {worksheet.page_count === 1 ? "page" : "pages"}
          </span>
          <span className="text-xs text-slate-400">·</span>
          <span className="text-xs font-medium text-slate-600">
            {worksheet.questions.length}{" "}
            {worksheet.questions.length === 1
              ? "question detected"
              : "questions detected"}
          </span>
        </div>

        {worksheet.extracted_text && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-xs font-semibold text-indigo-700 hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded px-1.5 py-0.5"
          >
            {expanded ? "Hide Full Extracted Text" : "View Full Extracted Text"}
          </button>
        )}
      </div>

      <p className="text-xs text-slate-600">{worksheet.message}</p>

      {worksheet.teacher_review_required && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <strong className="font-semibold">Teacher review flagged:</strong>{" "}
          Verify the extracted text or enter the exact question text manually
          below before running the assessment.
        </div>
      )}

      {worksheet.warnings.length > 0 && (
        <ul className="space-y-1.5 rounded-lg border border-amber-200 bg-white p-3 text-xs text-amber-900">
          {worksheet.warnings.map((warning, idx) => (
            <li key={`${warning}-${idx}`} className="flex items-start gap-2">
              <span
                className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500"
                aria-hidden="true"
              />
              <span>{warning}</span>
            </li>
          ))}
        </ul>
      )}

      {expanded && worksheet.extracted_text && (
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Extracted Worksheet Text
          </p>
          <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-800">
            {worksheet.extracted_text}
          </pre>
        </div>
      )}
    </div>
  );
}
