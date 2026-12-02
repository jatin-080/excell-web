"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import PracticeAnalyticsView from "@/components/practice/PracticeAnalyticsView";
import PracticeExamView from "@/components/practice/PracticeExamView";
import PracticeInstructionsView from "@/components/practice/PracticeInstructionsView";
import PracticeSetupView from "@/components/practice/PracticeSetupView";
import {
  reconcileMistakesFromAttempt,
  toggleBookmarkedId,
} from "@/lib/practiceStorage";
import { getSupabaseClient } from "@/lib/supabase";
import {
  clearAttemptHistory,
  fetchQuestionsByIds,
  fetchQuizQuestions,
  getAttemptHistory,
  getAvailableFilters,
  getQuizServiceMode,
  readSavedUiTheme,
  saveUiTheme,
  startQuizAttempt,
  submitQuizAttempt,
  syncBookmarkedIdsToCloud,
  syncMistakeIdsToCloud,
  syncStudyState,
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
  levels: ["All Levels", "Foundation", "Intermediate", "Advanced"],
  examTypes: ["Engineering Mock", "Custom Practice"],
  subjects: [
    "Basic Circuits",
    "Digital Logic & Systems",
    "Engineering Math",
    "C Programming",
  ],
  totalQuestions: 30,
  questionCountBySubject: {
    "Basic Circuits": 10,
    "Digital Logic & Systems": 10,
    "Engineering Math": 5,
    "C Programming": 5,
  },
};

const DEFAULT_CONFIG: QuizSessionConfig = {
  level: "All Levels",
  examType: "Engineering Mock",
  subjects: DEFAULT_FILTERS.subjects,
  mode: "practice",
  durationSec: 45 * 60,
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
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<QuizAttemptRecord | null>(
    null
  );
  const [activeReviewQuestions, setActiveReviewQuestions] = useState<
    QuizQuestion[]
  >([]);
  const [isPastAttemptReview, setIsPastAttemptReview] =
    useState<boolean>(false);
  const [attemptHistory, setAttemptHistory] = useState<QuizAttemptRecord[]>([]);
  const [dataMode, setDataMode] = useState<"supabase" | "local">("local");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isStartingExam, setIsStartingExam] = useState<boolean>(false);
  const [isSubmittingExam, setIsSubmittingExam] = useState<boolean>(false);
  const [examSessionKey, setExamSessionKey] = useState<number>(1);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [mistakeIds, setMistakeIds] = useState<string[]>([]);
  const configRef = useRef<QuizSessionConfig>(DEFAULT_CONFIG);
  const lastAuthUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const hydrateSimulatorState = useCallback(
    async (overrideConfig?: QuizSessionConfig, isCancelled?: () => boolean) => {
      const targetConfig = overrideConfig ?? configRef.current;
      const [mode, loadedFilters, initialQuestions, history, studyState] =
        await Promise.all([
          getQuizServiceMode(),
          getAvailableFilters(),
          fetchQuizQuestions(targetConfig),
          getAttemptHistory(),
          syncStudyState(),
        ]);

      if (isCancelled?.()) return;

      setDataMode(mode);
      setFilters(loadedFilters);
      if (!overrideConfig) {
        setConfig((prev) => ({
          ...prev,
          subjects:
            prev.subjects.length > 0 ? prev.subjects : loadedFilters.subjects,
        }));
      }
      setMatchedQuestions(initialQuestions);
      setAttemptHistory(history);
      setBookmarkedIds(studyState.bookmarkedIds);
      setMistakeIds(studyState.mistakeIds);
      setIsLoading(false);
    },
    []
  );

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

  // Initial load of mode, filters, matching questions, attempt history, and synced study state
  useEffect(() => {
    let active = true;
    const supabase = getSupabaseClient();

    void (async () => {
      if (supabase) {
        try {
          const { data } = await supabase.auth.getSession();
          if (active) {
            lastAuthUserIdRef.current = data.session?.user?.id ?? null;
          }
        } catch {
          if (active) {
            lastAuthUserIdRef.current = null;
          }
        }
      } else {
        lastAuthUserIdRef.current = null;
      }

      await hydrateSimulatorState(DEFAULT_CONFIG, () => !active);
    })();

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active || event === "INITIAL_SESSION") return;
      const nextUserId = session?.user?.id ?? null;
      if (lastAuthUserIdRef.current === nextUserId) return;
      lastAuthUserIdRef.current = nextUserId;
      void hydrateSimulatorState(undefined, () => !active);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [hydrateSimulatorState]);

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

  async function handleStartExam() {
    if (activeExamQuestions.length === 0 || isStartingExam) return;
    setIsStartingExam(true);
    try {
      const { attemptId, mode } = await startQuizAttempt(
        activeExamQuestions.map((q) => q.id)
      );
      setActiveAttemptId(attemptId);
      setDataMode(mode);
      setExamSessionKey((k) => k + 1);
      setStage("exam");
      scrollPageTop();
    } finally {
      setIsStartingExam(false);
    }
  }

  async function handleSubmitExam(payload: {
    answers: Record<string, UserAnswer>;
    timeSpentMap: Record<string, number>;
    statusMap: Record<string, QuestionStatus>;
    totalTimeSec: number;
  }) {
    if (isSubmittingExam) return;
    setIsSubmittingExam(true);
    try {
      const { record, reviewQuestions, history, mode } =
        await submitQuizAttempt({
          attemptId: activeAttemptId ?? undefined,
          config,
          questions: activeExamQuestions,
          answers: payload.answers,
          timeSpentMap: payload.timeSpentMap,
          statusMap: payload.statusMap,
          totalTimeSec: payload.totalTimeSec,
        });

      const updatedMistakes = reconcileMistakesFromAttempt(record.details);
      setDataMode(mode);
      setAttemptHistory(history);
      setMistakeIds(updatedMistakes);
      void syncMistakeIdsToCloud(updatedMistakes);
      setActiveAttempt(record);
      setActiveReviewQuestions(reviewQuestions);
      setActiveAttemptId(null);
      setIsPastAttemptReview(false);
      setStage("analytics");
      scrollPageTop();
    } finally {
      setIsSubmittingExam(false);
    }
  }

  async function handleInspectAttempt(attempt: QuizAttemptRecord) {
    const ids = attempt.details.map((d) => d.questionId);
    const loadedQuestions = await fetchQuestionsByIds(ids, attempt.id);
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
      level: "All Levels",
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
    setActiveAttemptId(null);
    setStage("instructions");
    scrollPageTop();
  }

  function handleToggleBookmark(questionId: string) {
    const next = toggleBookmarkedId(questionId);
    setBookmarkedIds(next);
    void syncBookmarkedIdsToCloud(next);
  }

  async function handleStartFocusedIds(ids: string[], title: string) {
    if (ids.length === 0 || isLoading) return;
    setIsLoading(true);
    try {
      const focusedConfig: QuizSessionConfig = {
        ...config,
        level: "All Levels",
        examType: "Custom Practice",
        mode: "practice",
        questionIds: ids,
        durationSec: Math.max(5, ids.length * 2) * 60,
        title,
      };
      const focusedQuestions = await fetchQuizQuestions(focusedConfig);
      if (focusedQuestions.length === 0) return;

      setConfig(focusedConfig);
      setMatchedQuestions(focusedQuestions);
      setActiveExamQuestions(focusedQuestions);
      setActiveAttemptId(null);
      setStage("instructions");
      scrollPageTop();
    } finally {
      setIsLoading(false);
    }
  }

  async function handleStartBookmarkedPractice() {
    await handleStartFocusedIds(
      bookmarkedIds,
      `Bookmarked Questions (${bookmarkedIds.length})`
    );
  }

  async function handleStartMistakeNotebook() {
    await handleStartFocusedIds(
      mistakeIds,
      `Mistake Notebook (${mistakeIds.length})`
    );
  }

  async function handleReturnToSetup() {
    const resetConfig: QuizSessionConfig = {
      ...config,
      questionIds: undefined,
      title: undefined,
    };
    setConfig(resetConfig);
    setActiveAttemptId(null);
    const [mode, freshMatched, freshHistory, studyState] = await Promise.all([
      getQuizServiceMode(),
      fetchQuizQuestions(resetConfig),
      getAttemptHistory(),
      syncStudyState(),
    ]);
    setDataMode(mode);
    setMatchedQuestions(freshMatched);
    setAttemptHistory(freshHistory);
    setBookmarkedIds(studyState.bookmarkedIds);
    setMistakeIds(studyState.mistakeIds);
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
        bookmarkedIds={bookmarkedIds}
        isSubmitting={isSubmittingExam}
        onChangeUiTheme={handleChangeUiTheme}
        onToggleBookmark={handleToggleBookmark}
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
            bookmarkedCount={bookmarkedIds.length}
            mistakeCount={mistakeIds.length}
            dataMode={dataMode}
            isLoading={isLoading}
            onChangeConfig={handleConfigChange}
            onChangeUiTheme={handleChangeUiTheme}
            onContinueToInstructions={handleContinueToInstructions}
            onStartBookmarkedPractice={handleStartBookmarkedPractice}
            onStartMistakeNotebook={handleStartMistakeNotebook}
            onInspectAttempt={handleInspectAttempt}
            onClearHistory={handleClearHistory}
          />
        )}

        {stage === "instructions" && (
          <PracticeInstructionsView
            config={config}
            questions={activeExamQuestions}
            uiTheme={uiTheme}
            isStarting={isStartingExam}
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
            bookmarkedIds={bookmarkedIds}
            isPastAttemptReview={isPastAttemptReview}
            onToggleBookmark={handleToggleBookmark}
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
