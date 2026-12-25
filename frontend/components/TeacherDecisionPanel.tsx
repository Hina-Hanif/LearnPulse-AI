"use client";

import { useState, type FormEvent } from "react";
import type { TeacherDecisionRecord } from "@/lib/types";

const DECISION_OPTIONS = [
  "Confirm AI classification as working hypothesis",
  "Adjust to Concept Gap",
  "Adjust to Possible Format Barrier",
  "Adjust to Both (Concept Gap & Format Barrier)",
  "Keep Unclear — Follow-up Check Needed",
];

export function TeacherDecisionPanel({
  savedDecision,
  onSaveDecision,
}: {
  savedDecision: TeacherDecisionRecord | null;
  onSaveDecision: (record: TeacherDecisionRecord) => void;
}) {
  const [reviewed, setReviewed] = useState(savedDecision?.reviewed ?? false);
  const [decision, setDecision] = useState(
    savedDecision?.decision ?? DECISION_OPTIONS[0]
  );
  const [notes, setNotes] = useState(savedDecision?.notes ?? "");
  const [furtherAssessmentRequired, setFurtherAssessmentRequired] = useState(
    savedDecision?.furtherAssessmentRequired ?? false
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSaveDecision({
      reviewed,
      decision,
      notes: notes.trim(),
      furtherAssessmentRequired,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="lp-paper-sheet space-y-5 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
            Step 4 of 4
          </span>
          <h3 className="mt-1 font-display text-[22px] font-medium text-[#15231D]">
            Teacher Review &amp; Decision
          </h3>
          <p className="mt-1 text-[14px] text-[#55655C]">
            You have the final say. Confirm or adjust the working hypothesis.
          </p>
        </div>

        {savedDecision && (
          <span className="rounded-full border border-[#1F6F5B]/35 bg-[#EEF5F2] px-3 py-1 text-[12px] font-semibold text-[#1F6F5B]">
            Saved ({new Date(savedDecision.updatedAt).toLocaleTimeString()})
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="space-y-3">
          <label className="flex cursor-pointer items-start gap-3 rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4">
            <input
              type="checkbox"
              checked={reviewed}
              onChange={(e) => setReviewed(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#1F6F5B]"
            />
            <span className="text-[14px] text-[#15231D]">
              <strong className="block font-semibold">Mark result as reviewed</strong>
              <span className="text-[#55655C]">
                Confirm you inspected evidence from both answers.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4">
            <input
              type="checkbox"
              checked={furtherAssessmentRequired}
              onChange={(e) => setFurtherAssessmentRequired(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#1F6F5B]"
            />
            <span className="text-[14px] text-[#15231D]">
              <strong className="block font-semibold">
                Further assessment required
              </strong>
              <span className="text-[#55655C]">
                Flag for an oral check-in or classroom follow-up.
              </span>
            </span>
          </label>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="teacher-decision-select"
              className="block text-[13px] font-semibold text-[#15231D]"
            >
              Teacher Decision
            </label>
            <select
              id="teacher-decision-select"
              value={decision}
              onChange={(e) => setDecision(e.target.value)}
              className="lp-input mt-1.5"
            >
              {DECISION_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="teacher-decision-notes"
              className="block text-[13px] font-semibold text-[#15231D]"
            >
              Teacher Notes (optional)
            </label>
            <textarea
              id="teacher-decision-notes"
              rows={3}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Record classroom context or follow-up plans..."
              className="lp-input mt-1.5"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E0CB] pt-4">
        <p className="text-[13px] text-[#55655C]">
          Session-only storage — clears on refresh.
        </p>
        <button type="submit" className="lp-btn-green !py-2.5 !text-[14px]">
          Save Teacher Decision
        </button>
      </div>
    </form>
  );
}
