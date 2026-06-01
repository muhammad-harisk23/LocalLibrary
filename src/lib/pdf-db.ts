import { openDB, type IDBPDatabase } from "idb";
import type { Book, ReadingSession, ReadingGoal, DailyStats, AppSettings, Bookmark } from "./types";

const DB_NAME = "pdfReaderDB";
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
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
        if (!db.objectStoreNames.contains("bookmarks")) {
          const bookmarkStore = db.createObjectStore("bookmarks", { keyPath: "id" });
          bookmarkStore.createIndex("bookId", "bookId");
          bookmarkStore.createIndex("bookId_pageNumber", ["bookId", "pageNumber"], { unique: true });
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

export async function getCurrentGoal(): Promise<ReadingGoal | undefined> {
  const db = await getDB();
  const goals = await db.getAll("goals");
  return goals[goals.length - 1];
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
  const [books, sessions, goals, dailyStats, settings] = await Promise.all([
    db.getAll("books"),
    db.getAll("sessions"),
    db.getAll("goals"),
    db.getAll("dailyStats"),
    db.getAll("settings"),
  ]);
  return { books, sessions, goals, dailyStats, settings, exportedAt: Date.now() };
}

// Import data
export async function importDB(data: Record<string, unknown>) {
  const db = await getDB();
  if (Array.isArray(data.books)) {
    for (const book of data.books) {
      await db.put("books", book);
    }
  }
  if (Array.isArray(data.sessions)) {
    for (const session of data.sessions) {
      await db.put("sessions", session);
    }
  }
  if (Array.isArray(data.goals)) {
    for (const goal of data.goals) {
      await db.put("goals", goal);
    }
  }
  if (Array.isArray(data.dailyStats)) {
    for (const stats of data.dailyStats) {
      await db.put("dailyStats", stats);
    }
  }
  if (Array.isArray(data.settings)) {
    for (const setting of data.settings) {
      await db.put("settings", setting);
    }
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
