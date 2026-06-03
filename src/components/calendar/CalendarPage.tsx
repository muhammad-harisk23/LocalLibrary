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
  StickyNote,
  X,
  ImageOff,
  Flame,
  Zap,
} from "lucide-react";

// ─── Types for day detail data ──────────────────────────────────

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

interface DayDetail {
  sessions: DaySessionInfo[];
  highlights: DayHighlightInfo[];
  notes: DayNoteInfo[];
  totalTimeSpent: number;
  totalPagesRead: number;
  reflections: string[];
}

export default function CalendarPage() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const sessions = useAppStore((s) => s.sessions);
  const notes = useAppStore((s) => s.notes);
  const reflections = useAppStore((s) => s.reflections);
  const books = useAppStore((s) => s.books);
  const highlights = useAppStore((s) => s.highlights);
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

  // Build a map of date -> book IDs with reading sessions on that date
  const dayBookMap = useMemo(() => {
    const map = new Map<string, { bookId: string; coverImage: string }[]>();

    for (const session of sessions) {
      if (session.startedAt > 0) {
        const dateStr = format(new Date(session.startedAt), "yyyy-MM-dd");
        const existing = map.get(dateStr) || [];
        if (!existing.some((e) => e.bookId === session.bookId)) {
          const book = bookMap.get(session.bookId);
          existing.push({
            bookId: session.bookId,
            coverImage: book?.coverImage || "",
          });
        }
        map.set(dateStr, existing);
      }
    }

    return map;
  }, [sessions, bookMap]);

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
      if (dayBooks && dayBooks.length > 0) {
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

  // Get the book covers for a given day
  const getDayBookCovers = (day: Date): { coverImage: string; count: number } | null => {
    const dateStr = format(day, "yyyy-MM-dd");
    const dayBooks = dayBookMap.get(dateStr);
    if (!dayBooks || dayBooks.length === 0) return null;
    return {
      coverImage: dayBooks[0].coverImage,
      count: dayBooks.length,
    };
  };

  // Check if a day has any reading activity
  const hasDayActivity = (day: Date): boolean => {
    const dateStr = format(day, "yyyy-MM-dd");
    return dayBookMap.has(dateStr) || dayNoteMap.has(dateStr);
  };

  // Build detailed information for the selected date
  const selectedDayDetail = useMemo((): DayDetail | null => {
    if (!selectedDate) return null;

    const dayStartMs = startOfDay(selectedDate).getTime();
    const dayEndMs = endOfDay(selectedDate).getTime();

    const daySessions: DaySessionInfo[] = sessions
      .filter((s) => s.startedAt >= dayStartMs && s.startedAt < dayEndMs)
      .map((s) => {
        const book = bookMap.get(s.bookId);
        return {
          bookId: s.bookId,
          bookTitle: book?.title || "Unknown Book",
          bookAuthor: book?.author || "Unknown Author",
          coverImage: book?.coverImage || "",
          pagesRead: s.pagesRead,
          duration: s.duration,
          startPage: s.startPage,
          endPage: s.endPage,
        };
      });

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

    const totalTimeSpent = daySessions.reduce((sum, s) => sum + Math.round(s.duration / 60), 0);
    const totalPagesRead = daySessions.reduce((sum, s) => sum + s.pagesRead, 0);

    return {
      sessions: daySessions,
      highlights: dayHighlights,
      notes: dayNotes,
      totalTimeSpent,
      totalPagesRead,
      reflections: dayReflections,
    };
  }, [selectedDate, sessions, highlights, notes, reflections, bookMap]);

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
              <div key={`empty-${i}`} className="min-h-[64px]" />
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
                    "min-h-[64px] rounded-xl flex flex-col items-center justify-center gap-1 text-xs transition-all relative overflow-hidden",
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

                  {/* Book cover thumbnail — prominent, aesthetic */}
                  {bookCovers && bookCovers.coverImage && (
                    <div className="relative z-10 flex items-center justify-center">
                      <div
                        className="rounded-md overflow-hidden shadow-sm"
                        style={{
                          width: "28px",
                          height: "38px",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
                        }}
                      >
                        <img
                          src={bookCovers.coverImage}
                          alt=""
                          className="w-full h-full object-cover"
                          loading="lazy"
                          draggable={false}
                          onError={(e) => {
                            const el = e.target as HTMLImageElement;
                            el.parentElement!.style.display = "none";
                          }}
                        />
                      </div>
                      {bookCovers.count > 1 && (
                        <span
                          className="absolute -top-1.5 -right-2 text-[8px] font-bold text-white rounded-full min-w-[16px] h-4 flex items-center justify-center leading-none z-20 px-1"
                          style={{ backgroundColor: "#5D8E72" }}
                        >
                          {bookCovers.count}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Fallback: small green dot if no cover but has activity */}
                  {hasActivity && (!bookCovers || !bookCovers.coverImage) && (
                    <div
                      className="w-2 h-2 rounded-full relative z-10"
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
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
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
                    {(selectedDayDetail.totalPagesRead > 0 || selectedDayDetail.totalTimeSpent > 0 || selectedDayDetail.highlights.length > 0 || selectedDayDetail.notes.length > 0) && (
                      <div className="grid grid-cols-4 gap-2 mb-4">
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
                        ].map((stat) => (
                          <div
                            key={stat.label}
                            className="rounded-xl p-2.5 flex flex-col items-center gap-1"
                            style={{
                              backgroundColor: isDark ? "rgba(123,175,142,0.08)" : "rgba(93,142,114,0.05)",
                            }}
                          >
                            <stat.icon className="size-3" style={{ color: "#7BAF8E" }} />
                            <p className="text-xs font-bold tabular-nums leading-tight">{stat.value}</p>
                            <p className="text-[9px] text-muted-foreground leading-tight">{stat.label}</p>
                          </div>
                        ))}
                      </div>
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
                      !selectedDayDetail.reflections.length && (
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
