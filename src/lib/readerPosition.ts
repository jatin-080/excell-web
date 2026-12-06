import { studyStorage } from "@/lib/studyStorage";
export const READER_POSITIONS_KEY = "excell_reader_positions_v1";
export function readReaderPosition(noteId: string): string | null {
  try {
    const saved = JSON.parse(
      studyStorage.getItem(READER_POSITIONS_KEY) || "{}",
    );
    return typeof saved[noteId] === "string" ? saved[noteId] : null;
  } catch {
    return null;
  }
}
export function saveReaderPosition(noteId: string, sectionId: string) {
  try {
    const parsed = JSON.parse(
      studyStorage.getItem(READER_POSITIONS_KEY) || "{}",
    );
    const saved =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    saved[noteId] = sectionId;
    studyStorage.setItem(READER_POSITIONS_KEY, JSON.stringify(saved));
  } catch {
    /* Global storage notice reports quota errors. */
  }
}
