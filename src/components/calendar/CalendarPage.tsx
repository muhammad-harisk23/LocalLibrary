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
} from "date-fns";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  FileText,
  StickyNote,
  Highlighter,
  Clock,
  Trophy,
  Sparkles,
  Quote,
} from "lucide-react";

interface DayActivity {
  hasReading: boolean;
  hasNotes: boolean;
  hasMilestone: boolean;
  hasFinished: boolean;
}

export default function CalendarPage() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const dailyStats = useAppStore((s) => s.dailyStats);
  const sessions = useAppStore((s) => s.sessions);
  const notes = useAppStore((s) => s.notes);
  const reflections = useAppStore((s) => s.reflections);
  const books = useAppStore((s) => s.books);
  const getDailyJournal = useAppStore((s) => s.getDailyJournal);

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

  // Activity indicators per day
  const dayActivities = useMemo(() => {
    const activities: Map<string, DayActivity> = new Map();

    // Reading sessions
    for (const session of sessions) {
      if (session.startedAt > 0) {
        const dateStr = format(new Date(session.startedAt), "yyyy-MM-dd");
        const existing = activities.get(dateStr) || {
          hasReading: false,
          hasNotes: false,
          hasMilestone: false,
          hasFinished: false,
        };
        existing.hasReading = true;
        activities.set(dateStr, existing);
      }
    }

    // Notes
    for (const note of notes) {
      const dateStr = format(new Date(note.createdAt), "yyyy-MM-dd");
      const existing = activities.get(dateStr) || {
        hasReading: false,
        hasNotes: false,
        hasMilestone: false,
        hasFinished: false,
      };
      existing.hasNotes = true;
      activities.set(dateStr, existing);
    }

    // Finished books
    for (const book of books) {
      if (book.status === "finished" && book.finishedAt) {
        const dateStr = format(new Date(book.finishedAt), "yyyy-MM-dd");
        const existing = activities.get(dateStr) || {
          hasReading: false,
          hasNotes: false,
          hasMilestone: false,
          hasFinished: false,
        };
        existing.hasFinished = true;
        existing.hasMilestone = true;
        activities.set(dateStr, existing);
      }
    }

    return activities;
  }, [sessions, notes, books]);

  const getDayActivity = (day: Date): DayActivity | null => {
    const dateStr = format(day, "yyyy-MM-dd");
    return dayActivities.get(dateStr) || null;
  };

  // Selected day journal
  const selectedJournal = useMemo(() => {
    if (!selectedDate) return null;
    return getDailyJournal(format(selectedDate, "yyyy-MM-dd"));
  }, [selectedDate, getDailyJournal]);

  const formatTimeSpent = (minutes: number): string => {
    if (minutes === 0) return "0m";
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m}m`;
    return `${h}h ${m}m`;
  };

  // Week day names
  const weekDays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 pt-6 pb-4">
        <div className="flex items-center gap-3 mb-4">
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
              Your reading memories at a glance
            </p>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1 px-5 pb-8">
        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={goToPrevMonth}
            className="size-8 rounded-lg flex items-center justify-center hover:bg-muted/50 transition-colors"
          >
            <ChevronLeft className="size-4" />
          </button>
          <h2 className="text-sm font-bold tabular-nums">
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
        <div className="card-lith rounded-xl p-3 sm:p-4">
          {/* Week day headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekDays.map((day) => (
              <div
                key={day}
                className="text-center text-[10px] font-semibold text-muted-foreground/60 uppercase py-1"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Empty cells for offset */}
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square" />
            ))}

            {/* Day cells */}
            {calendarDays.map((day) => {
              const activity = getDayActivity(day);
              const isSelected = selectedDate && isSameDay(day, selectedDate);
              const today = isToday(day);

              return (
                <button
                  key={day.toISOString()}
                  className={cn(
                    "aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-all relative",
                    "hover:bg-muted/50",
                    today && !isSelected && "ring-1 ring-primary/30",
                    isSelected
                      ? "brand-gradient text-white shadow-sm"
                      : activity
                        ? isDark
                          ? "text-foreground"
                          : "text-foreground"
                        : "text-muted-foreground/40",
                  )}
                  onClick={() =>
                    setSelectedDate(isSelected ? null : day)
                  }
                >
                  <span className="text-[11px] font-semibold tabular-nums leading-none">
                    {format(day, "d")}
                  </span>
                  {/* Activity indicators */}
                  {activity && (
                    <div className="flex items-center gap-0.5">
                      {activity.hasReading && (
                        <span className="text-[8px] leading-none" title="Reading session">
                          📘
                        </span>
                      )}
                      {activity.hasNotes && (
                        <span className="text-[8px] leading-none" title="Notes written">
                          ✍️
                        </span>
                      )}
                      {activity.hasMilestone && (
                        <span className="text-[8px] leading-none" title="Milestone">
                          🎯
                        </span>
                      )}
                      {activity.hasFinished && (
                        <span className="text-[8px] leading-none" title="Book finished">
                          📕
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Detail */}
        <AnimatePresence mode="wait">
          {selectedDate && selectedJournal && (
            <motion.div
              key={selectedDate.toISOString()}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="card-lith rounded-xl p-4 mt-4"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold">
                  {isToday(selectedDate)
                    ? "Today"
                    : format(selectedDate, "EEEE, MMM d")}
                </h3>
                <button
                  onClick={() => setSelectedDate(null)}
                  className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                >
                  Close
                </button>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                <div
                  className="rounded-lg p-2.5 flex items-center gap-2"
                  style={{
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.04)"
                      : "rgba(0,0,0,0.02)",
                  }}
                >
                  <BookOpen className="size-3.5" style={{ color: "#5D8E72" }} />
                  <div>
                    <p className="text-sm font-bold tabular-nums">
                      {selectedJournal.booksRead}
                    </p>
                    <p className="text-[10px] text-muted-foreground">Books Read</p>
                  </div>
                </div>
                <div
                  className="rounded-lg p-2.5 flex items-center gap-2"
                  style={{
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.04)"
                      : "rgba(0,0,0,0.02)",
                  }}
                >
                  <FileText className="size-3.5" style={{ color: "#4A7BA3" }} />
                  <div>
                    <p className="text-sm font-bold tabular-nums">
                      {selectedJournal.pagesRead}
                    </p>
                    <p className="text-[10px] text-muted-foreground">Pages Read</p>
                  </div>
                </div>
                <div
                  className="rounded-lg p-2.5 flex items-center gap-2"
                  style={{
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.04)"
                      : "rgba(0,0,0,0.02)",
                  }}
                >
                  <Clock className="size-3.5" style={{ color: "#A38E4A" }} />
                  <div>
                    <p className="text-sm font-bold tabular-nums">
                      {formatTimeSpent(selectedJournal.timeSpent)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">Time Spent</p>
                  </div>
                </div>
                <div
                  className="rounded-lg p-2.5 flex items-center gap-2"
                  style={{
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.04)"
                      : "rgba(0,0,0,0.02)",
                  }}
                >
                  <Highlighter className="size-3.5" style={{ color: "#A38E4A" }} />
                  <div>
                    <p className="text-sm font-bold tabular-nums">
                      {selectedJournal.highlights}
                    </p>
                    <p className="text-[10px] text-muted-foreground">Highlights</p>
                  </div>
                </div>
                <div
                  className="rounded-lg p-2.5 flex items-center gap-2"
                  style={{
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.04)"
                      : "rgba(0,0,0,0.02)",
                  }}
                >
                  <StickyNote className="size-3.5" style={{ color: "#4A7BA3" }} />
                  <div>
                    <p className="text-sm font-bold tabular-nums">
                      {selectedJournal.notes}
                    </p>
                    <p className="text-[10px] text-muted-foreground">Notes</p>
                  </div>
                </div>
                <div
                  className="rounded-lg p-2.5 flex items-center gap-2"
                  style={{
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.04)"
                      : "rgba(0,0,0,0.02)",
                  }}
                >
                  <Quote className="size-3.5" style={{ color: "#8A6FA3" }} />
                  <div>
                    <p className="text-sm font-bold tabular-nums">
                      {selectedJournal.reflections.length}
                    </p>
                    <p className="text-[10px] text-muted-foreground">Reflections</p>
                  </div>
                </div>
              </div>

              {/* Reflections */}
              {selectedJournal.reflections.length > 0 && (
                <>
                  <Separator className="opacity-50 mb-3" />
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Sparkles className="size-3" style={{ color: "#8A6FA3" }} />
                      <span className="text-[11px] font-bold text-muted-foreground/70">
                        Reflections
                      </span>
                    </div>
                    {selectedJournal.reflections.map((text, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg p-2.5"
                        style={{
                          backgroundColor: isDark
                            ? "rgba(138,111,163,0.08)"
                            : "rgba(138,111,163,0.05)",
                        }}
                      >
                        <p className="text-[11px] font-medium leading-relaxed italic text-muted-foreground/80">
                          &ldquo;{text}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* No activity message */}
              {selectedJournal.booksRead === 0 &&
                selectedJournal.pagesRead === 0 &&
                selectedJournal.highlights === 0 &&
                selectedJournal.notes === 0 &&
                selectedJournal.reflections.length === 0 && (
                  <div className="text-center py-4">
                    <Trophy
                      className="size-5 mx-auto mb-2 text-muted-foreground/30"
                    />
                    <p className="text-xs text-muted-foreground/60">
                      No reading activity on this day
                    </p>
                  </div>
                )}

              {/* Footer note */}
              <div className="mt-3 flex items-center gap-1.5">
                <Sparkles className="size-2.5 text-muted-foreground/30" />
                <p className="text-[10px] text-muted-foreground/40">
                  No AI required. Automatically generated.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-4 justify-center">
          <div className="flex items-center gap-1">
            <span className="text-[10px]">📘</span>
            <span className="text-[10px] text-muted-foreground/60">Reading</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[10px]">✍️</span>
            <span className="text-[10px] text-muted-foreground/60">Notes</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[10px]">🎯</span>
            <span className="text-[10px] text-muted-foreground/60">Milestone</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[10px]">📕</span>
            <span className="text-[10px] text-muted-foreground/60">Finished</span>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
