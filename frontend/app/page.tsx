export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          Project Initialized
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          LearnPulse AI
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Barrier-aware Misconception Analysis platform for teachers. The
          frontend shell is initialized and ready for feature implementation in
          the next development phase.
        </p>
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Educational assessment support only — not a medical or
          learning-disability diagnosis system. All classifications are
          presented as possible evidence subject to teacher review.
        </div>
      </div>
    </main>
  );
}
