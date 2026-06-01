"use client";

import { create } from "zustand";
import type {
  Book,
  ReadingSession,
  ReadingGoal,
  DailyStats,
  StreakInfo,
  AppSettings,
  ViewPage,
  LibraryFilter,
  Bookmark,
} from "@/lib/types";
import * as db from "@/lib/pdf-db";
import { format, subDays, isToday, parseISO, differenceInCalendarDays, startOfDay } from "date-fns";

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

  // Calculate best streak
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
  goal: ReadingGoal | null;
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

  // Bookmarks
  bookmarks: Bookmark[];

  // Initialization
  initialize: () => Promise<void>;

  // Book operations
  addBook: (title: string, author: string, totalPages: number, coverImage: string) => Promise<string>;
  updateBook: (book: Book) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;
  archiveBook: (id: string) => Promise<void>;

  // Reader operations
  openBook: (id: string) => Promise<void>;
  closeBook: (actualDurationMinutes?: number) => Promise<void>;
  goToPage: (page: number) => Promise<void>;
  startSession: (bookId: string) => void;
  endSession: (bookId: string, endPage: number, actualDurationMinutes?: number) => Promise<void>;

  // UI operations
  setCurrentPage: (page: ViewPage) => void;
  setLibraryFilter: (filter: LibraryFilter) => void;
  setLibrarySearch: (search: string) => void;
  setLibraryView: (view: "grid" | "list") => void;

  // Goals
  setGoal: (type: "pages" | "minutes", target: number) => Promise<void>;

  // Reorder queue
  reorderQueue: (bookIds: string[]) => Promise<void>;

  // Bookmark operations
  toggleBookmark: (bookId: string, pageNumber: number, label?: string, color?: string) => Promise<void>;
  addBookmark: (bookId: string, pageNumber: number, label?: string, color?: string) => Promise<void>;
  removeBookmark: (id: string) => Promise<void>;
  updateBookmarkLabel: (id: string, label: string) => Promise<void>;
  isPageBookmarked: (bookId: string, pageNumber: number) => boolean;
  getBookmarksForBook: (bookId: string) => Bookmark[];

  // ── Netflix-style categories ──
  getReadingNow: () => Book[];
  getUpNext: () => Book[];
  getCompletedBooks: () => Book[];
  getArchivedBooks: () => Book[];

  // ── Feature helpers ──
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
}

export const useAppStore = create<AppState>((set, get) => ({
  books: [],
  sessions: [],
  dailyStats: [],
  goal: null,
  streak: { currentStreak: 0, bestStreak: 0, lastReadingDate: "" },
  settings: { darkMode: false, defaultView: "grid" },

  currentPage: "home",
  currentBookId: null,
  libraryFilter: "all",
  librarySearch: "",
  libraryView: "grid",
  isLoading: true,

  activeSession: null,
  sessionStartTime: null,
  bookmarks: [],

  initialize: async () => {
    try {
      const [books, sessions, dailyStats, goal, settings, bookmarks] = await Promise.all([
        db.getAllBooks(),
        db.getAllSessions(),
        db.getAllDailyStats(),
        db.getCurrentGoal(),
        db.getSetting<AppSettings>("settings"),
        db.getAllBookmarks(),
      ]);

      const streak = recalcStreak(dailyStats);
      const resolvedSettings = settings || { darkMode: false, defaultView: "grid" };

      set({
        books,
        sessions,
        dailyStats,
        goal: goal || null,
        streak,
        settings: resolvedSettings,
        libraryView: resolvedSettings.defaultView,
        bookmarks,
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
    set((s) => ({ books: [book, ...s.books] }));
    return id;
  },

  updateBook: async (book) => {
    await db.saveBook(book);
    set((s) => ({
      books: s.books.map((b) => (b.id === book.id ? book : b)),
    }));
  },

  deleteBook: async (id) => {
    await db.deleteBook(id);
    set((s) => ({ books: s.books.filter((b) => b.id !== id) }));
  },

  archiveBook: async (id) => {
    const book = get().books.find((b) => b.id === id);
    if (book) {
      const updated = { ...book, status: "archived" as const };
      await db.saveBook(updated);
      set((s) => ({
        books: s.books.map((b) => (b.id === id ? updated : b)),
      }));
    }
  },

  openBook: async (id) => {
    set({ currentBookId: id, currentPage: "reader" });
    get().startSession(id);

    const book = get().books.find((b) => b.id === id);
    if (book && book.status === "unread") {
      const updated = { ...book, status: "reading" as const };
      await db.saveBook(updated);
      set((s) => ({
        books: s.books.map((b) => (b.id === id ? updated : b)),
      }));
    }
  },

  closeBook: async (actualDurationMinutes?: number) => {
    const { currentBookId, activeSession } = get();
    if (currentBookId && activeSession) {
      const book = get().books.find((b) => b.id === currentBookId);
      if (book) {
        await get().endSession(currentBookId, book.currentPage, actualDurationMinutes);
      }
    }
    set({ currentBookId: null, currentPage: "home", activeSession: null, sessionStartTime: null });
  },

  goToPage: async (page) => {
    const { currentBookId } = get();
    if (!currentBookId) return;
    const book = get().books.find((b) => b.id === currentBookId);
    if (!book) return;

    const progress = Math.round((page / book.totalPages) * 100);
    // Only count FORWARD page movement as "pages read"
    // Backward navigation (re-reading) should not inflate the count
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
    set((s) => ({
      books: s.books.map((b) => (b.id === currentBookId ? updated : b)),
      activeSession: s.activeSession
        ? { ...s.activeSession, endPage: page, pagesRead: s.activeSession.pagesRead + pagesRead }
        : null,
    }));

    // Update daily stats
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
    set({ activeSession: session, sessionStartTime: Date.now() });
  },

  endSession: async (bookId, endPage, actualDurationMinutes) => {
    const { activeSession, sessionStartTime } = get();
    if (!activeSession || !sessionStartTime) return;

    // Use actual tracked reading time if provided, otherwise fall back to wall-clock time
    const duration = actualDurationMinutes ?? Math.round((Date.now() - sessionStartTime) / 60000);
    const book = get().books.find((b) => b.id === bookId);
    const startPage = book?.currentPage || 0;
    const pagesRead = Math.abs(endPage - startPage);

    const completedSession: ReadingSession = {
      ...activeSession,
      endedAt: Date.now(),
      duration,
      pagesRead,
      startPage,
      endPage,
    };

    await db.saveSession(completedSession);

    // Update book reading time
    if (book) {
      const updated = { ...book, readingTime: book.readingTime + duration };
      await db.saveBook(updated);
    }

    // Update daily stats
    const todayStr = getTodayStr();
    const existingStats = await db.getDailyStats(todayStr);
    const stats: DailyStats = existingStats || { date: todayStr, readingTime: 0, pagesRead: 0, sessionsCount: 0 };
    stats.readingTime += duration;
    stats.sessionsCount += 1;
    await db.saveDailyStats(stats);

    set((s) => {
      const newStats = s.dailyStats.map((ds) => (ds.date === todayStr ? stats : ds));
      if (!s.dailyStats.find((ds) => ds.date === todayStr)) {
        newStats.push(stats);
      }
      const newSessions = [completedSession, ...s.sessions];
      const newBooks = s.books.map((b) =>
        b.id === bookId ? { ...b, readingTime: b.readingTime + duration } : b
      );
      const streak = recalcStreak(newStats);
      return { dailyStats: newStats, sessions: newSessions, books: newBooks, streak };
    });
  },

  setCurrentPage: (page) => set({ currentPage: page }),
  setLibraryFilter: (filter) => set({ libraryFilter: filter }),
  setLibrarySearch: (search) => set({ librarySearch: search }),
  setLibraryView: (view) => {
    set((s) => ({ libraryView: view, settings: { ...s.settings, defaultView: view } }));
    db.saveSetting("settings", { ...get().settings, defaultView: view });
  },

  setGoal: async (type, target) => {
    const goal: ReadingGoal = {
      id: generateId(),
      type,
      dailyTarget: target,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await db.saveGoal(goal);
    set({ goal });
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
    const { goal, dailyStats } = get();
    if (!goal) return { current: 0, target: 0, unit: "minutes" };
    const todayStr = getTodayStr();
    const todayStats = dailyStats.find((s) => s.date === todayStr);
    const current = goal.type === "pages" ? (todayStats?.pagesRead || 0) : (todayStats?.readingTime || 0);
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
    const { dailyStats, sessions } = get();
    const now = new Date();
    const todayStr = getTodayStr();
    const weekAgo = subDays(now, 6);
    const weekStartStr = format(weekAgo, "yyyy-MM-dd");

    // Count sessions this week and consecutive reading days
    let sessionsThisWeek = 0;
    let pagesThisWeek = 0;
    for (const ds of dailyStats) {
      if (ds.date >= weekStartStr && ds.date <= todayStr) {
        sessionsThisWeek += ds.sessionsCount || 0;
        pagesThisWeek += ds.pagesRead;
      }
    }

    // Calculate consecutive reading days (including today if active)
    let consecutiveDays = 0;
    const today = startOfDay(now);
    for (let i = 0; i < 30; i++) {
      const checkDate = format(subDays(today, i), "yyyy-MM-dd");
      const stat = dailyStats.find((ds) => ds.date === checkDate);
      if (stat && (stat.readingTime > 0 || stat.pagesRead > 0)) {
        consecutiveDays++;
      } else if (i > 0) {
        // Allow today to be not-yet-read but still count yesterday
        break;
      }
    }

    // Determine momentum level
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
    const { books, sessions, dailyStats } = get();
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    return books
      .filter((b) => b.status === "reading" && b.currentPage > 0 && b.lastReadAt < sevenDaysAgo)
      .sort((a, b) => a.lastReadAt - b.lastReadAt)
      .map((book) => {
        const daysAgo = Math.floor((Date.now() - book.lastReadAt) / (1000 * 60 * 60 * 24));
        const pagesRemaining = book.totalPages - book.currentPage;

        // Estimate time to finish based on user's average pace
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
        const minutesPerPage = totalPages > 0 ? totalMinutes / totalPages : 2; // default 2 min/page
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

    // Calculate pages/day from last 14 days of reading data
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

    // Calculate probability based on consistency
    const consistencyRatio = daysActive / 14;
    const probability = Math.min(95, Math.round(consistencyRatio * 85 + Math.min(pagesPerDay / 20, 1) * 15));

    // Estimate finish date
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
  // ─── Last Session Info (for Smart Resume) ───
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

    // Calculate average reading minutes/day from last 14 days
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

    // Minutes per active day, then pages per minute
    const minutesPerDay = daysActive > 0 ? Math.round(totalMinutes / 14) : 10; // default 10 min/day
    const pagesPerMinute = totalMinutes > 0 ? totalPagesRead / totalMinutes : 0.5; // default 0.5 pages/min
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
      .sort((a, b) => a.pageNumber - b.pageNumber);
  },
}));
