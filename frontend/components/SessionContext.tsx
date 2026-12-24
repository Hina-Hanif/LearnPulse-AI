"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  createEmptyCriterion,
  type RubricCriterionDraft,
} from "@/components/RubricEditor";
import type {
  AlternativeFormatType,
  AlternativeQuestionResponse,
  BarrierComparisonResponse,
  FinalWorkflowReviewRecord,
  InterventionRecommendation,
  InterventionTeacherReviewRecord,
  ReassessmentResult,
  RubricCriterion,
  SessionAssessmentRecord,
  TeacherDecisionRecord,
  WorksheetAnalysisResponse,
  WorksheetUploadResponse,
} from "@/lib/types";

export interface ActiveWorkflowState {
  currentRecordId: string | null;
  selectedFile: File | null;
  extractedWorksheet: WorksheetUploadResponse | null;
  selectedQuestionNumber: string;
  useManualQuestion: boolean;
  manualQuestionText: string;
  learningObjective: string;
  rubricDrafts: RubricCriterionDraft[];
  studentAnswer: string;
  analysisResult: WorksheetAnalysisResponse | null;
  submittedRubric: RubricCriterion[];
  submittedStudentAnswer: string;
  // Barrier stage state
  preferredFormat: AlternativeFormatType;
  generatedAlternative: AlternativeQuestionResponse | null;
  editedAlternativeQuestion: string;
  alternativeAnswer: string;
  barrierResult: BarrierComparisonResponse | null;
  barrierDecision: TeacherDecisionRecord | null;
  // Intervention & Reassessment stage state
  interventionRecommendation: InterventionRecommendation | null;
  practiceAnswers: Record<number, string>;
  reassessmentResult: ReassessmentResult | null;
  interventionReview: InterventionTeacherReviewRecord | null;
  // Final consolidated review
  finalReview: FinalWorkflowReviewRecord | null;
}

function createInitialWorkflowState(): ActiveWorkflowState {
  return {
    currentRecordId: null,
    selectedFile: null,
    extractedWorksheet: null,
    selectedQuestionNumber: "",
    useManualQuestion: false,
    manualQuestionText: "",
    learningObjective: "",
    rubricDrafts: [createEmptyCriterion(1)],
    studentAnswer: "",
    analysisResult: null,
    submittedRubric: [],
    submittedStudentAnswer: "",
    preferredFormat: "step_by_step",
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
  };
}

interface SessionContextValue {
  records: SessionAssessmentRecord[];
  activeWorkflow: ActiveWorkflowState;
  patchActiveWorkflow: (patch: Partial<ActiveWorkflowState>) => void;
  resetActiveWorkflow: () => void;
  addRecord: (filename: string, response: WorksheetAnalysisResponse) => string;
  updateRecordBarrier: (
    id: string,
    barrierComparison: BarrierComparisonResponse
  ) => void;
  updateRecordDecision: (id: string, decision: TeacherDecisionRecord) => void;
  updateRecordIntervention: (
    id: string,
    recommendation: InterventionRecommendation
  ) => void;
  updateRecordReassessment: (
    id: string,
    reassessment: ReassessmentResult
  ) => void;
  updateRecordInterventionReview: (
    id: string,
    review: InterventionTeacherReviewRecord
  ) => void;
  updateRecordFinalReview: (
    id: string,
    finalReview: FinalWorkflowReviewRecord
  ) => void;
  clearRecords: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<SessionAssessmentRecord[]>([]);
  const [activeWorkflow, setActiveWorkflow] = useState<ActiveWorkflowState>(
    createInitialWorkflowState
  );

  const patchActiveWorkflow = useCallback(
    (patch: Partial<ActiveWorkflowState>) => {
      setActiveWorkflow((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const resetActiveWorkflow = useCallback(() => {
    setActiveWorkflow(createInitialWorkflowState());
  }, []);

  const addRecord = useCallback(
    (filename: string, response: WorksheetAnalysisResponse): string => {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `session-${Date.now()}`;
      setRecords((prev) => [
        {
          id,
          createdAt: new Date().toISOString(),
          filename,
          response,
        },
        ...prev,
      ]);
      return id;
    },
    []
  );

  const updateRecordBarrier = useCallback(
    (id: string, barrierComparison: BarrierComparisonResponse) => {
      setRecords((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, barrierComparison } : item
        )
      );
    },
    []
  );

  const updateRecordDecision = useCallback(
    (id: string, teacherDecision: TeacherDecisionRecord) => {
      setRecords((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, teacherDecision } : item
        )
      );
    },
    []
  );

  const updateRecordIntervention = useCallback(
    (id: string, interventionRecommendation: InterventionRecommendation) => {
      setRecords((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, interventionRecommendation } : item
        )
      );
    },
    []
  );

  const updateRecordReassessment = useCallback(
    (id: string, reassessmentResult: ReassessmentResult) => {
      setRecords((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, reassessmentResult } : item
        )
      );
    },
    []
  );

  const updateRecordInterventionReview = useCallback(
    (id: string, interventionReview: InterventionTeacherReviewRecord) => {
      setRecords((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, interventionReview } : item
        )
      );
    },
    []
  );

  const updateRecordFinalReview = useCallback(
    (id: string, finalReview: FinalWorkflowReviewRecord) => {
      setRecords((prev) =>
        prev.map((item) => (item.id === id ? { ...item, finalReview } : item))
      );
    },
    []
  );

  const clearRecords = useCallback(() => {
    setRecords([]);
  }, []);

  return (
    <SessionContext.Provider
      value={{
        records,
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
        clearRecords,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSessionRecords(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSessionRecords must be used within SessionProvider");
  }
  return ctx;
}
