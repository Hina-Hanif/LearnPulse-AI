"""Programmatic PDF upload, extraction, segmentation, and worksheet analysis tests.

All PDFs are generated purely in memory with PyMuPDF; no external files, real
student records, or live Gemini API calls are used.
"""

from __future__ import annotations

import json
from typing import Any

import pymupdf
from fastapi.testclient import TestClient

from api.dependencies import get_gemini_service, get_pdf_service
from config import Settings
from main import create_app
from schemas.assessment import AssessmentResult, EvidenceItem
from schemas.common import ConfidenceLevel
from schemas.worksheet import ExtractionStatus
from services.gemini_service import GeminiAPIError, GeminiService
from services.pdf_service import PDFWorksheetService
from tests.conftest import MockGeminiService


def _build_pdf_bytes(
    pages_lines: list[list[str]],
    *,
    password: str | None = None,
) -> bytes:
    """Create a valid PDF purely in memory using PyMuPDF."""
    doc = pymupdf.open()
    try:
        for lines in pages_lines:
            page = doc.new_page()
            y = 72
            for line in lines:
                page.insert_text((72, y), line, fontsize=11)
                y += 18
        if password:
            return doc.tobytes(
                encryption=pymupdf.PDF_ENCRYPT_AES_256,
                user_pw=password,
                owner_pw=f"{password}_owner",
            )
        return doc.tobytes()
    finally:
        doc.close()


def _build_image_only_pdf_bytes() -> bytes:
    """Create a 1-page PDF containing only a raster image and no text layer."""
    doc = pymupdf.open()
    try:
        page = doc.new_page()
        pix = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 120, 80), 0)
        pix.clear_with(220)
        page.insert_image(pymupdf.Rect(72, 72, 300, 220), pixmap=pix)
        return doc.tobytes()
    finally:
        doc.close()


def _sample_rubric_json() -> str:
    return json.dumps(
        [
            {
                "criterion_id": "c1",
                "description": "Explains sunlight as the energy source.",
                "max_points": 2.0,
                "expected_concepts": ["sunlight energy"],
            },
            {
                "criterion_id": "c2",
                "description": "Connects energy to glucose/sugar production.",
                "max_points": 2.0,
                "expected_concepts": ["glucose production"],
            },
        ]
    )


def test_valid_pdf_upload_and_text_accuracy(api_client: TestClient) -> None:
    pdf_bytes = _build_pdf_bytes(
        [
            [
                "Class 8 Science Worksheet",
                "1. Explain how sunlight contributes to glucose production in photosynthesis.",
                "2. Why do leaves contain chlorophyll?",
            ]
        ]
    )
    response = api_client.post(
        "/api/worksheet/upload",
        files={"file": ("science_worksheet.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["filename"] == "science_worksheet.pdf"
    assert body["page_count"] == 1
    assert body["extraction_status"] == ExtractionStatus.SUCCESS.value
    assert "Explain how sunlight contributes to glucose production in photosynthesis." in body["extracted_text"]
    assert "Why do leaves contain chlorophyll?" in body["extracted_text"]
    assert len(body["questions"]) == 2
    assert body["questions"][0]["question_number"] == "1"
    assert body["questions"][1]["question_number"] == "2"
    assert body["teacher_review_required"] is False


def test_invalid_file_extension_rejected(api_client: TestClient) -> None:
    response = api_client.post(
        "/api/worksheet/upload",
        files={"file": ("notes.txt", b"%PDF-1.7 fake", "text/plain")},
    )
    assert response.status_code == 400
    assert response.json()["error_code"] == "INVALID_FILE_TYPE"


def test_invalid_pdf_signature_rejected(api_client: TestClient) -> None:
    response = api_client.post(
        "/api/worksheet/upload",
        files={"file": ("spoofed.pdf", b"Not actually a PDF file", "application/pdf")},
    )
    assert response.status_code == 400
    assert response.json()["error_code"] == "INVALID_PDF_SIGNATURE"


def test_empty_pdf_upload_rejected(api_client: TestClient) -> None:
    response = api_client.post(
        "/api/worksheet/upload",
        files={"file": ("empty.pdf", b"", "application/pdf")},
    )
    assert response.status_code == 400
    assert response.json()["error_code"] == "EMPTY_FILE"


def test_oversized_pdf_rejected() -> None:
    app = create_app()
    # Configure a strict 1 MB cap for a fast unit test of the size guard.
    app.dependency_overrides[get_pdf_service] = lambda: PDFWorksheetService(
        settings=Settings(max_pdf_size_mb=1)
    )
    client = TestClient(app)
    oversized = b"%PDF-1.7\n" + (b"0" * (1024 * 1024 + 64))
    response = client.post(
        "/api/worksheet/upload",
        files={"file": ("large.pdf", oversized, "application/pdf")},
    )
    assert response.status_code == 413
    assert response.json()["error_code"] == "FILE_TOO_LARGE"


def test_corrupted_pdf_handled_gracefully(api_client: TestClient) -> None:
    corrupted = b"%PDF-1.7\n%corrupted-stream-without-valid-xref-or-pages"
    response = api_client.post(
        "/api/worksheet/upload",
        files={"file": ("broken.pdf", corrupted, "application/pdf")},
    )
    assert response.status_code == 422
    body = response.json()
    assert body["error_code"] == "PDF_CORRUPTED"
    assert "C:\\" not in body["message"]


def test_encrypted_pdf_handled_gracefully(api_client: TestClient) -> None:
    encrypted_bytes = _build_pdf_bytes(
        [["1. Secret worksheet question"]],
        password="locked-password",
    )
    response = api_client.post(
        "/api/worksheet/upload",
        files={"file": ("locked.pdf", encrypted_bytes, "application/pdf")},
    )
    assert response.status_code == 422
    assert response.json()["error_code"] == "PDF_ENCRYPTED"


def test_multipage_pdf_and_mixed_question_formats(api_client: TestClient) -> None:
    pdf_bytes = _build_pdf_bytes(
        [
            ["Q1: Define evaporation in your own words."],
            ["Question 2: Compare evaporation and condensation."],
            ["3) Give one everyday example of condensation."],
        ]
    )
    response = api_client.post(
        "/api/worksheet/upload",
        files={"file": ("multipage.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["page_count"] == 3
    assert len(body["pages"]) == 3
    assert body["pages"][0]["page_number"] == 1
    assert body["pages"][2]["page_number"] == 3
    assert len(body["questions"]) == 3
    assert [q["question_number"] for q in body["questions"]] == ["1", "2", "3"]
    assert [q["page_number"] for q in body["questions"]] == [1, 2, 3]


def test_scanned_image_only_pdf_reports_ocr_unsupported(api_client: TestClient) -> None:
    pdf_bytes = _build_image_only_pdf_bytes()
    response = api_client.post(
        "/api/worksheet/upload",
        files={"file": ("scanned_sheet.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["extraction_status"] == ExtractionStatus.NO_EXTRACTABLE_TEXT_OCR_UNSUPPORTED.value
    assert body["extracted_text"] == ""
    assert body["questions"] == []
    assert body["teacher_review_required"] is True
    assert any("ocr is not supported" in w.lower() for w in body["warnings"])


def test_unnumbered_worksheet_flags_uncertain_segmentation_without_inventing_questions(
    api_client: TestClient,
) -> None:
    pdf_bytes = _build_pdf_bytes(
        [
            [
                "Read the passage about plant nutrition carefully.",
                "Describe how green leaves produce food during daylight.",
            ]
        ]
    )
    response = api_client.post(
        "/api/worksheet/upload",
        files={"file": ("unnumbered.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["extraction_status"] == ExtractionStatus.NEEDS_TEACHER_REVIEW.value
    assert body["segmentation_uncertain"] is True
    assert body["teacher_review_required"] is True
    assert body["questions"] == []
    assert "Describe how green leaves produce food during daylight." in body["extracted_text"]


def test_analyze_rejects_missing_learning_objective(api_client: TestClient) -> None:
    pdf_bytes = _build_pdf_bytes([["1. Explain photosynthesis."]])
    response = api_client.post(
        "/api/worksheet/analyze",
        files={"file": ("sheet.pdf", pdf_bytes, "application/pdf")},
        data={
            "learning_objective": "   ",
            "rubric": _sample_rubric_json(),
            "student_answer": "Plants use sunlight.",
        },
    )
    assert response.status_code == 422
    assert response.json()["error_code"] == "MISSING_LEARNING_OBJECTIVE"


def test_analyze_rejects_missing_rubric(api_client: TestClient) -> None:
    pdf_bytes = _build_pdf_bytes([["1. Explain photosynthesis."]])
    response = api_client.post(
        "/api/worksheet/analyze",
        files={"file": ("sheet.pdf", pdf_bytes, "application/pdf")},
        data={
            "learning_objective": "Explain role of sunlight in glucose production.",
            "rubric": "",
            "student_answer": "Plants use sunlight.",
        },
    )
    assert response.status_code == 422
    assert response.json()["error_code"] == "MISSING_RUBRIC"


def test_analyze_returns_503_when_gemini_key_missing(api_client: TestClient) -> None:
    pdf_bytes = _build_pdf_bytes([["1. Explain how sunlight helps plants make glucose."]])
    response = api_client.post(
        "/api/worksheet/analyze",
        files={"file": ("sheet.pdf", pdf_bytes, "application/pdf")},
        data={
            "learning_objective": "Explain role of sunlight in glucose production.",
            "rubric": _sample_rubric_json(),
            "student_answer": "Plants use sunlight in their leaves.",
        },
    )
    assert response.status_code == 503
    assert response.json()["error_code"] == "GEMINI_NOT_CONFIGURED"


def test_analyze_handles_scanned_pdf_without_calling_gemini() -> None:
    app = create_app()
    mock_gemini = MockGeminiService([])
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    pdf_bytes = _build_image_only_pdf_bytes()
    response = client.post(
        "/api/worksheet/analyze",
        files={"file": ("scanned.pdf", pdf_bytes, "application/pdf")},
        data={
            "learning_objective": "Explain photosynthesis.",
            "rubric": _sample_rubric_json(),
            "student_answer": "Plants use sunlight.",
        },
    )
    assert response.status_code == 422
    assert response.json()["error_code"] == "NO_EXTRACTABLE_TEXT_OCR_UNSUPPORTED"
    assert len(mock_gemini.calls) == 0


def test_analyze_handles_gemini_api_failure_gracefully() -> None:
    class _FailingGeminiService(GeminiService):
        def __init__(self) -> None:
            super().__init__(settings=Settings(gemini_api_key="mock-key"), client=object())

        async def generate_structured(self, **_kwargs: Any) -> Any:
            raise GeminiAPIError("Upstream Gemini service temporarily unavailable.")

    app = create_app()
    app.dependency_overrides[get_gemini_service] = lambda: _FailingGeminiService()
    client = TestClient(app)

    pdf_bytes = _build_pdf_bytes([["1. Explain how sunlight helps plants make glucose."]])
    response = client.post(
        "/api/worksheet/analyze",
        files={"file": ("sheet.pdf", pdf_bytes, "application/pdf")},
        data={
            "learning_objective": "Explain role of sunlight in glucose production.",
            "rubric": _sample_rubric_json(),
            "student_answer": "Plants use sunlight.",
        },
    )
    assert response.status_code == 502
    assert response.json()["error_code"] == "GEMINI_API_ERROR"


def test_analyze_connects_selected_worksheet_question_to_assessment_agent() -> None:
    app = create_app()
    mock_result = AssessmentResult(
        student_id="student-b",
        question="placeholder",
        learning_objective="Explain role of sunlight in glucose production.",
        score=2.0,
        max_score=4.0,
        concepts_demonstrated=["sunlight energy"],
        concepts_missing=["glucose production"],
        evidence=[
            EvidenceItem(
                quote="Plants use sunlight",
                criterion_id="c1",
                supports_concept=True,
                note="Demonstrates sunlight energy concept.",
            )
        ],
        summary="Mentions sunlight but does not explain glucose production.",
        confidence=ConfidenceLevel.MEDIUM,
        teacher_review_required=False,
    )
    mock_gemini = MockGeminiService({AssessmentResult: mock_result})
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    pdf_bytes = _build_pdf_bytes(
        [
            [
                "Q1: Name two parts of a plant.",
                "Q2: Explain how sunlight contributes to glucose production.",
            ]
        ]
    )
    response = client.post(
        "/api/worksheet/analyze",
        files={"file": ("science.pdf", pdf_bytes, "application/pdf")},
        data={
            "learning_objective": "Explain role of sunlight in glucose production.",
            "rubric": _sample_rubric_json(),
            "student_answer": "Plants use sunlight in leaves.",
            "student_id": "student-b",
            "selected_question_number": "Q2",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["question_source"] == "selected_question_number"
    assert "Explain how sunlight contributes to glucose production." in body["selected_question"]
    assert body["worksheet"]["page_count"] == 1
    assert body["assessment"]["score"] == 2.0
    assert body["assessment"]["max_score"] == 4.0
    assert len(body["assessment"]["evidence"]) == 1
    assert len(mock_gemini.calls) == 1


def test_question_segmentation_stops_before_teacher_note_footer(
    api_client: TestClient,
) -> None:
    pdf_bytes = _build_pdf_bytes(
        [
            [
                "1. Explain how plants use sunlight to make food.",
                "2. Name one gas absorbed by leaves during photosynthesis.",
                "Teacher note: This worksheet is for formative review only.",
                "Do not assign a grade before checking vocabulary support.",
            ]
        ]
    )
    response = api_client.post(
        "/api/worksheet/upload",
        files={"file": ("with_footer.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert len(body["questions"]) == 2
    assert body["questions"][0]["question_number"] == "1"
    assert body["questions"][1]["question_number"] == "2"
    assert "Teacher note" not in body["questions"][1]["text"]
    assert "formative review" not in body["questions"][1]["text"]
    assert "Do not assign a grade" not in body["questions"][1]["text"]
    # Full extracted_text still preserves the original worksheet content
    assert "Teacher note: This worksheet is for formative review only." in body["extracted_text"]
