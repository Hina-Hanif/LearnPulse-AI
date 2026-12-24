"use client";

import { ErrorMessage } from "@/components/ErrorMessage";
import { LoadingState } from "@/components/LoadingState";
import type {
  AlternativeFormatType,
  AlternativeQuestionResponse,
} from "@/lib/types";

export const ALTERNATIVE_FORMAT_OPTIONS: {
  value: AlternativeFormatType;
  label: string;
  hint: string;
}[] = [
  {
    value: "step_by_step",
    label: "Step-by-step presentation",
    hint: "Breaks complex instructions into clear numbered steps.",
  },
  {
    value: "shorter_separated_instructions",
    label: "Shorter, clearly separated instructions",
    hint: "Reduces dense sentence length while keeping the same concept.",
  },
  {
    value: "structured_bullets",
    label: "Structured text or bullet points",
    hint: "Organizes prompt requirements as clean scannable bullets.",
  },
  {
    value: "visual_friendly_description",
    label: "Visual-friendly textual description",
    hint: "Text-only description of a simple diagram or labeled structure.",
  },
  {
    value: "audio_friendly_wording",
    label: "Audio-friendly wording (read-aloud)",
    hint: "Natural spoken phrasing a teacher can read aloud clearly.",
  },
];

interface AlternativeFormatPanelProps {
  originalQuestion: string;
  learningObjective: string;
  preferredFormat: AlternativeFormatType;
  generating: boolean;
  error: { title: string; message: string; code?: string } | null;
  generated: AlternativeQuestionResponse | null;
  editedAlternativeQuestion: string;
  onChangeFormat: (format: AlternativeFormatType) => void;
  onGenerate: () => void;
  onEditAlternativeQuestion: (value: string) => void;
  onDismissError: () => void;
}

export function AlternativeFormatPanel({
  originalQuestion,
  learningObjective,
  preferredFormat,
  generating,
  error,
  generated,
  editedAlternativeQuestion,
  onChangeFormat,
  onGenerate,
  onEditAlternativeQuestion,
  onDismissError,
}: AlternativeFormatPanelProps) {
  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Step 1 of 4
          </span>
          <h3 className="mt-0.5 text-base font-semibold text-slate-900">
            Generate Equivalent Alternative Question
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Adjust question presentation while preserving the learning objective
            and conceptual difficulty. You can edit the generated prompt before
            using it.
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={generating}
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {generating ? "Generating Format..." : "Generate Alternative Format"}
        </button>
      </div>

      {/* Original Question & Objective Context */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Original Question
          </p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-800">
            {originalQuestion}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Learning Objective (Preserved)
          </p>
          <p className="mt-1.5 text-sm text-slate-800">{learningObjective}</p>
        </div>
      </div>

      {/* Format Selection */}
      <div>
        <label
          htmlFor="alternative-format-select"
          className="block text-xs font-semibold text-slate-700"
        >
          Alternative Presentation Format
        </label>
        <select
          id="alternative-format-select"
          value={preferredFormat}
          onChange={(e) =>
            onChangeFormat(e.target.value as AlternativeFormatType)
          }
          disabled={generating}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:max-w-md"
        >
          {ALTERNATIVE_FORMAT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">
          {
            ALTERNATIVE_FORMAT_OPTIONS.find((o) => o.value === preferredFormat)
              ?.hint
          }
        </p>
      </div>

      {generating && (
        <LoadingState
          title="Generating equivalent alternative-format question..."
          description="Checking conceptual equivalence and preserving the learning objective without adding answer clues."
        />
      )}

      {error && (
        <ErrorMessage
          title={error.title}
          message={error.message}
          code={error.code}
          onDismiss={onDismissError}
        />
      )}

      {generated && (
        <div className="space-y-4 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
              Generated Alternative Format
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                generated.equivalence_confident
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                  : "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200"
              }`}
            >
              {generated.equivalence_confident
                ? "Equivalence Maintained"
                : "Teacher Equivalence Review Needed"}
            </span>
          </div>

          {generated.teacher_review_warning && (
            <div
              className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950"
              role="status"
            >
              <strong className="font-semibold">Teacher Review Warning:</strong>{" "}
              {generated.teacher_review_warning}
            </div>
          )}

          <div>
            <label
              htmlFor="editable-alternative-question"
              className="block text-xs font-semibold text-slate-800"
            >
              Alternative-Format Question (Editable Before Use)
            </label>
            <textarea
              id="editable-alternative-question"
              rows={4}
              maxLength={2500}
              value={editedAlternativeQuestion}
              onChange={(e) => onEditAlternativeQuestion(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Format Description
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {generated.format_description}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Equivalence Explanation
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {generated.equivalence_explanation}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
