"use client";

import type { ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import PracticeAnalyticsView from "@/components/practice/PracticeAnalyticsView";
import PracticeExamView from "@/components/practice/PracticeExamView";
import PracticeInstructionsView from "@/components/practice/PracticeInstructionsView";
import PracticeSetupView from "@/components/practice/PracticeSetupView";
import {
  buildQuizAttemptRecord,
  clearAttemptHistory,
  fetchQuestionsByIds,
  fetchQuizQuestions,
  getAttemptHistory,
  getAvailableFilters,
  readSavedUiTheme,
  saveQuizAttempt,
  saveUiTheme,
} from "@/services/quizService";
import type {
  QuestionStatus,
  QuizAttemptRecord,
  QuizFilterOptions,
  QuizQuestion,
  QuizSessionConfig,
  QuizUiTheme,
  UserAnswer,
} from "@/types/quiz";

type SimulatorStage = "setup" | "instructions" | "exam" | "analytics";

export interface PracticeSimulatorClientProps {
  navbar: ReactNode;
  footer: ReactNode;
}

const DEFAULT_FILTERS: QuizFilterOptions = {
  levels: ["Foundation", "Intermediate", "Advanced"],
  examTypes: ["Quiz 1", "Quiz 2", "End Term", "Custom Practice"],
  subjects: [
    "Basic Circuits",
    "Digital Logic",
    "Engineering Math",
    "C Programming",
  ],
  totalQuestions: 10,
  questionCountBySubject: {
    "Basic Circuits": 3,
    "Digital Logic": 3,
    "Engineering Math": 2,
    "C Programming": 2,
  },
};

const DEFAULT_CONFIG: QuizSessionConfig = {
  level: "Foundation",
  examType: "Custom Practice",
  subjects: DEFAULT_FILTERS.subjects,
  mode: "practice",
  durationSec: 20 * 60,
};

const UI_THEME_EVENT = "excell-practice-ui-theme-change";

function subscribeUiTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(UI_THEME_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(UI_THEME_EVENT, handler);
  };
}

export default function PracticeSimulatorClient({
  navbar,
  footer,
}: PracticeSimulatorClientProps) {
  const [stage, setStage] = useState<SimulatorStage>("setup");
  const [filters, setFilters] = useState<QuizFilterOptions>(DEFAULT_FILTERS);
  const [config, setConfig] = useState<QuizSessionConfig>(DEFAULT_CONFIG);
  const [matchedQuestions, setMatchedQuestions] = useState<QuizQuestion[]>([]);
  const [activeExamQuestions, setActiveExamQuestions] = useState<
    QuizQuestion[]
  >([]);
  const [activeAttempt, setActiveAttempt] = useState<QuizAttemptRecord | null>(
    null
  );
  const [activeReviewQuestions, setActiveReviewQuestions] = useState<
    QuizQuestion[]
  >([]);
  const [isPastAttemptReview, setIsPastAttemptReview] =
    useState<boolean>(false);
  const [attemptHistory, setAttemptHistory] = useState<QuizAttemptRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [examSessionKey, setExamSessionKey] = useState<number>(1);

  const uiTheme = useSyncExternalStore<QuizUiTheme>(
    subscribeUiTheme,
    readSavedUiTheme,
    () => "excell"
  );

  function handleChangeUiTheme(nextTheme: QuizUiTheme) {
    saveUiTheme(nextTheme);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(UI_THEME_EVENT));
    }
  }

  // Initial load of filters, matching questions, and localStorage attempt history
  useEffect(() => {
    let active = true;
    void (async () => {
      const [loadedFilters, initialQuestions, history] = await Promise.all([
        getAvailableFilters(),
        fetchQuizQuestions(DEFAULT_CONFIG),
        getAttemptHistory(),
      ]);
      if (!active) return;
      setFilters(loadedFilters);
      setConfig((prev) => ({
        ...prev,
        subjects: loadedFilters.subjects,
      }));
      setMatchedQuestions(initialQuestions);
      setAttemptHistory(history);
      setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Re-fetch matching questions whenever Stage 1 setup filters change
  async function handleConfigChange(nextConfig: QuizSessionConfig) {
    setConfig(nextConfig);
    setIsLoading(true);
    try {
      const nextQuestions = await fetchQuizQuestions(nextConfig);
      setMatchedQuestions(nextQuestions);
    } finally {
      setIsLoading(false);
    }
  }

  function scrollPageTop() {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function handleContinueToInstructions() {
    const questionsToUse =
      matchedQuestions.length > 0
        ? matchedQuestions
        : await fetchQuizQuestions(config);
    if (questionsToUse.length === 0) return;

    setActiveExamQuestions(questionsToUse);
    setStage("instructions");
    scrollPageTop();
  }

  function handleStartExam() {
    if (activeExamQuestions.length === 0) return;
    setExamSessionKey((k) => k + 1);
    setStage("exam");
    scrollPageTop();
  }

  async function handleSubmitExam(payload: {
    answers: Record<string, UserAnswer>;
    timeSpentMap: Record<string, number>;
    statusMap: Record<string, QuestionStatus>;
    totalTimeSec: number;
  }) {
    const attemptId = `attempt-${Date.now()}`;
    const timestamp = new Date().toISOString();

    const record = buildQuizAttemptRecord({
      id: attemptId,
      timestamp,
      config,
      questions: activeExamQuestions,
      answers: payload.answers,
      timeSpentMap: payload.timeSpentMap,
      statusMap: payload.statusMap,
      totalTimeSec: payload.totalTimeSec,
    });

    const updatedHistory = await saveQuizAttempt(record);
    setAttemptHistory(updatedHistory);
    setActiveAttempt(record);
    setActiveReviewQuestions(activeExamQuestions);
    setIsPastAttemptReview(false);
    setStage("analytics");
    scrollPageTop();
  }

  async function handleInspectAttempt(attempt: QuizAttemptRecord) {
    const ids = attempt.details.map((d) => d.questionId);
    const loadedQuestions = await fetchQuestionsByIds(ids);
    setActiveAttempt(attempt);
    setActiveReviewQuestions(loadedQuestions);
    setIsPastAttemptReview(true);
    setStage("analytics");
    scrollPageTop();
  }

  async function handleRetakeIncorrectOnly(incorrectIds: string[]) {
    if (incorrectIds.length === 0) return;
    const retakeConfig: QuizSessionConfig = {
      ...config,
      examType: "Custom Practice",
      questionIds: incorrectIds,
      durationSec: Math.max(5, incorrectIds.length * 2) * 60,
      title: `Retake Incorrect (${incorrectIds.length} ${
        incorrectIds.length === 1 ? "Question" : "Questions"
      })`,
    };
    const retakeQuestions = await fetchQuizQuestions(retakeConfig);
    if (retakeQuestions.length === 0) return;

    setConfig(retakeConfig);
    setMatchedQuestions(retakeQuestions);
    setActiveExamQuestions(retakeQuestions);
    setStage("instructions");
    scrollPageTop();
  }

  async function handleReturnToSetup() {
    const resetConfig: QuizSessionConfig = {
      ...config,
      questionIds: undefined,
      title: undefined,
    };
    setConfig(resetConfig);
    const [freshMatched, freshHistory] = await Promise.all([
      fetchQuizQuestions(resetConfig),
      getAttemptHistory(),
    ]);
    setMatchedQuestions(freshMatched);
    setAttemptHistory(freshHistory);
    setStage("setup");
    scrollPageTop();
  }

  async function handleClearHistory() {
    await clearAttemptHistory();
    setAttemptHistory([]);
  }

  if (stage === "exam") {
    return (
      <PracticeExamView
        key={examSessionKey}
        config={config}
        questions={activeExamQuestions}
        uiTheme={uiTheme}
        onChangeUiTheme={handleChangeUiTheme}
        onExit={handleReturnToSetup}
        onSubmit={handleSubmitExam}
      />
    );
  }

  const matchedMarks = matchedQuestions.reduce((sum, q) => sum + q.marks, 0);

  return (
    <>
      {navbar}
      <main id="main-content" className="flex-1">
        {stage === "setup" && (
          <PracticeSetupView
            filters={filters}
            config={config}
            matchedCount={matchedQuestions.length}
            matchedMarks={matchedMarks}
            uiTheme={uiTheme}
            attemptHistory={attemptHistory}
            isLoading={isLoading}
            onChangeConfig={handleConfigChange}
            onChangeUiTheme={handleChangeUiTheme}
            onContinueToInstructions={handleContinueToInstructions}
            onInspectAttempt={handleInspectAttempt}
            onClearHistory={handleClearHistory}
          />
        )}

        {stage === "instructions" && (
          <PracticeInstructionsView
            config={config}
            questions={activeExamQuestions}
            uiTheme={uiTheme}
            onChangeUiTheme={handleChangeUiTheme}
            onBack={() => {
              setStage("setup");
              scrollPageTop();
            }}
            onStartExam={handleStartExam}
          />
        )}

        {stage === "analytics" && activeAttempt && (
          <PracticeAnalyticsView
            key={activeAttempt.id}
            record={activeAttempt}
            questions={activeReviewQuestions}
            attemptHistory={attemptHistory}
            isPastAttemptReview={isPastAttemptReview}
            onStartNewTest={handleReturnToSetup}
            onRetakeIncorrectOnly={handleRetakeIncorrectOnly}
            onSelectPastAttempt={handleInspectAttempt}
          />
        )}
      </main>
      {footer}
    </>
  );
}
