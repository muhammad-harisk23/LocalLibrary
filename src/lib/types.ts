export interface Book {
  id: string;
  title: string;
  author: string;
  totalPages: number;
  currentPage: number;
  progress: number;
  coverImage: string;
  readingTime: number;
  lastReadAt: number;
  addedAt: number;
  finishedAt: number | null;
  status: "unread" | "reading" | "finished" | "archived";
  queueOrder: number;
}

export interface ReadingSession {
  id: string;
  bookId: string;
  startedAt: number;
  endedAt: number;
  duration: number;
  pagesRead: number;
  startPage: number;
  endPage: number;
}

export interface ReadingGoal {
  id: string;
  type: "pages" | "minutes";
  dailyTarget: number;
  createdAt: number;
  updatedAt: number;
}

export interface DailyStats {
  date: string;
  readingTime: number;
  pagesRead: number;
  sessionsCount: number;
}

export interface StreakInfo {
  currentStreak: number;
  bestStreak: number;
  lastReadingDate: string;
}

export interface AppSettings {
  darkMode: boolean;
  defaultView: "grid" | "list";
}

export type ViewPage = "home" | "library" | "reader" | "dashboard" | "statistics" | "settings";

export type LibraryFilter = "all" | "reading" | "finished" | "unread" | "archived";
