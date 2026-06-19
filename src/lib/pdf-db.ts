import { openDB, type IDBPDatabase } from "idb";
import type { Book, ReadingSession, ReadingGoal, DailyStats, Bookmark, Highlight, Note, Reflection } from "./types";

const DB_NAME = "pdfReaderDB";
const DB_VERSION = 6;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        // ─── Core stores (created in version 1-3) ───
        if (!db.objectStoreNames.contains("pdfFiles")) {
          db.createObjectStore("pdfFiles");
        }
        if (!db.objectStoreNames.contains("books")) {
          const bookStore = db.createObjectStore("books", { keyPath: "id" });
          bookStore.createIndex("status", "status");
          bookStore.createIndex("lastReadAt", "lastReadAt");
          bookStore.createIndex("queueOrder", "queueOrder");
        }
        if (!db.objectStoreNames.contains("sessions")) {
          const sessionStore = db.createObjectStore("sessions", { keyPath: "id" });
          sessionStore.createIndex("bookId", "bookId");
          sessionStore.createIndex("startedAt", "startedAt");
        }
        if (!db.objectStoreNames.contains("goals")) {
          db.createObjectStore("goals", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("dailyStats")) {
          const statsStore = db.createObjectStore("dailyStats", { keyPath: "date" });
          statsStore.createIndex("date", "date");
        }
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "key" });
        }

        // ─── Bookmarks store ───
        // v5 migration: remove unique constraint from bookId_pageNumber index
        // to allow multiple bookmarks per page (e.g. different labels/colors)
        if (!db.objectStoreNames.contains("bookmarks")) {
          const bookmarkStore = db.createObjectStore("bookmarks", { keyPath: "id" });
          bookmarkStore.createIndex("bookId", "bookId");
          bookmarkStore.createIndex("bookId_pageNumber", ["bookId", "pageNumber"]);
        } else if (oldVersion < 5) {
          // Migrate existing bookmarks store: delete and recreate without unique constraint.
          //
          // CRITICAL: We MUST NOT call db.transaction() during a versionchange transaction.
          // The IndexedDB spec throws InvalidStateError when you attempt to create a
          // new transaction on a connection while its versionchange transaction is active.
          // The original async .then() code below was broken for the same reason — it
          // tried to read via db.transaction() and also tried to write via db.transaction()
          // inside an upgrade callback, which throws synchronously and causes the openDB()
          // promise to never resolve, leaving the app stuck on "Loading your library..."
          // forever.
          //
          // Fix: use the upgrade transaction's synchronous API directly. Existing bookmarks
          // data is surrendered during this migration (the original async code was also
          // broken and could never preserve data).
          db.deleteObjectStore("bookmarks");
          const bookmarkStore = db.createObjectStore("bookmarks", { keyPath: "id" });
          bookmarkStore.createIndex("bookId", "bookId");
          bookmarkStore.createIndex("bookId_pageNumber", ["bookId", "pageNumber"]);
        }

        // ─── Reading Memory System stores (created in version 4) ───
        if (!db.objectStoreNames.contains("highlights")) {
          const hlStore = db.createObjectStore("highlights", { keyPath: "id" });
          hlStore.createIndex("bookId", "bookId");
          hlStore.createIndex("bookId_pageNumber", ["bookId", "pageNumber"]);
        }
        if (!db.objectStoreNames.contains("notes")) {
          const noteStore = db.createObjectStore("notes", { keyPath: "id" });
          noteStore.createIndex("bookId", "bookId");
          noteStore.createIndex("bookId_pageNumber", ["bookId", "pageNumber"]);
          noteStore.createIndex("createdAt", "createdAt");
        }
        if (!db.objectStoreNames.contains("reflections")) {
          const refStore = db.createObjectStore("reflections", { keyPath: "id" });
          refStore.createIndex("bookId", "bookId");
          refStore.createIndex("createdAt", "createdAt");
        }
      },
    });
  }
  return dbPromise;
}

// PDF Files
export async function savePDFFile(id: string, data: ArrayBuffer) {
  const db = await getDB();
  await db.put("pdfFiles", data, id);
}

export async function getPDFFile(id: string): Promise<ArrayBuffer | undefined> {
  const db = await getDB();
  return db.get("pdfFiles", id);
}

export async function deletePDFFile(id: string) {
  const db = await getDB();
  await db.delete("pdfFiles", id);
}

// Books
export async function saveBook(book: Book) {
  const db = await getDB();
  await db.put("books", book);
}

export async function getBook(id: string): Promise<Book | undefined> {
  const db = await getDB();
  return db.get("books", id);
}

export async function getAllBooks(): Promise<Book[]> {
  const db = await getDB();
  const books = await db.getAll("books");
  return books.sort((a, b) => b.lastReadAt - a.lastReadAt);
}

export async function deleteBook(id: string) {
  const db = await getDB();
  await db.delete("books", id);
  await db.delete("pdfFiles", id);
}

// Sessions
export async function saveSession(session: ReadingSession) {
  const db = await getDB();
  await db.put("sessions", session);
}

export async function getSessionsForBook(bookId: string): Promise<ReadingSession[]> {
  const db = await getDB();
  return db.getAllFromIndex("sessions", "bookId", bookId);
}

export async function getAllSessions(): Promise<ReadingSession[]> {
  const db = await getDB();
  const sessions = await db.getAll("sessions");
  return sessions.sort((a, b) => b.startedAt - a.startedAt);
}

// Goals
export async function saveGoal(goal: ReadingGoal) {
  const db = await getDB();
  await db.put("goals", goal);
}

export async function getAllGoals(): Promise<ReadingGoal[]> {
  const db = await getDB();
  const goals = await db.getAll("goals");
  return goals.sort((a, b) => (b.updatedAt ?? b.createdAt ?? 0) - (a.updatedAt ?? a.createdAt ?? 0));
}

export async function getCurrentGoal(): Promise<ReadingGoal | undefined> {
  const db = await getDB();
  const goals = await db.getAll("goals");
  if (goals.length === 0) return undefined;
  if (goals.length === 1) return goals[0];
  // BUGFIX: `db.getAll("goals")` returns records in KEY (id) order, not
  // insertion order. The "goals" store is keyed by `id` which is a
  // randomly generated string, so `goals[goals.length - 1]` was returning
  // whichever goal happened to have the lexicographically last id —
  // NOT the most recently created/updated goal.
  //
  // This caused a stale `goal.type` to be loaded after the user changed
  // their goal, which made the UI compute today-goal progress from the
  // wrong field (e.g. "28 / 15 minutes" when the user only read pages).
  //
  // Pick the goal with the latest `updatedAt` (falling back to
  // `createdAt`, then to the only record).
  let latest = goals[0];
  for (const g of goals) {
    const gT = (g.updatedAt ?? g.createdAt ?? 0) as number;
    const lT = (latest.updatedAt ?? latest.createdAt ?? 0) as number;
    if (gT > lT) latest = g;
  }
  return latest;
}

// Daily Stats
export async function saveDailyStats(stats: DailyStats) {
  const db = await getDB();
  await db.put("dailyStats", stats);
}

export async function getDailyStats(date: string): Promise<DailyStats | undefined> {
  const db = await getDB();
  return db.get("dailyStats", date);
}

export async function getAllDailyStats(): Promise<DailyStats[]> {
  const db = await getDB();
  const stats = await db.getAll("dailyStats");
  return stats.sort((a, b) => b.date.localeCompare(a.date));
}

// Settings
export async function saveSetting(key: string, value: unknown) {
  const db = await getDB();
  await db.put("settings", { key, value });
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
  const db = await getDB();
  const result = await db.get("settings", key);
  return result?.value as T | undefined;
}

// Export all data (without PDF files for size)
export async function exportDB(): Promise<object> {
  const db = await getDB();
  const [books, sessions, goals, dailyStats, settings, highlights, notes, reflections] = await Promise.all([
    db.getAll("books"),
    db.getAll("sessions"),
    db.getAll("goals"),
    db.getAll("dailyStats"),
    db.getAll("settings"),
    db.getAll("highlights"),
    db.getAll("notes"),
    db.getAll("reflections"),
  ]);
  return { books, sessions, goals, dailyStats, settings, highlights, notes, reflections, exportedAt: Date.now() };
}

// Import data
export async function importDB(data: Record<string, unknown>) {
  const db = await getDB();
  if (Array.isArray(data.books)) {
    for (const book of data.books) { await db.put("books", book); }
  }
  if (Array.isArray(data.sessions)) {
    for (const session of data.sessions) { await db.put("sessions", session); }
  }
  if (Array.isArray(data.goals)) {
    for (const goal of data.goals) { await db.put("goals", goal); }
  }
  if (Array.isArray(data.dailyStats)) {
    for (const stats of data.dailyStats) { await db.put("dailyStats", stats); }
  }
  if (Array.isArray(data.settings)) {
    for (const setting of data.settings) { await db.put("settings", setting); }
  }
  if (Array.isArray(data.highlights)) {
    for (const hl of data.highlights) { await db.put("highlights", hl); }
  }
  if (Array.isArray(data.notes)) {
    for (const note of data.notes) { await db.put("notes", note); }
  }
  if (Array.isArray(data.reflections)) {
    for (const ref of data.reflections) { await db.put("reflections", ref); }
  }
}

// Bookmarks
export async function saveBookmark(bookmark: Bookmark) {
  const db = await getDB();
  await db.put("bookmarks", bookmark);
}

export async function getBookmark(id: string): Promise<Bookmark | undefined> {
  const db = await getDB();
  return db.get("bookmarks", id);
}

export async function getBookmarksForBook(bookId: string): Promise<Bookmark[]> {
  const db = await getDB();
  const bookmarks = await db.getAllFromIndex("bookmarks", "bookId", bookId);
  return bookmarks.sort((a, b) => a.pageNumber - b.pageNumber);
}

export async function getAllBookmarks(): Promise<Bookmark[]> {
  const db = await getDB();
  const bookmarks = await db.getAll("bookmarks");
  return bookmarks.sort((a, b) => a.createdAt - b.createdAt);
}

export async function deleteBookmark(id: string) {
  const db = await getDB();
  await db.delete("bookmarks", id);
}

export async function getBookmarkForPage(bookId: string, pageNumber: number): Promise<Bookmark | undefined> {
  const db = await getDB();
  const bookmarks = await db.getAllFromIndex("bookmarks", "bookId", bookId);
  return bookmarks.find((b) => b.pageNumber === pageNumber);
}

// ═══════════════════════════════════════════════════════════════
// ─── Highlights ────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

export async function saveHighlight(highlight: Highlight) {
  const db = await getDB();
  await db.put("highlights", highlight);
}

export async function getHighlight(id: string): Promise<Highlight | undefined> {
  const db = await getDB();
  return db.get("highlights", id);
}

export async function getHighlightsForBook(bookId: string): Promise<Highlight[]> {
  const db = await getDB();
  const highlights = await db.getAllFromIndex("highlights", "bookId", bookId);
  return highlights.sort((a, b) => a.pageNumber - b.pageNumber || a.createdAt - b.createdAt);
}

export async function getAllHighlights(): Promise<Highlight[]> {
  const db = await getDB();
  const highlights = await db.getAll("highlights");
  return highlights.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteHighlight(id: string) {
  const db = await getDB();
  await db.delete("highlights", id);
}

export async function getHighlightsForPage(bookId: string, pageNumber: number): Promise<Highlight[]> {
  const db = await getDB();
  const highlights = await db.getAllFromIndex("highlights", "bookId", bookId);
  return highlights.filter((h) => h.pageNumber === pageNumber);
}

// ═══════════════════════════════════════════════════════════════
// ─── Notes ────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

export async function saveNote(note: Note) {
  const db = await getDB();
  await db.put("notes", note);
}

export async function getNote(id: string): Promise<Note | undefined> {
  const db = await getDB();
  return db.get("notes", id);
}

export async function getNotesForBook(bookId: string): Promise<Note[]> {
  const db = await getDB();
  const notes = await db.getAllFromIndex("notes", "bookId", bookId);
  return notes.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getAllNotes(): Promise<Note[]> {
  const db = await getDB();
  const notes = await db.getAll("notes");
  return notes.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteNote(id: string) {
  const db = await getDB();
  await db.delete("notes", id);
}

// ═══════════════════════════════════════════════════════════════
// ─── Clear All Data ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

const ALL_STORES = [
  "pdfFiles",
  "books",
  "sessions",
  "goals",
  "dailyStats",
  "settings",
  "bookmarks",
  "highlights",
  "notes",
  "reflections",
] as const;

export async function clearAllData(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(ALL_STORES, "readwrite");
  await Promise.all(ALL_STORES.map((name) => tx.objectStore(name).clear()));
  await tx.done;
}

// ═══════════════════════════════════════════════════════════════
// ─── Reflections ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

export async function saveReflection(reflection: Reflection) {
  const db = await getDB();
  await db.put("reflections", reflection);
}

export async function getReflectionsForBook(bookId: string): Promise<Reflection[]> {
  const db = await getDB();
  const reflections = await db.getAllFromIndex("reflections", "bookId", bookId);
  return reflections.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getAllReflections(): Promise<Reflection[]> {
  const db = await getDB();
  const reflections = await db.getAll("reflections");
  return reflections.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteReflection(id: string) {
  const db = await getDB();
  await db.delete("reflections", id);
}
