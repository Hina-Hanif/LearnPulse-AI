"use client";

import type { WorksheetUploadResponse } from "@/lib/types";

interface QuestionSelectorProps {
  worksheet: WorksheetUploadResponse;
  selectedQuestionNumber: string;
  useManualQuestion: boolean;
  manualQuestionText: string;
  onSelectQuestionNumber: (questionNumber: string) => void;
  onToggleManualQuestion: (useManual: boolean) => void;
  onChangeManualQuestion: (text: string) => void;
}

export function QuestionSelector({
  worksheet,
  selectedQuestionNumber,
  useManualQuestion,
  manualQuestionText,
  onSelectQuestionNumber,
  onToggleManualQuestion,
  onChangeManualQuestion,
}: QuestionSelectorProps) {
  const hasDetectedQuestions = worksheet.questions.length > 0;
  const isScannedNoText =
    worksheet.extraction_status === "no_extractable_text_ocr_unsupported";
  const showManualInput =
    useManualQuestion ||
    !hasDetectedQuestions ||
    worksheet.segmentation_uncertain ||
    isScannedNoText;

  return (
    <div className="space-y-4">
      {hasDetectedQuestions && (
        <fieldset className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <legend className="text-sm font-semibold text-slate-900">
              Select a Detected Question
            </legend>
            <button
              type="button"
              onClick={() => onToggleManualQuestion(!useManualQuestion)}
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded px-1.5 py-0.5"
            >
              {useManualQuestion
                ? "Use detected question instead"
                : "Enter question text manually"}
            </button>
          </div>

          <div className="space-y-2">
            {worksheet.questions.map((question) => {
              const isSelected =
                !useManualQuestion &&
                selectedQuestionNumber === question.question_number;

              return (
                <label
                  key={`${question.question_number}-${question.label}`}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="selected-worksheet-question"
                    value={question.question_number}
                    checked={isSelected}
                    onChange={() => {
                      onToggleManualQuestion(false);
                      onSelectQuestionNumber(question.question_number);
                    }}
                    className="mt-1 h-4 w-4 border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        Question {question.question_number}
                      </span>
                      {question.page_number && (
                        <span className="text-xs text-slate-500">
                          Page {question.page_number}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-800">
                      {question.text}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {showManualInput && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="manual-question-text"
              className="block text-sm font-semibold text-slate-900"
            >
              Manual Question Text{" "}
              {isScannedNoText || !hasDetectedQuestions || useManualQuestion ? (
                <span className="text-rose-600">*</span>
              ) : (
                <span className="font-normal text-slate-500">(optional override)</span>
              )}
            </label>
          </div>
          <p className="text-xs text-slate-500">
            {isScannedNoText
              ? "This PDF appears scanned with no extractable text (OCR is not supported). Type or paste the exact question text here to proceed with assessment."
              : "Provide or refine the exact question prompt to evaluate the student answer against."}
          </p>
          <textarea
            id="manual-question-text"
            rows={3}
            maxLength={2000}
            value={manualQuestionText}
            onChange={(event) => onChangeManualQuestion(event.target.value)}
            placeholder="e.g., Explain how sunlight contributes to glucose production in photosynthesis."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      )}
    </div>
  );
}
