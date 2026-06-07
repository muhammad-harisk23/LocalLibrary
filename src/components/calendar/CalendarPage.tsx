"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  subMonths,
  addMonths,
  isSameMonth,
  isToday,
  isSameDay,
  startOfDay,
  endOfDay,
  differenceInCalendarDays,
} from "date-fns";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Clock,
  Highlighter,
  X,
  ImageOff,
  Flame,
  Zap,
  Check,
  Upload,
  Trophy,
  Bookmark,
} from "lucide-react";

// ─── Types for day detail data ──────────────────────────────────

interface DayCalendarEntry {
  bookId: string;
  coverImage: string;
  title: string;
  author: string;
  uploaded: boolean;
  read: boolean;
  completed: boolean;
}

interface DaySessionInfo {
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  coverImage: string;
  pagesRead: number;
  duration: number;
  startPage: number;
  endPage: number;
}

interface DayHighlightInfo {
  id: string;
  text: string;
  color: string;
  bookTitle: string;
  pageNumber: number;
}

interface DayNoteInfo {
  id: string;
  text: string;
  type: string;
  bookTitle: string;
  pageNumber: number;
}

interface DayBookmarkInfo {
  id: string;
  bookTitle: string;
  pageNumber: number;
  label: string;
  color: string;
}

interface DayDetail {
  sessions: DaySessionInfo[];
  highlights: DayHighlightInfo[];
  notes: DayNoteInfo[];
  totalTimeSpent: number;
  totalPagesRead: number;
  reflections: string[];
  uploadedBooks: { bookId: string; bookTitle: string; bookAuthor: string; coverImage: string }[];
  completedBooks: { bookId: string; bookTitle: string; bookAuthor: string; coverImage: string }[];
  bookmarks: DayBookmarkInfo[];
}

export default function CalendarPage() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const sessions = useAppStore((s) => s.sessions);
  const notes = useAppStore((s) => s.notes);
  const reflections = useAppStore((s) => s.reflections);
  const books = useAppStore((s) => s.books);
  const highlights = useAppStore((s) => s.highlights);
  const bookmarks = useAppStore((s) => s.bookmarks);
  const streak = useAppStore((s) => s.streak);

  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  // Month navigation
  const goToPrevMonth = useCallback(
    () => setCurrentMonth((m) => subMonths(m, 1)),
    [],
  );
  const goToNextMonth = useCallback(
    () => setCurrentMonth((m) => addMonths(m, 1)),
    [],
  );

  // Calendar days for current month view
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    return eachDayOfInterval({ start: monthStart, end: monthEnd });
  }, [currentMonth]);

  // Day of week for first day (0 = Sunday)
  const firstDayOffset = useMemo(
    () => getDay(startOfMonth(currentMonth)),
    [currentMonth],
  );

  // Build a book map for quick lookups
  const bookMap = useMemo(() => {
    const map = new Map<string, { title: string; author: string; coverImage: string }>();
    for (const book of books) {
      map.set(book.id, { title: book.title, author: book.author, coverImage: book.coverImage });
    }
    return map;
  }, [books]);

  // Build a map of date -> DayCalendarEntry[]
  const dayBookMap = useMemo(() => {
    const map = new Map<string, DayCalendarEntry[]>();

    // 1. Reading events from sessions
    for (const session of sessions) {
      if (session.startedAt > 0) {
        const dateStr = format(new Date(session.startedAt), "yyyy-MM-dd");
        const existing = map.get(dateStr) || [];
        const idx = existing.findIndex((e) => e.bookId === session.bookId);
        const book = bookMap.get(session.bookId);
        if (idx >= 0) {
          existing[idx] = { ...existing[idx], read: true };
        } else {
          existing.push({
            bookId: session.bookId,
            coverImage: book?.coverImage || "",
            title: book?.title || "Unknown Book",
            author: book?.author || "Unknown Author",
            uploaded: false,
            read: true,
            completed: false,
          });
        }
        map.set(dateStr, existing);
      }
    }

    // 2. Upload events from books (books added on a date)
    for (const book of books) {
      const dateStr = format(new Date(book.addedAt), "yyyy-MM-dd");
      const existing = map.get(dateStr) || [];
      const idx = existing.findIndex((e) => e.bookId === book.id);
      if (idx >= 0) {
        existing[idx] = { ...existing[idx], uploaded: true };
      } else {
        existing.push({
          bookId: book.id,
          coverImage: book.coverImage,
          title: book.title,
          author: book.author,
          uploaded: true,
          read: false,
          completed: book.status === "finished",
        });
      }
      map.set(dateStr, existing);
    }

    // 3. Completion events from books (books finished on a date)
    for (const book of books) {
      if (book.finishedAt) {
        const dateStr = format(new Date(book.finishedAt), "yyyy-MM-dd");
        const existing = map.get(dateStr) || [];
        const idx = existing.findIndex((e) => e.bookId === book.id);
        if (idx >= 0) {
          existing[idx] = { ...existing[idx], completed: true };
        } else {
          existing.push({
            bookId: book.id,
            coverImage: book.coverImage,
            title: book.title,
            author: book.author,
            uploaded: false,
            read: false,
            completed: true,
          });
        }
        map.set(dateStr, existing);
      }
    }

    return map;
  }, [sessions, bookMap, books]);

  // Build a date -> has notes/reflections map
  const dayNoteMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const note of notes) {
      const dateStr = format(new Date(note.createdAt), "yyyy-MM-dd");
      map.set(dateStr, true);
    }
    return map;
  }, [notes]);

  // Calculate reading streak for this month
  const monthStreak = useMemo(() => {
    let currentStr = 0;
    const today = new Date();
    const checkDate = new Date(today);

    // Walk backwards from today to count consecutive reading days
    while (isSameMonth(checkDate, currentMonth) || differenceInCalendarDays(today, checkDate) >= 0) {
      const dateStr = format(checkDate, "yyyy-MM-dd");
      const dayBooks = dayBookMap.get(dateStr);
      if (dayBooks && dayBooks.some((e) => e.read || e.completed)) {
        currentStr++;
      } else if (isToday(checkDate)) {
        // Today might not have activity yet — don't break streak
      } else {
        break;
      }
      checkDate.setDate(checkDate.getDate() - 1);
      if (currentStr > 60) break; // safety
    }
    return currentStr;
  }, [currentMonth, dayBookMap]);

  // Get the book covers for a given day — returns up to 3 covers with completion status
  const getDayBookCovers = (day: Date): {
    entries: { coverImage: string; completed: boolean }[];
    totalCount: number;
  } | null => {
    const dateStr = format(day, "yyyy-MM-dd");
    const dayBooks = dayBookMap.get(dateStr);
    if (!dayBooks || dayBooks.length === 0) return null;

    // Prioritize: completed books shown first, then the rest
    const sorted = [...dayBooks].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? -1 : 1;
      return 0;
    });

    return {
      entries: sorted.slice(0, 3).map((e) => ({
        coverImage: e.coverImage,
        completed: e.completed,
      })),
      totalCount: dayBooks.length,
    };
  };

  // Check if a day has any activity
  const hasDayActivity = (day: Date): boolean => {
    const dateStr = format(day, "yyyy-MM-dd");
    return dayBookMap.has(dateStr) || dayNoteMap.has(dateStr);
  };

  // Build detailed information for the selected date
  const selectedDayDetail = useMemo((): DayDetail | null => {
    if (!selectedDate) return null;

    const dayStartMs = startOfDay(selectedDate).getTime();
    const dayEndMs = endOfDay(selectedDate).getTime();

    // Aggregate by book: merge multiple sessions for the same book on the same day
    const sessionMap = new Map<string, DaySessionInfo>();
    for (const s of sessions) {
      if (s.startedAt < dayStartMs || s.startedAt >= dayEndMs) continue;
      const book = bookMap.get(s.bookId);
      const existing = sessionMap.get(s.bookId);
      if (!existing) {
        sessionMap.set(s.bookId, {
          bookId: s.bookId,
          bookTitle: book?.title || "Unknown Book",
          bookAuthor: book?.author || "Unknown Author",
          coverImage: book?.coverImage || "",
          pagesRead: s.pagesRead,
          duration: s.duration,
          startPage: s.startPage,
          endPage: s.endPage,
        });
      } else {
        existing.pagesRead += s.pagesRead;
        existing.duration += s.duration;
        existing.startPage = Math.min(existing.startPage, s.startPage);
        existing.endPage = Math.max(existing.endPage, s.endPage);
      }
    }
    const daySessions: DaySessionInfo[] = Array.from(sessionMap.values());

    const dayHighlights: DayHighlightInfo[] = highlights
      .filter((h) => h.createdAt >= dayStartMs && h.createdAt < dayEndMs)
      .map((h) => {
        const book = bookMap.get(h.bookId);
        return {
          id: h.id,
          text: h.text,
          color: h.color,
          bookTitle: book?.title || "Unknown Book",
          pageNumber: h.pageNumber,
        };
      });

    const dayNotes: DayNoteInfo[] = notes
      .filter((n) => n.createdAt >= dayStartMs && n.createdAt < dayEndMs)
      .map((n) => {
        const book = bookMap.get(n.bookId);
        return {
          id: n.id,
          text: n.text,
          type: n.type,
          bookTitle: book?.title || "Unknown Book",
          pageNumber: n.pageNumber,
        };
      });

    const dayReflections = reflections
      .filter((r) => r.createdAt >= dayStartMs && r.createdAt < dayEndMs)
      .map((r) => r.text);

    // Upload events: books that were added on this day
    const uploadedBooks = books
      .filter((b) => b.addedAt >= dayStartMs && b.addedAt < dayEndMs)
      .map((b) => ({
        bookId: b.id,
        bookTitle: b.title,
        bookAuthor: b.author,
        coverImage: b.coverImage,
      }));

    // Completion events: books that were finished on this day
    const completedBooks = books
      .filter((b) => b.finishedAt && b.finishedAt >= dayStartMs && b.finishedAt < dayEndMs)
      .map((b) => ({
        bookId: b.id,
        bookTitle: b.title,
        bookAuthor: b.author,
        coverImage: b.coverImage,
      }));

    // Bookmarks created on this day
    const dayBookmarks: DayBookmarkInfo[] = bookmarks
      .filter((bm) => bm.createdAt >= dayStartMs && bm.createdAt < dayEndMs)
      .map((bm) => {
        const book = bookMap.get(bm.bookId);
        return {
          id: bm.id,
          bookTitle: book?.title || "Unknown Book",
          pageNumber: bm.pageNumber,
          label: bm.label,
          color: bm.color,
        };
      });

    const totalTimeSpent = daySessions.reduce((sum, s) => sum + Math.round(s.duration / 60), 0);
    const totalPagesRead = daySessions.reduce((sum, s) => sum + s.pagesRead, 0);

    return {
      sessions: daySessions,
      highlights: dayHighlights,
      notes: dayNotes,
      totalTimeSpent,
      totalPagesRead,
      reflections: dayReflections,
      uploadedBooks,
      completedBooks,
      bookmarks: dayBookmarks,
    };
  }, [selectedDate, sessions, highlights, notes, reflections, bookMap, books, bookmarks]);

  const formatTimeSpent = (minutes: number): string => {
    if (minutes === 0) return "0m";
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m}m`;
    return `${h}h ${m}m`;
  };

  const formatDurationSeconds = (seconds: number): string => {
    const m = Math.max(1, Math.round(seconds / 60));
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const rm = m % 60;
    return `${h}h ${rm}m`;
  };

  // Count total active days in this month
  const activeDaysCount = useMemo(() => {
    let count = 0;
    for (const day of calendarDays) {
      if (hasDayActivity(day)) count++;
    }
    return count;
  }, [calendarDays]);

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const colorMap: Record<string, string> = {
    yellow: "#D4A800",
    green: "#00C853",
    blue: "#1E88E5",
    pink: "#E91E63",
    orange: "#FF6D00",
    purple: "#7C4DFF",
  };

  // Completion checkmark icon — uses lucide-react Check
  const CheckIcon = ({ size = 8 }: { size?: number }) => (
    <Check className="text-white" style={{ width: size, height: size }} strokeWidth={3} />
  );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 pt-6 pb-3">
        <div className="flex items-center gap-3 mb-1">
          <div
            className="size-9 rounded-xl flex items-center justify-center"
            style={{
              backgroundColor: isDark
                ? "rgba(123,175,142,0.15)"
                : "rgba(93,142,114,0.1)",
            }}
          >
            <CalendarIcon className="size-4.5" style={{ color: "#7BAF8E" }} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Reading Calendar</h1>
            <p className="text-sm text-muted-foreground">
              Your reading journey, day by day
            </p>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1 px-5 pb-8">
        {/* Streak & Stats bar */}
        <div className="flex items-center gap-3 mb-4">
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl flex-1"
            style={{
              backgroundColor: isDark ? "rgba(123,175,142,0.1)" : "rgba(93,142,114,0.06)",
            }}
          >
            <div className="size-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: isDark ? "rgba(123,175,142,0.2)" : "rgba(93,142,114,0.12)" }}>
              <Flame className="size-3.5" style={{ color: "#E8A33E" }} />
            </div>
            <div>
              <p className="text-sm font-bold tabular-nums leading-tight">{streak.currentStreak}</p>
              <p className="text-[10px] text-muted-foreground leading-tight">Day Streak</p>
            </div>
          </div>

          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl flex-1"
            style={{
              backgroundColor: isDark ? "rgba(123,175,142,0.1)" : "rgba(93,142,114,0.06)",
            }}
          >
            <div className="size-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: isDark ? "rgba(123,175,142,0.2)" : "rgba(93,142,114,0.12)" }}>
              <Zap className="size-3.5" style={{ color: "#7BAF8E" }} />
            </div>
            <div>
              <p className="text-sm font-bold tabular-nums leading-tight">{activeDaysCount}</p>
              <p className="text-[10px] text-muted-foreground leading-tight">Active Days</p>
            </div>
          </div>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={goToPrevMonth}
            className="size-8 rounded-lg flex items-center justify-center hover:bg-muted/50 transition-colors"
          >
            <ChevronLeft className="size-4" />
          </button>
          <h2 className="text-sm font-bold tabular-nums tracking-wide">
            {format(currentMonth, "MMMM yyyy")}
          </h2>
          <button
            onClick={goToNextMonth}
            className="size-8 rounded-lg flex items-center justify-center hover:bg-muted/50 transition-colors"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        {/* Calendar Grid */}
        <div
          className="rounded-2xl p-3 sm:p-4"
          style={{
            backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "rgba(93,142,114,0.02)",
            border: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}`,
          }}
        >
          {/* Week day headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekDays.map((day) => (
              <div
                key={day}
                className="text-center text-[10px] font-semibold text-muted-foreground/50 uppercase py-1"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Empty cells for offset */}
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[64px] sm:min-h-[76px]" />
            ))}

            {/* Day cells */}
            {calendarDays.map((day) => {
              const bookCovers = getDayBookCovers(day);
              const hasActivity = hasDayActivity(day);
              const isSelected = selectedDate && isSameDay(day, selectedDate);
              const today = isToday(day);

              return (
                <button
                  key={day.toISOString()}
                  className={cn(
                    "min-h-[64px] sm:min-h-[76px] rounded-xl flex flex-col items-center justify-start gap-0.5 text-xs transition-all relative overflow-hidden py-1.5 px-1",
                    "hover:scale-[1.03] active:scale-[0.97]",
                    today && !isSelected && "ring-2 ring-[#5D8E72]/50",
                    isSelected
                      ? "ring-2 ring-[#5D8E72] shadow-md"
                      : "",
                    !hasActivity && !isSelected && !today && "text-muted-foreground/30",
                    hasActivity && !isSelected && "text-foreground",
                    today && !isSelected && "text-foreground font-bold",
                  )}
                  style={{
                    backgroundColor: isSelected
                      ? isDark ? "rgba(93,142,114,0.15)" : "rgba(93,142,114,0.1)"
                      : hasActivity
                        ? isDark ? "rgba(123,175,142,0.06)" : "rgba(93,142,114,0.05)"
                        : "transparent",
                  }}
                  onClick={() =>
                    setSelectedDate(isSelected ? null : day)
                  }
                >
                  {/* Date number */}
                  <span
                    className={cn(
                      "text-[11px] font-semibold tabular-nums leading-none relative z-10",
                      today && "text-[#5D8E72]",
                    )}
                  >
                    {format(day, "d")}
                  </span>

                  {/* Book cover thumbnails — stacked covers with visual richness */}
                  {bookCovers && bookCovers.entries.length > 0 && (
                    <div className="relative z-10 flex items-center justify-center mt-0.5">
                      <div className="flex items-end" style={{ height: "30px" }}>
                        {bookCovers.entries.map((entry, idx) => (
                          <div
                            key={idx}
                            className="relative rounded-sm overflow-hidden shadow-sm flex-shrink-0 transition-transform hover:scale-110 hover:z-20"
                            style={{
                              width: "20px",
                              height: "28px",
                              marginLeft: idx > 0 ? "-7px" : "0",
                              zIndex: bookCovers.entries.length - idx,
                              boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
                            }}
                          >
                            {entry.coverImage ? (
                              <>
                                <img
                                  src={entry.coverImage}
                                  alt=""
                                  className="w-full h-full object-cover"
                                  loading="lazy"
                                  draggable={false}
                                  onError={(e) => {
                                    const el = e.target as HTMLImageElement;
                                    if (el.parentElement) el.parentElement.style.display = "none";
                                  }}
                                />
                                {/* Completion badge — green checkmark */}
                                {entry.completed && (
                                  <div
                                    className="absolute -top-0.5 -right-0.5 size-3.5 rounded-full flex items-center justify-center shadow-sm"
                                    style={{
                                      backgroundColor: "#22C55E",
                                      boxShadow: "0 0 0 1px rgba(0,0,0,0.15)",
                                    }}
                                  >
                                    <CheckIcon size={7} />
                                  </div>
                                )}
                              </>
                            ) : (
                              <div
                                className="w-full h-full flex items-center justify-center"
                                style={{ backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }}
                              >
                                <BookOpen
                                  className="size-2.5"
                                  style={{ color: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)" }}
                                />
                              </div>
                            )}
                          </div>
                        ))}

                        {/* "+N more" badge */}
                        {bookCovers.totalCount > 3 && (
                          <span
                            className="ml-0.5 text-[8px] font-bold text-white rounded-full min-w-[14px] h-3.5 flex items-center justify-center leading-none px-1"
                            style={{ backgroundColor: "#5D8E72" }}
                          >
                            +{bookCovers.totalCount - 3}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Fallback: small green dot if no cover but has activity */}
                  {hasActivity && (!bookCovers || bookCovers.entries.length === 0) && (
                    <div
                      className="w-1.5 h-1.5 rounded-full relative z-10 mt-0.5"
                      style={{ backgroundColor: "#5D8E72", opacity: 0.6 }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Detail Panel */}
        <AnimatePresence mode="wait">
          {selectedDate && (
            <motion.div
              key={selectedDate.toISOString()}
              initial={{ opacity: 0, y: 12, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -8, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div
                className="rounded-2xl p-4 sm:p-5 mt-4"
                style={{
                  backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "rgba(93,142,114,0.02)",
                  border: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}`,
                }}
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div
                      className="size-8 rounded-lg flex items-center justify-center"
                      style={{
                        backgroundColor: isDark ? "rgba(123,175,142,0.15)" : "rgba(93,142,114,0.08)",
                      }}
                    >
                      <CalendarIcon className="size-3.5" style={{ color: "#7BAF8E" }} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">
                        {isToday(selectedDate)
                          ? "Today"
                          : format(selectedDate, "EEEE, MMM d")}
                      </h3>
                      <p className="text-[10px] text-muted-foreground">
                        {format(selectedDate, "yyyy")}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedDate(null)}
                    className="size-7 rounded-lg flex items-center justify-center hover:bg-muted/50 transition-colors text-muted-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>

                {selectedDayDetail && (
                  <>
                    {/* Stats row */}
                    {(selectedDayDetail.totalPagesRead > 0 ||
                      selectedDayDetail.totalTimeSpent > 0 ||
                      selectedDayDetail.highlights.length > 0 ||
                      selectedDayDetail.notes.length > 0 ||
                      selectedDayDetail.uploadedBooks.length > 0 ||
                      selectedDayDetail.completedBooks.length > 0 ||
                      selectedDayDetail.bookmarks.length > 0) && (
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
                        {[
                          {
                            icon: BookOpen,
                            value: String(selectedDayDetail.sessions.length),
                            label: "Sessions",
                          },
                          {
                            icon: BookOpen,
                            value: String(selectedDayDetail.totalPagesRead),
                            label: "Pages",
                          },
                          {
                            icon: Clock,
                            value: formatTimeSpent(selectedDayDetail.totalTimeSpent),
                            label: "Time",
                          },
                          {
                            icon: Highlighter,
                            value: String(selectedDayDetail.highlights.length + selectedDayDetail.notes.length),
                            label: "Notes & Hl",
                          },
                          {
                            icon: Upload,
                            value: String(selectedDayDetail.uploadedBooks.length),
                            label: "Uploaded",
                          },
                          {
                            icon: Trophy,
                            value: String(selectedDayDetail.completedBooks.length),
                            label: "Completed",
                          },
                        ].map((stat) => (
                          <div
                            key={stat.label}
                            className="rounded-xl p-2.5 flex flex-col items-center gap-1"
                            style={{
                              backgroundColor: isDark ? "rgba(123,175,142,0.08)" : "rgba(93,142,114,0.05)",
                            }}
                          >
                            <stat.icon
                              className="size-3"
                              style={{
                                color:
                                  stat.label === "Completed"
                                    ? "#22C55E"
                                    : stat.label === "Uploaded"
                                      ? "#3B82F6"
                                      : "#7BAF8E",
                              }}
                            />
                            <p className="text-xs font-bold tabular-nums leading-tight">{stat.value}</p>
                            <p className="text-[9px] text-muted-foreground leading-tight">{stat.label}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Completion Events */}
                    {selectedDayDetail.completedBooks.length > 0 && (
                      <>
                        <Separator className="opacity-30 mb-3" />
                        <div className="space-y-2 mb-3">
                          <h4 className="text-[11px] font-bold text-muted-foreground/50 uppercase tracking-wider flex items-center gap-1.5">
                            <span className="size-3.5 rounded-full bg-green-500 flex items-center justify-center">
                              <CheckIcon size={7} />
                            </span>
                            Completed Books
                          </h4>
                          {selectedDayDetail.completedBooks.map((b) => (
                            <motion.div
                              key={b.bookId}
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="flex gap-3 p-3 rounded-xl transition-colors"
                              style={{
                                backgroundColor: isDark ? "rgba(34,197,94,0.08)" : "rgba(34,197,94,0.05)",
                                border: `1px solid ${isDark ? "rgba(34,197,94,0.2)" : "rgba(34,197,94,0.15)"}`,
                              }}
                            >
                              {b.coverImage ? (
                                <div
                                  className="shrink-0 rounded-lg overflow-hidden shadow-sm relative"
                                  style={{ width: "36px", height: "48px" }}
                                >
                                  <img src={b.coverImage} alt="" className="w-full h-full object-cover" />
                                  <div className="absolute inset-0 rounded-lg border-2 border-green-500/50 pointer-events-none" />
                                  <div
                                    className="absolute -top-1 -right-1 size-4 rounded-full bg-green-500 flex items-center justify-center shadow-sm"
                                  >
                                    <CheckIcon size={8} />
                                  </div>
                                </div>
                              ) : (
                                <div
                                  className="shrink-0 w-9 h-12 rounded-lg flex items-center justify-center"
                                  style={{ backgroundColor: isDark ? "rgba(34,197,94,0.1)" : "rgba(34,197,94,0.08)" }}
                                >
                                  <Check className="size-4" style={{ color: "#22C55E" }} />
                                </div>
                              )}
                              <div className="flex-1 min-w-0 flex items-center">
                                <div>
                                  <p className="text-xs font-bold leading-tight truncate">{b.bookTitle}</p>
                                  <p className="text-[10px] text-green-500/70 leading-tight">Finished! 🎉</p>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Upload Events */}
                    {selectedDayDetail.uploadedBooks.length > 0 && (
                      <>
                        <Separator className="opacity-30 mb-3" />
                        <div className="space-y-2 mb-3">
                          <h4 className="text-[11px] font-bold text-muted-foreground/50 uppercase tracking-wider flex items-center gap-1.5">
                            <Upload className="size-3" style={{ color: "#3B82F6" }} />
                            Uploaded Books
                          </h4>
                          {selectedDayDetail.uploadedBooks.map((b) => (
                            <motion.div
                              key={b.bookId}
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="flex gap-3 p-3 rounded-xl transition-colors"
                              style={{
                                backgroundColor: isDark ? "rgba(59,130,246,0.06)" : "rgba(59,130,246,0.04)",
                                border: `1px solid ${isDark ? "rgba(59,130,246,0.12)" : "rgba(59,130,246,0.08)"}`,
                              }}
                            >
                              {b.coverImage ? (
                                <div
                                  className="shrink-0 rounded-lg overflow-hidden shadow-sm"
                                  style={{ width: "36px", height: "48px" }}
                                >
                                  <img src={b.coverImage} alt="" className="w-full h-full object-cover" />
                                </div>
                              ) : (
                                <div
                                  className="shrink-0 w-9 h-12 rounded-lg flex items-center justify-center"
                                  style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}
                                >
                                  <ImageOff className="size-3 text-muted-foreground/30" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0 flex items-center">
                                <div>
                                  <p className="text-xs font-bold leading-tight truncate">{b.bookTitle}</p>
                                  <p className="text-[10px] text-muted-foreground leading-tight">{b.bookAuthor}</p>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Book Session Cards */}
                    {selectedDayDetail.sessions.length > 0 && (
                      <>
                        <Separator className="opacity-30 mb-3" />
                        <div className="space-y-2.5 mb-1">
                          <h4 className="text-[11px] font-bold text-muted-foreground/50 uppercase tracking-wider">
                            Books Read
                          </h4>
                          {selectedDayDetail.sessions.map((session) => (
                            <motion.div
                              key={session.bookId}
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="flex gap-3 p-3 rounded-xl transition-colors"
                              style={{
                                backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                                border: `1px solid ${isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"}`,
                              }}
                            >
                              {/* Cover thumbnail */}
                              <div className="shrink-0">
                                {session.coverImage ? (
                                  <div
                                    className="rounded-lg overflow-hidden shadow-sm"
                                    style={{
                                      width: "44px",
                                      height: "60px",
                                      boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
                                    }}
                                  >
                                    <img
                                      src={session.coverImage}
                                      alt=""
                                      className="w-full h-full object-cover"
                                      draggable={false}
                                    />
                                  </div>
                                ) : (
                                  <div
                                    className="w-11 h-[60px] rounded-lg flex items-center justify-center"
                                    style={{
                                      backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)",
                                    }}
                                  >
                                    <ImageOff className="size-4 text-muted-foreground/30" />
                                  </div>
                                )}
                              </div>

                              {/* Info */}
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold leading-tight truncate">
                                  {session.bookTitle}
                                </p>
                                <p className="text-[10px] text-muted-foreground leading-tight truncate">
                                  {session.bookAuthor}
                                </p>
                                <div className="flex items-center gap-2 mt-1.5">
                                  <span
                                    className="text-[10px] tabular-nums px-1.5 py-0.5 rounded-md font-medium"
                                    style={{
                                      backgroundColor: isDark ? "rgba(123,175,142,0.1)" : "rgba(93,142,114,0.08)",
                                      color: "#5D8E72",
                                    }}
                                  >
                                    {session.pagesRead > 0
                                      ? `p.${session.startPage} → p.${session.endPage} (${session.pagesRead}p)`
                                      : "No pages recorded"}
                                  </span>
                                  {session.duration > 0 && (
                                    <span className="text-[10px] tabular-nums text-muted-foreground/60">
                                      {formatDurationSeconds(session.duration)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Bookmarks list */}
                    {selectedDayDetail.bookmarks.length > 0 && (
                      <>
                        <Separator className="opacity-30 mb-3" />
                        <div className="space-y-2 mb-1">
                          <h4 className="text-[11px] font-bold text-muted-foreground/50 uppercase tracking-wider">
                            Bookmarks ({selectedDayDetail.bookmarks.length})
                          </h4>
                          {selectedDayDetail.bookmarks.map((bm) => (
                            <div
                              key={bm.id}
                              className="rounded-xl p-3 flex items-center gap-3"
                              style={{
                                backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                                border: `1px solid ${isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"}`,
                              }}
                            >
                              <div
                                className="size-3 rounded-sm shrink-0"
                                style={{ backgroundColor: bm.color || "#eab308" }}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] leading-tight font-medium">
                                  {bm.label || `Page ${bm.pageNumber}`}
                                </p>
                                <p className="text-[9px] text-muted-foreground/40 mt-0.5 truncate">
                                  {bm.bookTitle} · p.{bm.pageNumber}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Highlights list */}
                    {selectedDayDetail.highlights.length > 0 && (
                      <>
                        <Separator className="opacity-30 mb-3" />
                        <div className="space-y-2 mb-1">
                          <h4 className="text-[11px] font-bold text-muted-foreground/50 uppercase tracking-wider">
                            Highlights ({selectedDayDetail.highlights.length})
                          </h4>
                          {selectedDayDetail.highlights.map((hl) => (
                            <div
                              key={hl.id}
                              className="rounded-xl p-3 flex gap-2.5"
                              style={{
                                backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                                borderLeft: `3px solid ${colorMap[hl.color] || "#D4A800"}`,
                              }}
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] leading-relaxed text-foreground/80 line-clamp-3 italic">
                                  &ldquo;{hl.text}&rdquo;
                                </p>
                                <p className="text-[9px] text-muted-foreground/40 mt-1.5 truncate">
                                  {hl.bookTitle} · p.{hl.pageNumber}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Notes list */}
                    {selectedDayDetail.notes.length > 0 && (
                      <>
                        <Separator className="opacity-30 mb-3" />
                        <div className="space-y-2 mb-1">
                          <h4 className="text-[11px] font-bold text-muted-foreground/50 uppercase tracking-wider">
                            Notes ({selectedDayDetail.notes.length})
                          </h4>
                          {selectedDayDetail.notes.map((note) => (
                            <div
                              key={note.id}
                              className="rounded-xl p-3"
                              style={{
                                backgroundColor: isDark ? "rgba(123,175,142,0.05)" : "rgba(93,142,114,0.03)",
                              }}
                            >
                              <p className="text-[11px] leading-relaxed text-foreground/80">
                                {note.text}
                              </p>
                              <p className="text-[9px] text-muted-foreground/40 mt-1.5 truncate">
                                {note.bookTitle} · p.{note.pageNumber} · {note.type}
                              </p>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Reflections */}
                    {selectedDayDetail.reflections.length > 0 && (
                      <>
                        <Separator className="opacity-30 mb-3" />
                        <div className="space-y-2 mb-1">
                          <h4 className="text-[11px] font-bold text-muted-foreground/50 uppercase tracking-wider">
                            Reflections
                          </h4>
                          {selectedDayDetail.reflections.map((text, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl p-3 italic"
                              style={{
                                backgroundColor: isDark ? "rgba(123,175,142,0.05)" : "rgba(93,142,114,0.03)",
                              }}
                            >
                              <p className="text-[11px] leading-relaxed text-muted-foreground/80">
                                &ldquo;{text}&rdquo;
                              </p>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Empty state */}
                    {!selectedDayDetail.sessions.length &&
                      !selectedDayDetail.highlights.length &&
                      !selectedDayDetail.notes.length &&
                      !selectedDayDetail.reflections.length &&
                      !selectedDayDetail.uploadedBooks.length &&
                      !selectedDayDetail.completedBooks.length &&
                      !selectedDayDetail.bookmarks.length && (
                        <div className="text-center py-8">
                          <div
                            className="size-14 rounded-full flex items-center justify-center mx-auto mb-3"
                            style={{
                              backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                            }}
                          >
                            <BookOpen className="size-5 text-muted-foreground/25" />
                          </div>
                          <p className="text-xs font-semibold text-muted-foreground/50">
                            No reading activity on this day
                          </p>
                          <p className="text-[10px] text-muted-foreground/35 mt-1">
                            Pick up a book to fill this day
                          </p>
                        </div>
                      )}
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </ScrollArea>
    </div>
  );
}
