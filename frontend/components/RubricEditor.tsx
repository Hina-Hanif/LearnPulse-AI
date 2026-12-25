"use client";

export interface RubricCriterionDraft {
  id: string;
  name: string;
  description: string;
  maxPoints: string;
  expectedConcepts: string;
}

interface RubricEditorProps {
  criteria: RubricCriterionDraft[];
  onChange: (criteria: RubricCriterionDraft[]) => void;
  validationError: string | null;
}

export function createEmptyCriterion(index: number): RubricCriterionDraft {
  return {
    id: `criterion-${Date.now()}-${index}`,
    name: "",
    description: "",
    maxPoints: "2",
    expectedConcepts: "",
  };
}

export function RubricEditor({
  criteria,
  onChange,
  validationError,
}: RubricEditorProps) {
  const totalPoints = criteria.reduce((sum, item) => {
    const parsed = Number.parseFloat(item.maxPoints);
    return Number.isFinite(parsed) && parsed > 0 ? sum + parsed : sum;
  }, 0);

  const handleFieldChange = (
    id: string,
    field: keyof Omit<RubricCriterionDraft, "id">,
    value: string
  ) => {
    onChange(
      criteria.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleAddCriterion = () => {
    if (criteria.length >= 20) return;
    onChange([...criteria, createEmptyCriterion(criteria.length + 1)]);
  };

  const handleRemoveCriterion = (id: string) => {
    if (criteria.length <= 1) return;
    onChange(criteria.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[#55655C]">
          Add at least one teacher-approved criterion (up to 20).
        </p>
        <div className="flex items-center gap-3">
          <span className="lp-num rounded-full border border-[#E9E0CB] bg-[#FAF6EC] px-3 py-1 text-[13px] font-semibold text-[#15231D]">
            Total Max: {Number.isInteger(totalPoints) ? totalPoints : totalPoints.toFixed(1)}
          </span>
          <button
            type="button"
            onClick={handleAddCriterion}
            disabled={criteria.length >= 20}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1F6F5B]/35 bg-[#EEF5F2] px-3.5 py-1.5 text-[13px] font-semibold text-[#1F6F5B] hover:bg-[#DCEBE3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6F5B] disabled:opacity-50"
          >
            + Add Criterion
          </button>
        </div>
      </div>

      <div className="space-y-3.5">
        {criteria.map((criterion, index) => (
          <div
            key={criterion.id}
            className="rounded-[18px] border border-[#E9E0CB] bg-[#FAF6EC] p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="lp-num text-[12px] font-bold uppercase tracking-[0.12em] text-[#55655C]">
                Criterion {index + 1}
              </span>
              {criteria.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveCriterion(criterion.id)}
                  className="rounded-full px-3 py-1 text-[12px] font-semibold text-[#B3322B] hover:bg-[#FBF1F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3322B]"
                >
                  Remove
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label
                  htmlFor={`criterion-name-${criterion.id}`}
                  className="block text-[13px] font-semibold text-[#15231D]"
                >
                  Criterion Name <span className="text-[#B3322B]">*</span>
                </label>
                <input
                  id={`criterion-name-${criterion.id}`}
                  type="text"
                  maxLength={64}
                  value={criterion.name}
                  onChange={(e) => handleFieldChange(criterion.id, "name", e.target.value)}
                  placeholder="e.g., Sunlight as Energy Source"
                  className="lp-input mt-1.5"
                />
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor={`criterion-score-${criterion.id}`}
                  className="block text-[13px] font-semibold text-[#15231D]"
                >
                  Maximum Score <span className="text-[#B3322B]">*</span>
                </label>
                <input
                  id={`criterion-score-${criterion.id}`}
                  type="number"
                  min={0.5}
                  max={100}
                  step="0.5"
                  value={criterion.maxPoints}
                  onChange={(e) => handleFieldChange(criterion.id, "maxPoints", e.target.value)}
                  className="lp-input lp-num mt-1.5"
                />
              </div>

              <div className="sm:col-span-12">
                <label
                  htmlFor={`criterion-desc-${criterion.id}`}
                  className="block text-[13px] font-semibold text-[#15231D]"
                >
                  Description <span className="text-[#B3322B]">*</span>
                </label>
                <textarea
                  id={`criterion-desc-${criterion.id}`}
                  rows={2}
                  maxLength={500}
                  value={criterion.description}
                  onChange={(e) => handleFieldChange(criterion.id, "description", e.target.value)}
                  placeholder="Describe what a complete response demonstrates for full credit."
                  className="lp-input mt-1.5"
                />
              </div>

              <div className="sm:col-span-12">
                <label
                  htmlFor={`criterion-concepts-${criterion.id}`}
                  className="block text-[13px] font-semibold text-[#15231D]"
                >
                  Expected Concepts{" "}
                  <span className="font-normal text-[#55655C]">
                    (optional, comma-separated)
                  </span>
                </label>
                <input
                  id={`criterion-concepts-${criterion.id}`}
                  type="text"
                  value={criterion.expectedConcepts}
                  onChange={(e) =>
                    handleFieldChange(criterion.id, "expectedConcepts", e.target.value)
                  }
                  placeholder="e.g., sunlight provides energy, chlorophyll absorbs light"
                  className="lp-input mt-1.5"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {validationError && (
        <p className="text-[14px] font-semibold text-[#B3322B]" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}
