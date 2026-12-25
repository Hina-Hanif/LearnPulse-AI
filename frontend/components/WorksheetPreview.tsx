"use client";

import { useState } from "react";
import type { WorksheetUploadResponse } from "@/lib/types";

export function WorksheetPreview({ worksheet }: { worksheet: WorksheetUploadResponse }) {
  const [expanded, setExpanded] = useState<boolean>(worksheet.questions.length === 0);

  const badge =
    worksheet.extraction_status === "success"
      ? { label: "Extracted Successfully", cls: "border-[#1F6F5B]/35 bg-[#EEF5F2] text-[#1F6F5B]" }
      : worksheet.extraction_status === "needs_teacher_review"
        ? { label: "Teacher Review Recommended", cls: "border-[#7A4E00]/35 bg-[#FAF2E1] text-[#7A4E00]" }
        : { label: "No Extractable Text (OCR Unsupported)", cls: "border-[#B3322B]/35 bg-[#FBF1F0] text-[#B3322B]" };

  return (
    <div className="space-y-4 rounded-[18px] border border-[#E9E0CB] bg-[#FAF6EC] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`inline-flex items-center rounded-full border px-3 py-0.5 text-[12px] font-semibold ${badge.cls}`}>
            {badge.label}
          </span>
          <span className="lp-num text-[14px] text-[#55655C]">
            {worksheet.page_count} {worksheet.page_count === 1 ? "page" : "pages"} ·{" "}
            {worksheet.questions.length}{" "}
            {worksheet.questions.length === 1 ? "question detected" : "questions detected"}
          </span>
        </div>

        {worksheet.extracted_text && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded-full px-3 py-1 text-[13px] font-semibold text-[#1F6F5B] hover:bg-[#EEF5F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6F5B]"
          >
            {expanded ? "Hide Full Extracted Text" : "View Full Extracted Text"}
          </button>
        )}
      </div>

      <p className="text-[15px] text-[#55655C]">{worksheet.message}</p>

      {worksheet.teacher_review_required && (
        <div className="rounded-[12px] border border-[#7A4E00]/25 bg-[#FAF2E1] px-4 py-3 text-[14px] text-[#593900]">
          <strong className="font-semibold">Teacher review flagged:</strong> Verify the
          extracted text or enter the exact question text manually below before continuing.
        </div>
      )}

      {worksheet.warnings.length > 0 && (
        <ul className="space-y-1.5 rounded-[12px] border border-[#E9E0CB] bg-[#FFFDF8] p-4 text-[14px] text-[#593900]">
          {worksheet.warnings.map((warning, idx) => (
            <li key={`${warning}-${idx}`} className="flex items-start gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7A4E00]" aria-hidden="true" />
              <span>{warning}</span>
            </li>
          ))}
        </ul>
      )}

      {expanded && worksheet.extracted_text && (
        <div>
          <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
            Extracted Worksheet Text
          </p>
          <pre className="max-h-60 overflow-y-auto whitespace-pre-wrap rounded-[14px] border border-[#E9E0CB] bg-[#FFFDF8] p-4 font-mono text-[13px] leading-relaxed text-[#15231D]">
            {worksheet.extracted_text}
          </pre>
        </div>
      )}
    </div>
  );
}
