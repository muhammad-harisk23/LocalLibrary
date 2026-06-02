"use client";

import { useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { format, isToday, isYesterday, differenceInDays } from "date-fns";
import {
  Flame,
  Trophy,
  Upload,
  BookOpen,
  Zap,
  Library,
  Clock,
  Target,
  ArrowRight,
  Sparkles,
  AlertTriangle,
  Skull,
  Archive,
  Trash2,
  Calendar,
  CheckCircle2,
  FileText,
  Lightbulb,
  Crosshair,
  Megaphone,
  Loader2,
  Hourglass,
  RotateCcw,
  BookMarked,
  Play,
  Sun,
  Moon,
  TrendingUp,
} from "lucide-react";
import { getPDFFile } from "@/lib/pdf-db";
import { getCachedPDFDocument, extractPageText } from "@/lib/pdf-utils";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";
import HeatmapCalendar from "@/components/shared/HeatmapCalendar";
import SmartSessionResume from "@/components/memory/SmartSessionResume";
import SessionMemoryCard from "@/components/memory/SessionMemoryCard";
import MemoryDashboard from "@/components/memory/MemoryDashboard";

// ─── Animation variants ─── Lith: clean ease-out, 0.06s stagger ───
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

// ─── Utility helpers ───
function formatLastRead(timestamp: number): string {
  if (isToday(timestamp)) return "Today";
  if (isYesterday(timestamp)) return "Yesterday";
  return format(timestamp, "MMM d");
}

function formatTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;
  return format(timestamp, "MMM d");
}

function formatTime(minutes: number): string {
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function getGreeting(): { text: string; icon: React.ReactNode } {
  const hour = new Date().getHours();
  if (hour < 12) {
    return { text: "Good morning", icon: <Sun className="size-5" /> };
  }
  if (hour < 18) {
    return { text: "Good afternoon", icon: <Sun className="size-5" /> };
  }
  return { text: "Good evening", icon: <Moon className="size-5" /> };
}

// ═══════════════════════════════════════════════════════════════
// ─── MAIN HOMEPAGE — LITH STYLE ───
// ═══════════════════════════════════════════════════════════════
export default function HomePage() {

  // ── Store selectors ──
  const books = useAppStore((s) => s.books);
  const sessions = useAppStore((s) => s.sessions);
  const streak = useAppStore((s) => s.streak);
  const goal = useAppStore((s) => s.goal);
  const dailyStats = useAppStore((s) => s.dailyStats);
  const getTodayGoalProgress = useAppStore((s) => s.getTodayGoalProgress);
  const setCurrentPage = useAppStore((s) => s.setCurrentPage);
  const openBook = useAppStore((s) => s.openBook);
  const archiveBook = useAppStore((s) => s.archiveBook);
  const deleteBook = useAppStore((s) => s.deleteBook);
  const getReadingDebt = useAppStore((s) => s.getReadingDebt);
  const getMomentum = useAppStore((s) => s.getMomentum);
  const getGraveyard = useAppStore((s) => s.getGraveyard);
  const getAbandonedBooks = useAppStore((s) => s.getAbandonedBooks);
  const getFinishPredictor = useAppStore((s) => s.getFinishPredictor);
  const getReadingJourney = useAppStore((s) => s.getReadingJourney);
  const getLastSessionForBook = useAppStore((s) => s.getLastSessionForBook);
  const getFinishCoach = useAppStore((s) => s.getFinishCoach);
  const getLastReadBook = useAppStore((s) => s.getLastReadBook);
  const getSessionMemoryCards = useAppStore((s) => s.getSessionMemoryCards);
  const highlights = useAppStore((s) => s.highlights);
  const bookmarks = useAppStore((s) => s.bookmarks);
  const reflections = useAppStore((s) => s.reflections);

  // ── Feature 8 state ──
  const [recapLoading, setRecapLoading] = useState(false);
  const [recapResult, setRecapResult] = useState<string | null>(null);
  const [recapBookId, setRecapBookId] = useState<string | null>(null);

  // ── Derived data ──
  const greeting = useMemo(() => getGreeting(), []);

  const librarySummary = useMemo(() => {
    const total = books.length;
    const finished = books.filter((b) => b.status === "finished").length;
    const inProgress = books.filter((b) => b.status === "reading").length;
    return { total, finished, inProgress };
  }, [books]);

  const lastReadBook = useMemo(() => getLastReadBook(), [books, getLastReadBook]);

  const readingBook = useMemo(
    () => books.filter((b) => b.status === "reading").sort((a, b) => b.lastReadAt - a.lastReadAt)[0],
    [books]
  );

  const journey = useMemo(
    () => (readingBook ? getReadingJourney(readingBook.id) : null),
    [readingBook, getReadingJourney, books, dailyStats]
  );

  const momentum = useMemo(() => getMomentum(), [dailyStats, streak, getMomentum]);

  const debt = useMemo(() => getReadingDebt(), [books, getReadingDebt]);

  const predictor = useMemo(
    () => (readingBook ? getFinishPredictor(readingBook.id) : null),
    [readingBook, getFinishPredictor, books, dailyStats]
  );

  const coach = useMemo(
    () => (readingBook ? getFinishCoach(readingBook.id) : null),
    [readingBook, getFinishCoach, books, dailyStats]
  );

  const abandoned = useMemo(() => getAbandonedBooks(), [books, dailyStats, getAbandonedBooks]);

  const lastSession = useMemo(
    () => (readingBook ? getLastSessionForBook(readingBook.id) : null),
    [readingBook, getLastSessionForBook, books]
  );

  const graveyard = useMemo(() => getGraveyard(), [books, getGraveyard]);

  const goalProgress = useMemo(() => getTodayGoalProgress(), [goal, dailyStats, getTodayGoalProgress]);
  const goalPercent = goalProgress.target > 0 ? Math.min(100, Math.round((goalProgress.current / goalProgress.target) * 100)) : 0;

  const hasCompletedBook = useMemo(
    () => books.some((b) => b.progress >= 100),
    [books]
  );

  const sessionCards = useMemo(() => getSessionMemoryCards(), [getSessionMemoryCards, books, sessions, highlights, bookmarks, reflections]);

  // ── Reading Timeline entries ──
  const timelineEntries = useMemo(() => {
    const entries: {
      id: string;
      type: "session" | "finished" | "started";
      bookId: string;
      bookTitle: string;
      coverImage: string;
      timestamp: number;
      pages?: number;
      startPage?: number;
      endPage?: number;
      duration?: number;
    }[] = [];

    // Build book lookup
    const bookMap = new Map<string, typeof books[number]>();
    for (const b of books) bookMap.set(b.id, b);

    // Add finished books
    for (const b of books) {
      if (b.status === "finished" && b.finishedAt) {
        entries.push({
          id: `finished-${b.id}`,
          type: "finished",
          bookId: b.id,
          bookTitle: b.title,
          coverImage: b.coverImage,
          timestamp: b.finishedAt,
        });
      }
    }

    // Add completed sessions (most recent first)
    for (const session of sessions) {
      if (session.endedAt > 0 && session.pagesRead > 0) {
        const book = bookMap.get(session.bookId);
        entries.push({
          id: `session-${session.id}`,
          type: "session",
          bookId: session.bookId,
          bookTitle: book?.title || "Unknown",
          coverImage: book?.coverImage || "",
          timestamp: session.endedAt,
          pages: session.pagesRead,
          startPage: session.startPage,
          endPage: session.endPage,
          duration: session.duration,
        });
      }
    }

    // Sort by timestamp descending and take top entries
    return entries.sort((a, b) => b.timestamp - a.timestamp).slice(0, 8);
  }, [books, sessions]);

  // ── Feature 8: Recap handler ──
  const handleRecap = useCallback(async () => {
    if (!readingBook) return;
    setRecapLoading(true);
    setRecapResult(null);
    setRecapBookId(readingBook.id);
    try {
      const pdfData = await getPDFFile(readingBook.id);
      if (!pdfData) {
        setRecapResult("Could not load PDF file from storage.");
        setRecapLoading(false);
        return;
      }
      const doc = await getCachedPDFDocument(readingBook.id, pdfData);
      const pageToExtract = Math.max(1, readingBook.currentPage);
      const extractedText = await extractPageText(doc, pageToExtract);
      if (!extractedText.trim()) {
        setRecapResult("No text found on the current page. The page might be image-based.");
        setRecapLoading(false);
        return;
      }
      const res = await fetch("/api/recap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: extractedText,
          bookTitle: readingBook.title,
          page: readingBook.currentPage,
        }),
      });
      const data = await res.json();
      setRecapResult(data.recap || data.summary || data.result || "No recap generated.");
    } catch (err: unknown) {
      console.error("Recap failed:", err);
      setRecapResult("Failed to generate recap. Please try again.");
    } finally {
      setRecapLoading(false);
    }
  }, [readingBook]);

  // ─── SVG goal ring dimensions ───
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-5"
    >
      <CelebrationAnimation show={hasCompletedBook} />

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 1: HERO / GREETING
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <div className="flex items-center gap-2.5 mb-1">
          <span className="text-muted-foreground">{greeting.icon}</span>
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-foreground">
            {greeting.text}
          </h1>
        </div>

        {books.length === 0 ? (
          <div className="card-lith p-6 md:p-8 flex flex-col items-center gap-5 text-center mt-3">
            <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center">
              <BookOpen className="size-7 text-muted-foreground/40" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <h2 className="text-lg font-semibold tracking-tight">
                Stop Collecting PDFs. Start Finishing Them.
              </h2>
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                Most people download books, PDFs, research papers they never finish. Reading OS
                helps you organize, continue, remember, and complete what you read.
              </p>
            </div>
            <button
              className="brand-gradient rounded-xl font-semibold text-[14px] py-2.5 px-6 flex items-center gap-2 transition-all cursor-pointer"
              onClick={() => setCurrentPage("library")}
            >
              <Upload className="size-4" />
              Upload Your First Book
            </button>
          </div>
        ) : (
          <p className="text-[13px] text-muted-foreground mt-1">
            You have{" "}
            <span className="font-semibold text-foreground">{librarySummary.total}</span> books
            in your library.{" "}
            <span className="font-semibold text-foreground">{librarySummary.finished}</span>{" "}
            finished.{" "}
            {librarySummary.inProgress > 0 && (
              <>
                <span className="font-semibold text-foreground">{librarySummary.inProgress}</span>{" "}
                in progress.
              </>
            )}
          </p>
        )}
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 2: CONTINUE READING — Most Important Action
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        {lastReadBook && lastReadBook.status !== "finished" ? (
          <div
            className="card-lith p-5 md:p-6 cursor-pointer group"
            onClick={() => openBook(lastReadBook.id)}
          >
            <div className="flex gap-4 md:gap-5">
              {/* Cover — large, prominent */}
              <div className="w-24 h-36 md:w-28 md:h-40 rounded-xl overflow-hidden bg-secondary shrink-0">
                {lastReadBook.coverImage ? (
                  <img
                    src={lastReadBook.coverImage}
                    alt={lastReadBook.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-card">
                    <BookOpen className="size-10 text-muted-foreground/20" />
                  </div>
                )}
              </div>

              {/* Text — right side */}
              <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
                <div>
                  <h2 className="text-base md:text-[17px] font-semibold tracking-tight truncate leading-snug">
                    {lastReadBook.title}
                  </h2>
                  <p className="text-[13px] text-muted-foreground mt-0.5">{lastReadBook.author}</p>

                  {/* Progress bar */}
                  <div className="mt-3">
                    <div className="h-1.5 bg-border rounded-full overflow-hidden">
                      <div
                        className="progress-bar-lith h-full"
                        style={{ width: `${lastReadBook.progress}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-[12px] text-muted-foreground mt-1.5 tabular-nums">
                    Page {lastReadBook.currentPage} of {lastReadBook.totalPages} &middot;{" "}
                    {lastReadBook.progress}%
                  </p>
                </div>

                {/* Last session info */}
                {(() => {
                  const lastSess = sessions
                    .filter((s) => s.bookId === lastReadBook.id && s.endedAt > 0)
                    .sort((a, b) => b.endedAt - a.endedAt)[0];
                  return lastSess ? (
                    <p className="text-[11px] text-muted-foreground mt-2">
                      Last session: {lastSess.pagesRead} pages read &middot;{" "}
                      {formatTimeAgo(lastSess.endedAt)}
                    </p>
                  ) : null;
                })()}

                <button
                  className={cn(
                    "mt-3 w-full bg-[#7BAF8E] text-white rounded-xl font-semibold text-[14px] py-2.5 px-5 transition-all flex items-center justify-center gap-2",
                    "hover:bg-[#5D8F72] active:scale-[0.98]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2",
                    "group-hover:shadow-md group-hover:shadow-[#7BAF8E]/10"
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    openBook(lastReadBook.id);
                  }}
                >
                  Continue Reading
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          </div>
        ) : lastReadBook && lastReadBook.status === "finished" ? (
          /* Finished book — clean celebration state */
          <div className="card-lith p-8 flex flex-col items-center gap-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center">
              <Trophy className="size-6 text-foreground" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Well done!</h3>
              <p className="text-[13px] text-muted-foreground mt-1">
                You finished{" "}
                <span className="font-medium text-foreground">{lastReadBook.title}</span>
              </p>
            </div>
            <button
              className="brand-gradient rounded-xl font-semibold text-[13px] py-2 px-5 flex items-center gap-1.5 cursor-pointer"
              onClick={() => setCurrentPage("library")}
            >
              <Library className="size-3.5" />
              Browse your library
            </button>
          </div>
        ) : books.length > 0 ? (
          /* Has books but none reading */
          <div className="card-lith p-10 flex flex-col items-center gap-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center">
              <BookOpen className="size-5 text-muted-foreground/40" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Pick a book to read</h3>
              <p className="text-[13px] text-muted-foreground mt-1">
                Choose from your library and start reading
              </p>
            </div>
            <button
              className="brand-gradient rounded-xl font-semibold text-[13px] py-2 px-5 flex items-center gap-1.5 cursor-pointer"
              onClick={() => setCurrentPage("library")}
            >
              <Library className="size-3.5" />
              Go to Library
            </button>
          </div>
        ) : null}
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 2b: SMART SESSION RESUME (Memory Component)
          ═══════════════════════════════════════════════════════════════ */}
      {readingBook && readingBook.status === "reading" && lastSession && (
        <motion.div variants={item}>
          <SmartSessionResume
            bookId={readingBook.id}
            bookTitle={readingBook.title}
            coverImage={readingBook.coverImage}
            onContinue={() => openBook(readingBook.id)}
          />
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 3: READING TIMELINE (NEW)
          ═══════════════════════════════════════════════════════════════ */}
      {timelineEntries.length > 0 && (
        <motion.div variants={item}>
          <div className="card-lith p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <TrendingUp className="size-4 text-foreground" />
              <h3 className="text-[14px] font-semibold tracking-tight">Reading Timeline</h3>
              <span className="pill ml-1">{timelineEntries.length} entries</span>
            </div>

            <div className="relative">
              {/* Timeline left border line */}
              <div className="absolute left-[15px] top-2 bottom-2 w-[2px] bg-border" />

              <div className="space-y-3">
                {timelineEntries.map((entry, idx) => (
                  <div key={entry.id} className="relative flex items-start gap-3 pl-1">
                    {/* Timeline dot */}
                    <div
                      className={cn(
                        "relative z-10 mt-1 w-[10px] h-[10px] rounded-full border-2 shrink-0",
                        entry.type === "finished"
                          ? "bg-[#7BAF8E] border-[#7BAF8E]"
                          : entry.type === "started"
                            ? "bg-foreground border-foreground"
                            : "bg-background border-muted-foreground"
                      )}
                    />

                    {/* Content */}
                    <div className="flex-1 min-w-0 flex items-start gap-2.5">
                      {/* Mini book cover */}
                      <div className="w-8 h-11 rounded-md overflow-hidden bg-secondary shrink-0">
                        {entry.coverImage ? (
                          <img
                            src={entry.coverImage}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <FileText className="size-2.5 text-muted-foreground/20" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 pt-px">
                        <p className="text-[13px] text-foreground leading-snug">
                          {entry.type === "finished" && (
                            <>
                              Finished{" "}
                              <span className="font-semibold">{entry.bookTitle}</span>
                            </>
                          )}
                          {entry.type === "session" && (
                            <>
                              Read{" "}
                              <span className="font-semibold tabular-nums">
                                {entry.pages} page{entry.pages !== 1 ? "s" : ""}
                              </span>{" "}
                              of <span className="font-semibold">{entry.bookTitle}</span>
                            </>
                          )}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[11px] text-muted-foreground">
                            {formatTimeAgo(entry.timestamp)}
                          </span>
                          {entry.type === "session" && entry.duration > 0 && (
                            <>
                              <span className="text-[11px] text-muted-foreground/40">&middot;</span>
                              <span className="text-[11px] text-muted-foreground">
                                {formatTime(entry.duration)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Action icon for the entry */}
                      {entry.type === "finished" && (
                        <Trophy className="size-3.5 text-[#7BAF8E] mt-1 shrink-0" />
                      )}
                      {entry.type === "session" && (
                        <Play className="size-3 text-muted-foreground/40 mt-1.5 shrink-0" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 3b: READING SESSIONS (Session Memory Cards)
          ═══════════════════════════════════════════════════════════════ */}
      {sessionCards.length > 0 && (
        <motion.div variants={item}>
          <div className="card-lith p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <BookOpen className="size-4 text-foreground" />
              <h3 className="text-[14px] font-semibold tracking-tight">Recent Sessions</h3>
              <span className="pill ml-1">{sessionCards.length} sessions</span>
            </div>
            <div className="space-y-2">
              {sessionCards.slice(0, 5).map((card) => (
                <SessionMemoryCard key={card.id} card={card} onClick={() => openBook(card.bookId)} />
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 4: MOMENTUM + DEBT (side by side)
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* ── Reading Momentum ── */}
        <div className="card-lith p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <Flame className="size-4 text-foreground" />
            <h3 className="text-[14px] font-semibold tracking-tight">Reading Momentum</h3>
            <span className="ml-auto">
              {momentum.level === "none" && <span className="pill pill-orange">None</span>}
              {momentum.level === "low" && <span className="pill pill-orange">Low</span>}
              {momentum.level === "medium" && <span className="pill pill-blue">Medium</span>}
              {momentum.level === "high" && <span className="pill pill-green">Excellent</span>}
            </span>
          </div>

          {/* 4-segment momentum bar */}
          <div className="flex gap-1.5 mb-3">
            {[
              { color: "bg-gray-300 dark:bg-gray-600", activeLevel: "none" },
              { color: "bg-yellow-400 dark:bg-yellow-500", activeLevel: "low" },
              { color: "bg-teal-400 dark:bg-teal-500", activeLevel: "medium" },
              { color: "bg-green-500 dark:bg-green-400", activeLevel: "high" },
            ].map((seg, i) => {
              const levelOrder = ["none", "low", "medium", "high"];
              const isActive = levelOrder.indexOf(momentum.level) >= levelOrder.indexOf(seg.activeLevel);
              return (
                <div
                  key={i}
                  className={cn(
                    "h-2 flex-1 rounded-full transition-colors",
                    isActive ? seg.color : "bg-secondary"
                  )}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[12px] text-muted-foreground">
            <span className="font-medium tabular-nums">
              {momentum.consecutiveDays} consecutive day{momentum.consecutiveDays !== 1 ? "s" : ""}
            </span>
            <span className="font-medium tabular-nums">
              {momentum.pagesThisWeek} pages this week
            </span>
          </div>

          <p className="text-[12px] text-muted-foreground mt-2 italic">
            {momentum.level === "none" && "Start a session to build momentum"}
            {momentum.level === "low" && "Warming up — keep going!"}
            {momentum.level === "medium" && "You are building a habit"}
            {momentum.level === "high" && "On fire — do not break the streak!"}
          </p>
        </div>

        {/* ── Reading Debt ── */}
        <div className="card-lith p-5">
          <div className="flex items-center gap-2.5 mb-4">
            {debt.debt === 0 ? (
              <CheckCircle2 className="size-4 text-green-500" />
            ) : (
              <AlertTriangle
                className={cn(
                  "size-4",
                  debt.debt <= 3 ? "text-yellow-500" : "text-red-500"
                )}
              />
            )}
            <h3 className="text-[14px] font-semibold tracking-tight">Reading Debt</h3>
          </div>

          {debt.debt === 0 ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <CheckCircle2 className="size-6 text-green-500" />
              <p className="text-[14px] font-semibold text-green-600 dark:text-green-400">
                All caught up!
              </p>
              <p className="text-[12px] text-muted-foreground">
                Every uploaded book has been finished
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-secondary rounded-xl p-3 border border-border">
                <p className="text-[18px] font-semibold tabular-nums">{debt.uploaded}</p>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide mt-0.5">
                  Uploaded
                </p>
              </div>
              <div className="bg-secondary rounded-xl p-3 border border-border">
                <p className="text-[18px] font-semibold tabular-nums">{debt.completed}</p>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide mt-0.5">
                  Completed
                </p>
              </div>
              <div className="bg-secondary rounded-xl p-3 border border-border">
                <p className="text-[18px] font-semibold tabular-nums">{debt.debt}</p>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide mt-0.5">
                  Debt
                </p>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 5: READING ACTIVITY CALENDAR (Heatmap)
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <div className="card-lith p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <Calendar className="size-4 text-foreground" />
            <h3 className="text-[14px] font-semibold tracking-tight">Reading Activity</h3>
            {streak.currentStreak > 0 && (
              <span className="pill pill-green ml-1">
                <Flame className="size-3" />
                {streak.currentStreak} day streak
              </span>
            )}
          </div>
          <HeatmapCalendar dailyStats={dailyStats} days={120} />
        </div>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 6: FINISH PREDICTOR + FINISH COACH (side by side)
          ═══════════════════════════════════════════════════════════════ */}
      {readingBook && readingBook.status === "reading" && predictor && coach && (
        <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* ── Finish Predictor ── */}
          <div className="card-lith p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <Crosshair className="size-4 text-foreground" />
              <h3 className="text-[14px] font-semibold tracking-tight">Finish Predictor</h3>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted-foreground">Pace</span>
                <span className="font-semibold tabular-nums">
                  {predictor.pagesPerDay > 0
                    ? `${predictor.pagesPerDay} pages/day`
                    : "No data yet"}
                </span>
              </div>

              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted-foreground">Est. finish</span>
                <span className="font-semibold">
                  {predictor.estimatedFinishDate ?? "Keep reading to predict"}
                </span>
              </div>

              {predictor.pagesPerDay > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-[12px]">Probability</span>
                  <span
                    className={cn(
                      "pill",
                      predictor.probability >= 60 && "pill-green",
                      predictor.probability >= 30 &&
                        predictor.probability < 60 &&
                        "pill-orange",
                      predictor.probability < 30 && "pill-orange"
                    )}
                  >
                    {predictor.probability}%
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* ── Finish Coach ── */}
          <div className="card-lith p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <Megaphone className="size-4 text-foreground" />
              <h3 className="text-[14px] font-semibold tracking-tight">Finish Coach</h3>
            </div>

            <div className="space-y-3">
              <p className="text-[14px] text-foreground leading-relaxed">
                <span className="font-semibold tabular-nums">{coach.pagesRemaining}</span>{" "}
                {coach.pagesRemaining === 1 ? "page" : "pages"} left. At{" "}
                <span className="font-semibold tabular-nums">{coach.minutesPerDay}</span>{" "}
                min/day, finish in{" "}
                <span className="font-semibold tabular-nums">
                  {coach.daysToFinish >= 365
                    ? "a while"
                    : `${coach.daysToFinish} day${coach.daysToFinish !== 1 ? "s" : ""}`}
                </span>
                .
              </p>
              <div className="flex items-center gap-2">
                <Hourglass className="size-3.5 text-muted-foreground" />
                <span className="text-[12px] text-muted-foreground font-medium">
                  ~{coach.minutesPerDay} min/day &middot;{" "}
                  {coach.daysToFinish < 365
                    ? `${coach.daysToFinish} days to go`
                    : "Start reading to estimate"}
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 7: ABANDONED BOOK RECOVERY
          ═══════════════════════════════════════════════════════════════ */}
      {abandoned.length > 0 && (
        <motion.div variants={item} className="space-y-3">
          <div className="flex items-center gap-2">
            <Lightbulb className="size-4 text-foreground" />
            <h3 className="text-[14px] font-semibold tracking-tight">
              Pick up where you left off
            </h3>
            <span className="pill pill-orange ml-1">{abandoned.length}</span>
          </div>

          <div className="space-y-2">
            {abandoned.slice(0, 3).map(({ book, daysAgo, estTimeRemaining }) => (
              <div
                key={book.id}
                className="card-lith card-hover p-3.5 flex items-center gap-3"
              >
                {/* Mini cover */}
                <div className="w-9 h-12 rounded-lg overflow-hidden bg-secondary shrink-0">
                  {book.coverImage ? (
                    <img
                      src={book.coverImage}
                      alt={book.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FileText className="size-3 text-muted-foreground/20" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold truncate leading-tight">
                    {book.title}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-muted-foreground">
                    <span className="tabular-nums">
                      Page {book.currentPage}/{book.totalPages}
                    </span>
                    <span>&middot;</span>
                    <span>{daysAgo}d ago</span>
                    <span>&middot;</span>
                    <span>~{estTimeRemaining} left</span>
                  </div>

                  {/* Mini progress */}
                  <div className="mt-1.5 h-1 bg-border rounded-full overflow-hidden w-24">
                    <div
                      className="progress-bar-lith h-full"
                      style={{ width: `${book.progress}%` }}
                    />
                  </div>
                </div>

                <button
                  className="text-[12px] font-semibold px-3 py-1.5 rounded-lg bg-[#7BAF8E] text-white hover:bg-[#5D8F72] transition-colors cursor-pointer flex items-center gap-1"
                  onClick={() => openBook(book.id)}
                >
                  <RotateCcw className="size-3" />
                  Resume
                </button>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 8: AI SMART RESUME
          ═══════════════════════════════════════════════════════════════ */}
      {readingBook && readingBook.status === "reading" && lastSession && (
        <motion.div variants={item}>
          <div className="card-lith p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="size-4 text-foreground" />
              <div>
                <h3 className="text-[14px] font-semibold tracking-tight">Smart Session Resume</h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Last session: {formatLastRead(lastSession.endedAt)} &middot;{" "}
                  {lastSession.pagesRead} pages &middot; stopped at p.{lastSession.endPage}
                </p>
              </div>
            </div>

            {/* Recap button */}
            {!recapResult && !recapLoading && (
              <button
                className={cn(
                  "w-full py-2.5 rounded-xl text-[13px] font-medium bg-secondary text-foreground hover:bg-border transition-colors cursor-pointer",
                  "flex items-center justify-center gap-2"
                )}
                onClick={handleRecap}
              >
                <Sparkles className="size-3.5" />
                Quick Recap?
              </button>
            )}

            {/* Loading state */}
            {recapLoading && (
              <div className="flex items-center justify-center gap-2 py-4">
                <Loader2 className="size-4 animate-spin text-foreground" />
                <span className="text-[12px] text-muted-foreground font-medium">
                  Generating recap...
                </span>
              </div>
            )}

            {/* Recap result */}
            {recapResult && !recapLoading && (
              <div className="rounded-2xl p-4 bg-secondary border border-border">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="size-4 text-foreground mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                      AI Recap
                    </p>
                    <p className="text-[13px] text-foreground leading-relaxed whitespace-pre-wrap">
                      {recapResult}
                    </p>
                  </div>
                </div>
                <button
                  className="mt-3 text-[11px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  onClick={() => {
                    setRecapResult(null);
                    setRecapBookId(null);
                  }}
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 9: DAILY GOAL RING
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <div className="card-lith p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Target className="size-4 text-foreground" />
              <h3 className="text-[14px] font-semibold tracking-tight">Daily Goal</h3>
            </div>
            {goal && (
              <button
                className="text-[12px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                onClick={() => setCurrentPage("settings")}
              >
                Edit
              </button>
            )}
          </div>

          {goal ? (
            <div className="flex items-center gap-6">
              {/* SVG Ring */}
              <div className="relative w-20 h-20 shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke="#7BAF8E"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringCircumference * (1 - goalPercent / 100)}
                    style={{
                      transition:
                        "stroke-dashoffset 0.8s cubic-bezier(0.25, 0.1, 0.25, 1)",
                    }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[18px] font-semibold tracking-tight tabular-nums">
                    {goalPercent}%
                  </span>
                  <span className="text-[9px] text-muted-foreground font-medium">
                    {goalProgress.unit}
                  </span>
                </div>
              </div>

              {/* Goal details */}
              <div className="flex-1 space-y-2.5">
                {/* Mini progress bar */}
                <div className="h-1 bg-border rounded-full overflow-hidden">
                  <div
                    className="progress-bar-lith h-full"
                    style={{ width: `${goalPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-muted-foreground font-medium tabular-nums">
                    {goalProgress.current} / {goalProgress.target} {goalProgress.unit}
                  </span>
                  {goalPercent >= 100 ? (
                    <span className="pill pill-green">
                      <CheckCircle2 className="size-3" />
                      Done
                    </span>
                  ) : (
                    <span className="text-[12px] text-muted-foreground font-medium tabular-nums">
                      {goalProgress.target - goalProgress.current} to go
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <button
              className="w-full py-2.5 rounded-full text-[13px] font-medium border border-border text-foreground hover:bg-secondary transition-colors cursor-pointer flex items-center justify-center gap-2"
              onClick={() => setCurrentPage("settings")}
            >
              <Target className="size-3.5" />
              Set a reading goal
            </button>
          )}
        </div>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 10: PDF GRAVEYARD
          ═══════════════════════════════════════════════════════════════ */}
      {graveyard.length > 0 && (
        <motion.div variants={item} className="space-y-3">
          <div className="flex items-center gap-2">
            <Skull className="size-4 text-muted-foreground" />
            <h3 className="text-[14px] font-semibold tracking-tight text-muted-foreground">
              PDF Graveyard
            </h3>
            <span className="pill ml-1 bg-secondary text-muted-foreground">
              {graveyard.length}
            </span>
          </div>

          <div className="space-y-2">
            {graveyard.slice(0, 5).map((book) => {
              const daysSince = Math.floor(
                (Date.now() - book.lastReadAt) / (1000 * 60 * 60 * 24)
              );
              return (
                <div key={book.id} className="card-lith p-3.5 flex items-center gap-3">
                  {/* Mini cover */}
                  <div className="w-9 h-12 rounded-lg overflow-hidden bg-secondary shrink-0">
                    {book.coverImage ? (
                      <img
                        src={book.coverImage}
                        alt={book.title}
                        className="w-full h-full object-cover opacity-60"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Skull className="size-3 text-muted-foreground/15" />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium truncate text-muted-foreground leading-tight">
                      {book.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground/60 mt-0.5">
                      Not opened for {daysSince} days
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-border text-foreground hover:bg-secondary transition-colors cursor-pointer"
                      onClick={() => openBook(book.id)}
                      title="Revive"
                    >
                      <Zap className="size-3" />
                    </button>
                    <button
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-border text-muted-foreground hover:bg-secondary transition-colors cursor-pointer"
                      onClick={() => archiveBook(book.id)}
                      title="Archive"
                    >
                      <Archive className="size-3" />
                    </button>
                    <button
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-red-200 dark:border-red-800/40 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors cursor-pointer"
                      onClick={() => deleteBook(book.id)}
                      title="Delete"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Bottom safe spacer */}
      <div className="h-3 lg:hidden" />
    </motion.div>
  );
}
