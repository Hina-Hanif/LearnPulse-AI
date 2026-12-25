"use client";

import { useState, type FormEvent } from "react";
import type { InterventionTeacherReviewRecord } from "@/lib/types";

export function InterventionTeacherReviewPanel({
  savedReview,
  onSaveReview,
}: {
  savedReview: InterventionTeacherReviewRecord | null;
  onSaveReview: (review: InterventionTeacherReviewRecord) => void;
}) {
  const [reviewed, setReviewed] = useState(savedReview?.reviewed ?? false);
  const [recommendFurtherPractice, setRecommendFurtherPractice] = useState(
    savedReview?.recommendFurtherPractice ?? false
  );
  const [anotherReassessmentNeeded, setAnotherReassessmentNeeded] = useState(
    savedReview?.anotherReassessmentNeeded ?? false
  );
  const [notes, setNotes] = useState(savedReview?.notes ?? "");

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
    <form onSubmit={handleSubmit} className="lp-paper-sheet space-y-5 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
            Step 5 of 5
          </span>
          <h3 className="mt-1 font-display text-[22px] font-medium text-[#15231D]">
            Intervention Teacher Review
          </h3>
          <p className="mt-1 text-[14px] text-[#55655C]">
            Record your instructional review and follow-up plan.
          </p>
        </div>

        {savedReview && (
          <span className="rounded-full border border-[#1F6F5B]/35 bg-[#EEF5F2] px-3 py-1 text-[12px] font-semibold text-[#1F6F5B]">
            Saved ({new Date(savedReview.updatedAt).toLocaleTimeString()})
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2.5">
          {[
            {
              checked: reviewed,
              onChange: setReviewed,
              title: "Mark intervention reviewed",
              sub: "Confirm review of guidance and reassessment evidence.",
            },
            {
              checked: recommendFurtherPractice,
              onChange: setRecommendFurtherPractice,
              title: "Recommend further practice",
              sub: "Assign additional scaffolded practice on remaining gaps.",
            },
            {
              checked: anotherReassessmentNeeded,
              onChange: setAnotherReassessmentNeeded,
              title: "Another reassessment needed",
              sub: "Schedule a follow-up check to confirm retention.",
            },
          ].map((item) => (
            <label
              key={item.title}
              className="flex cursor-pointer items-start gap-3 rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-3.5"
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => item.onChange(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#1F6F5B]"
              />
              <span className="text-[14px] text-[#15231D]">
                <strong className="block font-semibold">{item.title}</strong>
                <span className="text-[#55655C]">{item.sub}</span>
              </span>
            </label>
          ))}
        </div>

        <div>
          <label
            htmlFor="intervention-teacher-notes"
            className="block text-[13px] font-semibold text-[#15231D]"
          >
            Teacher Notes (optional)
          </label>
          <textarea
            id="intervention-teacher-notes"
            rows={5}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record follow-up notes or classroom observations..."
            className="lp-input mt-1.5"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E0CB] pt-4">
        <p className="text-[13px] text-[#55655C]">
          Temporary session state — resets on refresh.
        </p>
        <button type="submit" className="lp-btn-green !py-2.5 !text-[14px]">
          Save Intervention Review
        </button>
      </div>
    </form>
  );
}
