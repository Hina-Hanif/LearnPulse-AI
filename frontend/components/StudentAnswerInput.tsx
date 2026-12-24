"use client";

const MAX_ANSWER_LENGTH = 4000;

interface StudentAnswerInputProps {
  value: string;
  onChange: (value: string) => void;
  validationError: string | null;
}

export function StudentAnswerInput({
  value,
  onChange,
  validationError,
}: StudentAnswerInputProps) {
  const charCount = value.length;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="student-answer-textarea"
          className="block text-sm font-semibold text-slate-900"
        >
          Student Response Text <span className="text-rose-600">*</span>
        </label>
        <span className="text-xs font-medium text-slate-500">
          {charCount.toLocaleString()} / {MAX_ANSWER_LENGTH.toLocaleString()}{" "}
          characters
        </span>
      </div>

      <p className="text-xs text-slate-500">
        Paste or transcribe the student&apos;s answer exactly as written. Do not
        include student names, IDs, or personal identifying information.
      </p>

      <textarea
        id="student-answer-textarea"
        rows={6}
        maxLength={MAX_ANSWER_LENGTH}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Enter the student's written answer here..."
        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />

      {validationError && (
        <p className="text-xs font-medium text-rose-700" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}
