# LearnPulse AI — System Architecture Specification

## 1. Executive Summary & Core Innovation

**LearnPulse AI** is a teacher-facing educational assessment platform centered on **Barrier-aware Misconception Analysis**.

Traditional grading treats every wrong answer identically. LearnPulse AI investigates *why* a student missed a question by:

1. Scoring the original response against a teacher-approved rubric with direct evidence quotes.
2. Generating equivalent alternative-format questions (simplified reading load, Urdu/Hindi language-of-instruction version, or visual/structured prompt) while preserving the teacher-approved learning objective so the tested concept and rigor are never diluted.
3. Comparing conceptual understanding across attempts using structured rubric evidence and teacher-review safeguards.
4. Classifying each case into one of four actionable outcomes:
   - `concept_gap` (**Concept Gap**)
   - `possible_format_barrier` (**Possible Format Barrier**)
   - `both` (**Both**)
   - `unclear_teacher_review` (**Unclear — Teacher Review Required**)
5. Recommending targeted instructional interventions and reassessment items, while preserving full **teacher override authority**.

> **Scope & Guardrail:** LearnPulse AI is an educational assessment aid—**not** a medical, clinical, or learning-disability diagnostic system. Outputs are always framed as *possible evidence* for teacher review.

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
    Teacher["Teacher Browser (Next.js + React + TS + Tailwind)"]

    subgraph Frontend["Frontend (frontend/)"]
        UI["Teacher UI Views"]
        State["Client Session State + Cached Demo Mode"]
        ApiClient["Typed REST Client (lib/api.ts)"]
    end

    subgraph Backend["Backend (backend/ - FastAPI)"]
        Routes["REST API Routes (api/routes/)"]
        PdfSvc["Worksheet PDF Service (PyMuPDF)"]
        Store["In-Memory Store Interface (services/store.py)"]
        Orch["Agent Orchestrator (agents/)"]
        Schemas["Pydantic v2 Schemas (schemas/)"]
    end

    subgraph Agents["Independent Python AI Agents (3 Specialized Agents)"]
        A1["Assessment Agent"]
        A2["Barrier Analysis Agent"]
        A3["Intervention Agent"]
    end

    Gemini["Google Gemini API (google-genai)"]

    Teacher --> UI
    UI <--> State
    UI --> ApiClient
    ApiClient <-->|"HTTP / JSON + Multipart PDF"| Routes
    Routes --> PdfSvc
    Routes --> Store
    Routes --> Orch
    Orch --> A1
    Orch --> A2
    Orch --> A3
    A1 & A2 & A3 <-->|"Structured JSON Schemas"| Gemini
    Orch -.->|"Validates all I/O"| Schemas
```

---

## 3. Frontend Responsibilities (`frontend/`)

Built with **Next.js (App Router)**, **React**, **TypeScript**, and **Tailwind CSS**, the frontend is strictly a presentation and interaction layer:

- **Teacher Workflow Screens** (planned for subsequent phases):
  - *Assessment Setup*: Enter or upload a worksheet PDF, define and confirm the teacher-approved learning objective, configure rubric criteria, and load student answers (or one-click fictional sample classroom).
  - *Investigation & Results*: Display rubric scores with inline evidence highlights, equivalent alternative-format questions, side-by-side attempt comparison, 4-way classification badge, structured confidence & evidence summary (with explicit `Unclear — Teacher Review Required` safeguards), and intervention recommendations.
  - *Class Overview & Teacher Review*: Aggregate verdicts across a class, support human-in-the-loop accept/override actions with teacher notes, and provide a print-friendly teacher report view.
- **Client State & Resilient Demo Mode**:
  - Manages active session state in React state (no browser-side database).
  - Supports loading pre-verified fictional classroom fixtures ("Illustrative demonstration data") so live demonstrations remain responsive even during upstream API rate limits.
- **Strict API Boundary**:
  - Communicates exclusively with the FastAPI backend via typed helpers in `frontend/lib/api.ts` and shared contract interfaces in `frontend/lib/types.ts`.
  - Contains **zero** AI SDK imports, **zero** prompt logic, and **zero** secret API keys.

---

## 4. Backend Responsibilities (`backend/`)

Built with **Python**, **FastAPI**, and **Pydantic v2**, the backend owns all domain logic, document processing, AI orchestration, and schema validation:

- **`main.py`**: Application factory/bootstrap, CORS configuration, global exception handlers, and router registration.
- **`config.py`**: Typed environment-variable loading (`python-dotenv`), enforcing secure separation between runtime configuration and code.
- **`api/routes/`**: Thin HTTP controllers that validate incoming payloads with Pydantic, delegate work to services or the orchestrator, and return typed JSON responses.
- **`schemas/`**: Single source of truth for request models, response models, enums, and structured LLM output contracts.
- **`services/`**: Non-LLM domain infrastructure (PyMuPDF worksheet extraction, Gemini API client wrapper, in-memory store abstraction, and deterministic comparison/validation helpers).
- **`agents/`**: Independent, testable Python modules implementing each AI capability behind a common agent interface, coordinated by an orchestrator.
- **`prompts/`**: Versioned, auditable prompt templates separated from execution code to simplify tuning and responsible-AI auditing.

---

## 5. API Communication

Frontend and backend are deployed and developed as independent services communicating over **HTTP/REST** using JSON (and `multipart/form-data` for PDF uploads).

### Planned REST Endpoints

| Endpoint | Method | Purpose | Phase |
| --- | --- | --- | --- |
| `/api/health` | `GET` | Service liveness & configuration readiness (never exposes secrets) | Initialized |
| `/api/worksheet/analyze` | `POST` | Extract text via PyMuPDF and flag readability/format barrier signals | Next Phase |
| `/api/assessment/evaluate` | `POST` | Score student answer against rubric and extract evidence quotes | Next Phase |
| `/api/barrier/generate` | `POST` | Generate equivalent alternative-format questions aligned to the learning objective | Next Phase |
| `/api/barrier/compare` | `POST` | Compare original vs. alternative attempts and classify with structured evidence | Next Phase |
| `/api/intervention/generate` | `POST` | Generate verdict-aligned instructional intervention & reassessment item | Next Phase |
| `/api/report/generate` | `POST` | Compile structured teacher report incorporating any teacher overrides | Next Phase |

### Contract Guarantees
- All request and response bodies are validated by **Pydantic v2**.
- All error responses follow a uniform `ErrorResponse` envelope (`error_code`, `message`, `details`, `request_id`).
- CORS origins are explicitly allow-listed via `CORS_ORIGINS` (defaulting to `http://localhost:3000` in local development).

---

## 6. Gemini API Integration

- **SDK**: Uses the official modern `google-genai` Python SDK, encapsulated inside a dedicated backend service module (`backend/services/gemini_client.py`, to be implemented in the AI phase).
- **Structured Output Enforcement**: Every Gemini request supplies a JSON schema derived from Pydantic models (`response_mime_type="application/json"` + schema constraint) and parses the raw output back through Pydantic's `model_validate_json()`. Malformed or missing fields are rejected immediately.
- **Model Configuration**:
  - Model name is configurable via `GEMINI_MODEL` environment variable (e.g., `gemini-2.5-flash` for low latency and structured JSON reliability).
  - Analytical and classification calls use low temperature (`<= 0.2`) to maximize determinism and consistency.
- **Structured Validation & Teacher-Review Safeguards**:
  - Every agent call runs once with strict Pydantic schema enforcement rather than redundant multi-run voting, keeping latency and API quota usage predictable.
  - When evidence across attempts is mixed, insufficient, or low-confidence, the Barrier Analysis Agent and Orchestrator explicitly route the case to `unclear_teacher_review` rather than forcing a high-certainty label.
- **Resilience**: Bounded request timeouts, exponential backoff on transient `429`/`5xx` errors, and up to 1–2 schema-repair retries before surfacing a clean error so the frontend can offer cached demo fallback if needed.

---

## 7. Agent Orchestration

AI logic is decomposed into **three independent specialized Python agent modules** coordinated by **one Orchestrator** (`backend/agents/`):

| Module | Responsibility | Primary Inputs | Validated Output |
| --- | --- | --- | --- |
| `assessment_agent.py` | Scores a student answer strictly against teacher rubric criteria, extracts verbatim evidence quotes, and identifies missing concepts. | Question, learning objective, rubric, student answer | `AssessmentResult` (scores, evidence quotes, missing concepts) |
| `barrier_agent.py` | Generates equivalent alternative-format questions (simplified wording, Urdu/Hindi, visual/spoken-style) aligned to the learning objective, compares original vs. alternative attempts, and produces the 4-way classification with supporting evidence. | Original question, learning objective, attempts, rubric | `AlternativeQuestionSet`, `BarrierClassification` |
| `intervention_agent.py` | Produces verdict-specific teacher actions and a matched reassessment prompt aligned to the identified cause. | Verdict, misconception summary, effective format, teacher override | `InterventionPlan` |
| `orchestrator.py` | Pure Python workflow coordinator: sequences the three specialized agents, validates every boundary with Pydantic v2, enforces teacher-review fallback rules (`unclear_teacher_review`) on ambiguous or low-confidence cases, and aggregates final reports. | Request payloads from FastAPI routes | End-to-end validated workflow payloads |

Because each agent implements a shared abstract contract (`backend/agents/base.py`), agents can be unit-tested in isolation with mocked LLM responses and evaluated against synthetic test cases.

---

## 8. Temporary Data Handling & Database-Ready Design

Per MVP architectural constraints, **no database engine or ORM is installed or used** (no PostgreSQL, MySQL, MongoDB, SQLite, Prisma, or SQLAlchemy).

- **Backend State (`backend/services/store.py`)**:
  - Defines an explicit `AssessmentStore` interface (`Protocol` / abstract repository pattern) with an `InMemoryStore` implementation storing transient session/assessment objects in process memory.
  - Routes and services depend only on the `AssessmentStore` abstraction, never on raw module-level dictionaries.
- **Frontend State**:
  - Holds active teacher session data, rubric inputs, analysis results, and teacher overrides in React state.
- **Sample Fixtures (`sample_data/`)**:
  - Static JSON/PDF demonstration cases loaded explicitly via a "Sample Classroom" action and labeled as fictional illustrative data.
- **Future Database Migration Path**:
  - Introducing PostgreSQL (or another persistent store) post-MVP requires only implementing a `PostgresAssessmentStore` conforming to `AssessmentStore` and injecting it via FastAPI dependency injection (`Depends`)—**without rewriting API routes, schemas, AI agents, or frontend components**.

---

## 9. PDF Processing (`PyMuPDF`)

Worksheet ingestion uses **PyMuPDF** (`import pymupdf`) in a dedicated backend service (`backend/services/pdf_service.py`, to be implemented in the next phase):

- **Validation**: Enforce MIME type (`application/pdf`), PDF magic header (`%PDF-`), maximum file size (e.g., 10 MB), and maximum page count (e.g., 15 pages) before parsing.
- **Extraction**: Extract text page-by-page in memory from uploaded byte streams (`pymupdf.open(stream=pdf_bytes, filetype="pdf")`)—avoiding writing untrusted user uploads to disk.
- **Barrier Pre-Analysis**: Compute deterministic readability/complexity signals (sentence length, stacked multi-part instructions, dense clauses) prior to LLM analysis.
- **Failure Modes**: Explicitly detect encrypted/password-protected PDFs, corrupted files, and scanned image-only PDFs (zero extractable text) and return actionable `422` user messages asking the teacher to paste text or upload a text-selectable PDF.

---

## 10. Error Handling Strategy

Errors are handled consistently across every layer:

| Layer | Failure Scenario | Handling Strategy |
| --- | --- | --- |
| Request Validation | Missing/invalid fields | FastAPI + Pydantic return `422 Unprocessable Entity` with structured field details. |
| PDF Processing | Oversized, corrupt, encrypted, or image-only PDF | Return `400`/`422` with clear teacher-actionable guidance; never crash worker. |
| AI Schema Validation | Gemini returns malformed or incomplete JSON | Retry up to 2 times with validation error feedback; if still invalid, return `502 Bad Gateway` with safe error code. |
| Upstream Gemini API | Rate limit (`429`), timeout, or missing API key | Return `503 Service Unavailable` (or `500` if misconfigured) without leaking stack traces or keys; UI surfaces a non-blocking banner and offers cached sample mode. |
| Ambiguous / Low-Confidence Evidence | Contradictory or insufficient evidence across attempts | Not treated as a crash—explicitly mapped to `unclear_teacher_review` for teacher inspection. |

---

## 11. Security, Privacy & Responsible AI Considerations

- **Secret Hygiene**:
  - `GEMINI_API_KEY` exists solely in backend environment variables (`.env` locally, platform secrets in deployment) and is ignored by `.gitignore`.
  - Frontend code only receives `NEXT_PUBLIC_API_BASE_URL` and never accesses any AI credentials.
- **Input & Upload Safety**:
  - Strict payload size limits, Pydantic string/list bounds, and in-memory PDF parsing prevent path traversal and resource exhaustion.
  - Prompts clearly delimit untrusted student/worksheet text to mitigate prompt injection.
- **Network Security**:
  - Restrictive CORS allow-list (`CORS_ORIGINS`), HTTPS enforced in deployment, and no sensitive internals exposed in `/api/health` or error payloads.
- **Responsible AI & Non-Diagnostic Policy**:
  - Prohibits medical, clinical, ADHD, or dyslexia claims in prompts, schemas, and UI copy.
  - Enforces explainability via verbatim evidence quotes, Pydantic-validated rationale fields, and explicit `unclear_teacher_review` safeguards.
  - Requires explicit teacher approval of learning objectives and rubrics, and supports teacher override on every verdict.
  - MVP uses exclusively fictional student data labeled *"Illustrative demonstration data"*.
