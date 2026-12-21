# LearnPulse AI

> **A wrong answer doesn't mean a student doesn't know. LearnPulse AI helps teachers discover the difference.**

LearnPulse AI is an AI-powered educational assessment assistant built around **Barrier-aware Misconception Analysis**. Instead of treating every incorrect response as a conceptual deficit, LearnPulse AI evaluates student answers against teacher-approved rubrics, generates verified equivalent alternative-format questions (simplified wording, Urdu/Hindi language versions, or structured/visual prompts), compares evidence across attempts, and helps teachers distinguish between:

1. **Concept Gap** — Conceptual understanding appears missing across formats.
2. **Possible Format Barrier** — Understanding appears present when wording, language, or response format barriers are reduced.
3. **Both** — Evidence suggests both partial misconception and format interference.
4. **Unclear — Teacher Review Required** — Evidence is mixed, contradictory, or insufficient for a confident classification.

> **Important Responsible AI Notice:** LearnPulse AI is an educational decision-support tool for teachers. It is **not** a medical, psychological, or learning-disability diagnosis system. All classifications are presented as *possible evidence* requiring teacher judgment and override control.

---

## Project Structure

```text
.
├── frontend/                   # Next.js (App Router) + React + TypeScript + Tailwind CSS
│   ├── app/                    # Pages, layouts, and global styles
│   ├── components/             # Reusable UI components
│   ├── lib/                    # Typed API client & shared TypeScript contracts
│   ├── public/                 # Static assets
│   └── package.json
├── backend/                    # Python + FastAPI + Pydantic + Gemini API + PyMuPDF
│   ├── main.py                 # FastAPI application entrypoint
│   ├── config.py               # Environment-based configuration
│   ├── requirements.txt        # Minimal Python dependencies (no database libraries)
│   ├── api/
│   │   └── routes/             # REST API route modules
│   ├── agents/                 # Independent AI agent modules & orchestrator
│   ├── services/               # PDF extraction, storage interfaces, Gemini client
│   ├── schemas/                # Strict Pydantic v2 request/response/AI schemas
│   └── prompts/                # Versioned prompt templates
├── sample_data/
│   ├── worksheets/             # Fictional sample worksheet PDFs/texts
│   └── student_responses/      # Fictional classroom datasets ("Illustrative demonstration data")
├── docs/
│   └── architecture.md         # Full system architecture specification
├── .gitignore
└── README.md
```

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | Python, FastAPI, Pydantic v2, Uvicorn |
| AI / Orchestration | Google Gemini API (`google-genai`), modular Python agents |
| Document Processing | PyMuPDF (`pymupdf`) |
| MVP Data Storage | In-memory backend store + React frontend state + JSON fixtures (no database in MVP) |

---

## Architecture & Documentation

See [docs/architecture.md](docs/architecture.md) for the complete system design, including:
- Frontend and backend responsibilities
- REST API contracts
- Gemini API integration and structured output enforcement
- Multi-agent orchestration (1 Orchestrator + 3 specialized agents: Assessment, Barrier Analysis, Intervention) with teacher-review safeguards
- Database-free MVP state architecture with a clean PostgreSQL migration path
- PyMuPDF worksheet processing, error handling, and Responsible AI guardrails

---

## Environment Configuration

API keys must **never** be committed to version control or exposed in frontend code.

- **Backend**: Copy `backend/.env.example` to `backend/.env` and set `GEMINI_API_KEY`.
- **Frontend**: Copy `frontend/.env.example` to `frontend/.env.local` and configure `NEXT_PUBLIC_API_BASE_URL` (defaults to `http://localhost:8000`).

---

## Project Status

Current phase: **Project Initialization & Architecture Preparation**.

- Directory layout, configuration, schemas, and architectural boundaries are established.
- AI agents, full UI workflows, and sample benchmark execution will be implemented in subsequent development phases.
