import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { parseNumberInput } from "../src/lib/engineeringCalculators";
import {
  hydrateQuestionsWithLocalFallback,
  buildQuizAttemptRecord,
  scoreQuestionAttempt,
  PendingGradingError,
  saveQuizAttempt,
} from "../src/services/quizService";
import { mockQuestions } from "../src/data/mockQuestions";
import {
  buildStudyBackupPayload,
  importStudyBackupJson,
} from "../src/lib/studyBackup";
import { selectStudyOwner, studyStorage } from "../src/lib/studyStorage";
import {
  queueStudyChanges,
  readStudyChanges,
  acknowledgeStudyChanges,
  applyStudyChanges,
} from "../src/lib/studySyncQueue";
import {
  DEFAULT_FOCUS_SESSION,
  parseFocusSession,
  remainingFocusSeconds,
  toggleFocusSession,
} from "../src/lib/focusSession";
import {
  readReaderPosition,
  saveReaderPosition,
} from "../src/lib/readerPosition";
import type { QuizQuestion, QuizSessionConfig } from "../src/types/quiz";
class MemoryStorage {
  data = new Map<string, string>();
  fail = false;
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    if (this.fail) throw new Error("QuotaExceeded");
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  clear() {
    this.data.clear();
  }
}
let storage: MemoryStorage;
beforeEach(() => {
  storage = new MemoryStorage();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: Object.assign(new EventTarget(), { localStorage: storage }),
  });
  selectStudyOwner(null);
});
const config: QuizSessionConfig = {
  level: "All Levels",
  examType: "Engineering Mock",
  subjects: [],
  mode: "practice",
  durationSec: 600,
};
const mcq = mockQuestions.find((q) => q.type === "MCQ")!;
test("missing answer keys never become incorrect, even for skipped questions", () => {
  const unknown = { ...mcq, correctAnswer: undefined } as QuizQuestion;
  assert.throws(
    () => scoreQuestionAttempt(unknown, "A", 20),
    PendingGradingError,
  );
  assert.throws(
    () => scoreQuestionAttempt(unknown, null, 20),
    PendingGradingError,
  );
});
test("MCQ, MSQ, NAT and negative marks stay aligned", () => {
  assert.equal(
    scoreQuestionAttempt(mcq, mcq.correctAnswer, 10).marksAwarded,
    mcq.marks,
  );
  const wrong = mcq.correctAnswer === "A" ? "B" : "A";
  assert.equal(
    scoreQuestionAttempt(mcq, wrong, 10).marksAwarded,
    -mcq.negativeMarks,
  );
  assert.equal(scoreQuestionAttempt(mcq, null, 10).marksAwarded, 0);
  const msq = mockQuestions.find((q) => q.type === "MSQ")!;
  if (msq.type !== "MSQ") throw new Error("MSQ fixture missing");
  assert.equal(
    scoreQuestionAttempt(msq, [...msq.correctAnswer].reverse(), 10).isCorrect,
    true,
  );
  assert.equal(scoreQuestionAttempt(msq, [], 10).isAttempted, false);
  const nat = mockQuestions.find((q) => q.type === "NAT")!;
  assert.equal(
    scoreQuestionAttempt(nat, nat.correctAnswer, 10).isCorrect,
    true,
  );
  assert.equal(
    scoreQuestionAttempt({ ...nat, correctAnswer: 0 } as QuizQuestion, 0, 10)
      .isCorrect,
    true,
  );
});
test("base conversion rejects repeated signs and unsafe integers", () => {
  for (const input of ["--13", "+-13", "-+13", "++13"])
    assert.equal(parseNumberInput(input, 10).valid, false);
  assert.equal(parseNumberInput("-0xF", 16).value, -15);
  assert.equal(parseNumberInput("9007199254740992", 10).valid, false);
  assert.equal(parseNumberInput("0b1010", 2).value, 10);
});
test("backup round trips plain scratchpad, theme and JSON records", () => {
  studyStorage.setItem(
    "excell_study_desk_scratchpad_v1",
    "Revise Kirchhoff\nThen take a break.",
  );
  studyStorage.setItem("excell_practice_ui_theme_v1", "excell");
  studyStorage.setItem(
    "excell_subject_mastery_v1",
    '{"circuits":{"unitStatuses":{}}}',
  );
  const backup = buildStudyBackupPayload();
  storage.clear();
  const result = importStudyBackupJson(JSON.stringify(backup));
  assert.equal(result.restoredKeys, 3);
  assert.equal(
    studyStorage.getItem("excell_study_desk_scratchpad_v1"),
    "Revise Kirchhoff\nThen take a break.",
  );
});
test("partial backup restore reports rejected entries", () => {
  const result = importStudyBackupJson(
    JSON.stringify({
      app: "EXCELL",
      version: 1,
      storage: {
        excell_subject_mastery_v1: "broken",
        excell_study_desk_scratchpad_v1: "hello",
        unknown: "bad",
      },
    }),
  );
  assert.equal(result.restoredKeys, 1);
  assert.match(result.message, /2 .*skipped/);
});
test("guest, account A and account B never share study data", () => {
  const key = "excell_study_desk_scratchpad_v1";
  studyStorage.setItem(key, "guest");
  selectStudyOwner("a");
  assert.equal(studyStorage.getItem(key), null);
  studyStorage.setItem(key, "A");
  selectStudyOwner("b");
  assert.equal(studyStorage.getItem(key), null);
  studyStorage.setItem(key, "B");
  selectStudyOwner("a");
  assert.equal(studyStorage.getItem(key), "A");
  selectStudyOwner(null);
  assert.equal(studyStorage.getItem(key), "guest");
});
test("legacy cache migrates only to its original account", () => {
  storage.setItem("excell_practice_study_sync_user_v1", "a");
  storage.setItem("excell_practice_bookmarks_v1", '["q1"]');
  assert.equal(studyStorage.getItem("excell_practice_bookmarks_v1"), null);
  selectStudyOwner("b");
  assert.equal(studyStorage.getItem("excell_practice_bookmarks_v1"), null);
  selectStudyOwner("a");
  assert.equal(studyStorage.getItem("excell_practice_bookmarks_v1"), '["q1"]');
});
test("offline removal survives merge; an acknowledgement preserves newer edits", () => {
  queueStudyChanges("bookmarked_ids", ["q1"], []);
  const sent = readStudyChanges();
  assert.deepEqual(applyStudyChanges(["q1", "q2"], "bookmarked_ids", sent), [
    "q2",
  ]);
  queueStudyChanges("bookmarked_ids", [], ["q1"]);
  acknowledgeStudyChanges(sent);
  assert.equal(readStudyChanges().length, 1);
  assert.equal(readStudyChanges()[0].present, true);
  acknowledgeStudyChanges(readStudyChanges());
  assert.deepEqual(readStudyChanges(), []);
});
test("focus timer survives sleep, reload, pause and expiry using timestamps", () => {
  const running = toggleFocusSession(DEFAULT_FOCUS_SESSION, 1000);
  const restored = parseFocusSession(JSON.stringify(running));
  assert.equal(remainingFocusSeconds(restored, 601000), 900);
  const paused = toggleFocusSession(restored, 601000);
  assert.equal(paused.endsAt, null);
  assert.equal(remainingFocusSeconds(paused, 9999999), 900);
  assert.equal(remainingFocusSeconds(restored, 2000000), 0);
  assert.deepEqual(
    parseFocusSession('{"durationSec":-5}'),
    DEFAULT_FOCUS_SESSION,
  );
});
test("reader position survives reloading and respects account separation", () => {
  saveReaderPosition("note1", "section3");
  assert.equal(readReaderPosition("note1"), "section3");
  selectStudyOwner("a");
  assert.equal(readReaderPosition("note1"), null);
});
test("completed attempt saving reports quota failures and retains source", async () => {
  const record = buildQuizAttemptRecord({
    id: "attempt-test",
    timestamp: new Date().toISOString(),
    config,
    questions: [mcq],
    answers: { [mcq.id]: mcq.correctAnswer },
    timeSpentMap: {},
    statusMap: {},
    totalTimeSec: 1,
  });
  const saved = await saveQuizAttempt({ ...record, source: "supabase" });
  assert.equal(saved[0].source, "supabase");
  storage.fail = true;
  await assert.rejects(saveQuizAttempt(record), /could not be saved/);
});
test("restored bookmarks queue additions and removals for the next sync", () => {
  studyStorage.setItem("excell_practice_bookmarks_v1", '["old"]');
  const result = importStudyBackupJson(
    JSON.stringify({
      app: "EXCELL",
      version: 1,
      storage: { excell_practice_bookmarks_v1: '["new"]' },
    }),
  );
  assert.equal(result.ok, true);
  assert.deepEqual(
    applyStudyChanges(["old"], "bookmarked_ids", readStudyChanges()),
    ["new"],
  );
});

test("a reused remote question ID cannot borrow an outdated bundled answer key", () => {
  const changed = {
    ...mcq,
    prompt: "A revised question",
    correctAnswer: undefined,
    explanation: undefined,
  } as QuizQuestion;
  assert.equal(
    hydrateQuestionsWithLocalFallback([changed])[0].correctAnswer,
    undefined,
  );
  const same = {
    ...mcq,
    correctAnswer: undefined,
    explanation: undefined,
  } as QuizQuestion;
  assert.deepEqual(
    hydrateQuestionsWithLocalFallback([same])[0].correctAnswer,
    mcq.correctAnswer,
  );
});
