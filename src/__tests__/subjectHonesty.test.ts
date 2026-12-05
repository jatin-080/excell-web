import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SUBJECTS,
  buildSubjectPracticeHref,
  hasDedicatedPracticeBank,
  type SubjectRecord,
} from "@/data/subjects";
import type { AttemptTopicSummary } from "@/lib/practiceStorage";
import {
  SUBJECT_MASTERY_STORAGE_KEY,
  computeSubjectReadiness,
  readSubjectMasteryState,
  type SubjectMasteryState,
} from "@/lib/subjectMasteryStorage";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

function getSubjectOrThrow(slug: string): SubjectRecord {
  const found = SUBJECTS.find((s) => s.slug === slug);
  if (!found) {
    throw new Error(`Expected subject ${slug} to exist in SUBJECTS`);
  }
  return found;
}

describe("subject question bank honesty and direct counts", () => {
  let memoryStorage: Storage;

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    const events = new EventTarget();
    vi.stubGlobal("localStorage", memoryStorage);
    vi.stubGlobal("window", {
      localStorage: memoryStorage,
      dispatchEvent: (event: Event) => events.dispatchEvent(event),
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("distinguishes subjects with dedicated banks from related-fundamentals fallback subjects", () => {
    const dedicatedSlugs = [
      "electronic-systems-circuits",
      "digital-systems",
      "c-programming",
    ];
    const relatedSlugs = [
      "signals-and-systems",
      "analog-electronic-systems",
      "digital-signal-processing",
      "vlsi-and-cmos-design",
      "electrical-and-electronic-circuits",
      "network-theory",
      "electric-machines",
      "control-engineering",
      "power-systems-analysis",
      "electromagnetic-fields",
    ];

    for (const slug of dedicatedSlugs) {
      const subject = getSubjectOrThrow(slug);
      expect(subject.practiceBankCoverage).toBe("dedicated");
      expect(hasDedicatedPracticeBank(subject)).toBe(true);
    }

    for (const slug of relatedSlugs) {
      const subject = getSubjectOrThrow(slug);
      expect(subject.practiceBankCoverage).toBe("related-fundamentals");
      expect(hasDedicatedPracticeBank(subject)).toBe(false);
    }

    const dedicatedBuckets = SUBJECTS.filter(hasDedicatedPracticeBank).map(
      (s) => s.practiceSubject
    );
    expect(new Set(dedicatedBuckets).size).toBe(dedicatedBuckets.length);
  });

  it("builds honest drill links without attaching subjectSlug to related-fundamentals subjects", () => {
    const dedicated = getSubjectOrThrow("electronic-systems-circuits");
    const dedicatedUrl = new URL(
      buildSubjectPracticeHref(dedicated, { isQuickDrill: true }),
      "https://example.test"
    );
    expect(dedicatedUrl.searchParams.get("subject")).toBe("Basic Circuits");
    expect(dedicatedUrl.searchParams.get("subjectSlug")).toBe(dedicated.slug);
    expect(dedicatedUrl.searchParams.get("title")).toContain("10-Min Drill");

    const dsp = getSubjectOrThrow("digital-signal-processing");
    const dspUrl = new URL(
      buildSubjectPracticeHref(dsp, { isQuickDrill: true }),
      "https://example.test"
    );
    expect(dspUrl.searchParams.get("subject")).toBe("Engineering Math");
    expect(dspUrl.searchParams.get("subjectSlug")).toBeNull();
    expect(dspUrl.searchParams.get("title")).toBe(
      "Related Fundamentals: Engineering Math"
    );
  });

  it("does not count broad fallback bucket attempts as dedicated progress for related-fundamentals subjects", () => {
    const attemptSummaries: AttemptTopicSummary[] = [
      {
        attemptId: "att-math-1",
        timestamp: "2026-12-05T10:00:00.000Z",
        score: 12,
        maxScore: 15,
        accuracy: 80,
        totalTimeSec: 600,
        source: "local",
        topics: [
          {
            subject: "Engineering Math",
            topic: "Eigenvalues and matrix properties",
            totalQuestions: 15,
            attemptedCount: 15,
            correctCount: 12,
            incorrectCount: 3,
          },
        ],
      },
      {
        attemptId: "att-circuits-1",
        timestamp: "2026-12-05T11:00:00.000Z",
        score: 8,
        maxScore: 10,
        accuracy: 80,
        totalTimeSec: 400,
        source: "local",
        topics: [
          {
            subject: "Basic Circuits",
            topic: "Nodal analysis",
            totalQuestions: 10,
            attemptedCount: 10,
            correctCount: 8,
            incorrectCount: 2,
          },
        ],
      },
    ];

    const circuits = getSubjectOrThrow("electronic-systems-circuits");
    const circuitsProgress = computeSubjectReadiness(circuits, {
      masteryState: {},
      attemptSummaries,
    });
    expect(circuitsProgress.hasDedicatedPracticeBank).toBe(true);
    expect(circuitsProgress.mockAttemptedCount).toBe(10);
    expect(circuitsProgress.mockCorrectCount).toBe(8);
    expect(circuitsProgress.hasAnyActivity).toBe(true);

    for (const slug of [
      "signals-and-systems",
      "digital-signal-processing",
      "control-engineering",
      "electromagnetic-fields",
      "electric-machines",
      "power-systems-analysis",
    ]) {
      const subj = getSubjectOrThrow(slug);
      const progress = computeSubjectReadiness(subj, {
        masteryState: {},
        attemptSummaries,
      });
      expect(progress.hasDedicatedPracticeBank).toBe(false);
      expect(progress.mockAttemptedCount).toBe(0);
      expect(progress.mockCorrectCount).toBe(0);
      expect(progress.hasAnyActivity).toBe(false);
      expect("score" in progress).toBe(false);
    }
  });

  it("preserves legacy localStorage unit progress and returns direct unit and question counts", () => {
    const dsp = getSubjectOrThrow("digital-signal-processing");
    const persisted: SubjectMasteryState = {
      [dsp.slug]: {
        unitStatuses: {
          [dsp.topics[0]]: "mastered",
          [dsp.topics[1]]: "mastered",
          [dsp.topics[2]]: "revising",
        },
      },
    };
    memoryStorage.setItem(
      SUBJECT_MASTERY_STORAGE_KEY,
      JSON.stringify(persisted)
    );

    const hydratedState = readSubjectMasteryState();
    const progress = computeSubjectReadiness(dsp, {
      masteryState: hydratedState,
      attemptSummaries: [],
    });

    expect(progress.masteredUnits).toBe(2);
    expect(progress.revisingUnits).toBe(1);
    expect(progress.totalUnits).toBe(dsp.topics.length);
    expect(progress.notesCount).toBe(dsp.notes.length);
    expect(progress.pyqsCount).toBe(dsp.pyqs.length);
    expect(progress.mockAttemptedCount).toBe(0);
    expect(progress.hasAnyActivity).toBe(true);
  });
});
