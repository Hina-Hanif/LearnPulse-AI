"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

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
    validateAndSelect(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!uploading) setDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (uploading) return;
    validateAndSelect(event.dataTransfer.files?.[0]);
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
          className={`relative flex flex-col items-center justify-center overflow-hidden rounded-[20px] border-2 border-dashed px-6 py-14 text-center transition-colors duration-300 ease-classroom sm:py-16 ${
            dragging
              ? "border-[#1F6F5B] bg-[#EEF5F2]"
              : "border-[#CFC3A6] bg-[#FAF6EC] hover:border-[#1F6F5B]/60"
          }`}
        >
          {/* Document scanning beam (visible during active upload) */}
          {uploading && (
            <div
              aria-hidden="true"
              className="lp-scan-beam pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-[#F2B632]/30 to-[#1F6F5B]/25"
            />
          )}

          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#E9E0CB] bg-[#FFFDF8] text-[#1F6F5B] shadow-sm">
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
          <p className="mt-5 font-display text-[22px] font-medium text-[#15231D]">
            {uploading
              ? "Scanning worksheet in memory..."
              : "Drop a worksheet PDF here"}
          </p>
          <p className="mt-1.5 max-w-sm text-[15px] text-[#55655C]">
            PDF files up to 10 MB. Processed in memory and never saved
            permanently.
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="lp-btn-green mt-6"
          >
            Browse PDF File
          </button>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-[20px] border border-[#E9E0CB] bg-[#FAF6EC] p-5">
          {uploading && (
            <div
              aria-hidden="true"
              className="lp-scan-beam pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-[#F2B632]/30 to-[#1F6F5B]/25"
            />
          )}

          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-[#E9E0CB] bg-[#FFFDF8] text-[12px] font-bold tracking-wider text-[#1F6F5B]">
                PDF
              </span>
              <div className="min-w-0">
                <p className="truncate text-[16px] font-semibold text-[#15231D]">
                  {selectedFile.name}
                </p>
                <p className="lp-num text-[13px] text-[#55655C]">
                  {formatFileSize(selectedFile.size)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="rounded-full border border-[#E9E0CB] bg-[#FFFDF8] px-4 py-2 text-[13px] font-semibold text-[#15231D] hover:bg-[#EFE8D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6F5B] disabled:opacity-50"
              >
                Replace PDF
              </button>
              <button
                type="button"
                onClick={onFileRemoved}
                disabled={uploading}
                className="rounded-full border border-[#B3322B]/30 bg-[#FFFDF8] px-4 py-2 text-[13px] font-semibold text-[#B3322B] hover:bg-[#FBF1F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3322B] disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          </div>

          {uploading && typeof uploadProgress === "number" && (
            <div className="relative mt-4">
              <div className="flex items-center justify-between text-[13px] font-semibold text-[#1F6F5B]">
                <span>Extracting worksheet text...</span>
                <span className="lp-num">{uploadProgress}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E9E0CB]">
                <div
                  className="h-full rounded-full bg-[#1F6F5B] transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {validationError && (
        <p className="text-[14px] font-semibold text-[#B3322B]" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}
