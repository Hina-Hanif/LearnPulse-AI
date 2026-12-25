"use client";

const MAX_ANSWER_LENGTH = 4000;

export function StudentAnswerInput({
  value,
  onChange,
  validationError,
}: {
  value: string;
  onChange: (value: string) => void;
  validationError: string | null;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="student-answer-textarea"
          className="block text-[15px] font-semibold text-[#15231D]"
        >
          Student Response Text <span className="text-[#B3322B]">*</span>
        </label>
        <span className="lp-num text-[13px] text-[#55655C]">
          {value.length.toLocaleString()} / {MAX_ANSWER_LENGTH.toLocaleString()}
        </span>
      </div>

      <p className="text-[14px] text-[#55655C]">
        Transcribe the student&apos;s answer exactly as written. Do not include
        student names or identifying details.
      </p>

      <textarea
        id="student-answer-textarea"
        rows={6}
        maxLength={MAX_ANSWER_LENGTH}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Enter the student's written answer here..."
        className="lp-input leading-[1.7]"
      />

      {validationError && (
        <p className="text-[14px] font-semibold text-[#B3322B]" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}
