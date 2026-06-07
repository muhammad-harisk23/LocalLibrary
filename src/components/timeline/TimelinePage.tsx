"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format, isToday, isYesterday, subDays, startOfDay } from "date-fns";
import type { TimelineEvent } from "@/lib/types";
import {
  TrendingUp,
  BookOpen,
  Highlighter,
  StickyNote,
  MessageSquare,
  Bookmark,
  Trophy,
  Clock,
  Eye,
  ExternalLink,
} from "lucide-react";

type FilterTab = "all" | "sessions" | "highlights" | "notes" | "reflections" | "bookmarks";

const FILTER_TABS: { value: FilterTab; label: string; icon: React.ElementType }[] = [
  { value: "all", label: "All", icon: Eye },
  { value: "sessions", label: "Sessions", icon: Clock },
  { value: "highlights", label: "Highlights", icon: Highlighter },
  { value: "notes", label: "Notes", icon: StickyNote },
  { value: "reflections", label: "Reflections", icon: MessageSquare },
  { value: "bookmarks", label: "Bookmarks", icon: Bookmark },
];

const EVENT_TYPE_FILTER: Record<FilterTab, TimelineEvent["type"][] | null> = {
  all: null,
  sessions: ["read_pages", "started_book", "finished_book"],
  highlights: ["added_highlight"],
  notes: ["added_note"],
  reflections: ["added_reflection"],
  bookmarks: ["added_bookmark"],
};

const EVENT_ICON: Record<TimelineEvent["type"], React.ElementType> = {
  started_book: BookOpen,
  read_pages: Clock,
  added_reflection: MessageSquare,
  finished_book: Trophy,
  added_bookmark: Bookmark,
  added_note: StickyNote,
  added_highlight: Highlighter,
  milestone: Trophy,
};

const EVENT_COLOR: Record<TimelineEvent["type"], string> = {
  started_book: "#5D8E72",
  read_pages: "#4A7BA3",
  added_reflection: "#8A6FA3",
  finished_book: "#A38E4A",
  added_bookmark: "#A34A5C",
  added_note: "#4A7BA3",
  added_highlight: "#A38E4A",
  milestone: "#A34A5C",
};

function getDateGroupLabel(timestamp: number): string {
  const date = startOfDay(new Date(timestamp));
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";

  const weekAgo = subDays(new Date(), 6);
  const startOfLastWeek = startOfDay(weekAgo);
  if (date >= startOfLastWeek) return "This Week";

  return "Earlier";
}

export default function TimelinePage() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const getTimelineEvents = useAppStore((s) => s.getTimelineEvents);
  const getBookTimeline = useAppStore((s) => s.getBookTimeline);
  const books = useAppStore((s) => s.books);
  const sessions = useAppStore((s) => s.sessions);
  const highlights = useAppStore((s) => s.highlights);
  const notes = useAppStore((s) => s.notes);
  const reflections = useAppStore((s) => s.reflections);
  const bookmarks = useAppStore((s) => s.bookmarks);
  const openBook = useAppStore((s) => s.openBook);

  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);

  // Derive a list of books that are actively being read or finished
  const bookOptions = useMemo(
    () => books.filter((b) => b.status === "reading" || b.status === "finished"),
    [books]
  );

  const allEvents = useMemo(() => {
    if (selectedBookId) {
      return getBookTimeline(selectedBookId);
    }
    return getTimelineEvents();
  }, [getTimelineEvents, getBookTimeline, selectedBookId, books, sessions, highlights, notes, reflections, bookmarks]);

  const filteredEvents = useMemo(() => {
    const allowed = EVENT_TYPE_FILTER[activeFilter];
    if (!allowed) return allEvents;
    return allEvents.filter((e) => allowed.includes(e.type));
  }, [allEvents, activeFilter]);

  // Group by date label
  const groupedEvents = useMemo(() => {
    const groups: { label: string; events: TimelineEvent[] }[] = [];
    let currentLabel = "";

    for (const event of filteredEvents) {
      const label = getDateGroupLabel(event.timestamp);
      if (label !== currentLabel) {
        groups.push({ label, events: [event] });
        currentLabel = label;
      } else {
        groups[groups.length - 1].events.push(event);
      }
    }

    return groups;
  }, [filteredEvents]);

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
            <TrendingUp className="size-4.5" style={{ color: "#7BAF8E" }} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Reading Timeline</h1>
            <p className="text-sm text-muted-foreground">
              Your reading journey in chronological order
            </p>
          </div>
        </div>

        {/* Book Filter */}
        <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedBookId(null)}
            className={cn(
              "pill cursor-pointer shrink-0 transition-colors",
              !selectedBookId && "ring-1 ring-[#7BAF8E]/30 bg-[#E8F5EC] dark:bg-[#7BAF8E]/15 text-[#5D8E72] dark:text-[#7BAF8E]"
            )}
          >
            All Books
          </button>
          {bookOptions.map((book) => (
            <button
              key={book.id}
              onClick={() => setSelectedBookId(book.id)}
              className={cn(
                "pill cursor-pointer shrink-0 transition-colors truncate max-w-[150px]",
                selectedBookId === book.id && "ring-1 ring-[#7BAF8E]/30 bg-[#E8F5EC] dark:bg-[#7BAF8E]/15 text-[#5D8E72] dark:text-[#7BAF8E]"
              )}
            >
              {book.title}
            </button>
          ))}
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all",
                activeFilter === tab.value
                  ? "brand-gradient text-white shadow-sm"
                  : isDark
                    ? "bg-secondary text-muted-foreground hover:text-foreground"
                    : "bg-secondary/60 text-muted-foreground hover:text-foreground",
              )}
              onClick={() => setActiveFilter(tab.value)}
            >
              <tab.icon className="size-3" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline */}
      <ScrollArea className="flex-1 px-5 pb-8">
        {filteredEvents.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-lith rounded-xl p-8 text-center"
          >
            <div
              className="size-14 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{
                backgroundColor: isDark
                  ? "rgba(255,255,255,0.05)"
                  : "rgba(0,0,0,0.03)",
              }}
            >
              <TrendingUp className="size-6 text-muted-foreground/40" />
            </div>
            <p className="text-sm font-semibold text-muted-foreground/70">
              No events yet
            </p>
            <p className="text-xs text-muted-foreground/50 mt-1.5 max-w-[280px] mx-auto leading-relaxed">
              Start reading to see your timeline fill up with sessions, highlights,
              notes, and milestones
            </p>
          </motion.div>
        ) : (
          <div className="relative">
            {/* Vertical line */}
            <div
              className="absolute left-[15px] top-0 bottom-0 w-[2px]"
              style={{
                backgroundColor: isDark
                  ? "rgba(255,255,255,0.06)"
                  : "rgba(0,0,0,0.06)",
              }}
            />

            <div className="space-y-6">
              {groupedEvents.map((group) => (
                <div key={group.label}>
                  {/* Date label */}
                  <div className="flex items-center gap-2 mb-3 ml-8">
                    <span className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-wider">
                      {group.label}
                    </span>
                    <div
                      className="flex-1 h-px"
                      style={{
                        backgroundColor: isDark
                          ? "rgba(255,255,255,0.06)"
                          : "rgba(0,0,0,0.06)",
                      }}
                    />
                  </div>

                  {/* Events */}
                  <div className="space-y-2">
                    {group.events.map((event, idx) => {
                      const Icon = EVENT_ICON[event.type];
                      const color = EVENT_COLOR[event.type];

                      return (
                        <motion.div
                          key={event.id}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.03 }}
                          className="flex gap-3 relative"
                        >
                          {/* Dot */}
                          <div
                            className="size-[30px] rounded-full flex items-center justify-center shrink-0 z-10 mt-0.5"
                            style={{
                              backgroundColor: isDark
                                ? "#1C1C20"
                                : "#F7F7F5",
                              border: `2px solid ${color}`,
                            }}
                          >
                            <Icon
                              className="size-3"
                              style={{ color }}
                            />
                          </div>

                          {/* Card — clickable to navigate to book */}
                          <div
                            className="card-lith-interactive rounded-lg p-3 flex-1 min-w-0 cursor-pointer hover:bg-secondary/80 transition-colors group"
                            onClick={() => openBook(event.bookId)}
                          >
                            <div className="flex items-start gap-2">
                              {/* Cover thumbnail */}
                              {event.coverImage && (
                                <img
                                  src={event.coverImage}
                                  alt=""
                                  className="w-7 h-10 rounded object-cover shrink-0 shadow-sm"
                                />
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start gap-1.5">
                                  <p className="text-[12px] font-semibold leading-snug flex-1">
                                    {event.description}
                                  </p>
                                  <ExternalLink className="size-3 text-muted-foreground/30 mt-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                                {event.details && (
                                  <p className="text-[11px] text-muted-foreground/70 mt-0.5 leading-relaxed line-clamp-2">
                                    {event.details}
                                  </p>
                                )}
                                <p className="text-[10px] text-muted-foreground/50 mt-1 tabular-nums">
                                  {format(event.timestamp, "MMM d, h:mm a")}
                                </p>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
