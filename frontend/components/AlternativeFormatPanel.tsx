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
    <div className="lp-paper-sheet space-y-5 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
            Step 1 of 4
          </span>
          <h3 className="mt-1 font-display text-[22px] font-medium text-[#15231D]">
            Generate Equivalent Alternative Question
          </h3>
          <p className="mt-1 text-[14px] text-[#55655C]">
            Change presentation while preserving the learning objective and
            difficulty. Edit the wording freely before use.
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={generating}
          className="lp-btn-green shrink-0"
        >
          {generating ? "Generating..." : "Generate Alternative Format"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
            Original Question
          </p>
          <p className="mt-2 whitespace-pre-wrap text-[15px] text-[#15231D]">
            {originalQuestion}
          </p>
        </div>

        <div className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
            Learning Objective (Preserved)
          </p>
          <p className="mt-2 text-[15px] text-[#15231D]">{learningObjective}</p>
        </div>
      </div>

      <div>
        <label
          htmlFor="alternative-format-select"
          className="block text-[14px] font-semibold text-[#15231D]"
        >
          Alternative Presentation Format
        </label>
        <select
          id="alternative-format-select"
          value={preferredFormat}
          onChange={(e) => onChangeFormat(e.target.value as AlternativeFormatType)}
          disabled={generating}
          className="lp-input mt-1.5 sm:max-w-md"
        >
          {ALTERNATIVE_FORMAT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-[13px] text-[#55655C]">
          {ALTERNATIVE_FORMAT_OPTIONS.find((o) => o.value === preferredFormat)?.hint}
        </p>
      </div>

      {generating && (
        <LoadingState
          title="Generating equivalent wording..."
          description="Keeping the same learning objective and avoiding extra clues."
          stages={[
            "Reading original prompt",
            "Reframing presentation",
            "Checking conceptual equivalence",
          ]}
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
        <div className="space-y-4 rounded-[16px] border border-[#1F6F5B]/30 bg-[#EEF5F2]/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full border border-[#1F6F5B]/30 bg-[#FFFDF8] px-3 py-0.5 text-[12px] font-semibold text-[#1F6F5B]">
              Generated Alternative Format
            </span>
            <span
              className={`rounded-full border px-3 py-0.5 text-[12px] font-semibold ${
                generated.equivalence_confident
                  ? "border-[#1F6F5B]/35 bg-[#EEF5F2] text-[#1F6F5B]"
                  : "border-[#7A4E00]/35 bg-[#FAF2E1] text-[#7A4E00]"
              }`}
            >
              {generated.equivalence_confident
                ? "Equivalence Maintained"
                : "Teacher Equivalence Review Needed"}
            </span>
          </div>

          {generated.teacher_review_warning && (
            <div
              className="rounded-[12px] border border-[#7A4E00]/30 bg-[#FAF2E1] p-3.5 text-[14px] text-[#593900]"
              role="status"
            >
              <strong className="font-semibold">Teacher Review Warning:</strong>{" "}
              {generated.teacher_review_warning}
            </div>
          )}

          <div>
            <label
              htmlFor="editable-alternative-question"
              className="block text-[14px] font-semibold text-[#15231D]"
            >
              Alternative-Format Question (Editable Before Use)
            </label>
            <textarea
              id="editable-alternative-question"
              rows={4}
              maxLength={2500}
              value={editedAlternativeQuestion}
              onChange={(e) => onEditAlternativeQuestion(e.target.value)}
              className="lp-input mt-1.5"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-[12px] border border-[#E9E0CB] bg-[#FFFDF8] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
                Format Description
              </p>
              <p className="mt-1.5 text-[14px] text-[#15231D]">
                {generated.format_description}
              </p>
            </div>
            <div className="rounded-[12px] border border-[#E9E0CB] bg-[#FFFDF8] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
                Equivalence Explanation
              </p>
              <p className="mt-1.5 text-[14px] text-[#15231D]">
                {generated.equivalence_explanation}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
