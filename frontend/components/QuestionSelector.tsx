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
    <div className="space-y-5">
      {hasDetectedQuestions && (
        <fieldset className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <legend className="text-[16px] font-semibold text-[#15231D]">
              Select a Detected Question
            </legend>
            <button
              type="button"
              onClick={() => onToggleManualQuestion(!useManualQuestion)}
              className="rounded-full px-3 py-1 text-[13px] font-semibold text-[#1F6F5B] hover:bg-[#EEF5F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6F5B]"
            >
              {useManualQuestion
                ? "Use detected question instead"
                : "Enter question text manually"}
            </button>
          </div>

          <div className="space-y-2.5">
            {worksheet.questions.map((question) => {
              const isSelected =
                !useManualQuestion &&
                selectedQuestionNumber === question.question_number;

              return (
                <label
                  key={`${question.question_number}-${question.label}`}
                  className={`flex cursor-pointer items-start gap-3.5 rounded-[16px] border p-4 transition-colors duration-200 ${
                    isSelected
                      ? "border-[#1F6F5B] bg-[#EEF5F2]/75 ring-1 ring-[#1F6F5B]"
                      : "border-[#E9E0CB] bg-[#FFFDF8] hover:border-[#CFC3A6]"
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
                    className="mt-1 h-4 w-4 border-[#CFC3A6] accent-[#1F6F5B]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="lp-num rounded-full border border-[#E9E0CB] bg-[#FAF6EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#15231D]">
                        Question {question.question_number}
                      </span>
                      {question.page_number && (
                        <span className="lp-num text-[12px] text-[#55655C]">
                          Page {question.page_number}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-[16px] leading-[1.6] text-[#15231D]">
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
        <div className="space-y-2">
          <label
            htmlFor="manual-question-text"
            className="block text-[15px] font-semibold text-[#15231D]"
          >
            Manual Question Text{" "}
            {isScannedNoText || !hasDetectedQuestions || useManualQuestion ? (
              <span className="text-[#B3322B]">*</span>
            ) : (
              <span className="font-normal text-[#55655C]">(optional override)</span>
            )}
          </label>
          <p className="text-[14px] text-[#55655C]">
            {isScannedNoText
              ? "This PDF appears scanned with no extractable text (OCR is not supported). Type or paste the exact question text here."
              : "Provide or refine the exact question prompt to evaluate the student answer against."}
          </p>
          <textarea
            id="manual-question-text"
            rows={3}
            maxLength={2000}
            value={manualQuestionText}
            onChange={(event) => onChangeManualQuestion(event.target.value)}
            placeholder="e.g., Explain how sunlight contributes to glucose production in photosynthesis."
            className="lp-input"
          />
        </div>
      )}
    </div>
  );
}
