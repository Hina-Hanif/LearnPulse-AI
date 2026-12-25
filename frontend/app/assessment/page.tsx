"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AssessmentResultCard } from "@/components/AssessmentResultCard";
import { BarrierWorkflowSection } from "@/components/BarrierWorkflowSection";
import { ErrorMessage } from "@/components/ErrorMessage";
import { FileUpload } from "@/components/FileUpload";
import { FinalTeacherReviewCard } from "@/components/FinalTeacherReviewCard";
import { InterventionWorkflowSection } from "@/components/InterventionWorkflowSection";
import { LoadingState } from "@/components/LoadingState";
import { LP_EASE } from "@/components/MotionProvider";
import { QuestionSelector } from "@/components/QuestionSelector";
import { RubricEditor } from "@/components/RubricEditor";
import { useSessionRecords } from "@/components/SessionContext";
import { StudentAnswerInput } from "@/components/StudentAnswerInput";
import {
  WorkflowProgressBar,
  type FocusedStepKey,
} from "@/components/WorkflowProgressBar";
import { WorksheetPreview } from "@/components/WorksheetPreview";
import {
  analyzeWorksheet,
  formatApiErrorMessage,
  uploadWorksheet,
} from "@/lib/api";
import type { RubricCriterion } from "@/lib/types";

interface UiError {
  title: string;
  message: string;
  code?: string;
}

export default function WorksheetAssessmentPage() {
  const {
    activeWorkflow,
    patchActiveWorkflow,
    resetActiveWorkflow,
    addRecord,
    updateRecordBarrier,
    updateRecordDecision,
    updateRecordIntervention,
    updateRecordReassessment,
    updateRecordInterventionReview,
    updateRecordFinalReview,
  } = useSessionRecords();

  const resultTopRef = useRef<HTMLDivElement | null>(null);
  const [sampleLoaded, setSampleLoaded] = useState(false);

  const [activeStep, setActiveStep] = useState<FocusedStepKey>(() =>
    activeWorkflow.analysisResult
      ? "result"
      : activeWorkflow.extractedWorksheet
        ? "setup"
        : "upload"
  );

  // Ephemeral UI status states
  const [fileValidationError, setFileValidationError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<UiError | null>(null);

  const [objectiveError, setObjectiveError] = useState<string | null>(null);
  const [rubricError, setRubricError] = useState<string | null>(null);
  const [answerError, setAnswerError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<UiError | null>(null);

  const goToStep = (step: FocusedStepKey) => {
    setActiveStep(step);
    if (typeof window !== "undefined") {
      if (step === "result") {
        window.requestAnimationFrame(() => {
          resultTopRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  useEffect(() => {
    if (activeStep === "result" && resultTopRef.current) {
      resultTopRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [activeStep]);

  const handleLoadSampleData = () => {
    const stamp = Date.now();
    patchActiveWorkflow({
      learningObjective:
        "Explain how plants make food through photosynthesis and identify the roles of sunlight, water, carbon dioxide, and chlorophyll.",
      rubricDrafts: [
        {
          id: `sample-${stamp}-1`,
          name: "Role of Sunlight & Energy",
          description:
            "Explains that sunlight provides the energy plants need to make food.",
          maxPoints: "2",
          expectedConcepts: "sunlight provides energy, chlorophyll absorbs light",
        },
        {
          id: `sample-${stamp}-2`,
          name: "Inputs & Glucose Production",
          description:
            "Identifies water and carbon dioxide combining to produce glucose (sugar).",
          maxPoints: "2",
          expectedConcepts: "water, carbon dioxide, glucose",
        },
      ],
      studentAnswer:
        "Photosynthesis is when plants make their own food. Plants need sunlight and water. Leaves help the plant make food.",
    });
    setObjectiveError(null);
    setRubricError(null);
    setAnswerError(null);
    setSampleLoaded(true);
  };

  const handleResetSession = () => {
    resetActiveWorkflow();
    setActiveStep("upload");
    setSampleLoaded(false);
    setFileValidationError(null);
    setUploadError(null);
    setObjectiveError(null);
    setRubricError(null);
    setAnswerError(null);
    setSubmitError(null);
  };

  const handleFileSelected = async (file: File) => {
    if (uploading) return;
    setUploadError(null);
    setSubmitError(null);
    setUploading(true);
    setUploadProgress(0);

    try {
      const response = await uploadWorksheet(file, (pct) => setUploadProgress(pct));
      patchActiveWorkflow({
        selectedFile: file,
        extractedWorksheet: response,
        selectedQuestionNumber:
          response.questions.length > 0 ? response.questions[0].question_number : "",
        useManualQuestion: response.questions.length === 0,
        manualQuestionText: "",
      });
    } catch (err) {
      setUploadError(formatApiErrorMessage(err));
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleFileRemoved = () => {
    patchActiveWorkflow({
      selectedFile: null,
      extractedWorksheet: null,
      selectedQuestionNumber: "",
      useManualQuestion: false,
      manualQuestionText: "",
    });
    setFileValidationError(null);
    setUploadError(null);
    setSubmitError(null);
  };

  const buildValidatedRubric = (): RubricCriterion[] | null => {
    const drafts = activeWorkflow.rubricDrafts;
    if (drafts.length === 0) {
      setRubricError("Add at least one rubric criterion before submitting.");
      return null;
    }

    const parsed: RubricCriterion[] = [];
    for (let i = 0; i < drafts.length; i += 1) {
      const item = drafts[i];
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

      parsed.push({
        criterion_id: name,
        description,
        max_points: maxPoints,
        expected_concepts: item.expectedConcepts
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
    }

    setRubricError(null);
    return parsed;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || uploading) return;
    setSubmitError(null);

    let hasError = false;
    if (!activeWorkflow.selectedFile) {
      setFileValidationError("Please upload a worksheet PDF before submitting.");
      hasError = true;
      goToStep("upload");
    } else {
      setFileValidationError(null);
    }

    const trimmedObjective = activeWorkflow.learningObjective.trim();
    if (!trimmedObjective) {
      setObjectiveError("Please enter a learning objective.");
      hasError = true;
    } else {
      setObjectiveError(null);
    }

    const validatedRubric = buildValidatedRubric();
    if (!validatedRubric) hasError = true;

    const trimmedAnswer = activeWorkflow.studentAnswer.trim();
    if (!trimmedAnswer) {
      setAnswerError("Please enter the student's answer before submitting.");
      hasError = true;
    } else {
      setAnswerError(null);
    }

    const isScannedNoText =
      activeWorkflow.extractedWorksheet?.extraction_status ===
      "no_extractable_text_ocr_unsupported";
    const trimmedManualQuestion = activeWorkflow.manualQuestionText.trim();
    if (isScannedNoText && !trimmedManualQuestion) {
      setSubmitError({
        title: "Manual question text required",
        message:
          "This uploaded PDF has no extractable text (OCR is not supported). Enter the question text manually in Step 1.",
        code: "MANUAL_QUESTION_REQUIRED",
      });
      hasError = true;
    }

    if (hasError || !activeWorkflow.selectedFile || !validatedRubric) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await analyzeWorksheet({
        file: activeWorkflow.selectedFile,
        learningObjective: trimmedObjective,
        rubric: validatedRubric,
        studentAnswer: trimmedAnswer,
        selectedQuestionNumber:
          !activeWorkflow.useManualQuestion && !trimmedManualQuestion
            ? activeWorkflow.selectedQuestionNumber || null
            : null,
        questionTextOverride: trimmedManualQuestion || null,
      });

      const recordId = addRecord(activeWorkflow.selectedFile.name, response);
      patchActiveWorkflow({
        currentRecordId: recordId,
        analysisResult: response,
        submittedRubric: validatedRubric,
        submittedStudentAnswer: trimmedAnswer,
        generatedAlternative: null,
        editedAlternativeQuestion: "",
        alternativeAnswer: "",
        barrierResult: null,
        barrierDecision: null,
        interventionRecommendation: null,
        practiceAnswers: { 1: "", 2: "", 3: "" },
        reassessmentResult: null,
        interventionReview: null,
        finalReview: null,
      });
      setActiveStep("result");
    } catch (err) {
      setSubmitError(formatApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const {
    analysisResult,
    submittedRubric,
    submittedStudentAnswer,
    currentRecordId,
  } = activeWorkflow;

  return (
    <div className="space-y-7">
      <WorkflowProgressBar
        workflow={activeWorkflow}
        activeStep={activeStep}
        onSelectStep={goToStep}
        onResetSession={handleResetSession}
      />

      <div className="relative">
        {/* STEP 1 — UPLOAD WORKSHEET */}
        {activeStep === "upload" && (
          <motion.section
            key="step-upload"
            id="stage-upload"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: LP_EASE }}
            className="lp-paper-sheet space-y-6 p-6 sm:p-8"
          >
            <div>
              <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
                Step 1 of 5
              </span>
              <h2 className="mt-1 font-display text-[28px] font-medium text-[#15231D]">
                Upload Worksheet PDF
              </h2>
              <p className="mt-1 text-[16px] text-[#55655C]">
                Extract questions in memory and select the prompt you want to
                assess.
              </p>
            </div>

            <FileUpload
              selectedFile={activeWorkflow.selectedFile}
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

            {activeWorkflow.extractedWorksheet && (
              <>
                <WorksheetPreview worksheet={activeWorkflow.extractedWorksheet} />
                <QuestionSelector
                  worksheet={activeWorkflow.extractedWorksheet}
                  selectedQuestionNumber={activeWorkflow.selectedQuestionNumber}
                  useManualQuestion={activeWorkflow.useManualQuestion}
                  manualQuestionText={activeWorkflow.manualQuestionText}
                  onSelectQuestionNumber={(num) =>
                    patchActiveWorkflow({ selectedQuestionNumber: num })
                  }
                  onToggleManualQuestion={(useManual) =>
                    patchActiveWorkflow({ useManualQuestion: useManual })
                  }
                  onChangeManualQuestion={(text) =>
                    patchActiveWorkflow({ manualQuestionText: text })
                  }
                />
              </>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E9E0CB] pt-5">
              <button
                type="button"
                onClick={() => goToStep("setup")}
                disabled={uploading}
                className="lp-btn-green"
              >
                Continue to Rubric &amp; Answer →
              </button>
            </div>
          </motion.section>
        )}

        {/* STEP 2 — OBJECTIVE, RUBRIC & STUDENT ANSWER */}
        {activeStep === "setup" && (
          <motion.form
            key="step-setup"
            id="stage-assessment"
            onSubmit={handleSubmit}
            noValidate
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: LP_EASE }}
            className="space-y-6"
          >
            {/* Objective */}
            <section className="lp-paper-sheet space-y-4 p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#1F6F5B]">
                    Step 2 of 5 · Learning Objective
                  </span>
                  <h2 className="mt-1 font-display text-[26px] font-medium text-[#15231D]">
                    What should the student understand?
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full border border-[#E9E0CB] bg-[#FAF6EC] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#55655C]">
                    Sample data
                  </span>
                  <button
                    type="button"
                    onClick={handleLoadSampleData}
                    className="lp-btn-paper !px-4 !py-2 !text-[13px]"
                  >
                    Load sample example
                  </button>
                </div>
              </div>

              {sampleLoaded && (
                <p
                  className="rounded-[12px] border border-[#1F6F5B]/25 bg-[#EEF5F2] px-4 py-2.5 text-[13px] text-[#1F6F5B]"
                  role="status"
                >
                  <strong className="font-semibold">Sample data loaded:</strong>{" "}
                  Editable photosynthesis objective, rubric, and student answer
                  filled in. No AI result has been generated.
                </p>
              )}

              <div className="space-y-2">
                <label
                  htmlFor="learning-objective-input"
                  className="block text-[14px] font-semibold text-[#15231D]"
                >
                  Teacher-Approved Learning Objective{" "}
                  <span className="text-[#B3322B]">*</span>
                </label>
                <input
                  id="learning-objective-input"
                  type="text"
                  maxLength={500}
                  value={activeWorkflow.learningObjective}
                  onChange={(event) => {
                    patchActiveWorkflow({ learningObjective: event.target.value });
                    if (objectiveError) setObjectiveError(null);
                  }}
                  placeholder="e.g., Explain how sunlight provides energy for glucose production in photosynthesis."
                  className="lp-input"
                />
                {objectiveError && (
                  <p className="text-[14px] font-semibold text-[#B3322B]" role="alert">
                    {objectiveError}
                  </p>
                )}
              </div>
            </section>

            {/* Rubric */}
            <section className="lp-paper-sheet space-y-4 p-6 sm:p-8">
              <div>
                <h2 className="font-display text-[26px] font-medium text-[#15231D]">
                  Rubric Criteria
                </h2>
                <p className="mt-1 text-[15px] text-[#55655C]">
                  Define criteria and maximum points used for evidence-based
                  scoring.
                </p>
              </div>
              <RubricEditor
                criteria={activeWorkflow.rubricDrafts}
                onChange={(updated) => {
                  patchActiveWorkflow({ rubricDrafts: updated });
                  if (rubricError) setRubricError(null);
                }}
                validationError={rubricError}
              />
            </section>

            {/* Student Answer */}
            <section className="lp-paper-sheet space-y-4 p-6 sm:p-8">
              <h2 className="font-display text-[26px] font-medium text-[#15231D]">
                Student Answer
              </h2>
              <StudentAnswerInput
                value={activeWorkflow.studentAnswer}
                onChange={(val) => {
                  patchActiveWorkflow({ studentAnswer: val });
                  if (answerError) setAnswerError(null);
                }}
                validationError={answerError}
              />
            </section>

            {submitting && (
              <LoadingState
                title="Evaluating student answer against rubric..."
                description="Extracting verbatim evidence quotations from the response."
                stages={[
                  "Reading worksheet & objective",
                  "Checking rubric criteria",
                  "Extracting evidence quotes",
                ]}
              />
            )}

            {submitError && (
              <ErrorMessage
                title={submitError.title}
                message={submitError.message}
                code={submitError.code}
                onDismiss={() => setSubmitError(null)}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => goToStep("upload")}
                className="lp-btn-paper"
              >
                ← Back to Upload
              </button>
              <button
                type="submit"
                disabled={submitting || uploading}
                className="lp-btn-green"
              >
                {submitting ? "Evaluating Response..." : "Evaluate Student Answer"}
              </button>
            </div>
          </motion.form>
        )}

        {/* STEP 3 — INITIAL RESULT (mounts immediately with short fade, no blank gap) */}
        {activeStep === "result" && analysisResult && (
          <motion.div
            key="step-result"
            ref={resultTopRef}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, ease: LP_EASE }}
            className="scroll-mt-24 space-y-6"
          >
            <AssessmentResultCard
              result={analysisResult}
              submittedRubric={submittedRubric}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => goToStep("setup")}
                className="lp-btn-paper"
              >
                ← Edit Rubric or Answer
              </button>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => goToStep("support")}
                  className="lp-btn-paper"
                >
                  Skip to Support
                </button>
                <button
                  type="button"
                  onClick={() => goToStep("compare")}
                  className="lp-btn-green"
                >
                  Test Alternative Format →
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 4 — OPTIONAL BARRIER ANALYSIS */}
        {activeStep === "compare" && analysisResult && (
          <motion.div
            key="step-compare"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: LP_EASE }}
            className="space-y-6"
          >
            <BarrierWorkflowSection
              analysisResult={analysisResult}
              submittedRubric={submittedRubric}
              originalStudentAnswer={submittedStudentAnswer}
              onBarrierResultSaved={(barrierRes) => {
                if (currentRecordId) updateRecordBarrier(currentRecordId, barrierRes);
              }}
              onTeacherDecisionSaved={(decision) => {
                if (currentRecordId) updateRecordDecision(currentRecordId, decision);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => goToStep("result")}
                className="lp-btn-paper"
              >
                ← Back to Initial Result
              </button>
              <button
                type="button"
                onClick={() => goToStep("support")}
                className="lp-btn-green"
              >
                Continue to Support &amp; Sign-Off →
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 5 — INTERVENTION, REASSESSMENT & FINAL SIGN-OFF */}
        {activeStep === "support" && analysisResult && (
          <motion.div
            key="step-support"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: LP_EASE }}
            className="space-y-8"
          >
            <InterventionWorkflowSection
              analysisResult={analysisResult}
              submittedRubric={submittedRubric}
              originalStudentAnswer={submittedStudentAnswer}
              barrierResult={activeWorkflow.barrierResult}
              teacherNotes={activeWorkflow.barrierDecision?.notes}
              onRecommendationSaved={(rec) => {
                if (currentRecordId) updateRecordIntervention(currentRecordId, rec);
              }}
              onReassessmentSaved={(res) => {
                if (currentRecordId) updateRecordReassessment(currentRecordId, res);
              }}
              onReviewSaved={(rev) => {
                if (currentRecordId) updateRecordInterventionReview(currentRecordId, rev);
              }}
            />

            {activeWorkflow.interventionRecommendation && (
              <FinalTeacherReviewCard
                key={`final-${currentRecordId ?? "active"}-${activeWorkflow.reassessmentResult ? "reassessed" : "pending"}`}
                workflow={activeWorkflow}
                onSaveFinalReview={(finalReview) => {
                  patchActiveWorkflow({ finalReview });
                  if (currentRecordId) {
                    updateRecordFinalReview(currentRecordId, finalReview);
                  }
                }}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => goToStep("compare")}
                className="lp-btn-paper"
              >
                ← Back to Compare
              </button>
              <button
                type="button"
                onClick={handleResetSession}
                className="lp-btn-paper"
              >
                Start Another Assessment
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
