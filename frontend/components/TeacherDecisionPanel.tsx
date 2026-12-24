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

interface TeacherDecisionPanelProps {
  savedDecision: TeacherDecisionRecord | null;
  onSaveDecision: (record: TeacherDecisionRecord) => void;
}

export function TeacherDecisionPanel({
  savedDecision,
  onSaveDecision,
}: TeacherDecisionPanelProps) {
  const [reviewed, setReviewed] = useState<boolean>(
    savedDecision?.reviewed ?? false
  );
  const [decision, setDecision] = useState<string>(
    savedDecision?.decision ?? DECISION_OPTIONS[0]
  );
  const [notes, setNotes] = useState<string>(savedDecision?.notes ?? "");
  const [furtherAssessmentRequired, setFurtherAssessmentRequired] =
    useState<boolean>(savedDecision?.furtherAssessmentRequired ?? false);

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
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Step 4 of 4
          </span>
          <h3 className="mt-0.5 text-base font-semibold text-slate-900">
            Teacher Review & Decision
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            You remain the final decision-maker. Record your judgment and
            whether follow-up assessment is needed.
          </p>
        </div>

        {savedDecision && (
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
            Saved in Session (
            {new Date(savedDecision.updatedAt).toLocaleTimeString()})
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <input
              type="checkbox"
              checked={reviewed}
              onChange={(e) => setReviewed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs text-slate-800">
              <strong className="block font-semibold text-slate-900">
                Mark result as reviewed
              </strong>
              Confirm you have examined the evidence from both student answers.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <input
              type="checkbox"
              checked={furtherAssessmentRequired}
              onChange={(e) => setFurtherAssessmentRequired(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs text-slate-800">
              <strong className="block font-semibold text-slate-900">
                Further assessment required
              </strong>
              Flag this case for an oral check-in or additional classroom
              observation.
            </span>
          </label>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="teacher-decision-select"
              className="block text-xs font-semibold text-slate-700"
            >
              Teacher Decision
            </label>
            <select
              id="teacher-decision-select"
              value={decision}
              onChange={(e) => setDecision(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
              className="block text-xs font-semibold text-slate-700"
            >
              Teacher Notes (optional)
            </label>
            <textarea
              id="teacher-decision-notes"
              rows={3}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Record classroom context, next check-in plan, or adjustments..."
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-500">
          Temporary session storage only: teacher decisions will not persist
          after page refresh or server restart.
        </p>
        <button
          type="submit"
          className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          Save Teacher Decision
        </button>
      </div>
    </form>
  );
}
