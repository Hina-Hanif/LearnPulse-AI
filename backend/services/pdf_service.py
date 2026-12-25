"""In-memory PDF worksheet validation, text extraction (PyMuPDF), and question segmentation."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

import pymupdf
from fastapi import UploadFile

from config import Settings, get_settings
from schemas.worksheet import (
    ExtractedWorksheet,
    ExtractionStatus,
    WorksheetPage,
    WorksheetQuestion,
)

_PDF_SIGNATURE = b"%PDF-"
_CHUNK_SIZE_BYTES = 64 * 1024
_ALLOWED_CONTENT_TYPES = {
    "",
    "application/pdf",
    "application/x-pdf",
    "application/octet-stream",
    "binary/octet-stream",
}

# Detects common worksheet footer headings that should end the last question.
_TEACHER_NOTE_RE = re.compile(
    r"^\s*teacher(?:'s|s)?\s+notes?\b",
    re.IGNORECASE,
)

# Detects common worksheet question headers at the start of a line:
#   - "Question 1:", "Question 2.", "Question 3)"
#   - "Q1.", "Q1:", "Q1)", "Q.1", "Q 1:", "Q1 "
#   - "1.", "1)", "(1)"
_QUESTION_MARKER_RE = re.compile(
    r"""
    ^\s*
    (?P<label>
        (?:Question\s+(?P<qword_num>\d{1,2}[a-zA-Z]?)\s*[:.)\-]?)
        |
        (?:Q\s*\.?\s*(?P<qshort_num>\d{1,2}[a-zA-Z]?)\s*(?:[:.)\-]|(?=\s+\S)))
        |
        (?:\((?P<paren_num>\d{1,2})\)\s*)
        |
        (?:(?P<plain_num>\d{1,2})\s*[.)]\s+)
    )
    """,
    re.IGNORECASE | re.VERBOSE,
)


class PDFProcessingError(Exception):
    """Base exception for safe, user-facing PDF upload and extraction errors."""

    def __init__(
        self,
        message: str,
        *,
        error_code: str = "PDF_PROCESSING_ERROR",
        status_code: int = 400,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.error_code = error_code
        self.status_code = status_code
        self.details = details


class InvalidFileTypeError(PDFProcessingError):
    """Raised when an uploaded file does not have a valid PDF extension or MIME type."""

    def __init__(self, message: str = "Only PDF files (.pdf) are supported.") -> None:
        super().__init__(message, error_code="INVALID_FILE_TYPE", status_code=400)


class EmptyFileError(PDFProcessingError):
    """Raised when the uploaded PDF contains zero bytes."""

    def __init__(self, message: str = "Uploaded PDF file is empty.") -> None:
        super().__init__(message, error_code="EMPTY_FILE", status_code=400)


class FileTooLargeError(PDFProcessingError):
    """Raised when the uploaded PDF exceeds the configured maximum size."""

    def __init__(self, max_size_mb: int) -> None:
        super().__init__(
            f"Uploaded PDF exceeds the maximum allowed size of {max_size_mb} MB.",
            error_code="FILE_TOO_LARGE",
            status_code=413,
            details={"max_size_mb": max_size_mb},
        )


class InvalidPDFSignatureError(PDFProcessingError):
    """Raised when the uploaded file does not begin with a valid %PDF- header."""

    def __init__(
        self,
        message: str = "Uploaded file is not a valid PDF (missing %PDF- signature).",
    ) -> None:
        super().__init__(message, error_code="INVALID_PDF_SIGNATURE", status_code=400)


class EncryptedPDFError(PDFProcessingError):
    """Raised when the uploaded PDF is encrypted or password-protected."""

    def __init__(
        self,
        message: str = (
            "The uploaded PDF is encrypted or password-protected and cannot be read. "
            "Please upload an unlocked PDF."
        ),
    ) -> None:
        super().__init__(message, error_code="PDF_ENCRYPTED", status_code=422)


class CorruptedPDFError(PDFProcessingError):
    """Raised when PyMuPDF cannot parse the uploaded PDF."""

    def __init__(
        self,
        message: str = "The uploaded PDF appears to be corrupted or unreadable.",
    ) -> None:
        super().__init__(message, error_code="PDF_CORRUPTED", status_code=422)


class PageLimitExceededError(PDFProcessingError):
    """Raised when the PDF has more pages than allowed."""

    def __init__(self, page_count: int, max_pages: int) -> None:
        super().__init__(
            f"Uploaded PDF has {page_count} pages, which exceeds the limit of {max_pages} pages.",
            error_code="PDF_PAGE_LIMIT_EXCEEDED",
            status_code=422,
            details={"page_count": page_count, "max_pages": max_pages},
        )


def sanitize_filename(filename: str | None) -> str:
    """Return a safe basename without directory paths or control characters."""
    if not filename:
        return "worksheet.pdf"
    base = Path(filename).name
    cleaned = re.sub(r"[\x00-\x1f\x7f]+", "", base).strip()
    return cleaned or "worksheet.pdf"


def normalize_question_key(raw: str) -> str:
    """Normalize a question identifier such as 'Q1:', 'Question 1', or '1.' -> '1'."""
    cleaned = raw.strip().casefold()
    cleaned = re.sub(r"^(?:question|q)\.?\s*", "", cleaned)
    cleaned = cleaned.strip(" .):-()")
    return cleaned


def segment_questions(
    pages: list[WorksheetPage],
) -> tuple[list[WorksheetQuestion], bool, list[str]]:
    """Segment extracted worksheet pages into question-like sections.

    Preserves original extracted text and never invents missing questions.
    Returns (questions, segmentation_uncertain, warnings).
    """
    tagged_lines: list[tuple[int, str]] = []
    for page in pages:
        if not page.text:
            continue
        for line in page.text.splitlines():
            tagged_lines.append((page.page_number, line))

    if not tagged_lines:
        return [], True, []

    questions: list[WorksheetQuestion] = []
    warnings: list[str] = []
    preamble_lines: list[str] = []

    current_number: str | None = None
    current_label: str | None = None
    current_page: int | None = None
    current_lines: list[str] = []

    def _flush_current() -> None:
        if current_number is None or current_label is None:
            return
        body = "\n".join(current_lines).strip()
        if body:
            questions.append(
                WorksheetQuestion(
                    question_number=current_number,
                    label=current_label,
                    text=body,
                    page_number=current_page,
                )
            )

    for page_num, line in tagged_lines:
        match = _QUESTION_MARKER_RE.match(line)
        if match:
            _flush_current()
            number = (
                match.group("qword_num")
                or match.group("qshort_num")
                or match.group("paren_num")
                or match.group("plain_num")
            )
            current_number = number.strip()
            current_label = match.group("label").strip()
            current_page = page_num
            current_lines = [line.strip()]
        elif current_number is not None and _TEACHER_NOTE_RE.match(line):
            _flush_current()
            current_number = None
            current_label = None
            current_page = None
            current_lines = []
        else:
            if current_number is None:
                if line.strip():
                    preamble_lines.append(line.strip())
            else:
                current_lines.append(line.rstrip())

    _flush_current()

    if not questions:
        warnings.append(
            "No standard question numbering (such as '1.', 'Q1', or 'Question 1') "
            "was detected. Returning the full extracted text for teacher review."
        )
        return [], True, warnings

    segmentation_uncertain = False

    # Check for duplicate question numbers (e.g., nested sub-lists or repeated sections).
    seen_numbers: set[str] = set()
    duplicates: list[str] = []
    for q in questions:
        key = q.question_number.casefold()
        if key in seen_numbers:
            duplicates.append(q.question_number)
        seen_numbers.add(key)

    if duplicates:
        segmentation_uncertain = True
        warnings.append(
            "Duplicate question numbers were detected; please review the segmented "
            "questions before running an assessment."
        )

    # Check if detected questions look suspiciously brief compared to total text.
    if len(questions) == 1 and len(preamble_lines) >= 4:
        segmentation_uncertain = True
        warnings.append(
            "Significant text appeared before the first detected question marker; "
            "teacher review of question boundaries is recommended."
        )

    return questions, segmentation_uncertain, warnings


class PDFWorksheetService:
    """Validates and extracts text from uploaded PDF worksheets purely in memory."""

    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()

    @property
    def max_size_bytes(self) -> int:
        return self._settings.max_pdf_size_mb * 1024 * 1024

    def validate_upload_metadata(
        self, filename: str | None, content_type: str | None
    ) -> str:
        """Validate filename extension and MIME type before reading bytes."""
        safe_name = sanitize_filename(filename)
        if not safe_name.lower().endswith(".pdf"):
            raise InvalidFileTypeError(
                "Invalid file extension. Please upload a PDF file ending in '.pdf'."
            )

        normalized_ct = (content_type or "").split(";", 1)[0].strip().lower()
        if normalized_ct not in _ALLOWED_CONTENT_TYPES:
            raise InvalidFileTypeError(
                "Unsupported file content type. Please upload a valid PDF document."
            )
        return safe_name

    async def read_upload_bytes(self, upload_file: UploadFile) -> bytes:
        """Read uploaded bytes in bounded chunks and close the upload handle."""
        chunks: list[bytes] = []
        total_size = 0
        limit = self.max_size_bytes

        try:
            while True:
                chunk = await upload_file.read(_CHUNK_SIZE_BYTES)
                if not chunk:
                    break
                total_size += len(chunk)
                if total_size > limit:
                    raise FileTooLargeError(self._settings.max_pdf_size_mb)
                chunks.append(chunk)
        finally:
            await upload_file.close()

        data = b"".join(chunks)
        if not data:
            raise EmptyFileError()
        return data

    def extract_from_bytes(
        self, pdf_bytes: bytes, *, filename: str = "worksheet.pdf"
    ) -> ExtractedWorksheet:
        """Validate PDF signature and extract text and questions purely in memory."""
        safe_name = sanitize_filename(filename)
        if not pdf_bytes:
            raise EmptyFileError()
        if len(pdf_bytes) > self.max_size_bytes:
            raise FileTooLargeError(self._settings.max_pdf_size_mb)
        if not pdf_bytes.startswith(_PDF_SIGNATURE):
            raise InvalidPDFSignatureError()

        doc: pymupdf.Document | None = None
        try:
            doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
        except Exception as exc:
            raise CorruptedPDFError() from exc

        try:
            if doc.is_encrypted or doc.needs_pass:
                raise EncryptedPDFError()

            page_count = doc.page_count
            if page_count <= 0:
                raise CorruptedPDFError("Uploaded PDF contains no readable pages.")

            if page_count > self._settings.max_pdf_pages:
                raise PageLimitExceededError(page_count, self._settings.max_pdf_pages)

            pages: list[WorksheetPage] = []
            any_images = False
            for idx in range(page_count):
                page = doc.load_page(idx)
                raw_text = page.get_text("text") or ""
                normalized_text = raw_text.replace("\r\n", "\n").replace("\r", "\n").strip()
                has_images = bool(page.get_images(full=False))
                if has_images:
                    any_images = True
                pages.append(
                    WorksheetPage(
                        page_number=idx + 1,
                        text=normalized_text,
                        has_images=has_images,
                    )
                )
        except PDFProcessingError:
            raise
        except Exception as exc:
            raise CorruptedPDFError() from exc
        finally:
            if doc is not None:
                doc.close()

        non_empty_page_texts = [p.text for p in pages if p.text]
        full_text = "\n\n".join(non_empty_page_texts)

        if not full_text.strip():
            ocr_warning = (
                "This PDF appears to contain scanned images with no extractable text. "
                "OCR is not supported in this task; please upload a text-selectable PDF "
                "or enter the question text manually."
                if any_images
                else (
                    "No extractable text was found in this PDF. OCR is not supported "
                    "in this task; please upload a text-selectable PDF or enter the "
                    "question text manually."
                )
            )
            return ExtractedWorksheet(
                filename=safe_name,
                page_count=page_count,
                extracted_text="",
                pages=pages,
                questions=[],
                extraction_status=ExtractionStatus.NO_EXTRACTABLE_TEXT_OCR_UNSUPPORTED,
                segmentation_uncertain=True,
                teacher_review_required=True,
                warnings=[ocr_warning],
            )

        questions, segmentation_uncertain, seg_warnings = segment_questions(pages)
        status = (
            ExtractionStatus.NEEDS_TEACHER_REVIEW
            if segmentation_uncertain
            else ExtractionStatus.SUCCESS
        )

        return ExtractedWorksheet(
            filename=safe_name,
            page_count=page_count,
            extracted_text=full_text,
            pages=pages,
            questions=questions,
            extraction_status=status,
            segmentation_uncertain=segmentation_uncertain,
            teacher_review_required=segmentation_uncertain,
            warnings=seg_warnings,
        )

    async def process_upload(self, upload_file: UploadFile) -> ExtractedWorksheet:
        """Validate, read into memory, and extract text from a FastAPI UploadFile."""
        safe_name = self.validate_upload_metadata(
            upload_file.filename, upload_file.content_type
        )
        pdf_bytes = await self.read_upload_bytes(upload_file)
        return self.extract_from_bytes(pdf_bytes, filename=safe_name)
