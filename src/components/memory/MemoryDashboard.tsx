"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  Sparkles,
  StickyNote,
  Highlighter,
  Play,
  Flame,
  Heart,
  ArrowRight,
  Clock,
  BookOpen,
  FileText,
  Bookmark,
  Layers,
  Tag,
  BarChart3,
} from "lucide-react";

// ─── Animation variants ───
const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
  },
};

// ─── Color map for highlights ───
const highlightColorMap: Record<string, string> = {
  yellow: "#FEF08A",
  green: "#BBF7D0",
  blue: "#BFDBFE",
  pink: "#FBCFE8",
};

// ─── Note type badge config ───
const noteTypeConfig: Record<
  string,
  { label: string; color: string }
> = {
  quick: { label: "Quick", color: "bg-secondary text-secondary-foreground" },
  chapter: {
    label: "Chapter",
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  },
  idea: {
    label: "Idea",
    color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
  },
  question: {
    label: "Question",
    color: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
  },
  thought: {
    label: "Thought",
    color: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  },
};

// ─── Utility: format seconds to readable string ───
function formatDuration(seconds: number): string {
  const minutes = seconds / 60;
  if (minutes < 1) return "<1 min";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// ═══════════════════════════════════════════════════════════════
// ─── MEMORY DASHBOARD WIDGETS ───
// ═══════════════════════════════════════════════════════════════
export default function MemoryDashboard() {
  // ── Store selectors ──
  const reflections = useAppStore((s) => s.reflections);
  const notes = useAppStore((s) => s.notes);
  const highlights = useAppStore((s) => s.highlights);
  const sessions = useAppStore((s) => s.sessions);
  const books = useAppStore((s) => s.books);
  const bookmarks = useAppStore((s) => s.bookmarks);
  const getLifeArchiveStats = useAppStore((s) => s.getLifeArchiveStats);
  const setCurrentPage = useAppStore((s) => s.setCurrentPage);

  // ── Early return if no data ──
  const hasData = useMemo(
    () =>
      reflections.length > 0 ||
      notes.length > 0 ||
      highlights.length > 0,
    [reflections.length, notes.length, highlights.length]
  );

  // ── Book map for lookups ──
  const bookMap = useMemo(() => {
    const map = new Map<string, { title: string; coverImage: string }>();
    for (const b of books) {
      map.set(b.id, { title: b.title, coverImage: b.coverImage });
    }
    return map;
  }, [books]);

  // ── Recent reflections (sorted desc, top 3) ──
  const recentReflections = useMemo(() => {
    return [...reflections]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 3)
      .map((r) => {
        const book = bookMap.get(r.bookId);
        return {
          id: r.id,
          text: r.text,
          bookTitle: book?.title ?? "Unknown Book",
          createdAt: r.createdAt,
        };
      });
  }, [reflections, bookMap]);

  // ── Recent notes (sorted desc, top 3) ──
  const recentNotes = useMemo(() => {
    return [...notes]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 3)
      .map((n) => {
        const book = bookMap.get(n.bookId);
        return {
          id: n.id,
          text: n.text,
          type: n.type,
          pageNumber: n.pageNumber,
          bookTitle: book?.title ?? "Unknown Book",
          createdAt: n.createdAt,
        };
      });
  }, [notes, bookMap]);

  // ── Recent highlights (sorted desc, top 3) ──
  const recentHighlights = useMemo(() => {
    return [...highlights]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 3)
      .map((h) => {
        const book = bookMap.get(h.bookId);
        return {
          id: h.id,
          text: h.text,
          color: h.color,
          bookTitle: book?.title ?? "Unknown Book",
          createdAt: h.createdAt,
        };
      });
  }, [highlights, bookMap]);

  // ── Latest session ──
  const latestSession = useMemo(() => {
    const sorted = [...sessions]
      .filter((s) => s.endedAt > 0)
      .sort((a, b) => b.endedAt - a.endedAt);
    if (sorted.length === 0) return null;
    const session = sorted[0];
    const book = bookMap.get(session.bookId);
    return {
      id: session.id,
      bookTitle: book?.title ?? "Unknown Book",
      coverImage: book?.coverImage ?? "",
      date: session.endedAt,
      pagesRead: session.pagesRead,
      duration: session.duration,
    };
  }, [sessions, bookMap]);

  // ── Most active book (most combined notes + highlights + bookmarks) ──
  const mostActiveBook = useMemo(() => {
    if (books.length === 0) return null;

    const countMap = new Map<
      string,
      { count: number; title: string; coverImage: string }
    >();

    for (const b of books) {
      countMap.set(b.id, { count: 0, title: b.title, coverImage: b.coverImage });
    }

    for (const n of notes) {
      const entry = countMap.get(n.bookId);
      if (entry) entry.count++;
    }
    for (const h of highlights) {
      const entry = countMap.get(h.bookId);
      if (entry) entry.count++;
    }
    for (const bm of bookmarks) {
      const entry = countMap.get(bm.bookId);
      if (entry) entry.count++;
    }

    let best: { id: string; count: number; title: string; coverImage: string } | null = null;
    for (const [id, data] of countMap) {
      if (data.count > 0 && (!best || data.count > best.count)) {
        best = { id, ...data };
      }
    }

    if (!best) return null;

    const bookNotes = notes.filter((n) => n.bookId === best!.id).length;
    const bookHighlights = highlights.filter((h) => h.bookId === best!.id).length;
    const bookBookmarks = bookmarks.filter((b) => b.bookId === best!.id).length;

    return {
      ...best,
      noteCount: bookNotes,
      highlightCount: bookHighlights,
      bookmarkCount: bookBookmarks,
    };
  }, [books, notes, highlights, bookmarks]);

  // ── Life archive stats ──
  const archiveStats = useMemo(() => getLifeArchiveStats(), [
    getLifeArchiveStats,
    books,
    notes,
    highlights,
    bookmarks,
    reflections,
  ]);

  if (!hasData) return null;

  return (
    <motion.div variants={container} initial="hidden" animate="show">
      {/* Section heading */}
      <motion.div variants={item} className="flex items-center gap-2.5 mt-2 mb-3">
        <Sparkles className="size-4 text-[#7BAF8E]" />
        <h2 className="text-[15px] font-semibold tracking-tight">
          Reading Memory
        </h2>
      </motion.div>

      {/* Responsive grid: 1 col mobile, 2 md, 3 lg */}
      <motion.div
        variants={item}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
      >
        {/* ═══════════════════════════════════════════════════════
            WIDGET 1: Recent Reflections
            ═══════════════════════════════════════════════════════ */}
        {recentReflections.length > 0 && (
          <motion.div variants={item} className="card-lith p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <Sparkles className="size-4 text-foreground" />
              <h3 className="text-[14px] font-semibold tracking-tight">
                Recent Reflections
              </h3>
            </div>

            <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
              {recentReflections.map((ref) => (
                <div key={ref.id} className="group">
                  <p className="text-[11px] font-medium text-[#7BAF8E] uppercase tracking-wide truncate">
                    {ref.bookTitle}
                  </p>
                  <p className="text-[13px] text-foreground leading-snug mt-0.5 line-clamp-2">
                    {ref.text}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {format(ref.createdAt, "MMM d, yyyy")}
                  </p>
                </div>
              ))}
            </div>

            <button
              className="mt-3 text-[12px] font-medium text-[#7BAF8E] hover:text-[#5D8E72] transition-colors cursor-pointer flex items-center gap-1"
              onClick={() => setCurrentPage("vault")}
            >
              View All
              <ArrowRight className="size-3" />
            </button>
          </motion.div>
        )}

        {/* ═══════════════════════════════════════════════════════
            WIDGET 2: Recent Notes
            ═══════════════════════════════════════════════════════ */}
        {recentNotes.length > 0 && (
          <motion.div variants={item} className="card-lith p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <StickyNote className="size-4 text-foreground" />
              <h3 className="text-[14px] font-semibold tracking-tight">
                Recent Notes
              </h3>
            </div>

            <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
              {recentNotes.map((note) => (
                <div key={note.id} className="group">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[11px] font-medium text-[#7BAF8E] uppercase tracking-wide truncate">
                      {note.bookTitle}
                    </p>
                    <span
                      className={cn(
                        "text-[10px] px-1.5 py-0.5 rounded-md font-medium shrink-0",
                        noteTypeConfig[note.type]?.color ??
                          noteTypeConfig.quick.color
                      )}
                    >
                      {noteTypeConfig[note.type]?.label ?? "Quick"}
                    </span>
                  </div>
                  <p className="text-[13px] text-foreground leading-snug mt-0.5 line-clamp-2">
                    {note.text}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] text-muted-foreground">
                      p. {note.pageNumber}
                    </span>
                    <span className="text-[11px] text-muted-foreground/40">
                      &middot;
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {format(note.createdAt, "MMM d")}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <button
              className="mt-3 text-[12px] font-medium text-[#7BAF8E] hover:text-[#5D8E72] transition-colors cursor-pointer flex items-center gap-1"
              onClick={() => setCurrentPage("vault")}
            >
              View All
              <ArrowRight className="size-3" />
            </button>
          </motion.div>
        )}

        {/* ═══════════════════════════════════════════════════════
            WIDGET 3: Recent Highlights
            ═══════════════════════════════════════════════════════ */}
        {recentHighlights.length > 0 && (
          <motion.div variants={item} className="card-lith p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <Highlighter className="size-4 text-foreground" />
              <h3 className="text-[14px] font-semibold tracking-tight">
                Recent Highlights
              </h3>
            </div>

            <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
              {recentHighlights.map((hl) => (
                <div key={hl.id} className="group">
                  <div className="flex items-start gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0 mt-1 border border-border/30"
                      style={{
                        backgroundColor:
                          highlightColorMap[hl.color] ?? "#FEF08A",
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-foreground leading-snug line-clamp-2">
                        {hl.text}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {hl.bookTitle}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              className="mt-3 text-[12px] font-medium text-[#7BAF8E] hover:text-[#5D8E72] transition-colors cursor-pointer flex items-center gap-1"
              onClick={() => setCurrentPage("vault")}
            >
              View All
              <ArrowRight className="size-3" />
            </button>
          </motion.div>
        )}

        {/* ═══════════════════════════════════════════════════════
            WIDGET 4: Latest Reading Session
            ═══════════════════════════════════════════════════════ */}
        {latestSession && (
          <motion.div variants={item} className="card-lith p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <Play className="size-4 text-foreground" />
              <h3 className="text-[14px] font-semibold tracking-tight">
                Latest Session
              </h3>
            </div>

            {/* Session memory card style */}
            <div className="rounded-xl border border-border bg-secondary/50 p-4">
              <div className="flex items-start gap-3">
                {/* Mini cover */}
                <div className="w-10 h-14 rounded-lg overflow-hidden bg-background shrink-0">
                  {latestSession.coverImage ? (
                    <img
                      src={latestSession.coverImage}
                      alt={latestSession.bookTitle}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen className="size-4 text-muted-foreground/20" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-foreground truncate leading-snug">
                    {latestSession.bookTitle}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {format(latestSession.date, "MMM d, yyyy")}
                  </p>
                </div>
              </div>

              {/* Stats row */}
              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border">
                <div className="flex items-center gap-1.5">
                  <FileText className="size-3 text-muted-foreground" />
                  <span className="text-[12px] text-muted-foreground">
                    {latestSession.pagesRead}{" "}
                    {latestSession.pagesRead === 1 ? "page" : "pages"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="size-3 text-muted-foreground" />
                  <span className="text-[12px] text-muted-foreground">
                    {formatDuration(latestSession.duration)}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══════════════════════════════════════════════════════
            WIDGET 5: Most Active Book
            ═══════════════════════════════════════════════════════ */}
        {mostActiveBook && (
          <motion.div variants={item} className="card-lith p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <Flame className="size-4 text-foreground" />
              <h3 className="text-[14px] font-semibold tracking-tight">
                Most Active Book
              </h3>
            </div>

            <div className="flex items-center gap-3">
              {/* Small book cover */}
              <div className="w-12 h-16 rounded-lg overflow-hidden bg-secondary shrink-0">
                {mostActiveBook.coverImage ? (
                  <img
                    src={mostActiveBook.coverImage}
                    alt={mostActiveBook.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookOpen className="size-5 text-muted-foreground/20" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-foreground truncate leading-snug">
                  {mostActiveBook.title}
                </p>

                {/* Annotation counts */}
                <div className="flex items-center gap-3 mt-2">
                  <div className="flex items-center gap-1">
                    <StickyNote className="size-3 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {mostActiveBook.noteCount}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Highlighter className="size-3 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {mostActiveBook.highlightCount}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Bookmark className="size-3 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {mostActiveBook.bookmarkCount}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══════════════════════════════════════════════════════
            WIDGET 6: Reading Life Archive Summary
            ═══════════════════════════════════════════════════════ */}
        <motion.div variants={item} className="card-lith p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <Heart className="size-4 text-[#7BAF8E]" />
            <h3 className="text-[14px] font-semibold tracking-tight">
              Your Reading Life
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Total Notes */}
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg px-3 py-2.5 border border-border">
              <StickyNote className="size-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tabular-nums leading-tight">
                  {archiveStats.totalNotes}
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
                  Notes
                </p>
              </div>
            </div>

            {/* Total Highlights */}
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg px-3 py-2.5 border border-border">
              <Highlighter className="size-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tabular-nums leading-tight">
                  {archiveStats.totalHighlights}
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
                  Highlights
                </p>
              </div>
            </div>

            {/* Total Bookmarks */}
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg px-3 py-2.5 border border-border">
              <Bookmark className="size-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tabular-nums leading-tight">
                  {archiveStats.totalBookmarks}
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
                  Bookmarks
                </p>
              </div>
            </div>

            {/* Total Reflections */}
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg px-3 py-2.5 border border-border">
              <Sparkles className="size-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tabular-nums leading-tight">
                  {archiveStats.totalReflections}
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
                  Reflections
                </p>
              </div>
            </div>

            {/* Books Finished */}
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg px-3 py-2.5 border border-border">
              <Layers className="size-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tabular-nums leading-tight">
                  {books.filter((b) => b.status === "finished").length}
                  <span className="text-[11px] text-muted-foreground font-normal">
                    /{archiveStats.totalBooks}
                  </span>
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
                  Finished
                </p>
              </div>
            </div>

            {/* Pages Read */}
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg px-3 py-2.5 border border-border">
              <FileText className="size-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tabular-nums leading-tight">
                  {archiveStats.totalPages}
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
                  Pages Read
                </p>
              </div>
            </div>

            {/* Hours Read */}
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg px-3 py-2.5 border border-border">
              <Clock className="size-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tabular-nums leading-tight">
                  {archiveStats.totalHours}h
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
                  Hours Read
                </p>
              </div>
            </div>

            {/* Reading Since */}
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg px-3 py-2.5 border border-border">
              <BarChart3 className="size-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tabular-nums leading-tight">
                  Since {archiveStats.readingSince}
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
                  Reading Since
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
