interface FeatureCard {
  number: string;
  title: string;
  status: string;
  statusTone: "active" | "upcoming";
  description: string;
  highlights: string[];
}

const FEATURE_CARDS: FeatureCard[] = [
  {
    number: "01",
    title: "Understand concept gaps",
    status: "Available now",
    statusTone: "active",
    description:
      "Evaluate student answers directly against your approved learning objective and rubric criteria, grounded in verbatim quotations from the response.",
    highlights: [
      "Extracts worksheet questions from uploaded PDFs",
      "Identifies demonstrated and missing concepts",
      "Highlights exact quotes without inventing evidence",
    ],
  },
  {
    number: "02",
    title: "Investigate possible format barriers",
    status: "Planned next phase",
    statusTone: "upcoming",
    description:
      "Prepare to distinguish whether a wrong answer stems from a conceptual gap or from reading load, language of instruction, or response format.",
    highlights: [
      "Preserves the teacher-approved learning objective",
      "Treats findings as possible evidence, never a diagnosis",
      "Routes ambiguous cases to teacher review",
    ],
  },
  {
    number: "03",
    title: "Recommend targeted interventions",
    status: "Planned next phase",
    statusTone: "upcoming",
    description:
      "Match follow-up activities, targeted explanations, and reassessment checks to what actually blocked the student instead of repeating generic drills.",
    highlights: [
      "Anchored to the same learning objective",
      "Suggests practical classroom next steps",
      "Keeps final decisions in the teacher's hands",
    ],
  },
];

export function OverviewCards() {
  return (
    <section aria-labelledby="capabilities-heading">
      <div className="flex items-baseline justify-between">
        <h2
          id="capabilities-heading"
          className="text-base font-semibold text-slate-900"
        >
          How LearnPulse AI Supports Teachers
        </h2>
        <span className="text-xs font-medium text-slate-500">
          Three-pillar assessment model
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
        {FEATURE_CARDS.map((card) => (
          <article
            key={card.number}
            className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700">
                {card.number}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  card.statusTone === "active"
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {card.status}
              </span>
            </div>

            <h3 className="mt-4 text-base font-semibold text-slate-900">
              {card.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {card.description}
            </p>

            <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
              {card.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span
                    className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
