"use client";

import { useState, type FormEvent } from "react";
import { AssessmentResultCard } from "@/components/AssessmentResultCard";
import { ErrorMessage } from "@/components/ErrorMessage";
import { FileUpload } from "@/components/FileUpload";
import { LoadingState } from "@/components/LoadingState";
import { QuestionSelector } from "@/components/QuestionSelector";
import {
  createEmptyCriterion,
  RubricEditor,
  type RubricCriterionDraft,
} from "@/components/RubricEditor";
import { useSessionRecords } from "@/components/SessionContext";
import { StudentAnswerInput } from "@/components/StudentAnswerInput";
import { WorksheetPreview } from "@/components/WorksheetPreview";
import {
  analyzeWorksheet,
  formatApiErrorMessage,
  uploadWorksheet,
} from "@/lib/api";
import type {
  RubricCriterion,
  WorksheetAnalysisResponse,
  WorksheetUploadResponse,
} from "@/lib/types";

interface UiError {
  title: string;
  message: string;
  code?: string;
}

export default function WorksheetAssessmentPage() {
  const { addRecord } = useSessionRecords();

  // Section A — Worksheet PDF & extraction state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileValidationError, setFileValidationError] = useState<string | null>(
    null
  );
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<UiError | null>(null);
  const [extractedWorksheet, setExtractedWorksheet] =
    useState<WorksheetUploadResponse | null>(null);

  // Question selection / manual question state
  const [selectedQuestionNumber, setSelectedQuestionNumber] =
    useState<string>("");
  const [useManualQuestion, setUseManualQuestion] = useState<boolean>(false);
  const [manualQuestionText, setManualQuestionText] = useState<string>("");

  // Section B — Learning Objective
  const [learningObjective, setLearningObjective] = useState<string>("");
  const [objectiveError, setObjectiveError] = useState<string | null>(null);

  // Section C — Rubric criteria
  const [rubricDrafts, setRubricDrafts] = useState<RubricCriterionDraft[]>([
    createEmptyCriterion(1),
  ]);
  const [rubricError, setRubricError] = useState<string | null>(null);

  // Section D — Student Answer
  const [studentAnswer, setStudentAnswer] = useState<string>("");
  const [answerError, setAnswerError] = useState<string | null>(null);

  // Section E — Submission & Results
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<UiError | null>(null);
  const [analysisResult, setAnalysisResult] =
    useState<WorksheetAnalysisResponse | null>(null);
  const [submittedRubric, setSubmittedRubric] = useState<RubricCriterion[]>([]);

  const handleFileSelected = async (file: File) => {
    setSelectedFile(file);
    setUploadError(null);
    setSubmitError(null);
    setExtractedWorksheet(null);
    setAnalysisResult(null);
    setSelectedQuestionNumber("");
    setUseManualQuestion(false);
    setManualQuestionText("");
    setUploading(true);
    setUploadProgress(0);

    try {
      const response = await uploadWorksheet(file, (pct) =>
        setUploadProgress(pct)
      );
      setExtractedWorksheet(response);

      if (response.questions.length > 0) {
        setSelectedQuestionNumber(response.questions[0].question_number);
        setUseManualQuestion(false);
      } else {
        setUseManualQuestion(true);
      }
    } catch (err) {
      setUploadError(formatApiErrorMessage(err));
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleFileRemoved = () => {
    setSelectedFile(null);
    setFileValidationError(null);
    setUploadError(null);
    setExtractedWorksheet(null);
    setSelectedQuestionNumber("");
    setUseManualQuestion(false);
    setManualQuestionText("");
    setAnalysisResult(null);
    setSubmitError(null);
  };

  const buildValidatedRubric = (): RubricCriterion[] | null => {
    if (rubricDrafts.length === 0) {
      setRubricError("Add at least one rubric criterion before submitting.");
      return null;
    }

    const parsed: RubricCriterion[] = [];
    for (let i = 0; i < rubricDrafts.length; i += 1) {
      const item = rubricDrafts[i];
      const name = item.name.trim();
      const description = item.description.trim();
      const maxPoints = Number.parseFloat(item.maxPoints);

      if (!name) {
        setRubricError(`Criterion ${i + 1} requires a criterion name.`);
        return null;
      }
      if (!description) {
        setRubricError(`Criterion ${i + 1} requires a description.`);
        return null;
      }
      if (!Number.isFinite(maxPoints) || maxPoints <= 0 || maxPoints > 100) {
        setRubricError(
          `Criterion ${i + 1} must have a maximum score between 0.5 and 100.`
        );
        return null;
      }

      const expectedConcepts = item.expectedConcepts
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      parsed.push({
        criterion_id: name,
        description,
        max_points: maxPoints,
        expected_concepts: expectedConcepts,
      });
    }

    setRubricError(null);
    return parsed;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    let hasError = false;

    if (!selectedFile) {
      setFileValidationError("Please upload a worksheet PDF before submitting.");
      hasError = true;
    } else {
      setFileValidationError(null);
    }

    const trimmedObjective = learningObjective.trim();
    if (!trimmedObjective) {
      setObjectiveError("Please enter a learning objective.");
      hasError = true;
    } else {
      setObjectiveError(null);
    }

    const validatedRubric = buildValidatedRubric();
    if (!validatedRubric) {
      hasError = true;
    }

    const trimmedAnswer = studentAnswer.trim();
    if (!trimmedAnswer) {
      setAnswerError("Please enter the student's answer before submitting.");
      hasError = true;
    } else {
      setAnswerError(null);
    }

    const isScannedNoText =
      extractedWorksheet?.extraction_status ===
      "no_extractable_text_ocr_unsupported";
    const trimmedManualQuestion = manualQuestionText.trim();
    if (isScannedNoText && !trimmedManualQuestion) {
      setSubmitError({
        title: "Manual question text required",
        message:
          "This uploaded PDF has no extractable text (OCR is not supported). Enter the question text manually in Section A to evaluate the student answer.",
        code: "MANUAL_QUESTION_REQUIRED",
      });
      hasError = true;
    }

    if (hasError || !selectedFile || !validatedRubric) {
      return;
    }

    setSubmitting(true);
    setAnalysisResult(null);

    try {
      const response = await analyzeWorksheet({
        file: selectedFile,
        learningObjective: trimmedObjective,
        rubric: validatedRubric,
        studentAnswer: trimmedAnswer,
        selectedQuestionNumber:
          !useManualQuestion && !trimmedManualQuestion
            ? selectedQuestionNumber || null
            : null,
        questionTextOverride: trimmedManualQuestion || null,
      });

      setAnalysisResult(response);
      setSubmittedRubric(validatedRubric);
      addRecord(selectedFile.name, response);
    } catch (err) {
      setSubmitError(formatApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Section A — Upload Worksheet */}
        <section
          aria-labelledby="section-a-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
              A
            </span>
            <div>
              <h2
                id="section-a-heading"
                className="text-base font-semibold text-slate-900"
              >
                Upload Worksheet
              </h2>
              <p className="text-xs text-slate-500">
                Upload a PDF worksheet to extract text and detect questions in
                memory.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            <FileUpload
              selectedFile={selectedFile}
              uploading={uploading}
              uploadProgress={uploadProgress}
              validationError={fileValidationError}
              onFileSelected={(file) => void handleFileSelected(file)}
              onFileRemoved={handleFileRemoved}
              onValidationError={setFileValidationError}
            />

            {uploadError && (
              <ErrorMessage
                title={uploadError.title}
                message={uploadError.message}
                code={uploadError.code}
                onDismiss={() => setUploadError(null)}
              />
            )}

            {extractedWorksheet && (
              <>
                <WorksheetPreview worksheet={extractedWorksheet} />
                <QuestionSelector
                  worksheet={extractedWorksheet}
                  selectedQuestionNumber={selectedQuestionNumber}
                  useManualQuestion={useManualQuestion}
                  manualQuestionText={manualQuestionText}
                  onSelectQuestionNumber={setSelectedQuestionNumber}
                  onToggleManualQuestion={setUseManualQuestion}
                  onChangeManualQuestion={setManualQuestionText}
                />
              </>
            )}
          </div>
        </section>

        {/* Section B — Learning Objective */}
        <section
          aria-labelledby="section-b-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
              B
            </span>
            <div>
              <h2
                id="section-b-heading"
                className="text-base font-semibold text-slate-900"
              >
                Learning Objective
              </h2>
              <p className="text-xs text-slate-500">
                Describes what the student is expected to understand or
                demonstrate in this question.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <label
              htmlFor="learning-objective-input"
              className="block text-sm font-semibold text-slate-900"
            >
              Teacher-Approved Learning Objective{" "}
              <span className="text-rose-600">*</span>
            </label>
            <input
              id="learning-objective-input"
              type="text"
              maxLength={500}
              value={learningObjective}
              onChange={(event) => {
                setLearningObjective(event.target.value);
                if (objectiveError) setObjectiveError(null);
              }}
              placeholder="e.g., Explain how sunlight provides energy for glucose production in photosynthesis."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {objectiveError && (
              <p className="text-xs font-medium text-rose-700" role="alert">
                {objectiveError}
              </p>
            )}
          </div>
        </section>

        {/* Section C — Rubric */}
        <section
          aria-labelledby="section-c-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
              C
            </span>
            <div>
              <h2
                id="section-c-heading"
                className="text-base font-semibold text-slate-900"
              >
                Rubric Criteria
              </h2>
              <p className="text-xs text-slate-500">
                Define the criteria and maximum points used to evaluate
                conceptual understanding.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <RubricEditor
              criteria={rubricDrafts}
              onChange={(updated) => {
                setRubricDrafts(updated);
                if (rubricError) setRubricError(null);
              }}
              validationError={rubricError}
            />
          </div>
        </section>

        {/* Section D — Student Answer */}
        <section
          aria-labelledby="section-d-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
              D
            </span>
            <div>
              <h2
                id="section-d-heading"
                className="text-base font-semibold text-slate-900"
              >
                Student Answer
              </h2>
              <p className="text-xs text-slate-500">
                Enter an anonymized student response for rubric-based evidence
                extraction.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <StudentAnswerInput
              value={studentAnswer}
              onChange={(val) => {
                setStudentAnswer(val);
                if (answerError) setAnswerError(null);
              }}
              validationError={answerError}
            />
          </div>
        </section>

        {/* Section E — Submit Assessment */}
        <section
          aria-labelledby="section-e-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                E
              </span>
              <div>
                <h2
                  id="section-e-heading"
                  className="text-base font-semibold text-slate-900"
                >
                  Run Rubric Assessment
                </h2>
                <p className="text-xs text-slate-500">
                  Sends your worksheet, learning objective, rubric, and student
                  response to the FastAPI Assessment Agent.
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Evaluating Response..." : "Evaluate Student Answer"}
            </button>
          </div>

          {submitting && (
            <div className="mt-4">
              <LoadingState
                title="Evaluating student answer against rubric..."
                description="Extracting evidence quotations and checking demonstrated and missing concepts."
              />
            </div>
          )}

          {submitError && (
            <div className="mt-4">
              <ErrorMessage
                title={submitError.title}
                message={submitError.message}
                code={submitError.code}
                onDismiss={() => setSubmitError(null)}
              />
            </div>
          )}
        </section>
      </form>

      {/* Assessment Results */}
      {analysisResult && (
        <AssessmentResultCard
          result={analysisResult}
          submittedRubric={submittedRubric}
        />
      )}
    </div>
  );
}
