"use client";

import { create } from "zustand";
import type {
  Book,
  ReadingSession,
  ReadingGoal,
  ReadingGoalProgress,
  GoalType,
  GoalScope,
  DailyStats,
  StreakInfo,
  AppSettings,
  ViewPage,
  LibraryFilter,
  Bookmark,
  Highlight,
  Note,
  Reflection,
  TimelineEvent,
  SessionMemoryCard,
} from "@/lib/types";
import * as db from "@/lib/pdf-db";
import { format, subDays, parseISO, differenceInCalendarDays, startOfDay } from "date-fns";

// In-memory lock to prevent duplicate endSession persistence for the same session id.
// This avoids double-counting when ReaderPage unmount cleanup and closeBook() both end the same session.
const __endingSessionIds = new Set<string>();

function generateId() {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

function getTodayStr(): string {
  return format(new Date(), "yyyy-MM-dd");
}

function recalcStreak(dailyStats: DailyStats[]): StreakInfo {
  const statsMap: Record<string, number> = {};
  for (const s of dailyStats) {
    if (s.readingTime > 0) statsMap[s.date] = s.readingTime;
  }

  let currentStreak = 0;
  let bestStreak = 0;
  let tempStreak = 0;
  let lastReadingDate = "";

  const sortedDates = Object.keys(statsMap).sort().reverse();
  if (sortedDates.length > 0) {
    lastReadingDate = sortedDates[0];
    const today = startOfDay(new Date());
    const lastDate = startOfDay(parseISO(sortedDates[0]));
    const daysDiff = differenceInCalendarDays(today, lastDate);

    if (daysDiff <= 1) {
      currentStreak = 1;
      for (let i = 1; i < sortedDates.length; i++) {
        const prevDate = startOfDay(parseISO(sortedDates[i - 1]));
        const currDate = startOfDay(parseISO(sortedDates[i]));
        const diff = differenceInCalendarDays(prevDate, currDate);
        if (diff === 1) {
          currentStreak++;
        } else {
          break;
        }
      }
    }
  }

  const allDates = Object.keys(statsMap).sort();
  tempStreak = 1;
  bestStreak = allDates.length > 0 ? 1 : 0;
  for (let i = 1; i < allDates.length; i++) {
    const prevDate = startOfDay(parseISO(allDates[i - 1]));
    const currDate = startOfDay(parseISO(allDates[i]));
    const diff = differenceInCalendarDays(currDate, prevDate);
    if (diff === 1) {
      tempStreak++;
    } else {
      bestStreak = Math.max(bestStreak, tempStreak);
      tempStreak = 1;
    }
  }
  bestStreak = Math.max(bestStreak, tempStreak);

  return { currentStreak, bestStreak, lastReadingDate };
}

function calcReadingStats(dailyStats: DailyStats[]) {
  const todayStr = getTodayStr();
  const weekStart = format(subDays(new Date(), new Date().getDay()), "yyyy-MM-dd");
  const monthStart = format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), "yyyy-MM-dd");
  const yearStart = format(new Date(new Date().getFullYear(), 0, 1), "yyyy-MM-dd");

  let todayTime = 0, todayPages = 0;
  let weekTime = 0, weekPages = 0;
  let monthTime = 0, monthPages = 0;
  let yearTime = 0, yearPages = 0;
  let totalTime = 0, totalPages = 0;

  for (const s of dailyStats) {
    totalTime += s.readingTime;
    totalPages += s.pagesRead;
    if (s.date === todayStr) {
      todayTime += s.readingTime;
      todayPages += s.pagesRead;
    }
    if (s.date >= weekStart) {
      weekTime += s.readingTime;
      weekPages += s.pagesRead;
    }
    if (s.date >= monthStart) {
      monthTime += s.readingTime;
      monthPages += s.pagesRead;
    }
    if (s.date >= yearStart) {
      yearTime += s.readingTime;
      yearPages += s.pagesRead;
    }
  }

  return { todayTime, todayPages, weekTime, weekPages, monthTime, monthPages, yearTime, yearPages, totalTime, totalPages };
}

interface AppState {
  // Data
  books: Book[];
  sessions: ReadingSession[];
  dailyStats: DailyStats[];
  goals: ReadingGoal[];       // multiple goals
  goal: ReadingGoal | null;   // legacy single global goal (kept for backward compat)
  streak: StreakInfo;
  settings: AppSettings;

  // UI State
  currentPage: ViewPage;
  currentBookId: string | null;
  libraryFilter: LibraryFilter;
  librarySearch: string;
  libraryView: "grid" | "list";
  isLoading: boolean;

  // Reading session
  activeSession: ReadingSession | null;
  sessionStartTime: number | null;

  // ─── Live reading time accumulator ───
  // Tracks seconds accumulated in the current active session.
  // Updated every 15-30 seconds from the reader component.
  // Used by getTodayGoalProgress() to reflect active reading time without closing the reader.
  liveReadingSeconds: number;
  liveReadingBookId: string | null;

  // Bookmarks
  bookmarks: Bookmark[];

  // ─── Reading Memory System ───
  highlights: Highlight[];
  notes: Note[];
  reflections: Reflection[];

  // UI State for Memory System
  showReflectionModal: boolean;
  pendingReflectionSessionId: string | null;
  pendingReflectionBookId: string | null;

  // Focus annotation — set when vault navigates to a specific item
  focusHighlightId: string | null;

  // Cached book map for fast lookups
  bookMap: Map<string, Book>;

  // Initialization
  initialize: () => Promise<void>;

  // Book operations
  addBook: (title: string, author: string, totalPages: number, coverImage: string) => Promise<string>;
  updateBook: (book: Book) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;
  archiveBook: (id: string) => Promise<void>;

  // Reader operations
  openBook: (id: string) => Promise<void>;
  openBookAtPage: (bookId: string, page: number) => Promise<void>;
  closeBook: (actualDurationSeconds?: number) => Promise<void>;
  goToPage: (page: number) => Promise<void>;
  startSession: (bookId: string) => void;
  endSession: (bookId: string, endPage: number, actualDurationSeconds?: number) => Promise<ReadingSession | undefined>;

  // UI operations
  setCurrentPage: (page: ViewPage) => void;
  setLibraryFilter: (filter: LibraryFilter) => void;
  setLibrarySearch: (search: string) => void;
  setLibraryView: (view: "grid" | "list") => void;
  setReaderSettings: (reader: Partial<import("@/lib/types").ReaderSettings>) => void;

  // Focus annotation navigation
  setFocusHighlightId: (id: string | null) => void;
  clearFocusHighlight: () => void;

  // Goals — multi-goal support
  setGoal: (type: GoalType, target: number, scope?: GoalScope, bookId?: string, bookTitle?: string, bookCoverImage?: string) => Promise<void>;
  removeGoal: (goalId: string) => Promise<void>;
  getGoalProgress: (goal: ReadingGoal, liveExtraMinutes?: number) => ReadingGoalProgress;
  getAllGoalsProgress: () => ReadingGoalProgress[];

  // Live reading time sync (called from reader every 30s)
  updateLiveReadingTime: (bookId: string, seconds: number) => void;

  // Reorder queue
  reorderQueue: (bookIds: string[]) => Promise<void>;

  // Bookmark operations
  toggleBookmark: (bookId: string, pageNumber: number, label?: string, color?: string) => Promise<void>;
  addBookmark: (bookId: string, pageNumber: number, label?: string, color?: string) => Promise<void>;
  removeBookmark: (id: string) => Promise<void>;
  updateBookmarkLabel: (id: string, label: string) => Promise<void>;
  isPageBookmarked: (bookId: string, pageNumber: number) => boolean;
  getBookmarksForBook: (bookId: string) => Bookmark[];

  // ─── Highlight operations ───
  addHighlight: (bookId: string, pageNumber: number, text: string, color?: Highlight["color"], rects?: import("@/lib/types").TextRect[], style?: Highlight["style"], note?: string) => Promise<string | void>;
  updateHighlightColor: (id: string, color: Highlight["color"]) => Promise<void>;
  deleteHighlight: (id: string) => Promise<void>;
  getHighlightsForBook: (bookId: string) => Highlight[];
  getHighlightsForPage: (bookId: string, pageNumber: number) => Highlight[];

  // ─── Note operations ───
  addNote: (bookId: string, pageNumber: number, text: string, type?: Note["type"]) => Promise<string | void>;
  updateNote: (id: string, text: string) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  getNotesForBook: (bookId: string) => Note[];

  // ─── Reflection operations ───
  addReflection: (bookId: string, sessionId: string, text: string) => Promise<void>;
  deleteReflection: (id: string) => Promise<void>;
  getReflectionsForBook: (bookId: string) => Reflection[];
  setShowReflectionModal: (show: boolean) => void;
  saveReflectionAndClose: (text: string) => Promise<void>;
  skipReflectionAndClose: () => void;
  closeBookFinal: () => void;

  // Netflix-style categories
  getReadingNow: () => Book[];
  getUpNext: () => Book[];
  getCompletedBooks: () => Book[];
  getArchivedBooks: () => Book[];

  // Feature helpers
  getReadingDebt: () => { uploaded: number; completed: number; debt: number };
  getMomentum: () => { level: "none" | "low" | "medium" | "high"; consecutiveDays: number; pagesThisWeek: number; sessionsThisWeek: number };
  getGraveyard: () => Book[];
  getAbandonedBooks: () => { book: Book; daysAgo: number; estTimeRemaining: string }[];
  getFinishPredictor: (bookId: string) => { pagesPerDay: number; estimatedFinishDate: string | null; probability: number };
  getReadingJourney: (bookId: string) => { daysSinceStart: number; totalReadingMinutes: number; progress: number; pagesRemaining: number };
  getLastSessionForBook: (bookId: string) => ReadingSession | undefined;
  getFinishCoach: (bookId: string) => { pagesRemaining: number; minutesPerDay: number; daysToFinish: number };
  getLastReadBook: () => Book | undefined;

  // Computed helpers
  getTodayGoalProgress: () => { current: number; target: number; unit: string };
  getFilteredBooks: () => Book[];
  getCurrentlyReading: () => Book[];
  getReadingStats: () => ReturnType<typeof calcReadingStats>;
  getRecentSessions: () => ReadingSession[];

  // ─── Memory System computed helpers ───
  getKnowledgeVault: () => { bookId: string; bookTitle: string; coverImage: string; notes: number; highlights: number; bookmarks: number; reflections: number }[];
  getSessionMemoryCards: () => SessionMemoryCard[];
  getTimelineEvents: () => TimelineEvent[];
  getBookTimeline: (bookId: string) => TimelineEvent[];
  getDailyJournal: (date: string) => { booksRead: number; pagesRead: number; timeSpent: number; highlights: number; notes: number; reflections: string[] };
  getLifeArchiveStats: () => { totalNotes: number; totalHighlights: number; totalBookmarks: number; totalReflections: number; totalBooks: number; totalPages: number; totalHours: number; readingSince: string };
}

export const useAppStore = create<AppState>((set, get) => ({
  books: [],
  sessions: [],
  dailyStats: [],
  goals: [],
  goal: null,
  streak: { currentStreak: 0, bestStreak: 0, lastReadingDate: "" },
  settings: { darkMode: false, defaultView: "grid", reader: { theme: "light", pageFit: "width", margins: "normal" } },

  currentPage: "home",
  currentBookId: null,
  libraryFilter: "all",
  librarySearch: "",
  libraryView: "grid",
  isLoading: true,

  activeSession: null,
  sessionStartTime: null,

  liveReadingSeconds: 0,
  liveReadingBookId: null,

  bookmarks: [],

  // Memory System
  highlights: [],
  notes: [],
  reflections: [],
  showReflectionModal: false,
  pendingReflectionSessionId: null,
  pendingReflectionBookId: null,
  focusHighlightId: null,

  // Cached book map — updated whenever books changes
  bookMap: new Map<string, import("@/lib/types").Book>(),

  initialize: async () => {
    try {
      console.log("[BOOT] start");
      const [books, sessions, dailyStats, goals, settings, bookmarks, highlights, notes, reflections] = await Promise.all([
        db.getAllBooks().then(r => { console.log("[BOOT] books loaded", r.length); return r; }),
        db.getAllSessions().then(r => { console.log("[BOOT] sessions loaded", r.length); return r; }),
        db.getAllDailyStats().then(r => { console.log("[BOOT] stats loaded", r.length); return r; }),
        db.getAllGoals().then(r => { console.log("[BOOT] goals loaded", r.length); return r; }),
        db.getSetting<AppSettings>("settings").then(r => { console.log("[BOOT] settings loaded", !!r); return r; }),
        db.getAllBookmarks().then(r => { console.log("[BOOT] bookmarks loaded", r.length); return r; }),
        db.getAllHighlights().then(r => { console.log("[BOOT] highlights loaded", r.length); return r; }),
        db.getAllNotes().then(r => { console.log("[BOOT] notes loaded", r.length); return r; }),
        db.getAllReflections().then(r => { console.log("[BOOT] reflections loaded", r.length); return r; }),
      ]);
      console.log("[BOOT] complete");

      const streak = recalcStreak(dailyStats);
      const resolvedSettings = settings || { darkMode: false, defaultView: "grid", reader: { theme: "light" as const, pageFit: "width" as const, margins: "normal" as const } };

      if (highlights.length > 0) {
        console.debug(`[Store] Loaded ${highlights.length} highlights from IndexedDB`);
      }

      const bookMap = new Map<string, Book>(books.map((b) => [b.id, b]));

      // Load legacy single goal for backward compat (first global goal, or first goal overall)
      const globalGoal = goals.find((g) => g.scope === "global") || goals[0] || null;

      set({
        books,
        bookMap,
        sessions,
        dailyStats,
        goals,
        goal: globalGoal || null,
        streak,
        settings: resolvedSettings,
        libraryView: resolvedSettings.defaultView,
        bookmarks,
        highlights,
        notes,
        reflections,
        isLoading: false,
      });
    } catch (err) {
      console.error("Failed to initialize:", err);
      set({ isLoading: false });
    }
  },

  addBook: async (title, author, totalPages, coverImage) => {
    const id = generateId();
    const book: Book = {
      id,
      title,
      author,
      totalPages,
      currentPage: 0,
      progress: 0,
      coverImage,
      readingTime: 0,
      lastReadAt: Date.now(),
      addedAt: Date.now(),
      finishedAt: null,
      status: "unread",
      queueOrder: get().books.length,
    };
    await db.saveBook(book);
    set((s) => {
      const next = [book, ...s.books];
      return { books: next, bookMap: new Map(next.map((b) => [b.id, b])) };
    });
    return id;
  },

  updateBook: async (book) => {
    await db.saveBook(book);
    set((s) => {
      const next = s.books.map((b) => (b.id === book.id ? book : b));
      return { books: next, bookMap: new Map(next.map((b) => [b.id, b])) };
    });
  },

  deleteBook: async (id) => {
    await db.deleteBook(id);
    set((s) => {
      const next = s.books.filter((b) => b.id !== id);
      return { books: next, bookMap: new Map(next.map((b) => [b.id, b])) };
    });
  },

  archiveBook: async (id) => {
    const book = get().books.find((b) => b.id === id);
    if (book) {
      const updated = { ...book, status: "archived" as const };
      await db.saveBook(updated);
      set((s) => {
        const next = s.books.map((b) => (b.id === id ? updated : b));
        return { books: next, bookMap: new Map(next.map((b) => [b.id, b])) };
      });
    }
  },

  openBook: async (id) => {
    set({ currentBookId: id, currentPage: "reader" });
    get().startSession(id);

    const book = get().books.find((b) => b.id === id);
    if (book && book.status === "unread") {
      const updated = { ...book, status: "reading" as const };
      await db.saveBook(updated);
      set((s) => {
        const next = s.books.map((b) => (b.id === id ? updated : b));
        return { books: next, bookMap: new Map(next.map((b) => [b.id, b])) };
      });
    }
  },

  openBookAtPage: async (bookId, page) => {
    const book = get().books.find((b) => b.id === bookId);
    if (!book) return;
    const updated = {
      ...book,
      currentPage: page,
      progress: Math.min(100, Math.round((page / book.totalPages) * 100)),
      lastReadAt: Date.now(),
    };
    await db.saveBook(updated);
    set((s) => {
      const next = s.books.map((b) => (b.id === bookId ? updated : b));
      return { books: next, bookMap: new Map(next.map((b) => [b.id, b])) };
    });
    await get().openBook(bookId);
  },

  closeBook: async (actualDurationSeconds?: number) => {
    const { currentBookId, activeSession, sessionStartTime, liveReadingSeconds, liveReadingBookId } = get();
    const bookId = currentBookId;
    const book = bookId ? get().books.find((b) => b.id === bookId) : undefined;
    const endPage = book?.currentPage || 1;

    // Capture live reading time before clearing
    let finalDuration = liveReadingSeconds;
    if (actualDurationSeconds && actualDurationSeconds > finalDuration) {
      finalDuration = actualDurationSeconds;
    }
    if (sessionStartTime && finalDuration <= 0) {
      finalDuration = Math.max(1, Math.round((Date.now() - sessionStartTime) / 1000));
    }

    console.log(`[CLOSEBOOK] bookId=${bookId} finalDuration=${finalDuration} hasActiveSession=${!!activeSession}`);

    // Navigate away IMMEDIATELY — triggers React unmount
    set({
      currentBookId: null,
      currentPage: "home" as ViewPage,
    });

    // End session — this runs after navigation so the cleanup effect
    // (which also tries to call endSession) is handled by the guard in endSession
    if (bookId && activeSession && finalDuration > 0) {
      const duration = finalDuration > 0 ? finalDuration : Math.max(1, Math.round((Date.now() - (sessionStartTime || Date.now())) / 1000));
      try {
        const completedSession = await get().endSession(bookId, endPage, duration > 0 ? duration : undefined);
        set({
          showReflectionModal: true,
          pendingReflectionSessionId: completedSession?.id || null,
          pendingReflectionBookId: bookId,
        });
      } catch (err) {
        console.error("Failed to end session:", err);
      }
    }
  },

  closeBookFinal: async () => {
    set({ currentBookId: null, currentPage: "home", activeSession: null, sessionStartTime: null, liveReadingSeconds: 0, liveReadingBookId: null });
  },

  goToPage: async (page) => {
    const { currentBookId } = get();
    if (!currentBookId) return;
    const book = get().books.find((b) => b.id === currentBookId);
    if (!book) return;

    const progress = Math.round((page / book.totalPages) * 100);
    const pagesRead = Math.max(0, page - book.currentPage);

    const updated = {
      ...book,
      currentPage: page,
      progress,
      lastReadAt: Date.now(),
      readingTime: book.readingTime,
    };

    if (progress >= 100) {
      updated.status = "finished" as const;
      updated.finishedAt = Date.now();
      updated.currentPage = book.totalPages;
      updated.progress = 100;
    }

    await db.saveBook(updated);
    set((s) => {
      const next = s.books.map((b) => (b.id === currentBookId ? updated : b));
      return {
        books: next,
        bookMap: new Map(next.map((b) => [b.id, b])),
        activeSession: s.activeSession
          ? { ...s.activeSession, endPage: page, pagesRead: s.activeSession.pagesRead + pagesRead }
          : null,
      };
    });

    const todayStr = getTodayStr();
    const existingStats = await db.getDailyStats(todayStr);
    const stats: DailyStats = existingStats || { date: todayStr, readingTime: 0, pagesRead: 0, sessionsCount: 0 };
    stats.pagesRead += pagesRead;
    stats.sessionsCount = stats.sessionsCount || 0;
    await db.saveDailyStats(stats);

    set((s) => {
      const newStats = s.dailyStats.map((ds) => (ds.date === todayStr ? stats : ds));
      if (!s.dailyStats.find((ds) => ds.date === todayStr)) {
        newStats.push(stats);
      }
      const streak = recalcStreak(newStats);
      return { dailyStats: newStats, streak };
    });
  },

  startSession: (bookId) => {
    // Temporary forensic log per spec
    console.log(`[SESSION_START] sessionId=${"<generated>"} bookId=${bookId} durationSeconds=0 durationMinutes=0 readingTime=0 liveReadingSeconds=0`);
    const session: ReadingSession = {
      id: generateId(),
      bookId,
      startedAt: Date.now(),
      endedAt: 0,
      duration: 0,
      pagesRead: 0,
      startPage: 0,
      endPage: 0,
    };
    set({
      activeSession: session,
      sessionStartTime: Date.now(),
      liveReadingSeconds: 0,
      liveReadingBookId: bookId,
    });
    console.log(`[SESSION_START] bookId=${bookId} sessionId=${session.id} at=${new Date().toISOString()}`);
  },

  /**
   * Called from the reader component every ~30 seconds to sync live reading time
   * to the store so the dashboard can show active session progress.
   */
  updateLiveReadingTime: (bookId: string, seconds: number) => {
    const state = get();
    // Only update if we're still reading the same book
    if (state.liveReadingBookId !== bookId) return;
    set({ liveReadingSeconds: seconds });
  },
   

  
  endSession: async (bookId, endPage, actualDurationSeconds) => {
    const { liveReadingSeconds } = get();
    // Temporary forensic log per spec
    const durationMinutesForLog = (actualDurationSeconds ?? liveReadingSeconds) / 60;
    console.log(`[SESSION_END] bookId=${bookId} endPage=${endPage} actualDurationSeconds=${actualDurationSeconds ?? "undefined"} durationSeconds=${actualDurationSeconds ?? liveReadingSeconds} durationMinutes=${durationMinutesForLog} readingTime=${durationMinutesForLog} liveReadingSeconds=${liveReadingSeconds}`);
    // Prevent double execution for the same sessionId.
    // ReaderPage can call endSession on unmount while closeBook() also calls it.
    const { activeSession: _activeSessionForId } = get();
    const sessionId = _activeSessionForId?.id;

    if (sessionId && __endingSessionIds.has(sessionId)) {
      console.warn(`[SESSION_END] ABORTED: duplicate endSession for sessionId=${sessionId} bookId=${bookId}`);
      return;
    }

    if (sessionId) {
      __endingSessionIds.add(sessionId);
    }

    const { activeSession, sessionStartTime } = get();
    if (!activeSession || !sessionStartTime) {
      console.warn(`[SESSION_END] ABORTED: no activeSession or sessionStartTime — session was cleared before endSession could read it. bookId=${bookId}`);
      return;
    }

    // GUARD: If this session was already ended, skip to prevent double-counting.
    // This can happen if both closeBook() and the ReaderPage cleanup effect
    // call endSession for the same session concurrently.
    if (activeSession.endedAt > 0) {
      console.warn(`[SESSION_END] ABORTED: session ${activeSession.id} already ended at ${activeSession.endedAt} — skipping duplicate. bookId=${bookId}`);
      return;
    }

    // Use the highest known duration: live reading tracker, actualDurationSeconds, or computed
    const durationSeconds = actualDurationSeconds
      ?? (liveReadingSeconds > 0 ? liveReadingSeconds : null)
      ?? Math.max(1, Math.round((Date.now() - sessionStartTime) / 1000));

    const book = get().books.find((b) => b.id === bookId);
    const startPage = book?.currentPage || 0;
    const pagesRead = Math.abs(endPage - startPage);

    const completedSession: ReadingSession = {
      ...activeSession,
      endedAt: Date.now(),
      duration: durationSeconds,
      pagesRead,
      startPage,
      endPage,
    };

    try {
      // Temporary forensic logs per spec
      const durationMinutes = durationSeconds / 60;
      console.log(`[SESSION_SAVE] sessionId=${completedSession.id} durationSeconds=${durationSeconds} durationMinutes=${durationMinutes} liveReadingSeconds=${liveReadingSeconds} readingTime=${durationMinutes}`);
      await db.saveSession(completedSession);
    } catch (e) {
      console.error("[SESSION_SAVE] FAILED to save session:", e);
    }

    // Store reading duration as fractional minutes
    const durationMinutes = durationSeconds / 60;
    console.log(`[SESSION_END] bookId=${bookId} currentPage=${endPage} durationSeconds=${durationSeconds} durationMinutes=${durationMinutes} pagesRead=${pagesRead}`);
    if (book) {
      const updated = { ...book, readingTime: book.readingTime + durationMinutes };
      try { await db.saveBook(updated); } catch (e) { console.error("Failed to save book:", e); }
    }

    const todayStr = getTodayStr();
    try {
      const existingStats = await db.getDailyStats(todayStr);
      const stats: DailyStats = existingStats || { date: todayStr, readingTime: 0, pagesRead: 0, sessionsCount: 0 };
      stats.readingTime += durationMinutes;
      stats.sessionsCount += 1;
      await db.saveDailyStats(stats);
      console.log(`[SESSION_SAVE] dailyStats saved: date=${todayStr} readingTime=${stats.readingTime} pagesRead=${stats.pagesRead} sessionsCount=${stats.sessionsCount}`);

      set((s) => {
        const newStats = s.dailyStats.map((ds) => (ds.date === todayStr ? stats : ds));
        if (!s.dailyStats.find((ds) => ds.date === todayStr)) {
          newStats.push(stats);
        }
        const newSessions = [completedSession, ...s.sessions];
        const newBooks = s.books.map((b) =>
          b.id === bookId ? { ...b, readingTime: b.readingTime + durationMinutes } : b
        );
        const streak = recalcStreak(newStats);
        return {
          dailyStats: newStats,
          sessions: newSessions,
          books: newBooks,
          bookMap: new Map(newBooks.map((b) => [b.id, b])),
          streak,
          activeSession: null,
          sessionStartTime: null,
          liveReadingSeconds: 0,
          liveReadingBookId: null,
        };
      });
    } catch (e) {
      console.error("Failed to save daily stats:", e);
      set({ activeSession: null, sessionStartTime: null, liveReadingSeconds: 0, liveReadingBookId: null });
    }

    return completedSession;
  },

  setCurrentPage: (page) => set({ currentPage: page }),
  setLibraryFilter: (filter) => set({ libraryFilter: filter }),
  setLibrarySearch: (search) => set({ librarySearch: search }),
  setLibraryView: (view) => {
    set((s) => ({ libraryView: view, settings: { ...s.settings, defaultView: view } }));
    db.saveSetting("settings", { ...get().settings, defaultView: view });
  },

  setReaderSettings: (reader) => {
    set((s) => ({ settings: { ...s.settings, reader: { ...s.settings.reader, ...reader } } }));
    db.saveSetting("settings", { ...get().settings, reader: { ...get().settings.reader, ...reader } });
  },

  setFocusHighlightId: (id) => {
    set({ focusHighlightId: id });
  },

  clearFocusHighlight: () => {
    set({ focusHighlightId: null });
  },

  /**
   * Set a reading goal. Supports multiple scopes:
   * - "global" → daily reading goal across all books
   * - "book"   → daily goal for a specific book
   * - "document" → daily goal for a specific document (same as book for now)
   */
  setGoal: async (type, target, scope = "global", bookId?, bookTitle?, bookCoverImage?) => {
    // Check if a goal with this scope+bookId already exists
    const existing = get().goals.find((g) => g.scope === scope && g.bookId === bookId);
    if (existing) {
      const updated: ReadingGoal = {
        ...existing,
        type,
        dailyTarget: target,
        updatedAt: Date.now(),
        bookTitle: bookTitle || existing.bookTitle,
        bookCoverImage: bookCoverImage || existing.bookCoverImage,
      };
      await db.saveGoal(updated);
      set((s) => {
        const newGoals = s.goals.map((g) => (g.id === updated.id ? updated : g));
        // Update legacy single goal pointer
        const globalGoal = newGoals.find((g) => g.scope === "global") || newGoals[0];
        return { goals: newGoals, goal: globalGoal || null };
      });
      return;
    }

    const goal: ReadingGoal = {
      id: generateId(),
      scope,
      type,
      dailyTarget: target,
      bookId,
      bookTitle,
      bookCoverImage,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await db.saveGoal(goal);
    set((s) => {
      const newGoals = [...s.goals, goal];
      const globalGoal = newGoals.find((g) => g.scope === "global") || newGoals[0];
      return { goals: newGoals, goal: globalGoal || null };
    });
  },

  removeGoal: async (goalId) => {
    const goal = get().goals.find((g) => g.id === goalId);
    if (!goal) return;
    // Delete from IndexedDB
    try {
      const dbModule = await import("@/lib/pdf-db");
      // Use raw indexeddb delete since db doesn't have a deleteGoal method
      const { openDB } = await import("idb");
      const database = await openDB("pdfReaderDB");
      await database.delete("goals", goalId);
      database.close();
    } catch (e) {
      console.error("Failed to delete goal:", e);
    }
    set((s) => {
      const newGoals = s.goals.filter((g) => g.id !== goalId);
      const globalGoal = newGoals.find((g) => g.scope === "global") || newGoals[0] || null;
      return { goals: newGoals, goal: globalGoal };
    });
  },

  /**
   * Compute progress for a single goal, including live session minutes.
   */
  getGoalProgress: (goal: ReadingGoal, liveExtraMinutes: number = 0): ReadingGoalProgress => {
    const { dailyStats, books } = get();
    const todayStr = getTodayStr();
    const todayStats = dailyStats.find((s) => s.date === todayStr);

    let current = 0;

    if (goal.type === "pages") {
      if (goal.scope === "global") {
        current = todayStats?.pagesRead || 0;
      } else {
        // Per-book/document: pages read for that specific book
        const bookSessions = get().sessions.filter(
          (s) => s.bookId === goal.bookId && s.startedAt >= startOfDay(new Date()).getTime()
        );
        current = bookSessions.reduce((sum, s) => sum + s.pagesRead, 0);
      }
    } else {
      // minutes goal
      if (goal.scope === "global") {
        const persistedMinutes = todayStats?.readingTime || 0;
        current = persistedMinutes + liveExtraMinutes;
      } else {
        // Per-book: reading time for that specific book
        const bookSessions = get().sessions.filter(
          (s) => s.bookId === goal.bookId
        );
        const bookMinutes = bookSessions.reduce((sum, s) => sum + s.duration / 60, 0);
        // Also check book.readingTime for the accumulated total
        const book = books.find((b) => b.id === goal.bookId);
        current = book?.readingTime || bookMinutes;
      }
    }

    const target = goal.dailyTarget;
    const percent = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
    const achieved = current >= target;

    return { goal, current, target, percent, achieved };
  },

  /**
   * Get progress for ALL goals, including live session minutes.
   */
  getAllGoalsProgress: (): ReadingGoalProgress[] => {
    const { goals, liveReadingSeconds } = get();
    const liveMinutes = liveReadingSeconds / 60;
    return goals.map((g) => get().getGoalProgress(g, liveMinutes));
  },

  reorderQueue: async (bookIds) => {
    const { books } = get();
    const updated = books.map((b) => {
      const order = bookIds.indexOf(b.id);
      return { ...b, queueOrder: order >= 0 ? order : b.queueOrder };
    });
    for (const book of updated) {
      await db.saveBook(book);
    }
    set({ books: updated });
  },

  getTodayGoalProgress: () => {
    const { goal, dailyStats, liveReadingSeconds } = get();
    if (!goal) return { current: 0, target: 0, unit: "minutes" };
    const todayStr = getTodayStr();
    const todayStats = dailyStats.find((s) => s.date === todayStr);
    const persistedMinutes = todayStats?.readingTime || 0;
    const liveMinutes = liveReadingSeconds / 60;

    // Include live reading time in the current progress
    const current = goal.type === "pages"
      ? (todayStats?.pagesRead || 0)
      : (persistedMinutes + liveMinutes);
    console.log(`[GOAL_PROGRESS] date=${todayStr} goalType=${goal.type} persistedMinutes=${persistedMinutes} liveMinutes=${liveMinutes} current=${current} target=${goal.dailyTarget}`);
    return { current, target: goal.dailyTarget, unit: goal.type };
  },

  getFilteredBooks: () => {
    const { books, libraryFilter, librarySearch } = get();
    let filtered = books;

    if (libraryFilter !== "all") {
      filtered = filtered.filter((b) => b.status === libraryFilter);
    }
    if (librarySearch.trim()) {
      const q = librarySearch.toLowerCase();
      filtered = filtered.filter(
        (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
      );
    }
    return filtered;
  },

  getCurrentlyReading: () => {
    return get()
      .books.filter((b) => b.status === "reading")
      .sort((a, b) => b.lastReadAt - a.lastReadAt);
  },

  getReadingStats: () => {
    return calcReadingStats(get().dailyStats);
  },

  getRecentSessions: () => {
    return get().sessions.slice(0, 10);
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Netflix-style Categories ───
  // ═══════════════════════════════════════════════════════════════

  getReadingNow: () => {
    return get()
      .books.filter((b) => b.status === "reading")
      .sort((a, b) => b.lastReadAt - a.lastReadAt);
  },

  getUpNext: () => {
    return get()
      .books.filter((b) => b.status === "unread")
      .sort((a, b) => a.queueOrder - b.queueOrder);
  },

  getCompletedBooks: () => {
    return get()
      .books.filter((b) => b.status === "finished")
      .sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0));
  },

  getArchivedBooks: () => {
    return get()
      .books.filter((b) => b.status === "archived")
      .sort((a, b) => b.lastReadAt - a.lastReadAt);
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Reading Debt ───
  // ═══════════════════════════════════════════════════════════════

  getReadingDebt: () => {
    const books = get().books;
    const uploaded = books.length;
    const completed = books.filter((b) => b.status === "finished").length;
    return { uploaded, completed, debt: uploaded - completed };
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Reading Momentum ───
  // ═══════════════════════════════════════════════════════════════

  getMomentum: () => {
    const { dailyStats } = get();
    const now = new Date();
    const todayStr = getTodayStr();
    const weekAgo = subDays(now, 6);
    const weekStartStr = format(weekAgo, "yyyy-MM-dd");

    let sessionsThisWeek = 0;
    let pagesThisWeek = 0;
    for (const ds of dailyStats) {
      if (ds.date >= weekStartStr && ds.date <= todayStr) {
        sessionsThisWeek += ds.sessionsCount || 0;
        pagesThisWeek += ds.pagesRead;
      }
    }

    let consecutiveDays = 0;
    const today = startOfDay(now);
    for (let i = 0; i < 30; i++) {
      const checkDate = format(subDays(today, i), "yyyy-MM-dd");
      const stat = dailyStats.find((ds) => ds.date === checkDate);
      if (stat && (stat.readingTime > 0 || stat.pagesRead > 0)) {
        consecutiveDays++;
      } else if (i > 0) {
        break;
      }
    }

    let level: "none" | "low" | "medium" | "high" = "none";
    if (sessionsThisWeek >= 6 || consecutiveDays >= 5) level = "high";
    else if (sessionsThisWeek >= 3 || consecutiveDays >= 3) level = "medium";
    else if (sessionsThisWeek >= 1 || consecutiveDays >= 1) level = "low";

    return { level, consecutiveDays, pagesThisWeek, sessionsThisWeek };
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── PDF Graveyard ───
  // ═══════════════════════════════════════════════════════════════

  getGraveyard: () => {
    const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
    return get()
      .books.filter((b) => b.lastReadAt < ninetyDaysAgo && b.status !== "archived" && b.status !== "finished")
      .sort((a, b) => a.lastReadAt - b.lastReadAt);
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Abandoned PDF Recovery ───
  // ═══════════════════════════════════════════════════════════════

  getAbandonedBooks: () => {
    const { books, dailyStats } = get();
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    return books
      .filter((b) => b.status === "reading" && b.currentPage > 0 && b.lastReadAt < sevenDaysAgo)
      .sort((a, b) => a.lastReadAt - b.lastReadAt)
      .map((book) => {
        const daysAgo = Math.floor((Date.now() - book.lastReadAt) / (1000 * 60 * 60 * 24));
        const pagesRemaining = book.totalPages - book.currentPage;

        const weekAgo = subDays(new Date(), 6);
        const weekStartStr = format(weekAgo, "yyyy-MM-dd");
        let totalMinutes = 0;
        let totalPages = 0;
        for (const ds of dailyStats) {
          if (ds.date >= weekStartStr) {
            totalMinutes += ds.readingTime;
            totalPages += ds.pagesRead;
          }
        }
        const minutesPerPage = totalPages > 0 ? totalMinutes / totalPages : 2;
        const estMinutes = Math.round(pagesRemaining * minutesPerPage);
        const hours = Math.floor(estMinutes / 60);
        const mins = estMinutes % 60;
        const estTimeRemaining = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

        return { book, daysAgo, estTimeRemaining };
      });
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Finish Predictor ───
  // ═══════════════════════════════════════════════════════════════

  getFinishPredictor: (bookId) => {
    const { books, dailyStats } = get();
    const book = books.find((b) => b.id === bookId);
    if (!book || book.status === "finished") {
      return { pagesPerDay: 0, estimatedFinishDate: null, probability: 0 };
    }

    const fourteenDaysAgo = subDays(new Date(), 13);
    const startDate = format(fourteenDaysAgo, "yyyy-MM-dd");
    let totalPagesInPeriod = 0;
    let daysActive = 0;
    for (const ds of dailyStats) {
      if (ds.date >= startDate && ds.pagesRead > 0) {
        totalPagesInPeriod += ds.pagesRead;
        daysActive++;
      }
    }
    const pagesPerDay = daysActive > 0 ? totalPagesInPeriod / 14 : 0;

    const consistencyRatio = daysActive / 14;
    const probability = Math.min(95, Math.round(consistencyRatio * 85 + Math.min(pagesPerDay / 20, 1) * 15));

    const pagesRemaining = book.totalPages - book.currentPage;
    let estimatedFinishDate: string | null = null;
    if (pagesPerDay > 0 && pagesRemaining > 0) {
      const daysToFinish = Math.ceil(pagesRemaining / pagesPerDay);
      const finishDate = new Date();
      finishDate.setDate(finishDate.getDate() + daysToFinish);
      estimatedFinishDate = format(finishDate, "MMM d");
    }

    return { pagesPerDay: Math.round(pagesPerDay * 10) / 10, estimatedFinishDate, probability };
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Reading Journey ───
  // ═══════════════════════════════════════════════════════════════

  getReadingJourney: (bookId) => {
    const { books } = get();
    const book = books.find((b) => b.id === bookId);
    if (!book) {
      return { daysSinceStart: 0, totalReadingMinutes: 0, progress: 0, pagesRemaining: 0 };
    }
    const daysSinceStart = Math.max(1, Math.floor((Date.now() - book.addedAt) / (1000 * 60 * 60 * 24)));
    return {
      daysSinceStart,
      totalReadingMinutes: book.readingTime,
      progress: book.progress,
      pagesRemaining: book.totalPages - book.currentPage,
    };
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Last Session Info ───
  // ═══════════════════════════════════════════════════════════════

  getLastSessionForBook: (bookId) => {
    const { sessions } = get();
    return sessions
      .filter((s) => s.bookId === bookId && s.endedAt > 0)
      .sort((a, b) => b.endedAt - a.endedAt)[0];
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Finish Coach ───
  // ═══════════════════════════════════════════════════════════════

  getFinishCoach: (bookId) => {
    const { books, dailyStats } = get();
    const book = books.find((b) => b.id === bookId);
    if (!book || book.status === "finished") {
      return { pagesRemaining: 0, minutesPerDay: 0, daysToFinish: 0 };
    }

    const pagesRemaining = book.totalPages - book.currentPage;

    const fourteenDaysAgo = subDays(new Date(), 13);
    const startDate = format(fourteenDaysAgo, "yyyy-MM-dd");
    let totalMinutes = 0;
    let totalPagesRead = 0;
    let daysActive = 0;
    for (const ds of dailyStats) {
      if (ds.date >= startDate) {
        totalMinutes += ds.readingTime;
        totalPagesRead += ds.pagesRead;
        if (ds.readingTime > 0) daysActive++;
      }
    }

    const minutesPerDay = daysActive > 0 ? Math.round(totalMinutes / 14) : 10;
    const pagesPerMinute = totalMinutes > 0 ? totalPagesRead / totalMinutes : 0.5;
    const pagesPerDay = minutesPerDay * pagesPerMinute;
    const daysToFinish = pagesPerDay > 0 ? Math.ceil(pagesRemaining / pagesPerDay) : 999;

    return { pagesRemaining, minutesPerDay, daysToFinish: Math.min(daysToFinish, 365) };
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Last Read Book ───
  // ═══════════════════════════════════════════════════════════════

  getLastReadBook: () => {
    const { books } = get();
    const active = books.filter((b) => b.status === "reading" || b.status === "unread");
    if (active.length === 0) return undefined;
    return active.sort((a, b) => b.lastReadAt - a.lastReadAt)[0];
  },

  // ─── Bookmark Actions ───
  toggleBookmark: async (bookId, pageNumber, label, color) => {
    const existing = get().bookmarks.find(
      (b) => b.bookId === bookId && b.pageNumber === pageNumber
    );
    if (existing) {
      await get().removeBookmark(existing.id);
    } else {
      await get().addBookmark(bookId, pageNumber, label, color);
    }
  },

  addBookmark: async (bookId, pageNumber, label, color) => {
    const id = generateId();
    const bookmarkColors = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899"];
    const bookmark: Bookmark = {
      id,
      bookId,
      pageNumber,
      label: label || "",
      createdAt: Date.now(),
      color: color || bookmarkColors[Math.floor(Math.random() * bookmarkColors.length)],
    };
    await db.saveBookmark(bookmark);
    set((s) => ({ bookmarks: [...s.bookmarks, bookmark] }));
  },

  removeBookmark: async (id) => {
    await db.deleteBookmark(id);
    set((s) => ({ bookmarks: s.bookmarks.filter((b) => b.id !== id) }));
  },

  updateBookmarkLabel: async (id, label) => {
    const bookmark = get().bookmarks.find((b) => b.id === id);
    if (!bookmark) return;
    const updated = { ...bookmark, label };
    await db.saveBookmark(updated);
    set((s) => ({
      bookmarks: s.bookmarks.map((b) => (b.id === id ? updated : b)),
    }));
  },

  isPageBookmarked: (bookId, pageNumber) => {
    return get().bookmarks.some(
      (b) => b.bookId === bookId && b.pageNumber === pageNumber
    );
  },

  getBookmarksForBook: (bookId) => {
    return get()
      .bookmarks.filter((b) => b.bookId === bookId)
      .sort((a, b) => a.pageNumber - b.pageNumber || a.createdAt - b.createdAt);
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Highlight Actions ────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════

  addHighlight: async (bookId, pageNumber, text, color, rects, style, note) => {
    const id = generateId();
    const highlight: Highlight = {
      id,
      bookId,
      pageNumber,
      text,
      color: color || "yellow",
      style: style || "highlight",
      createdAt: Date.now(),
      rects,
      note: note?.trim() || undefined,
    };

    // Render highlight in UI immediately — no delay
    set((s) => ({ highlights: [...s.highlights, highlight] }));

    // Persist to IndexedDB in background
    db.saveHighlight(highlight).catch((e) => {
      console.error("Failed to persist highlight to IndexedDB:", e);
    });

    return id;
  },

  updateHighlightColor: async (id, color) => {
    const highlight = get().highlights.find((h) => h.id === id);
    if (!highlight) return;
    const updated = { ...highlight, color };
    await db.saveHighlight(updated);
    set((s) => ({
      highlights: s.highlights.map((h) => (h.id === id ? updated : h)),
    }));
  },

  deleteHighlight: async (id) => {
    await db.deleteHighlight(id);
    set((s) => ({ highlights: s.highlights.filter((h) => h.id !== id) }));
  },

  getHighlightsForBook: (bookId) => {
    return get()
      .highlights.filter((h) => h.bookId === bookId)
      .sort((a, b) => a.pageNumber - a.pageNumber || a.createdAt - a.createdAt);
  },

  getHighlightsForPage: (bookId, pageNumber) => {
    return get().highlights.filter(
      (h) => h.bookId === bookId && h.pageNumber === pageNumber
    );
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Note Actions ─────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════

  addNote: async (bookId, pageNumber, text, type) => {
    const id = generateId();
    const note: Note = {
      id,
      bookId,
      pageNumber,
      text,
      type: type || "quick",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await db.saveNote(note);
    set((s) => ({ notes: [...s.notes, note] }));
    return id;
  },

  updateNote: async (id, text) => {
    const note = get().notes.find((n) => n.id === id);
    if (!note) return;
    const updated = { ...note, text, updatedAt: Date.now() };
    await db.saveNote(updated);
    set((s) => ({
      notes: s.notes.map((n) => (n.id === id ? updated : n)),
    }));
  },

  deleteNote: async (id) => {
    await db.deleteNote(id);
    set((s) => ({ notes: s.notes.filter((n) => n.id !== id) }));
  },

  getNotesForBook: (bookId) => {
    return get()
      .notes.filter((n) => n.bookId === bookId)
      .sort((a, b) => b.createdAt - a.createdAt);
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Reflection Actions ──────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════

  addReflection: async (bookId, sessionId, text) => {
    const id = generateId();
    const reflection: Reflection = {
      id,
      bookId,
      sessionId,
      text,
      createdAt: Date.now(),
    };
    await db.saveReflection(reflection);
    set((s) => ({ reflections: [...s.reflections, reflection] }));
  },

  deleteReflection: async (id) => {
    await db.deleteReflection(id);
    set((s) => ({ reflections: s.reflections.filter((r) => r.id !== id) }));
  },

  getReflectionsForBook: (bookId) => {
    return get()
      .reflections.filter((r) => r.bookId === bookId)
      .sort((a, b) => b.createdAt - a.createdAt);
  },

  setShowReflectionModal: (show) => {
    set({ showReflectionModal: show });
  },

  saveReflectionAndClose: async (text) => {
    const { pendingReflectionBookId, pendingReflectionSessionId } = get();
    if (text.trim() && pendingReflectionBookId && pendingReflectionSessionId) {
      await get().addReflection(pendingReflectionBookId, pendingReflectionSessionId, text.trim());
    }
    set({
      showReflectionModal: false,
      pendingReflectionSessionId: null,
      pendingReflectionBookId: null,
      currentBookId: null,
      currentPage: "home" as ViewPage,
      activeSession: null,
      sessionStartTime: null,
      liveReadingSeconds: 0,
      liveReadingBookId: null,
    });
  },

  skipReflectionAndClose: () => {
    set({
      showReflectionModal: false,
      pendingReflectionSessionId: null,
      pendingReflectionBookId: null,
      currentBookId: null,
      currentPage: "home" as ViewPage,
      activeSession: null,
      sessionStartTime: null,
      liveReadingSeconds: 0,
      liveReadingBookId: null,
    });
  },

  // ═══════════════════════════════════════════════════════════════
  // ─── Memory System Computed Helpers ──────────────────────────
  // ═══════════════════════════════════════════════════════════════

  getKnowledgeVault: () => {
    const { books, highlights, notes, bookmarks, reflections } = get();

    const bookMap = new Map<string, { notes: number; highlights: number; bookmarks: number; reflections: number }>();

    for (const book of books) {
      if (book.status === "finished" || book.status === "reading") {
        bookMap.set(book.id, { notes: 0, highlights: 0, bookmarks: 0, reflections: 0 });
      }
    }

    for (const hl of highlights) {
      const entry = bookMap.get(hl.bookId);
      if (entry) entry.highlights++;
    }
    for (const note of notes) {
      const entry = bookMap.get(note.bookId);
      if (entry) entry.notes++;
    }
    for (const bm of bookmarks) {
      const entry = bookMap.get(bm.bookId);
      if (entry) entry.bookmarks++;
    }
    for (const ref of reflections) {
      const entry = bookMap.get(ref.bookId);
      if (entry) entry.reflections++;
    }

    return books
      .filter((b) => bookMap.has(b.id))
      .map((b) => ({
        bookId: b.id,
        bookTitle: b.title,
        coverImage: b.coverImage,
        ...bookMap.get(b.id)!,
      }));
  },

  getSessionMemoryCards: () => {
    const { sessions, books, highlights, bookmarks, reflections } = get();
    const bookMap = new Map(books.map((b) => [b.id, b]));

    // Deduplicate sessions by id, keeping the latest one (highest endedAt).
    // Guards against duplicate React keys when underlying session data has
    // repeats (e.g. from storage migrations, import merges, or hydration).
    const uniqueSessions = new Map();
    for (const session of sessions) {
      if (!session.id) continue;
      const existing = uniqueSessions.get(session.id);
      if (!existing || (session.endedAt || 0) > (existing.endedAt || 0)) {
        uniqueSessions.set(session.id, session);
      }
    }

    return Array.from(uniqueSessions.values())
      .filter((s) => s.endedAt > 0 && s.duration > 0)
      .sort((a, b) => b.endedAt - a.endedAt)
      .slice(0, 20)
      .map((session) => {
        const book = bookMap.get(session.bookId);
        const sessionHighlights = highlights.filter(
          (h) => h.bookId === session.bookId && h.createdAt >= session.startedAt && h.createdAt <= session.endedAt
        ).length;
        const sessionBookmarks = bookmarks.filter(
          (bm) => bm.bookId === session.bookId && bm.createdAt >= session.startedAt && bm.createdAt <= session.endedAt
        ).length;
        const sessionReflection = reflections.find(
          (r) => r.sessionId === session.id
        );
        const date = format(session.endedAt, "MMM d");

        return {
          id: `card-${session.id}`,
          bookId: session.bookId,
          bookTitle: book?.title || "Unknown",
          coverImage: book?.coverImage || "",
          date,
          pagesRead: `${session.startPage} → ${session.endPage}`,
          duration: session.duration,
          highlights: sessionHighlights,
          bookmarks: sessionBookmarks,
          reflection: sessionReflection?.text || "",
        } satisfies SessionMemoryCard;
      });
  },

  getTimelineEvents: () => {
    const { books, sessions, highlights, notes, bookmarks, reflections } = get();
    const events: TimelineEvent[] = [];

        // Deduplicate sessions by id (keeping the latest endedAt) to avoid duplicate timeline ids.
    const uniqueSessionsMap = new Map();
    for (const session of sessions) {
      if (!session.id) continue;
      const existing = uniqueSessionsMap.get(session.id);
      if (!existing || (session.endedAt || 0) > (existing.endedAt || 0)) {
        uniqueSessionsMap.set(session.id, session);
      }
    }
    const uniqueSessions = Array.from(uniqueSessionsMap.values());

    for (const book of books) {
      if (book.status === "finished" && book.finishedAt) {
        events.push({
          id: `finished-${book.id}`,
          type: "finished_book",
          bookId: book.id,
          bookTitle: book.title,
          coverImage: book.coverImage,
          timestamp: book.finishedAt,
          description: `Finished "${book.title}"`,
          details: `${book.totalPages} pages`,
        });
      }
      events.push({
        id: `started-${book.id}`,
        type: "started_book",
        bookId: book.id,
        bookTitle: book.title,
        coverImage: book.coverImage,
        timestamp: book.addedAt,
        description: `Added "${book.title}"`,
      });
    }

    for (const session of uniqueSessions) {
      if (session.endedAt > 0 && session.pagesRead > 0) {
        const book = books.find((b) => b.id === session.bookId);
        events.push({
          id: `session-${session.id}`,
          type: "read_pages",
          bookId: session.bookId,
          bookTitle: book?.title || "Unknown",
          coverImage: book?.coverImage || "",
          timestamp: session.endedAt,
          description: `Read ${session.pagesRead} pages of "${book?.title || "Unknown"}"`,
          details: `Page ${session.startPage} → ${session.endPage} · ${session.duration} min`,
        });
      }
    }

    for (const ref of reflections) {
      const book = books.find((b) => b.id === ref.bookId);
      events.push({
        id: `reflection-${ref.id}`,
        type: "added_reflection",
        bookId: ref.bookId,
        bookTitle: book?.title || "Unknown",
        coverImage: book?.coverImage || "",
        timestamp: ref.createdAt,
        description: `Added reflection for "${book?.title || "Unknown"}"`,
        details: ref.text.substring(0, 100),
      });
    }

    for (const hl of highlights) {
      const book = books.find((b) => b.id === hl.bookId);
      events.push({
        id: `highlight-${hl.id}`,
        type: "added_highlight",
        bookId: hl.bookId,
        bookTitle: book?.title || "Unknown",
        coverImage: book?.coverImage || "",
        timestamp: hl.createdAt,
        description: `Highlighted in "${book?.title || "Unknown"}"`,
        details: `"${hl.text.substring(0, 80)}${hl.text.length > 80 ? "..." : ""}"`,
      });
    }

    for (const note of notes) {
      const book = books.find((b) => b.id === note.bookId);
      events.push({
        id: `note-${note.id}`,
        type: "added_note",
        bookId: note.bookId,
        bookTitle: book?.title || "Unknown",
        coverImage: book?.coverImage || "",
        timestamp: note.createdAt,
        description: `Added note for "${book?.title || "Unknown"}"`,
        details: `"${note.text.substring(0, 80)}${note.text.length > 80 ? "..." : ""}"`,
      });
    }

    for (const bm of bookmarks) {
      const book = books.find((b) => b.id === bm.bookId);
      events.push({
        id: `bookmark-${bm.id}`,
        type: "added_bookmark",
        bookId: bm.bookId,
        bookTitle: book?.title || "Unknown",
        coverImage: book?.coverImage || "",
        timestamp: bm.createdAt,
        description: `Bookmarked page ${bm.pageNumber} of "${book?.title || "Unknown"}"`,
      });
    }

    return events.sort((a, b) => b.timestamp - a.timestamp);
  },

  getBookTimeline: (bookId) => {
    return get().getTimelineEvents().filter((e) => e.bookId === bookId);
  },

  getDailyJournal: (date: string) => {
    const { sessions, books, highlights, notes, reflections, dailyStats } = get();
    const dayStart = new Date(date).getTime();
    const dayEnd = dayStart + 24 * 60 * 60 * 1000;

    const daySessions = sessions.filter((s) => s.startedAt >= dayStart && s.startedAt < dayEnd);
    const uniqueBookIds = new Set(daySessions.map((s) => s.bookId));
    const dayStats = dailyStats.find((ds) => ds.date === date);
    const dayHighlights = highlights.filter((h) => h.createdAt >= dayStart && h.createdAt < dayEnd);
    const dayNotes = notes.filter((n) => n.createdAt >= dayStart && n.createdAt < dayEnd);
    const dayReflections = reflections.filter((r) => r.createdAt >= dayStart && r.createdAt < dayEnd);

    return {
      booksRead: uniqueBookIds.size,
      pagesRead: dayStats?.pagesRead || 0,
      timeSpent: dayStats?.readingTime || 0,
      highlights: dayHighlights.length,
      notes: dayNotes.length,
      reflections: dayReflections.map((r) => r.text),
    };
  },

  getLifeArchiveStats: () => {
    const { books, dailyStats, highlights, notes, bookmarks, reflections } = get();

    const totalPages = books.reduce((sum, b) => sum + b.currentPage, 0);
    const totalMinutes = dailyStats.reduce((sum, ds) => sum + ds.readingTime, 0);
    const totalHours = Math.round(totalMinutes / 60);
    const readingSince = books.length > 0
      ? format(Math.min(...books.map((b) => b.addedAt)), "yyyy")
      : new Date().getFullYear().toString();

    const validBookIds = new Set(books.map((b) => b.id));
    const totalHighlights = highlights.filter((h) => validBookIds.has(h.bookId)).length;
    const totalNotes = notes.filter((n) => validBookIds.has(n.bookId)).length;
    const totalBookmarks = bookmarks.filter((bm) => validBookIds.has(bm.bookId)).length;
    const totalReflections = reflections.filter((r) => validBookIds.has(r.bookId)).length;

    return {
      totalNotes,
      totalHighlights,
      totalBookmarks,
      totalReflections,
      totalBooks: books.length,
      totalPages,
      totalHours,
      readingSince,
    };
  },
}));