import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockQuestions } from "@/data/mockQuestions";
import {
  readMistakeIds,
  reconcileMistakesFromAttempt,
} from "@/lib/practiceStorage";
import {
  computeQuizAnalytics,
  isDetailUngraded,
  scoreQuestionAttempt,
  submitQuizAttempt,
} from "@/services/quizService";
import type { QuizQuestion, QuizSessionConfig } from "@/types/quiz";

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

describe("quizService MCQ scoring and missing answer key regression", () => {
  beforeEach(() => {
    const storage = createMemoryStorage();
    const events = new EventTarget();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubGlobal("window", {
      localStorage: storage,
      dispatchEvent: (event: Event) => events.dispatchEvent(event),
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const knownMcq: QuizQuestion = {
    id: "test-known-mcq-001",
    subject: "Basic Circuits",
    topic: "Series and parallel resistors",
    level: "Foundation",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt: "What is the equivalent resistance of two 6 ohm resistors in parallel?",
    options: ["12 ohm", "6 ohm", "3 ohm", "1.5 ohm"],
    correctAnswer: "C",
    explanation: "Parallel combination of two equal 6 ohm resistors is 3 ohm.",
    marks: 1,
    negativeMarks: 0.25,
  };

  const sessionConfig: QuizSessionConfig = {
    level: "Foundation",
    examType: "Engineering Mock",
    subjects: ["Basic Circuits"],
    mode: "exam",
    durationSec: 600,
    questionIds: [knownMcq.id],
  };

  it("awards positive marks for a correct MCQ answer", () => {
    const detail = scoreQuestionAttempt(knownMcq, "C", 18, "answered");

    expect(detail.isAttempted).toBe(true);
    expect(detail.selectedAnswer).toBe("C");
    expect(detail.isCorrect).toBe(true);
    expect(detail.marksAwarded).toBe(1);
    expect(detail.negativeMarksDeducted).toBe(0);
  });

  it("deducts negative marks for an incorrect MCQ answer", () => {
    const detail = scoreQuestionAttempt(knownMcq, "A", 22, "answered");

    expect(detail.isAttempted).toBe(true);
    expect(detail.selectedAnswer).toBe("A");
    expect(detail.isCorrect).toBe(false);
    expect(detail.marksAwarded).toBe(-0.25);
    expect(detail.negativeMarksDeducted).toBe(0.25);
  });

  it("hydrates a stripped local-bank question via hydrateQuestionsWithLocalFallback during submitQuizAttempt", async () => {
    const seedMcq = mockQuestions.find((q) => q.type === "MCQ");
    expect(seedMcq).toBeDefined();
    if (!seedMcq || seedMcq.type !== "MCQ") return;

    const catalogStyleQuestion: QuizQuestion = {
      id: seedMcq.id,
      subject: seedMcq.subject,
      topic: seedMcq.topic,
      level: seedMcq.level,
      examType: seedMcq.examType,
      type: "MCQ",
      prompt: seedMcq.prompt,
      options: seedMcq.options,
      marks: seedMcq.marks,
      negativeMarks: seedMcq.negativeMarks,
    };

    const result = await submitQuizAttempt({
      config: { ...sessionConfig, questionIds: [catalogStyleQuestion.id] },
      questions: [catalogStyleQuestion],
      answers: { [catalogStyleQuestion.id]: seedMcq.correctAnswer },
      timeSpentMap: { [catalogStyleQuestion.id]: 20 },
      statusMap: { [catalogStyleQuestion.id]: "answered" },
      totalTimeSec: 20,
    });

    expect(result.mode).toBe("local");
    expect(result.record.score).toBe(seedMcq.marks);
    expect(result.record.details[0]?.isCorrect).toBe(true);
    expect(result.reviewQuestions[0]?.correctAnswer).toBe(seedMcq.correctAnswer);
  });

  it("regression: does not score an answered MCQ with a missing answer key as incorrect or apply negative marks", async () => {
    const missingKeyMcq: QuizQuestion = {
      id: "catalog-only-missing-key-mcq-999",
      subject: "Basic Circuits",
      topic: "Nodal analysis",
      level: "Intermediate",
      examType: "Engineering Mock",
      type: "MCQ",
      prompt: "Find the steady-state node voltage V1.",
      options: ["2 V", "4 V", "6 V", "8 V"],
      marks: 1,
      negativeMarks: 0.25,
    };

    const directDetail = scoreQuestionAttempt(missingKeyMcq, "B", 30, "answered");
    expect(directDetail.isAttempted).toBe(true);
    expect(directDetail.selectedAnswer).toBe("B");
    expect(directDetail.isUngraded).toBe(true);
    expect(isDetailUngraded(directDetail)).toBe(true);
    expect(directDetail.correctAnswer).toBeUndefined();
    expect(directDetail.marksAwarded).toBe(0);
    expect(directDetail.negativeMarksDeducted).toBe(0);

    const submitted = await submitQuizAttempt({
      config: { ...sessionConfig, questionIds: [missingKeyMcq.id] },
      questions: [missingKeyMcq],
      answers: { [missingKeyMcq.id]: "B" },
      timeSpentMap: { [missingKeyMcq.id]: 30 },
      statusMap: { [missingKeyMcq.id]: "answered" },
      totalTimeSec: 30,
    });

    const submittedDetail = submitted.record.details[0];
    const analytics = computeQuizAnalytics(
      submitted.record,
      submitted.reviewQuestions
    );
    const updatedMistakes = reconcileMistakesFromAttempt(
      submitted.record.details
    );

    expect(submitted.mode).toBe("local");
    expect(submittedDetail).toBeDefined();
    expect(submittedDetail?.isAttempted).toBe(true);
    expect(submittedDetail?.selectedAnswer).toBe("B");
    expect(submittedDetail?.isUngraded).toBe(true);
    expect(submittedDetail?.correctAnswer).toBeUndefined();
    expect(submittedDetail?.marksAwarded).toBe(0);
    expect(submittedDetail?.negativeMarksDeducted).toBe(0);
    expect(submitted.record.score).toBe(0);
    expect(submitted.record.accuracy).toBe(0);
    expect(analytics.incorrectCount).toBe(0);
    expect(analytics.ungradedCount).toBe(1);
    expect(analytics.negativeMarksLost).toBe(0);
    expect(updatedMistakes).toEqual([]);
    expect(readMistakeIds()).toEqual([]);
  });

  it("keeps graded accuracy and score intact when an attempt mixes graded and missing-key questions", async () => {
    const missingKeyMcq: QuizQuestion = {
      id: "catalog-only-missing-key-mcq-mixed",
      subject: "Basic Circuits",
      topic: "Nodal analysis",
      level: "Intermediate",
      examType: "Engineering Mock",
      type: "MCQ",
      prompt: "Find node voltage V2.",
      options: ["1 V", "2 V", "3 V", "4 V"],
      marks: 1,
      negativeMarks: 0.25,
    };

    const submitted = await submitQuizAttempt({
      config: {
        ...sessionConfig,
        questionIds: [knownMcq.id, missingKeyMcq.id],
      },
      questions: [knownMcq, missingKeyMcq],
      answers: {
        [knownMcq.id]: "C",
        [missingKeyMcq.id]: "A",
      },
      timeSpentMap: { [knownMcq.id]: 15, [missingKeyMcq.id]: 20 },
      statusMap: { [knownMcq.id]: "answered", [missingKeyMcq.id]: "answered" },
      totalTimeSec: 35,
    });

    const analytics = computeQuizAnalytics(
      submitted.record,
      submitted.reviewQuestions
    );

    expect(submitted.record.score).toBe(1);
    expect(submitted.record.accuracy).toBe(100);
    expect(analytics.correctCount).toBe(1);
    expect(analytics.incorrectCount).toBe(0);
    expect(analytics.ungradedCount).toBe(1);
    expect(analytics.negativeMarksLost).toBe(0);
  });
});
