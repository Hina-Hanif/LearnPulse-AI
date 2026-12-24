"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB (matches backend limit)

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface FileUploadProps {
  selectedFile: File | null;
  uploading: boolean;
  uploadProgress: number | null;
  validationError: string | null;
  onFileSelected: (file: File) => void;
  onFileRemoved: () => void;
  onValidationError: (message: string | null) => void;
}

export function FileUpload({
  selectedFile,
  uploading,
  uploadProgress,
  validationError,
  onFileSelected,
  onFileRemoved,
  onValidationError,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const validateAndSelect = (file: File | undefined) => {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      onValidationError(
        "Only PDF files (.pdf) are supported. Please select a valid PDF worksheet."
      );
      return;
    }

    if (file.size === 0) {
      onValidationError(
        "The selected PDF file is empty (0 bytes). Please choose a valid worksheet."
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      onValidationError(
        `File exceeds the 10 MB maximum limit (${formatFileSize(file.size)} selected). Please upload a smaller PDF.`
      );
      return;
    }

    onValidationError(null);
    onFileSelected(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    validateAndSelect(file);
    // Reset input value so re-selecting the same file after removal triggers onChange.
    event.target.value = "";
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!uploading) {
      setDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (uploading) return;
    const file = event.dataTransfer.files?.[0];
    validateAndSelect(file);
  };

  const triggerFilePicker = () => {
    inputRef.current?.click();
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        id="worksheet-pdf-input"
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleInputChange}
        disabled={uploading}
        className="sr-only"
      />

      {!selectedFile ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
            dragging
              ? "border-indigo-500 bg-indigo-50/70"
              : "border-slate-300 bg-slate-50/60 hover:border-slate-400"
          }`}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"
              />
            </svg>
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Drag and drop a worksheet PDF here
          </p>
          <p className="mt-1 text-xs text-slate-500">
            PDF files only, up to 10 MB. Processed in memory and never saved
            permanently.
          </p>
          <button
            type="button"
            onClick={triggerFilePicker}
            disabled={uploading}
            className="mt-4 inline-flex items-center rounded-lg border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-50"
          >
            Browse PDF File
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700">
                PDF
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-slate-500">
                  {formatFileSize(selectedFile.size)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={triggerFilePicker}
                disabled={uploading}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
              >
                Replace PDF
              </button>
              <button
                type="button"
                onClick={onFileRemoved}
                disabled={uploading}
                className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          </div>

          {uploading && typeof uploadProgress === "number" && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs font-medium text-indigo-700">
                <span>Extracting worksheet text...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-indigo-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {validationError && (
        <p className="text-xs font-medium text-rose-700" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}
