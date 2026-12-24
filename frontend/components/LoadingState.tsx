"use client";

interface LoadingStateProps {
  title: string;
  description?: string;
  progress?: number | null;
}

export function LoadingState({
  title,
  description,
  progress,
}: LoadingStateProps) {
  return (
    <div
      className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-5"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <svg
          className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-indigo-600"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
          />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          {description && (
            <p className="mt-1 text-sm text-slate-600">{description}</p>
          )}
          {typeof progress === "number" && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs font-medium text-indigo-700">
                <span>Uploading worksheet</span>
                <span>{progress}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-indigo-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-150"
                  style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
