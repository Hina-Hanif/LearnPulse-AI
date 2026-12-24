# LearnPulse AI

> **A wrong answer doesn't mean a student doesn't know. LearnPulse AI helps teachers discover the difference.**

LearnPulse AI is an AI-powered educational assessment workspace centered on **Barrier-aware Misconception Analysis**. Instead of treating every wrong answer as a conceptual deficit, LearnPulse AI helps teachers evaluate student work against approved rubrics, test whether an equivalent alternative-format presentation unlocks understanding, generate personalized learning guidance with three targeted practice questions, and verify learning progress through rubric-anchored reassessment.

> **Responsible AI Notice:** LearnPulse AI is an educational decision-support tool for teachers. It is **not** a medical, psychological, or learning-disability diagnosis system. All classifications are presented as *possible evidence* with explicit confidence, uncertainty notes, and teacher override controls.

---

## Core Innovation: Barrier-Aware Misconception Analysis

When a student struggles on a worksheet question, LearnPulse AI compares original and alternative-format responses across four structured classifications:

| Classification | API Code | Meaning |
| --- | --- | --- |
| **Concept Gap** | `concept_gap` | Both responses indicate a similar conceptual gap or misconception. |
| **Possible Format Barrier** | `possible_format_barrier` | Understanding appears clearer in the alternative format, suggesting wording, reading load, or structure may have obstructed expression (never treated as proof). |
| **Both** | `both` | Partial improvement appears in the alternative format while meaningful conceptual gaps remain. |
| **Unclear — Teacher Review Required** | `unclear_teacher_review_required` | Questions are not confidently comparable, evidence is brief, or findings conflict—routed directly to teacher judgment. |

---

## Main Features

- **In-Memory Worksheet PDF Processing (PyMuPDF):** Upload `.pdf` worksheets (up to 10 MB / 15 pages), extract page-wise text purely in memory, segment numbered questions (`1.`, `Q1`, `Question 1`), detect scanned image-only PDFs (reporting OCR unsupported), and support manual question entry.
- **Rubric-Based Assessment Agent:** Evaluates student answers against teacher-approved learning objectives and weighted rubric criteria, extracting verbatim evidence quotes (deterministically verified against the student's actual text).
- **Alternative Format & Barrier Analysis Agent:** Generates editable equivalent alternative-format questions (step-by-step, shorter separated instructions, structured bullets, visual-friendly textual description, or audio-friendly wording) with equivalence warnings, then compares both responses across rubric criteria with 0–100 evidence confidence and uncertainty notes.
- **Personalized Intervention & Reassessment Agent:** Produces simple explanations, step-by-step guidance, learning activities, and **exactly three** progressive practice questions (with expected answers hidden until revealed by the teacher), then evaluates new practice answers across four improvement statuses (`improved`, `partially_improved`, `no_clear_improvement`, `insufficient_evidence`). Works even if Barrier Analysis is skipped.
- **Connected 10-Stage Teacher Dashboard:** Responsive Next.js teacher interface featuring a 10-stage progress bar, session-level navigation persistence, non-destructive error handling, and a consolidated Final Teacher Review card.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS |
| **Backend** | Python 3.14, FastAPI, Pydantic v2, Uvicorn |
| **AI & Orchestration** | Google Gemini API (`google-genai`), structured JSON schemas |
| **PDF Processing** | PyMuPDF (`pymupdf`) — strictly in memory |
| **MVP Storage** | Temporary in-memory store + React session state (**no database or authentication in MVP**) |

---

## Three-Agent + One-Orchestrator Architecture

LearnPulse AI maintains a strict, modular multi-agent backend in `backend/agents/`:

1. **`AssessmentAgent`** (`backend/agents/assessment_agent.py`) — Rubric scoring, demonstrated/missing concepts, and verbatim evidence verification.
2. **`BarrierAnalysisAgent`** (`backend/agents/barrier_agent.py`) — Equivalent alternative-format question generation and four-way cross-attempt comparison with comparability/insufficient-evidence safeguards.
3. **`InterventionAgent`** (`backend/agents/intervention_agent.py`) — Evidence-based learning guidance, three non-verbatim practice questions, and post-practice reassessment comparison.
4. **`LearnPulseOrchestrator`** (`backend/agents/orchestrator.py`) — Coordinates the three specialized agents, validates Pydantic boundaries, handles missing API keys gracefully, and supports skipping optional Barrier Analysis.

See [docs/architecture.md](docs/architecture.md) for the full architecture specification.

---

## REST API Endpoints

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/health` | `GET` | Service liveness and storage mode |
| `/api/config/status` | `GET` | Non-sensitive Gemini readiness, model, and registered agents |
| `/api/worksheet/upload` | `POST` | In-memory PDF text extraction and question segmentation |
| `/api/worksheet/analyze` | `POST` | Extract worksheet PDF and run `AssessmentAgent` |
| `/api/assessment/evaluate` | `POST` | Direct rubric-based evaluation via `AssessmentAgent` |
| `/api/barrier/generate-alternative` | `POST` | Generate an equivalent alternative-format question |
| `/api/barrier/compare` | `POST` | Compare original & alternative answers (4-way classification) |
| `/api/barrier/analyze` | `POST` | Combined barrier analysis endpoint |
| `/api/intervention/recommend` | `POST` | Generate personalized guidance + 3 targeted practice questions |
| `/api/intervention/reassess` | `POST` | Evaluate new practice answers against original rubric & assessment |
| `/api/orchestrator/analyze` | `POST` | Run orchestrated multi-agent pipeline returning `LearningPulseReport` |

---

## Setup Instructions (Windows PowerShell)

### Prerequisites
- **Node.js** `v20.10+` and **npm** `10+`
- **Python** `3.14` (avoid Windows Store `WindowsApps` aliases if disabled/broken; point directly to your Python executable if needed)

### 1. Backend Setup
```powershell
cd C:\learnpulse

# Create and activate isolated virtual environment
& "C:\Users\Hina Hanif\AppData\Local\Python\pythoncore-3.14-64\python.exe" -m venv backend\.venv
.\backend\.venv\Scripts\Activate.ps1

# Install Python dependencies (zero database packages)
pip install -r backend\requirements.txt

# Configure environment variables (only if backend\.env does not exist)
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
```

### 2. Configure the Gemini API Key Securely
1. Open `backend\.env` in a local editor.
2. Replace `your_gemini_api_key_here` with your real Google Gemini API key:
   ```env
   GEMINI_API_KEY=<your-real-gemini-api-key>
   GEMINI_MODEL=gemini-2.5-flash
   CORS_ORIGINS=http://localhost:3000
   ```
3. **Security rules:**
   - Never place `GEMINI_API_KEY` in `frontend/` or any `NEXT_PUBLIC_*` variable.
   - `backend/.env` and `frontend/.env.local` are excluded in `.gitignore` and must never be committed.
   - If `GEMINI_API_KEY` is omitted, the backend still boots cleanly and returns HTTP `503` (`GEMINI_NOT_CONFIGURED`) on live AI endpoints while `/api/health`, `/api/config/status`, and `/api/worksheet/upload` remain operational.

### 3. Frontend Setup
```powershell
cd C:\learnpulse\frontend

# Configure frontend API base URL (only if .env.local does not exist)
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }

npm install
```

---

## Running Backend and Frontend Locally

Open **two separate PowerShell terminals**:

### Terminal 1 — FastAPI Backend (`http://localhost:8000`)
```powershell
cd C:\learnpulse\backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
- Health check: `http://localhost:8000/api/health`
- Config status: `http://localhost:8000/api/config/status`
- Interactive OpenAPI docs: `http://localhost:8000/docs`

### Terminal 2 — Next.js Frontend (`http://localhost:3000`)
```powershell
cd C:\learnpulse\frontend
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## Running Automated Tests & Quality Checks

### Backend Tests (`pytest` — uses deterministic mocked Gemini responses; no API key required)
```powershell
cd C:\learnpulse
.\backend\.venv\Scripts\python.exe -m pytest -v backend\tests
.\backend\.venv\Scripts\python.exe -m pip check
```

### Frontend Checks
```powershell
cd C:\learnpulse\frontend
npm run typecheck
npm run lint
npm run build
```

---

## MVP Limitations & Known Constraints

- **No Database / Session-Only Storage:** This MVP intentionally uses zero database engines or ORMs. All workflow results, session history, and teacher review decisions exist solely in temporary in-memory/React state and reset on browser refresh or backend restart.
- **No Authentication:** Teacher profile in the header is a clearly labeled Demo Teacher placeholder; authentication is deferred to post-MVP.
- **No OCR for Scanned PDFs:** PyMuPDF extracts text from text-selectable PDFs only. Image-only scanned PDFs are detected cleanly with a message stating OCR is unsupported and a manual question-entry fallback.
- **Live Gemini Testing Note:** Automated test suites use deterministic mocked Gemini responses. Live Gemini generation requires adding a valid `GEMINI_API_KEY` to `backend/.env`.
- **Non-Diagnostic Scope:** LearnPulse AI provides evidence-based educational hypotheses for classroom teachers and does not diagnose dyslexia, ADHD, or any medical or clinical condition.
