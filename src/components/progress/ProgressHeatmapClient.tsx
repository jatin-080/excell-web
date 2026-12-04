"use client";

import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent } from "react";
import {
  AnimatedNumber,
  EXEC_SPRING,
  StaggerContainer,
  StaggerItem,
  TactileCard,
} from "@/components/MotionPrimitives";
import {
  EMPTY_MISTAKE_CAUSES,
  aggregateMistakeCauses,
  aggregateTopicHeatmap,
  mergeAttemptTopicSummaries,
  readAttemptTopicSummaries,
  readMistakeCauses,
  subscribeMistakeCauses,
  writeAttemptTopicSummaries,
  type AggregatedTopicCell,
  type AttemptTopicSummary,
  type HeatmapBand,
  type MistakeCauseMap,
} from "@/lib/practiceStorage";
import {
  downloadStudyBackupJson,
  importStudyBackupJson,
} from "@/lib/studyBackup";
import { getSupabaseClient } from "@/lib/supabase";
import {
  getAttemptHistory,
  getCanonicalTopicsBySubject,
  getQuizServiceMode,
} from "@/services/quizService";

const CANONICAL_SUBJECTS = [
  "All Subjects",
  "Basic Circuits",
  "Digital Logic & Systems",
  "Engineering Math",
  "C Programming",
] as const;

type BandFilter = "all" | HeatmapBand;

function getBandTileClasses(band: HeatmapBand): string {
  switch (band) {
    case "strong":
      return "border-emerald-200 bg-emerald-50/80 text-emerald-950 hover:border-emerald-300";
    case "moderate":
      return "border-amber-200 bg-amber-50/80 text-amber-950 hover:border-amber-300";
    case "weak":
      return "border-rose-200 bg-rose-50/85 text-rose-950 hover:border-rose-300";
    case "unattempted":
    default:
      return "border-slate-200 bg-slate-50/90 text-slate-800 hover:border-slate-300";
  }
}

function getBandBadgeClasses(band: HeatmapBand): string {
  switch (band) {
    case "strong":
      return "bg-emerald-100 text-emerald-800";
    case "moderate":
      return "bg-amber-100 text-amber-800";
    case "weak":
      return "bg-rose-100 text-rose-800";
    case "unattempted":
    default:
      return "bg-slate-200/80 text-slate-700";
  }
}

function buildDrillHref(
  cell: Pick<AggregatedTopicCell, "subject" | "topic"> & {
    band?: HeatmapBand;
  },
  forceDrill = false
): string {
  const isTargetedDrill =
    forceDrill || cell.band === "weak" || cell.band === "moderate";
  const params = new URLSearchParams({
    subject: cell.subject,
    topic: cell.topic,
  });
  if (isTargetedDrill) {
    params.set("count", "10");
    params.set("timer", "15");
    params.set("mode", "exam");
    params.set("drill", "1");
  }
  return `/practice?${params.toString()}`;
}

export default function ProgressHeatmapClient() {
  const shouldReduce = useReducedMotion();
  const backupFileRef = useRef<HTMLInputElement | null>(null);
  const [summaries, setSummaries] = useState<AttemptTopicSummary[]>([]);
  const [dataMode, setDataMode] = useState<"local" | "supabase">("local");
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [subjectFilter, setSubjectFilter] = useState<string>("All Subjects");
  const [bandFilter, setBandFilter] = useState<BandFilter>("all");
  const [backupNotice, setBackupNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const canonicalCatalog = useMemo(() => getCanonicalTopicsBySubject(), []);

  const mistakeCauses = useSyncExternalStore<MistakeCauseMap>(
    subscribeMistakeCauses,
    readMistakeCauses,
    () => EMPTY_MISTAKE_CAUSES
  );

  const rootCauseBreakdown = useMemo(
    () => aggregateMistakeCauses(mistakeCauses),
    [mistakeCauses]
  );
  const totalTaggedMistakes = rootCauseBreakdown.reduce(
    (sum, item) => sum + item.count,
    0
  );

  useEffect(() => {
    let active = true;

    const refresh = () => {
      const localSummaries = readAttemptTopicSummaries();
      void Promise.all([getQuizServiceMode(), getAttemptHistory()]).then(
        ([mode, history]) => {
          if (!active) return;

          const merged = mergeAttemptTopicSummaries(localSummaries, history);
          if (merged.length > 0 && merged.length !== localSummaries.length) {
            writeAttemptTopicSummaries(merged);
          }

          setDataMode(mode);
          setSummaries(merged);
          setIsLoaded(true);
        }
      );
    };

    refresh();

    const supabase = getSupabaseClient();
    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!active || event === "INITIAL_SESSION") return;
      refresh();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const overview = useMemo(
    () => aggregateTopicHeatmap(summaries, canonicalCatalog),
    [summaries, canonicalCatalog]
  );

  const filteredCells = useMemo(() => {
    return overview.cells
      .filter((cell) => {
        if (subjectFilter !== "All Subjects" && cell.subject !== subjectFilter) {
          return false;
        }
        if (bandFilter !== "all" && cell.band !== bandFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const order: Record<HeatmapBand, number> = {
          weak: 0,
          moderate: 1,
          strong: 2,
          unattempted: 3,
        };
        const bandDiff = order[a.band] - order[b.band];
        if (bandDiff !== 0) return bandDiff;
        if (a.accuracyPct !== null && b.accuracyPct !== null) {
          return a.accuracyPct - b.accuracyPct;
        }
        return a.topic.localeCompare(b.topic);
      });
  }, [overview.cells, subjectFilter, bandFilter]);

  const weakestTopic = overview.weakestTopic;

  function handleExportBackup() {
    const { keyCount, filename } = downloadStudyBackupJson();
    setBackupNotice({
      type: "success",
      text: `Exported ${filename} (${keyCount} local study ${
        keyCount === 1 ? "dataset" : "datasets"
      }).`,
    });
  }

  async function handleImportBackupChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      const res = importStudyBackupJson(content);
      if (res.ok) {
        const localSummaries = readAttemptTopicSummaries();
        const history = await getAttemptHistory();
        const merged = mergeAttemptTopicSummaries(localSummaries, history);
        setSummaries(merged);
        setIsLoaded(true);
        setBackupNotice({ type: "success", text: res.message });
      } else {
        setBackupNotice({ type: "error", text: res.message });
      }
    } catch {
      setBackupNotice({
        type: "error",
        text: "Could not read the selected backup file.",
      });
    } finally {
      e.target.value = "";
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mt-0 mb-1.5 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            Progress &amp; Diagnostics
          </p>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            Topic-Wise Weakness Heatmap
          </h1>
          <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
            Track accuracy across every core topic from your completed practice
            and mock sessions, and launch 1-click 10-minute drills on weak areas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              dataMode === "supabase"
                ? "bg-emerald-100 text-emerald-800"
                : "border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)]"
            }`}
          >
            {dataMode === "supabase" ? "Cloud + Local Merged" : "Local Guest Mode"}
          </span>

          {isLoaded && weakestTopic && (
            <Link
              href={buildDrillHref(weakestTopic, true)}
              className="inline-flex items-center rounded-lg bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-white no-underline shadow-[var(--shadow-card)] hover:bg-[var(--color-accent-hover)] sm:text-sm"
            >
              Weak-Topic 10-Min Drill →
            </Link>
          )}
        </div>
      </div>

      {/* Study Data Portability Bar (Always accessible on /progress) */}
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-3 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-[var(--color-text-secondary)]">
          <strong className="font-semibold text-[var(--color-text-primary)]">
            Study Backup &amp; Portability:
          </strong>{" "}
          Snapshot or restore attempts, bookmarks, mistake notebook, flashcard
          Leitner boxes, and CGPA plans as a single `.json` file.
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <input
            ref={backupFileRef}
            type="file"
            accept=".json,application/json"
            aria-label="Import study backup JSON file"
            onChange={(e) => {
              void handleImportBackupChange(e);
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleExportBackup}
            className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            Export Backup (.json)
          </button>
          <button
            type="button"
            onClick={() => backupFileRef.current?.click()}
            className="cursor-pointer rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent-light)] px-3 py-1.5 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white"
          >
            Import Backup (.json)
          </button>
        </div>
      </div>

      {backupNotice && (
        <div
          role="status"
          className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            backupNotice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <span>{backupNotice.text}</span>
          <button
            type="button"
            onClick={() => setBackupNotice(null)}
            className="cursor-pointer border-0 bg-transparent px-1.5 py-0.5 text-xs font-semibold text-current underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading skeleton / Empty State / Heatmap */}
      {!isLoaded ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-24 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)]"
            >
              <div className="h-3 w-24 rounded bg-[var(--color-bg-muted)]" />
              <div className="mt-3 h-6 w-16 rounded bg-[var(--color-bg-muted)]" />
            </div>
          ))}
        </div>
      ) : overview.totalAttempts === 0 ? (
        <section
          aria-label="No completed attempts yet"
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 text-center shadow-[var(--shadow-card)] sm:p-10"
        >
          <div className="mx-auto max-w-lg">
            <span className="inline-block rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1 text-xs font-semibold text-[var(--color-text-secondary)]">
              No Attempts Logged Yet
            </span>
            <h2 className="mt-3 mb-2 text-xl font-bold text-[var(--color-text-primary)]">
              Complete your first test to unlock the topic heatmap
            </h2>
            <p className="mt-0 mb-5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              Every submitted Practice or Exam session automatically records
              your per-topic accuracy locally (and syncs when signed in) so you
              can spot weak areas immediately.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/practice"
                className="inline-flex items-center rounded-lg bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white no-underline hover:bg-[var(--color-accent-hover)]"
              >
                Go to Practice Simulator →
              </Link>
              <Link
                href="/flashcards"
                className="inline-flex items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] no-underline hover:border-[var(--color-accent)]"
              >
                Open Formula Flashcards
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Top-Level Summary Cards */}
          <section
            aria-label="Overall progress summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)]">
              <div className="text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Total Attempts
              </div>
              <div className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--color-text-primary)]">
                <AnimatedNumber value={overview.totalAttempts} />
              </div>
              <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
                {overview.totalAttemptedQuestions} total questions attempted
              </div>
            </div>

            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)]">
              <div className="text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Overall Accuracy
              </div>
              <div className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--color-accent)]">
                <AnimatedNumber value={overview.overallAccuracyPct} suffix="%" />
              </div>
              <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
                {overview.totalCorrectQuestions} /{" "}
                {overview.totalAttemptedQuestions} attempted correct
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/45 p-4 shadow-[var(--shadow-card)]">
              <div className="text-xs font-semibold tracking-wider text-emerald-800 uppercase">
                Strongest Topic
              </div>
              <div className="mt-1.5 truncate text-base font-bold text-[var(--color-text-primary)]">
                {overview.strongestTopic ? overview.strongestTopic.topic : "—"}
              </div>
              <div className="mt-1 text-xs text-emerald-800">
                {overview.strongestTopic
                  ? `${overview.strongestTopic.subject} · ${overview.strongestTopic.accuracyPct}% (${overview.strongestTopic.correctCount}/${overview.strongestTopic.attemptedCount})`
                  : "Attempt questions to compute"}
              </div>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/45 p-4 shadow-[var(--shadow-card)]">
              <div className="text-xs font-semibold tracking-wider text-rose-800 uppercase">
                Weakest Topic
              </div>
              <div className="mt-1.5 truncate text-base font-bold text-[var(--color-text-primary)]">
                {weakestTopic ? weakestTopic.topic : "—"}
              </div>
              <div className="mt-1 text-xs text-rose-800">
                {weakestTopic
                  ? `${weakestTopic.subject} · ${weakestTopic.accuracyPct}% (${weakestTopic.correctCount}/${weakestTopic.attemptedCount})`
                  : "Attempt questions to compute"}
              </div>
            </div>
          </section>

          {/* Recommended Weakest Topic Drill Banner */}
          {weakestTopic && (
            <section
              aria-label="Weakest topic drill action"
              className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between sm:p-5"
            >
              <div>
                <div className="text-xs font-semibold tracking-wider text-[var(--color-accent)] uppercase">
                  Priority Focus Recommendation
                </div>
                <p className="mt-1 mb-0 text-sm text-[var(--color-text-primary)]">
                  Lowest accuracy currently recorded in{" "}
                  <strong>{weakestTopic.topic}</strong> ({weakestTopic.subject}
                  ) at{" "}
                  <strong className="font-mono">
                    {weakestTopic.accuracyPct}%
                  </strong>
                  . Launch a pre-filtered session targeting this topic.
                </p>
              </div>
              <Link
                href={buildDrillHref(weakestTopic, true)}
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent)] px-4 py-2.5 text-xs font-semibold text-white no-underline hover:bg-[var(--color-accent-hover)] sm:text-sm"
              >
                Launch Weak-Topic 10-Min Drill →
              </Link>
            </section>
          )}

          {/* Mistake Root-Cause Breakdown Card */}
          <section
            aria-label="Mistake root-cause breakdown"
            data-progress-root-causes="true"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                  Mistake Root-Cause Breakdown
                </h2>
                <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
                  Distribution across tagged mistakes from Stage 4 Review &amp;
                  Mistake Notebook
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[var(--color-bg-muted)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--color-text-primary)]">
                  {totalTaggedMistakes} tagged
                </span>
                <Link
                  href="/practice"
                  className="text-xs font-semibold text-[var(--color-accent)] no-underline hover:underline"
                >
                  Open Mistake Notebook →
                </Link>
              </div>
            </div>

            {totalTaggedMistakes === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                No mistakes tagged yet. After submitting a test, tag missed
                questions as Concept Gap, Formula Forgot, Silly Mistake, or
                Time Pressure.
              </div>
            ) : (
              <div>
                <div
                  role="img"
                  aria-label="Proportional bar of mistake root causes"
                  className="flex h-3.5 w-full overflow-hidden rounded-full bg-[var(--color-bg-muted)]"
                >
                  {rootCauseBreakdown.map((item) =>
                    item.count > 0 ? (
                      <div
                        key={item.id}
                        style={{
                          width: `${(item.count / totalTaggedMistakes) * 100}%`,
                          backgroundColor: item.barHex,
                        }}
                        title={`${item.label}: ${item.count} (${item.pct}%)`}
                      />
                    ) : null
                  )}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {rootCauseBreakdown.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-primary)]">
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: item.barHex }}
                          />
                          {item.label}
                        </span>
                        <span className="font-mono text-xs font-bold text-[var(--color-text-primary)]">
                          {item.count}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[0.68rem] text-[var(--color-text-muted)]">
                        {item.pct}% of tagged mistakes
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Filters & Legend */}
          <section
            aria-label="Heatmap filters and color legend"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Subject Pills */}
              <LayoutGroup id="progress-subject-filters">
                <div className="flex flex-wrap items-center gap-1.5">
                  {CANONICAL_SUBJECTS.map((subj) => {
                    const active = subjectFilter === subj;
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setSubjectFilter(subj)}
                        className={`relative cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[var(--color-accent)] text-white"
                            : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="progress-subject-pill"
                            transition={
                              shouldReduce ? { duration: 0 } : EXEC_SPRING
                            }
                            aria-hidden="true"
                            className="absolute inset-0 rounded-[7px] bg-[var(--color-accent)]"
                          />
                        )}
                        <span className="relative z-10">{subj}</span>
                      </button>
                    );
                  })}
                </div>
              </LayoutGroup>

              {/* Band Filter / Legend */}
              <LayoutGroup id="progress-band-filters">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {(
                    [
                      { id: "all", label: "All Topics", dot: "bg-slate-400" },
                      { id: "strong", label: "≥ 75%", dot: "bg-emerald-500" },
                      { id: "moderate", label: "50–74%", dot: "bg-amber-500" },
                      { id: "weak", label: "< 50%", dot: "bg-rose-500" },
                      {
                        id: "unattempted",
                        label: "Unattempted",
                        dot: "bg-slate-300",
                      },
                    ] as const
                  ).map((item) => {
                    const active = bandFilter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setBandFilter(item.id)}
                        className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                          active
                            ? "border-[var(--color-accent)] text-[var(--color-accent)]"
                            : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="progress-band-pill"
                            transition={
                              shouldReduce ? { duration: 0 } : EXEC_SPRING
                            }
                            aria-hidden="true"
                            className="absolute inset-0 rounded-[7px] bg-[var(--color-accent-light)]"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className={`relative z-10 h-2 w-2 rounded-full ${item.dot}`}
                        />
                        <span className="relative z-10">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </LayoutGroup>
            </div>

            {/* Color-Coded Topic Heatmap Grid with Staggered Entrance */}
            {filteredCells.length === 0 ? (
              <div className="mt-5 rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-bg-base)] p-6 text-center text-sm text-[var(--color-text-secondary)]">
                No topics match the selected subject and accuracy band filter.
              </div>
            ) : (
              <StaggerContainer
                key={`${subjectFilter}::${bandFilter}`}
                immediate
                staggerDelay={0.03}
                className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                {filteredCells.map((cell) => (
                  <StaggerItem
                    key={`${cell.subject}::${cell.topic}`}
                    className="h-full"
                  >
                    <TactileCard className="h-full">
                      <Link
                        href={buildDrillHref(cell)}
                        className={`group flex h-full flex-col justify-between rounded-xl border p-4 no-underline transition-colors ${getBandTileClasses(
                          cell.band
                        )}`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[0.68rem] font-semibold tracking-wide uppercase opacity-75">
                              {cell.subject}
                            </span>
                            <span
                              className={`shrink-0 rounded px-2 py-0.5 text-[0.66rem] font-bold ${getBandBadgeClasses(
                                cell.band
                              )}`}
                            >
                              {cell.accuracyPct !== null
                                ? `${cell.accuracyPct}%`
                                : "Unattempted"}
                            </span>
                          </div>

                          <h3 className="mt-1.5 mb-1 text-sm font-bold leading-snug text-inherit">
                            {cell.topic}
                          </h3>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-current/10 pt-2.5 text-xs opacity-85">
                          <span>
                            {cell.attemptedCount > 0
                              ? `${cell.correctCount}/${cell.attemptedCount} correct`
                              : `${cell.questionCountInBank} ${
                                  cell.questionCountInBank === 1
                                    ? "question"
                                    : "questions"
                                } in bank`}
                          </span>
                          <span className="font-semibold group-hover:underline">
                            {cell.band === "weak" || cell.band === "moderate"
                              ? "10-Min Drill →"
                              : cell.band === "unattempted"
                              ? "Practice →"
                              : "Review →"}
                          </span>
                        </div>
                      </Link>
                    </TactileCard>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
