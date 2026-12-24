"use client";

import { useState, type FormEvent } from "react";
import type { InterventionTeacherReviewRecord } from "@/lib/types";

interface InterventionTeacherReviewPanelProps {
  savedReview: InterventionTeacherReviewRecord | null;
  onSaveReview: (review: InterventionTeacherReviewRecord) => void;
}

export function InterventionTeacherReviewPanel({
  savedReview,
  onSaveReview,
}: InterventionTeacherReviewPanelProps) {
  const [reviewed, setReviewed] = useState<boolean>(
    savedReview?.reviewed ?? false
  );
  const [recommendFurtherPractice, setRecommendFurtherPractice] =
    useState<boolean>(savedReview?.recommendFurtherPractice ?? false);
  const [anotherReassessmentNeeded, setAnotherReassessmentNeeded] =
    useState<boolean>(savedReview?.anotherReassessmentNeeded ?? false);
  const [notes, setNotes] = useState<string>(savedReview?.notes ?? "");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSaveReview({
      reviewed,
      recommendFurtherPractice,
      anotherReassessmentNeeded,
      notes: notes.trim(),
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
            Step 5 of 5
          </span>
          <h3 className="mt-0.5 text-base font-semibold text-slate-900">
            Intervention Teacher Review
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Record your instructional review and follow-up plan for this
            student.
          </p>
        </div>

        {savedReview && (
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
            Intervention Review Saved (
            {new Date(savedReview.updatedAt).toLocaleTimeString()})
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2.5">
          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <input
              type="checkbox"
              checked={reviewed}
              onChange={(e) => setReviewed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs text-slate-800">
              <strong className="block font-semibold text-slate-900">
                Mark intervention reviewed
              </strong>
              Confirm you reviewed the learning plan and reassessment evidence.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <input
              type="checkbox"
              checked={recommendFurtherPractice}
              onChange={(e) => setRecommendFurtherPractice(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs text-slate-800">
              <strong className="block font-semibold text-slate-900">
                Recommend further practice
              </strong>
              Assign additional scaffolded practice on remaining gaps.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <input
              type="checkbox"
              checked={anotherReassessmentNeeded}
              onChange={(e) => setAnotherReassessmentNeeded(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs text-slate-800">
              <strong className="block font-semibold text-slate-900">
                Another reassessment needed
              </strong>
              Schedule an independent follow-up check to confirm retention.
            </span>
          </label>
        </div>

        <div>
          <label
            htmlFor="intervention-teacher-notes"
            className="block text-xs font-semibold text-slate-700"
          >
            Teacher Notes (optional)
          </label>
          <textarea
            id="intervention-teacher-notes"
            rows={5}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record follow-up notes, classroom observations, or next check-in date..."
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-500">
          Temporary session state only: teacher review notes and flags reset
          after page refresh or backend restart.
        </p>
        <button
          type="submit"
          className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          Save Intervention Review
        </button>
      </div>
    </form>
  );
}
