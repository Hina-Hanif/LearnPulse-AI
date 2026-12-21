# Prompt Templates

This directory stores versioned, auditable prompt templates for LearnPulse AI agents:

- `assessment_v1.py` — Rubric-based scoring and verbatim evidence extraction
- `barrier_analysis_v1.py` — Alternative-format generation (simplified wording, Urdu/Hindi, visual/spoken-style) and cross-attempt comparison
- `verification_v1.py` — Objective Lock equivalence and evidence-grounding checklist
- `intervention_v1.py` — Verdict-aligned instructional interventions and reassessment prompts

## Prompt Design Guardrails

1. Every prompt must enforce structured JSON output matching a Pydantic schema in `backend/schemas/`.
2. Prompts must frame findings as *possible evidence*, never medical, clinical, or learning-disability diagnoses.
3. Untrusted worksheet and student text must be clearly delimited from system instructions.
4. Prompts are authored in the AI implementation phase (not initialized with dummy templates).
