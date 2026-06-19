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
  duration: number; // in seconds (raw accumulated time)
  pagesRead: number;
  startPage: number;
  endPage: number;
}

export type GoalType = "pages" | "minutes";

export type GoalScope = "global" | "book" | "document";

export interface ReadingGoal {
  id: string;
  scope: GoalScope;
  type: GoalType;
  dailyTarget: number;
  bookId?: string; // only for "book" or "document" scope
  bookTitle?: string; // display label
  bookCoverImage?: string; // display icon
  createdAt: number;
  updatedAt: number;
}

export interface ReadingGoalProgress {
  goal: ReadingGoal;
  current: number;   // in minutes (for minutes goals) or pages (for pages goals)
  target: number;
  percent: number;
  achieved: boolean;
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

export type ReadingTheme = "light" | "sepia" | "dark";
export type PageFitMode = "width" | "page" | "auto";
export type MarginMode = "none" | "narrow" | "normal" | "wide";

export interface ReaderSettings {
  theme: ReadingTheme;
  pageFit: PageFitMode;
  margins: MarginMode;
}

export interface AppSettings {
  darkMode: boolean;
  defaultView: "grid" | "list";
  reader: ReaderSettings;
}

export interface Bookmark {
  id: string;
  bookId: string;
  pageNumber: number;
  label: string; // optional label/note the user can add
  createdAt: number;
  color: string; // accent color for the bookmark ribbon
}

// ─── Reading Memory System Types ─────────────────────────────────

export interface TextRect {
  x: number;   // normalized 0-1, relative to page viewport
  y: number;
  width: number;
  height: number;
}

export interface Highlight {
  id: string;
  bookId: string;
  pageNumber: number;
  text: string;
  color: "yellow" | "green" | "blue" | "pink" | "orange" | "purple";
  style: "highlight" | "underline";
  createdAt: number;
  rects?: TextRect[];
  /** Optional note attached to this annotation — like Kindle/Moon Reader style */
  note?: string;
}

export interface Note {
  id: string;
  bookId: string;
  pageNumber: number;
  text: string;
  type: "quick" | "chapter" | "idea" | "question" | "thought";
  createdAt: number;
  updatedAt: number;
}

export interface Reflection {
  id: string;
  bookId: string;
  sessionId: string;
  text: string;
  createdAt: number;
}

export interface TimelineEvent {
  id: string;
  type: "started_book" | "read_pages" | "added_reflection" | "finished_book" | "added_bookmark" | "added_note" | "added_highlight" | "milestone";
  bookId: string;
  bookTitle: string;
  coverImage: string;
  timestamp: number;
  description: string;
  details?: string;
}

export interface SessionMemoryCard {
  id: string;
  bookId: string;
  bookTitle: string;
  coverImage: string;
  date: string;
  pagesRead: string; // e.g. "34 → 46"
  duration: number;  // seconds (session duration)
  highlights: number;
  bookmarks: number;
  reflection: string;
}

export type ViewPage = "home" | "library" | "reader" | "dashboard" | "statistics" | "settings" | "vault" | "timeline" | "calendar" | "about" | "privacy" | "terms" | "contact" | "security" | "data-ownership" | "faq" | "changelog" | "open-source" | "support";

export type LibraryFilter = "all" | "reading" | "finished" | "unread" | "archived";

export type CategoryKey = "reading" | "unread" | "finished" | "archived";

export interface CategoryConfig {
  key: CategoryKey;
  title: string;
  icon: React.ReactNode;
  emptyMessage: string;
}