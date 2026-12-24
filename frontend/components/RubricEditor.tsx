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
      criteria.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          Add at least one teacher-approved rubric criterion. Maximum 20
          criteria.
        </p>
        <div className="flex items-center gap-3">
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            Total Max Score: {Number.isInteger(totalPoints) ? totalPoints : totalPoints.toFixed(1)}
          </span>
          <button
            type="button"
            onClick={handleAddCriterion}
            disabled={criteria.length >= 20}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            Add Criterion
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {criteria.map((criterion, index) => (
          <div
            key={criterion.id}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Criterion {index + 1}
              </span>
              {criteria.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveCriterion(criterion.id)}
                  className="rounded px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  Remove
                </button>
              )}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label
                  htmlFor={`criterion-name-${criterion.id}`}
                  className="block text-xs font-semibold text-slate-700"
                >
                  Criterion Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id={`criterion-name-${criterion.id}`}
                  type="text"
                  maxLength={64}
                  value={criterion.name}
                  onChange={(e) =>
                    handleFieldChange(criterion.id, "name", e.target.value)
                  }
                  placeholder="e.g., Sunlight as Energy Source"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor={`criterion-score-${criterion.id}`}
                  className="block text-xs font-semibold text-slate-700"
                >
                  Maximum Score <span className="text-rose-600">*</span>
                </label>
                <input
                  id={`criterion-score-${criterion.id}`}
                  type="number"
                  min={0.5}
                  max={100}
                  step="0.5"
                  value={criterion.maxPoints}
                  onChange={(e) =>
                    handleFieldChange(criterion.id, "maxPoints", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="sm:col-span-12">
                <label
                  htmlFor={`criterion-desc-${criterion.id}`}
                  className="block text-xs font-semibold text-slate-700"
                >
                  Description <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id={`criterion-desc-${criterion.id}`}
                  rows={2}
                  maxLength={500}
                  value={criterion.description}
                  onChange={(e) =>
                    handleFieldChange(
                      criterion.id,
                      "description",
                      e.target.value
                    )
                  }
                  placeholder="Describe what a complete response demonstrates for full credit."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="sm:col-span-12">
                <label
                  htmlFor={`criterion-concepts-${criterion.id}`}
                  className="block text-xs font-semibold text-slate-700"
                >
                  Expected Concepts{" "}
                  <span className="font-normal text-slate-500">
                    (optional, comma-separated)
                  </span>
                </label>
                <input
                  id={`criterion-concepts-${criterion.id}`}
                  type="text"
                  value={criterion.expectedConcepts}
                  onChange={(e) =>
                    handleFieldChange(
                      criterion.id,
                      "expectedConcepts",
                      e.target.value
                    )
                  }
                  placeholder="e.g., sunlight provides energy, chlorophyll absorbs light"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {validationError && (
        <p className="text-xs font-medium text-rose-700" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}
