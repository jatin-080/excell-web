import { studyStorage } from "@/lib/studyStorage";
export type StudyField = "bookmarked_ids" | "mistake_ids";
export interface StudyChange {
  field: StudyField;
  id: string;
  present: boolean;
  version: string;
}
export const STUDY_QUEUE_KEY = "excell_study_changes_v1";
export function readStudyChanges(): StudyChange[] {
  try {
    const parsed = JSON.parse(studyStorage.getItem(STUDY_QUEUE_KEY) || "[]");
    return Array.isArray(parsed)
      ? parsed.filter(
          (item) =>
            item &&
            (item.field === "bookmarked_ids" || item.field === "mistake_ids") &&
            typeof item.id === "string" &&
            typeof item.present === "boolean" &&
            typeof item.version === "string",
        )
      : [];
  } catch {
    return [];
  }
}
export function queueStudyChanges(
  field: StudyField,
  before: readonly string[],
  after: readonly string[],
) {
  const changes = readStudyChanges();
  for (const id of new Set([...before, ...after])) {
    if (before.includes(id) === after.includes(id)) continue;
    const old = changes.findIndex(
      (item) => item.field === field && item.id === id,
    );
    if (old >= 0) changes.splice(old, 1);
    changes.push({
      field,
      id,
      present: after.includes(id),
      version: crypto.randomUUID(),
    });
  }
  studyStorage.setItem(STUDY_QUEUE_KEY, JSON.stringify(changes));
}
export function acknowledgeStudyChanges(sent: readonly StudyChange[]) {
  const versions = new Set(sent.map((item) => item.version));
  studyStorage.setItem(
    STUDY_QUEUE_KEY,
    JSON.stringify(
      readStudyChanges().filter((item) => !versions.has(item.version)),
    ),
  );
}
export function applyStudyChanges(
  ids: readonly string[],
  field: StudyField,
  changes: readonly StudyChange[],
) {
  const result = new Set(ids);
  for (const item of changes)
    if (item.field === field) {
      if (item.present) result.add(item.id);
      else result.delete(item.id);
    }
  return [...result];
}
