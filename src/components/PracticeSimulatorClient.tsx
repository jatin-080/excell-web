"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import PracticeAnalyticsView from "@/components/practice/PracticeAnalyticsView";
import PracticeExamView from "@/components/practice/PracticeExamView";
import PracticeInstructionsView from "@/components/practice/PracticeInstructionsView";
import PracticeSetupView, {
  type PracticeSetupMode,
} from "@/components/practice/PracticeSetupView";
import { SUBJECTS } from "@/data/subjects";
import {
  clearInProgressExamDraft,
  readInProgressExamDraft,
  reconcileMistakesFromAttempt,
  subscribeInProgressExamDraft,
  toggleBookmarkedId,
  type InProgressExamDraft,
} from "@/lib/practiceStorage";
import { recordSubjectLastActivity } from "@/lib/subjectMasteryStorage";
import { getSupabaseClient } from "@/lib/supabase";
import {
  clearAttemptHistory,
  fetchQuestionsByIds,
  fetchQuizQuestions,
  getAttemptHistory,
  getAvailableFilters,
  getCanonicalTopicsBySubject,
  getQuizServiceMode,
  readSavedUiTheme,
  saveUiTheme,
  shuffleQuestions,
  startQuizAttempt,
  submitQuizAttempt,
  syncBookmarkedIdsToCloud,
  syncMistakeIdsToCloud,
  syncStudyState,
} from "@/services/quizService";
import type {
  QuestionStatus,
  QuestionType,
  QuizAttemptRecord,
  QuizFilterOptions,
  QuizLevel,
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

interface PracticeSimulatorInnerProps extends PracticeSimulatorClientProps {
  initialSubjectParam: string | null;
  initialSubjectSlugParam: string | null;
  initialTopicParam: string | null;
  initialModeParam: string | null;
  initialTitleParam: string | null;
  initialTypesParam: string | null;
  initialLevelsParam: string | null;
  initialCountParam: string | null;
  initialTimerParam: string | null;
  initialDrillParam: string | null;
  initialResumeParam: string | null;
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

const VALID_TYPES: ReadonlyArray<QuestionType> = ["MCQ", "MSQ", "NAT"];
const VALID_LEVELS: ReadonlyArray<QuizLevel> = [
  "Foundation",
  "Intermediate",
  "Advanced",
];

const DEFAULT_CONFIG: QuizSessionConfig = {
  level: "All Levels",
  examType: "Engineering Mock",
  subjects: DEFAULT_FILTERS.subjects,
  mode: "practice",
  durationSec: 45 * 60,
};

function parseCsvList(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function parsePositiveInt(raw: string | null): number | null {
  if (!raw) return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed);
}

interface InitialSetupState {
  config: QuizSessionConfig;
  setupMode: PracticeSetupMode;
  isSharedPreset: boolean;
  autoDrillCount: number | null;
}

function buildInitialSetupState(props: {
  subjectParam: string | null;
  topicParam: string | null;
  modeParam: string | null;
  titleParam: string | null;
  typesParam: string | null;
  levelsParam: string | null;
  countParam: string | null;
  timerParam: string | null;
  drillParam: string | null;
}): InitialSetupState {
  const subjectTokens = parseCsvList(props.subjectParam);
  const matchedSubjects = subjectTokens
    .map((token) =>
      DEFAULT_FILTERS.subjects.find(
        (s) => s.toLowerCase() === token.toLowerCase(),
      ),
    )
    .filter((s): s is (typeof DEFAULT_FILTERS.subjects)[number] => Boolean(s));

  const topicTokens = parseCsvList(props.topicParam);
  const parsedTypes = parseCsvList(props.typesParam)
    .map((t) => t.toUpperCase())
    .filter((t): t is QuestionType => VALID_TYPES.includes(t as QuestionType));
  const parsedLevels = parseCsvList(props.levelsParam)
    .map(
      (l) =>
        VALID_LEVELS.find((vl) => vl.toLowerCase() === l.toLowerCase()) ?? null,
    )
    .filter((l): l is QuizLevel => Boolean(l));

  const parsedCount = parsePositiveInt(props.countParam);
  const parsedTimer = parsePositiveInt(props.timerParam);
  const isDrill =
    props.drillParam === "1" ||
    props.drillParam?.trim().toLowerCase() === "true";

  const hasCustomParams =
    parsedTypes.length > 0 ||
    parsedLevels.length > 0 ||
    parsedCount !== null ||
    parsedTimer !== null;

  const trimmedTitle = props.titleParam?.trim() ?? "";
  const normalizedModeParam = props.modeParam?.trim().toLowerCase() ?? "";
  const isCustomBuilderParam = normalizedModeParam === "custom";
  const resolvedMode =
    normalizedModeParam === "exam" ||
    (isDrill && normalizedModeParam !== "practice")
      ? "exam"
      : "practice";

  if (
    matchedSubjects.length === 0 &&
    topicTokens.length === 0 &&
    resolvedMode === "practice" &&
    !hasCustomParams &&
    !isCustomBuilderParam &&
    !isDrill
  ) {
    return {
      config: DEFAULT_CONFIG,
      setupMode: "standard",
      isSharedPreset: false,
      autoDrillCount: null,
    };
  }

  const subjects =
    matchedSubjects.length > 0
      ? Array.from(new Set(matchedSubjects))
      : DEFAULT_FILTERS.subjects;
  const durationMin = isDrill
    ? Math.max(1, Math.min(180, parsedTimer ?? 15))
    : parsedTimer !== null
      ? Math.max(1, Math.min(180, parsedTimer))
      : resolvedMode === "exam"
        ? 30
        : 25;

  const questionCount = isDrill
    ? Math.max(1, Math.min(50, parsedCount ?? 10))
    : parsedCount !== null
      ? Math.max(1, Math.min(50, parsedCount))
      : undefined;

  const useCustomBuilder = hasCustomParams || isDrill || isCustomBuilderParam;

  return {
    config: {
      level: "All Levels",
      examType:
        useCustomBuilder || topicTokens.length > 0
          ? "Custom Practice"
          : "Engineering Mock",
      subjects,
      topics: topicTokens.length > 0 ? topicTokens : undefined,
      levels: useCustomBuilder
        ? parsedLevels.length > 0
          ? parsedLevels
          : [...VALID_LEVELS]
        : undefined,
      questionTypes: useCustomBuilder
        ? parsedTypes.length > 0
          ? parsedTypes
          : [...VALID_TYPES]
        : undefined,
      shuffle: useCustomBuilder ? true : undefined,
      questionCount,
      mode: resolvedMode,
      durationSec: durationMin * 60,
      title:
        trimmedTitle ||
        (topicTokens.length > 0
          ? isDrill
            ? `10-Min Drill: ${topicTokens[0]}`
            : `Topic Drill: ${topicTokens[0]}`
          : isDrill && subjects.length === 1
            ? `10-Min Practice Drill: ${subjects[0]}`
            : subjects.length === 1 && resolvedMode === "exam"
              ? `Timed Test: ${subjects[0]}`
              : undefined),
    },
    setupMode: hasCustomParams || isCustomBuilderParam ? "custom" : "standard",
    isSharedPreset: !isDrill && hasCustomParams,
    autoDrillCount: isDrill ? (questionCount ?? 10) : null,
  };
}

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

function recordMockActivityForSession(
  sessionConfig: QuizSessionConfig,
  subjectSlugParam: string | null,
): void {
  const normalizedSlug = subjectSlugParam?.trim().toLowerCase() ?? "";
  if (normalizedSlug) {
    const exact = SUBJECTS.find((s) => s.slug.toLowerCase() === normalizedSlug);
    if (exact) {
      recordSubjectLastActivity(exact.slug, {
        title:
          sessionConfig.title ||
          `${exact.name} (${sessionConfig.mode === "exam" ? "Exam" : "Practice"})`,
        type: "mock",
        route: `/practice?subject=${encodeURIComponent(exact.practiceSubject)}&subjectSlug=${encodeURIComponent(exact.slug)}&mode=${sessionConfig.mode}`,
      });
      return;
    }
  }

  for (const s of SUBJECTS) {
    if (!sessionConfig.subjects.includes(s.practiceSubject)) continue;
    recordSubjectLastActivity(s.slug, {
      title:
        sessionConfig.title ||
        `${s.practiceSubject} (${sessionConfig.mode === "exam" ? "Exam" : "Practice"})`,
      type: "mock",
      route: `/practice?subject=${encodeURIComponent(s.practiceSubject)}&subjectSlug=${encodeURIComponent(s.slug)}&mode=${sessionConfig.mode}`,
    });
  }
}

function PracticeSimulatorInner({
  navbar,
  footer,
  initialSubjectParam,
  initialSubjectSlugParam,
  initialTopicParam,
  initialModeParam,
  initialTitleParam,
  initialTypesParam,
  initialLevelsParam,
  initialCountParam,
  initialTimerParam,
  initialDrillParam,
  initialResumeParam,
}: PracticeSimulatorInnerProps) {
  const initialSetup = useMemo(
    () =>
      buildInitialSetupState({
        subjectParam: initialSubjectParam,
        topicParam: initialTopicParam,
        modeParam: initialModeParam,
        titleParam: initialTitleParam,
        typesParam: initialTypesParam,
        levelsParam: initialLevelsParam,
        countParam: initialCountParam,
        timerParam: initialTimerParam,
        drillParam: initialDrillParam,
      }),
    [
      initialSubjectParam,
      initialTopicParam,
      initialModeParam,
      initialTitleParam,
      initialTypesParam,
      initialLevelsParam,
      initialCountParam,
      initialTimerParam,
      initialDrillParam,
    ],
  );

  const [stage, setStage] = useState<SimulatorStage>("setup");
  const [setupMode, setSetupMode] = useState<PracticeSetupMode>(
    initialSetup.setupMode,
  );
  const [filters, setFilters] = useState<QuizFilterOptions>(DEFAULT_FILTERS);
  const [config, setConfig] = useState<QuizSessionConfig>(initialSetup.config);
  const [matchedQuestions, setMatchedQuestions] = useState<QuizQuestion[]>([]);
  const [activeExamQuestions, setActiveExamQuestions] = useState<
    QuizQuestion[]
  >([]);
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null);
  const [activeExamDraft, setActiveExamDraft] =
    useState<InProgressExamDraft | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<QuizAttemptRecord | null>(
    null,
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
  const [isResumingDraft, setIsResumingDraft] = useState<boolean>(false);
  const [isSubmittingExam, setIsSubmittingExam] = useState<boolean>(false);
  const [examSessionKey, setExamSessionKey] = useState<number>(1);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [mistakeIds, setMistakeIds] = useState<string[]>([]);
  const [mistakePreviewQuestions, setMistakePreviewQuestions] = useState<
    QuizQuestion[]
  >([]);
  const configRef = useRef<QuizSessionConfig>(initialSetup.config);
  const lastAuthUserIdRef = useRef<string | null | undefined>(undefined);
  const autoLaunchedDrillRef = useRef<boolean>(false);
  const autoResumedDraftRef = useRef<boolean>(false);

  const inProgressDraft = useSyncExternalStore<InProgressExamDraft | null>(
    subscribeInProgressExamDraft,
    readInProgressExamDraft,
    () => null,
  );

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    if (!initialSubjectParam && !initialSubjectSlugParam) return;
    recordMockActivityForSession(initialSetup.config, initialSubjectSlugParam);
  }, [initialSubjectParam, initialSubjectSlugParam, initialSetup.config]);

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
      if (studyState.mistakeIds.length > 0) {
        const preview = await fetchQuestionsByIds(studyState.mistakeIds);
        if (!isCancelled?.()) {
          setMistakePreviewQuestions(preview);
        }
      } else {
        setMistakePreviewQuestions([]);
      }
      setIsLoading(false);

      if (initialResumeParam === "1" && !autoResumedDraftRef.current) {
        const draft = readInProgressExamDraft();
        if (draft) {
          autoResumedDraftRef.current = true;
          const loaded = await fetchQuestionsByIds(
            draft.questionIds,
            draft.attemptId ?? undefined,
          );
          if (!isCancelled?.() && loaded.length > 0) {
            saveUiTheme(draft.uiTheme);
            window.dispatchEvent(new Event(UI_THEME_EVENT));
            setConfig(draft.config);
            setActiveExamQuestions(loaded);
            setActiveAttemptId(draft.attemptId);
            setActiveExamDraft(draft);
            setExamSessionKey((k) => k + 1);
            setStage("exam");
            return;
          }
        }
      }

      if (
        initialSetup.autoDrillCount !== null &&
        !autoLaunchedDrillRef.current &&
        initialQuestions.length > 0
      ) {
        autoLaunchedDrillRef.current = true;
        const drillCount = Math.max(
          1,
          Math.min(initialSetup.autoDrillCount, initialQuestions.length),
        );
        const drillQuestions = shuffleQuestions(initialQuestions).slice(
          0,
          drillCount,
        );
        const drillConfig: QuizSessionConfig = {
          ...targetConfig,
          examType: "Custom Practice",
          questionCount: drillCount,
          shuffle: true,
          questionIds: drillQuestions.map((q) => q.id),
        };
        const { attemptId, mode: attemptMode } = await startQuizAttempt(
          drillQuestions.map((q) => q.id),
        );
        if (isCancelled?.()) return;
        clearInProgressExamDraft();
        setDataMode(attemptMode);
        setConfig(drillConfig);
        setActiveExamQuestions(drillQuestions);
        setActiveAttemptId(attemptId);
        setActiveExamDraft(null);
        setExamSessionKey((k) => k + 1);
        setStage("exam");
        recordMockActivityForSession(drillConfig, initialSubjectSlugParam);
      }
    },
    [initialSetup.autoDrillCount, initialResumeParam, initialSubjectSlugParam],
  );

  const uiTheme = useSyncExternalStore<QuizUiTheme>(
    subscribeUiTheme,
    readSavedUiTheme,
    () => "excell",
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

      await hydrateSimulatorState(initialSetup.config, () => !active);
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
  }, [hydrateSimulatorState, initialSetup.config]);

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

  async function handleChangeSetupMode(nextMode: PracticeSetupMode) {
    setSetupMode(nextMode);
    if (nextMode === "custom") {
      await handleConfigChange({
        ...config,
        examType: "Custom Practice",
        levels: config.levels ?? ["Foundation", "Intermediate", "Advanced"],
        questionTypes: config.questionTypes ?? ["MCQ", "MSQ", "NAT"],
        shuffle: true,
        questionIds: undefined,
      });
    } else {
      await handleConfigChange({
        ...config,
        examType: config.topics?.length
          ? "Custom Practice"
          : (filters.examTypes[0] ?? "Engineering Mock"),
        levels: undefined,
        questionTypes: undefined,
        shuffle: undefined,
        questionIds: undefined,
      });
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

  async function handleLaunchCustomMock(options: {
    questionCount: number;
    durationMinutes: number;
    subject?: string;
  }) {
    const sessionConfig: QuizSessionConfig = options.subject
      ? { ...DEFAULT_CONFIG, subjects: [options.subject], mode: "practice" }
      : config;
    const pool = options.subject
      ? await fetchQuizQuestions(sessionConfig)
      : matchedQuestions.length > 0
        ? matchedQuestions
        : await fetchQuizQuestions(sessionConfig);
    if (pool.length === 0) return;

    const targetCount = Math.max(
      1,
      Math.min(options.questionCount, pool.length),
    );
    const shuffled = shuffleQuestions(pool).slice(0, targetCount);
    const customConfig: QuizSessionConfig = {
      ...sessionConfig,
      examType: "Custom Practice",
      durationSec: Math.max(1, options.durationMinutes) * 60,
      questionCount: targetCount,
      shuffle: true,
      questionIds: shuffled.map((q) => q.id),
      title: `Practice (${targetCount} ${
        targetCount === 1 ? "Q" : "Qs"
      }${sessionConfig.mode === "exam" ? ` · ${options.durationMinutes} min` : " · Practice"})`,
    };

    setConfig(customConfig);
    setActiveExamQuestions(shuffled);
    setActiveAttemptId(null);
    setStage("instructions");
    scrollPageTop();
  }

  async function handleStartExam() {
    if (activeExamQuestions.length === 0 || isStartingExam) return;
    setIsStartingExam(true);
    try {
      const { attemptId, mode } = await startQuizAttempt(
        activeExamQuestions.map((q) => q.id),
      );
      clearInProgressExamDraft();
      setActiveAttemptId(attemptId);
      setActiveExamDraft(null);
      setDataMode(mode);
      setExamSessionKey((k) => k + 1);
      setStage("exam");
      recordMockActivityForSession(config, initialSubjectSlugParam);
      scrollPageTop();
    } finally {
      setIsStartingExam(false);
    }
  }

  async function handleResumeDraft() {
    if (!inProgressDraft || isResumingDraft) return;
    setIsResumingDraft(true);
    try {
      const loaded = await fetchQuestionsByIds(
        inProgressDraft.questionIds,
        inProgressDraft.attemptId ?? undefined,
      );
      if (loaded.length === 0) {
        clearInProgressExamDraft();
        return;
      }
      handleChangeUiTheme(inProgressDraft.uiTheme);
      setConfig(inProgressDraft.config);
      setActiveExamQuestions(loaded);
      setActiveAttemptId(inProgressDraft.attemptId);
      setActiveExamDraft(inProgressDraft);
      setExamSessionKey((k) => k + 1);
      setStage("exam");
      recordMockActivityForSession(
        inProgressDraft.config,
        initialSubjectSlugParam,
      );
      scrollPageTop();
    } finally {
      setIsResumingDraft(false);
    }
  }

  function handleDiscardDraft() {
    clearInProgressExamDraft();
  }

  async function handleSubmitExam(payload: {
    answers: Record<string, UserAnswer>;
    timeSpentMap: Record<string, number>;
    statusMap: Record<string, QuestionStatus>;
    totalTimeSec: number;
  }): Promise<boolean> {
    if (isSubmittingExam) return false;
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

      clearInProgressExamDraft();
      const updatedMistakes = reconcileMistakesFromAttempt(record.details);
      setDataMode(mode);
      setAttemptHistory(history);
      setMistakeIds(updatedMistakes);
      void syncMistakeIdsToCloud(updatedMistakes);
      setActiveAttempt(record);
      setActiveReviewQuestions(reviewQuestions);
      setActiveAttemptId(null);
      setActiveExamDraft(null);
      setIsPastAttemptReview(false);
      setStage("analytics");
      recordMockActivityForSession(config, initialSubjectSlugParam);
      scrollPageTop();
      return true;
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
    if (incorrectIds.length === 0 || isStartingExam) return;
    setIsStartingExam(true);
    try {
      const retakeConfig: QuizSessionConfig = {
        ...config,
        level: "All Levels",
        examType: "Custom Practice",
        mode: "practice",
        questionIds: incorrectIds,
        durationSec: Math.max(5, incorrectIds.length * 2) * 60,
        title: `Wrong Questions Re-Test (${incorrectIds.length} ${
          incorrectIds.length === 1 ? "Question" : "Questions"
        })`,
      };
      const retakeQuestions = await fetchQuizQuestions(retakeConfig);
      if (retakeQuestions.length === 0) return;

      const { attemptId, mode } = await startQuizAttempt(
        retakeQuestions.map((q) => q.id),
      );
      clearInProgressExamDraft();
      setDataMode(mode);
      setConfig(retakeConfig);
      setMatchedQuestions(retakeQuestions);
      setActiveExamQuestions(retakeQuestions);
      setActiveAttemptId(attemptId);
      setActiveExamDraft(null);
      setExamSessionKey((k) => k + 1);
      setStage("exam");
      recordMockActivityForSession(retakeConfig, initialSubjectSlugParam);
      scrollPageTop();
    } finally {
      setIsStartingExam(false);
    }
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
      `Bookmarked Questions (${bookmarkedIds.length})`,
    );
  }

  async function handleStartMistakeNotebook() {
    await handleStartFocusedIds(
      mistakeIds,
      `Mistake Notebook (${mistakeIds.length})`,
    );
  }

  async function handleReturnToSetup() {
    const resetConfig: QuizSessionConfig = {
      ...config,
      questionIds: undefined,
      title: config.topics?.length
        ? `Topic Drill: ${config.topics.join(", ")}`
        : undefined,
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
    if (studyState.mistakeIds.length > 0) {
      setMistakePreviewQuestions(
        await fetchQuestionsByIds(studyState.mistakeIds),
      );
    } else {
      setMistakePreviewQuestions([]);
    }
    setStage("setup");
    scrollPageTop();
  }

  async function handleClearHistory() {
    await clearAttemptHistory();
    setAttemptHistory([]);
  }

  const canonicalTopics = useMemo(() => getCanonicalTopicsBySubject(), []);

  const expandTargetSubject = useMemo(() => {
    if (!config.topics || config.topics.length === 0) return null;
    const distinctFromMatched = Array.from(
      new Set(matchedQuestions.map((q) => q.subject)),
    );
    if (distinctFromMatched.length === 1) {
      return distinctFromMatched[0];
    }
    if (config.subjects.length === 1) {
      return config.subjects[0];
    }
    const primaryTopic = config.topics[0]?.trim().toLowerCase();
    if (primaryTopic) {
      const canonicalHit = canonicalTopics.find(
        (entry) => entry.topic.trim().toLowerCase() === primaryTopic,
      );
      if (canonicalHit) {
        return canonicalHit.subject;
      }
    }
    return null;
  }, [config.topics, config.subjects, matchedQuestions, canonicalTopics]);

  if (stage === "exam") {
    return (
      <PracticeExamView
        key={examSessionKey}
        config={config}
        questions={activeExamQuestions}
        uiTheme={uiTheme}
        bookmarkedIds={bookmarkedIds}
        attemptId={activeAttemptId}
        initialDraft={activeExamDraft}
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
            setupMode={setupMode}
            matchedCount={matchedQuestions.length}
            matchedMarks={matchedMarks}
            expandTargetSubject={expandTargetSubject}
            uiTheme={uiTheme}
            attemptHistory={attemptHistory}
            bookmarkedCount={bookmarkedIds.length}
            mistakeCount={mistakeIds.length}
            mistakeQuestions={mistakePreviewQuestions}
            dataMode={dataMode}
            isLoading={isLoading}
            inProgressDraft={inProgressDraft}
            isResumingDraft={isResumingDraft}
            isSharedPreset={initialSetup.isSharedPreset}
            onChangeSetupMode={handleChangeSetupMode}
            onChangeConfig={handleConfigChange}
            onChangeUiTheme={handleChangeUiTheme}
            onContinueToInstructions={handleContinueToInstructions}
            onLaunchCustomMock={handleLaunchCustomMock}
            onResumeDraft={() => {
              void handleResumeDraft();
            }}
            onDiscardDraft={handleDiscardDraft}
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

function PracticeSimulatorWithSearchParams(
  props: PracticeSimulatorClientProps,
) {
  const searchParams = useSearchParams();
  const subjectParam = searchParams.get("subject");
  const subjectSlugParam = searchParams.get("subjectSlug");
  const topicParam = searchParams.get("topic");
  const modeParam = searchParams.get("mode");
  const titleParam = searchParams.get("title");
  const typesParam = searchParams.get("types");
  const levelsParam = searchParams.get("levels");
  const countParam = searchParams.get("count");
  const timerParam = searchParams.get("timer");
  const drillParam = searchParams.get("drill");
  const resumeParam = searchParams.get("resume");
  return (
    <PracticeSimulatorInner
      key={`${subjectParam ?? ""}|${subjectSlugParam ?? ""}|${topicParam ?? ""}|${modeParam ?? ""}|${titleParam ?? ""}|${typesParam ?? ""}|${levelsParam ?? ""}|${countParam ?? ""}|${timerParam ?? ""}|${drillParam ?? ""}|${resumeParam ?? ""}`}
      {...props}
      initialSubjectParam={subjectParam}
      initialSubjectSlugParam={subjectSlugParam}
      initialTopicParam={topicParam}
      initialModeParam={modeParam}
      initialTitleParam={titleParam}
      initialTypesParam={typesParam}
      initialLevelsParam={levelsParam}
      initialCountParam={countParam}
      initialTimerParam={timerParam}
      initialDrillParam={drillParam}
      initialResumeParam={resumeParam}
    />
  );
}

export default function PracticeSimulatorClient(
  props: PracticeSimulatorClientProps,
) {
  return (
    <Suspense
      fallback={
        <PracticeSimulatorInner
          {...props}
          initialSubjectParam={null}
          initialSubjectSlugParam={null}
          initialTopicParam={null}
          initialModeParam={null}
          initialTitleParam={null}
          initialTypesParam={null}
          initialLevelsParam={null}
          initialCountParam={null}
          initialTimerParam={null}
          initialDrillParam={null}
          initialResumeParam={null}
        />
      }
    >
      <PracticeSimulatorWithSearchParams {...props} />
    </Suspense>
  );
}
