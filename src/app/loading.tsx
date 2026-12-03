export default function Loading() {
  return (
    <main
      id="main-content"
      aria-busy="true"
      aria-label="Loading page"
      className="mx-auto w-full max-w-[1800px] flex-1 px-4 py-10 sm:px-6 lg:px-10 xl:px-12"
    >
      <div className="mb-6 space-y-3">
        <div className="h-3.5 w-32 rounded bg-[var(--color-bg-muted)]" />
        <div className="h-8 w-72 max-w-full rounded-lg bg-[var(--color-bg-muted)]" />
        <div className="h-4 w-full max-w-2xl rounded bg-[var(--color-bg-muted)]" />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-44 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)]"
          >
            <div className="h-4 w-24 rounded bg-[var(--color-bg-muted)]" />
            <div className="mt-3 h-5 w-3/4 rounded bg-[var(--color-bg-muted)]" />
            <div className="mt-2 h-3.5 w-full rounded bg-[var(--color-bg-muted)]" />
            <div className="mt-1.5 h-3.5 w-2/3 rounded bg-[var(--color-bg-muted)]" />
          </div>
        ))}
      </div>
    </main>
  );
}
