export default function HeroSearch() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="mx-auto max-w-6xl px-4 pt-14 pb-8 sm:px-6 sm:pt-20"
    >
      <h1
        id="hero-heading"
        className="mb-4 max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl"
      >
        A little progress, every day.
      </h1>
      <p className="mb-7 max-w-xl text-base leading-relaxed text-[var(--color-text-secondary)]">
        Pick a topic. Read a little, try a few questions, and come back where
        you left off.
      </p>
      <form action="/search" role="search" className="flex max-w-xl gap-2">
        <label htmlFor="hero-search" className="sr-only">
          Find a subject or topic
        </label>
        <input
          id="hero-search"
          type="search"
          name="q"
          required
          placeholder="What are you studying?"
          className="min-w-0 flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-3 text-sm"
        />
        <button className="rounded-lg bg-[var(--color-accent)] px-4 py-3 text-sm font-medium text-white">
          Find notes
        </button>
      </form>
      <p className="mt-3 text-xs text-[var(--color-text-muted)]">
        Currently covering Electronics and Electrical Engineering. More streams
        can grow from here.
      </p>
    </section>
  );
}
