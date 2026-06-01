"use client";

import { useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { format, isToday, isYesterday } from "date-fns";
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
} from "lucide-react";
import { getPDFFile } from "@/lib/pdf-db";
import { getCachedPDFDocument, extractPageText } from "@/lib/pdf-utils";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";
import HeatmapCalendar from "@/components/shared/HeatmapCalendar";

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

function formatTime(minutes: number): string {
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// ═══════════════════════════════════════════════════════════════
// ─── MAIN HOMEPAGE — LITH STYLE ───
// ═══════════════════════════════════════════════════════════════
export default function HomePage() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  // ── Store selectors ──
  const books = useAppStore((s) => s.books);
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

  // ── Feature 8 state ──
  const [recapLoading, setRecapLoading] = useState(false);
  const [recapResult, setRecapResult] = useState<string | null>(null);
  const [recapBookId, setRecapBookId] = useState<string | null>(null);

  // ── Derived data ──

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
          PREMIUM GREETING HEADER
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <div className="flex items-end justify-between mb-1">
          <div>
            <p className="text-[13px] text-muted-foreground font-medium">
              {new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            </p>
            <h1 className="text-[26px] font-bold tracking-tight mt-0.5">
              {new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white shadow-lg shadow-primary/20">
              <Flame className="size-4" />
            </div>
          </div>
        </div>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 1: ONE-TAP CONTINUE HERO
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        {lastReadBook && lastReadBook.status !== "finished" ? (
          <div
            className="card-lith p-5 md:p-6 cursor-pointer card-hover"
            onClick={() => openBook(lastReadBook.id)}
          >
            <div className="flex gap-4 md:gap-5">
              {/* Cover — left side, small */}
              <div className="w-20 h-28 md:w-24 md:h-32 rounded-xl overflow-hidden bg-muted/50 shrink-0">
                {lastReadBook.coverImage ? (
                  <img
                    src={lastReadBook.coverImage}
                    alt={lastReadBook.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-muted">
                    <BookOpen className="size-8 text-muted-foreground/20" />
                  </div>
                )}
              </div>

              {/* Text — right side */}
              <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
                <div>
                  <h2 className="text-base md:text-[16px] font-semibold tracking-tight truncate leading-snug">
                    {lastReadBook.title}
                  </h2>
                  <p className="text-[13px] text-muted-foreground mt-0.5">{lastReadBook.author}</p>

                  {/* Orange progress bar */}
                  <div className="mt-3">
                    <div className="h-1 bg-muted rounded-full overflow-hidden">
                      <div
                        className="progress-bar-lith h-full"
                        style={{ width: `${lastReadBook.progress}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-[12px] text-muted-foreground mt-1.5 tabular-nums">
                    Page {lastReadBook.currentPage} of {lastReadBook.totalPages} &middot; {lastReadBook.progress}%
                  </p>
                </div>

                <button
                  className={cn(
                    "mt-3 w-full brand-gradient text-white rounded-full font-bold text-[14px] py-2.5 px-5 transition-opacity hover:opacity-90 flex items-center justify-center gap-2",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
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
            <div className="w-12 h-12 rounded-2xl bg-peach flex items-center justify-center">
              <Trophy className="size-6 text-primary" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Well done!</h3>
              <p className="text-[13px] text-muted-foreground mt-1">
                You finished <span className="font-medium text-foreground">{lastReadBook.title}</span>
              </p>
            </div>
            <button
              className="brand-gradient text-white rounded-full font-semibold text-[13px] py-2 px-5"
              onClick={() => setCurrentPage("library")}
            >
              <Library className="size-3.5 mr-1.5 inline" />
              Browse your library
            </button>
          </div>
        ) : books.length > 0 ? (
          /* Has books but none reading */
          <div className="card-lith p-10 flex flex-col items-center gap-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
              <BookOpen className="size-5 text-muted-foreground/40" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Pick a book to read</h3>
              <p className="text-[13px] text-muted-foreground mt-1">
                Choose from your library and start reading
              </p>
            </div>
            <button
              className="brand-gradient text-white rounded-full font-semibold text-[13px] py-2 px-5"
              onClick={() => setCurrentPage("library")}
            >
              <Library className="size-3.5 mr-1.5 inline" />
              Go to Library
            </button>
          </div>
        ) : (
          /* No books at all */
          <div className="card-lith p-10 flex flex-col items-center gap-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
              <Upload className="size-5 text-muted-foreground/40" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Start your first book</h3>
              <p className="text-[13px] text-muted-foreground mt-1 max-w-xs">
                Upload a PDF to begin your reading journey
              </p>
            </div>
            <button
              className="rounded-full font-semibold text-[13px] py-2 px-5 border border-border text-foreground hover:bg-muted transition-colors"
              onClick={() => setCurrentPage("library")}
            >
              <Upload className="size-3.5 mr-1.5 inline" />
              Upload PDF
            </button>
          </div>
        )}
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 2: READING JOURNEY — 4 compact stat cards
          ═══════════════════════════════════════════════════════════════ */}
      {journey && readingBook && (
        <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            {
              icon: <Calendar className="size-4 text-muted-foreground" />,
              value: `${journey.daysSinceStart}`,
              label: journey.daysSinceStart === 1 ? "Day since start" : "Days since start",
            },
            {
              icon: <Clock className="size-4 text-muted-foreground" />,
              value: formatTime(journey.totalReadingMinutes),
              label: "Total reading time",
            },
            {
              icon: <Target className="size-4 text-muted-foreground" />,
              value: `${journey.progress}%`,
              label: "Complete",
            },
            {
              icon: <BookOpen className="size-4 text-muted-foreground" />,
              value: `${journey.pagesRemaining}`,
              label: journey.pagesRemaining === 1 ? "Page remaining" : "Pages remaining",
            },
          ].map((stat) => (
            <div key={stat.label} className="card-lith p-4 flex flex-col items-start gap-2">
              {stat.icon}
              <p className="text-[18px] font-semibold tracking-tight leading-none tabular-nums">
                {stat.value}
              </p>
              <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">
                {stat.label}
              </p>
            </div>
          ))}
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          READING ACTIVITY HEATMAP
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <div className="card-lith p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <Calendar className="size-4 text-primary" />
            <h3 className="text-[14px] font-semibold tracking-tight">Reading Activity</h3>
            <span className="pill pill-orange ml-1">
              {streak.currentStreak} day streak
            </span>
          </div>
          <HeatmapCalendar dailyStats={dailyStats} days={120} />
        </div>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 3: MOMENTUM + FEATURE 4: DEBT (side by side)
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* ── Feature 3: Reading Momentum ── */}
        <div className="card-lith p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <Flame className="size-4 text-primary" />
            <h3 className="text-[14px] font-semibold tracking-tight">Reading Momentum</h3>
            <span className="ml-auto">
              {momentum.level === "none" && <span className="pill pill-orange">None</span>}
              {momentum.level === "low" && <span className="pill pill-orange">Low</span>}
              {momentum.level === "medium" && <span className="pill pill-blue">Medium</span>}
              {momentum.level === "high" && <span className="pill pill-green">High</span>}
            </span>
          </div>

          {/* 4-segment momentum bar: gray, yellow, teal, green */}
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
                    isActive ? seg.color : "bg-muted"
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
            {momentum.level === "low" && "Warming up -- keep going!"}
            {momentum.level === "medium" && "You are building a habit"}
            {momentum.level === "high" && "On fire -- do not break the streak!"}
          </p>
        </div>

        {/* ── Feature 4: Reading Debt ── */}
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
              <div className="bg-muted/50 rounded-xl p-3">
                <p className="text-[18px] font-semibold tabular-nums">{debt.uploaded}</p>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide mt-0.5">Uploaded</p>
              </div>
              <div className="bg-muted/50 rounded-xl p-3">
                <p className="text-[18px] font-semibold tabular-nums">{debt.completed}</p>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide mt-0.5">Completed</p>
              </div>
              <div className="bg-muted/50 rounded-xl p-3">
                <p
                  className={cn(
                    "text-[18px] font-semibold tabular-nums",
                    debt.debt > 0 ? "text-primary" : "text-green-500"
                  )}
                >
                  {debt.debt}
                </p>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide mt-0.5">Debt</p>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 5: FINISH PREDICTOR + FEATURE 6: COACH (side by side)
          ═══════════════════════════════════════════════════════════════ */}
      {readingBook && readingBook.status === "reading" && predictor && coach && (
        <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* ── Feature 5: Finish Predictor ── */}
          <div className="card-lith p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <Crosshair className="size-4 text-blue-500" />
              <h3 className="text-[14px] font-semibold tracking-tight">Finish Predictor</h3>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted-foreground">Pace</span>
                <span className="font-semibold tabular-nums">
                  {predictor.pagesPerDay > 0 ? `${predictor.pagesPerDay} pages/day` : "No data yet"}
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
                      predictor.probability >= 30 && predictor.probability < 60 && "pill-orange",
                      predictor.probability < 30 && "pill-orange"
                    )}
                  >
                    {predictor.probability}%
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* ── Feature 6: Finish Coach ── */}
          <div className="card-lith p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <Megaphone className="size-4 text-primary" />
              <h3 className="text-[14px] font-semibold tracking-tight">Finish Coach</h3>
            </div>

            <div className="space-y-3">
              <p className="text-[14px] text-foreground leading-relaxed">
                <span className="font-semibold tabular-nums">{coach.pagesRemaining}</span>{" "}
                {coach.pagesRemaining === 1 ? "page" : "pages"} left. At{" "}
                <span className="font-semibold tabular-nums">{coach.minutesPerDay}</span> min/day,
                finish in{" "}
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
          FEATURE 7: ABANDONED RECOVERY
          ═══════════════════════════════════════════════════════════════ */}
      {abandoned.length > 0 && (
        <motion.div variants={item} className="space-y-3">
          <div className="flex items-center gap-2">
            <Lightbulb className="size-4 text-primary" />
            <h3 className="text-[14px] font-semibold tracking-tight">
              Pick up where you left off
            </h3>
            <span className="pill pill-orange ml-1">{abandoned.length}</span>
          </div>

          <div className="space-y-2">
            {abandoned.slice(0, 3).map(({ book, daysAgo, estTimeRemaining }) => (
              <div key={book.id} className="card-lith card-hover p-3.5 flex items-center gap-3">
                {/* Mini cover */}
                <div className="w-9 h-13 rounded-lg overflow-hidden bg-muted/50 shrink-0">
                  {book.coverImage ? (
                    <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FileText className="size-3 text-muted-foreground/20" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold truncate leading-tight">{book.title}</p>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-muted-foreground">
                    <span className="tabular-nums">Page {book.currentPage}/{book.totalPages}</span>
                    <span>&middot;</span>
                    <span>{daysAgo}d ago</span>
                    <span>&middot;</span>
                    <span>~{estTimeRemaining} left</span>
                  </div>
                </div>

                <button
                  className="pill pill-blue shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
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
          FEATURE 8: AI SMART RESUME
          ═══════════════════════════════════════════════════════════════ */}
      {readingBook && readingBook.status === "reading" && lastSession && (
        <motion.div variants={item}>
          <div className="card-lith p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="size-4 text-primary" />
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
                  "w-full py-2.5 rounded-full text-[13px] font-medium border border-primary/30 text-primary",
                  "hover:bg-primary/5 transition-colors cursor-pointer",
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
                <Loader2 className="size-4 animate-spin text-primary" />
                <span className="text-[12px] text-muted-foreground font-medium">
                  Generating recap...
                </span>
              </div>
            )}

            {/* Recap result — peach-tinted quote block */}
            {recapResult && !recapLoading && (
              <div className={cn("rounded-2xl p-4 bg-peach border border-primary/10")}>
                <div className="flex items-start gap-2.5">
                  <Sparkles className="size-4 text-primary mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <p className="text-[11px] font-semibold text-primary uppercase tracking-wider mb-1.5">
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
          FEATURE 9: GRAVEYARD
          ═══════════════════════════════════════════════════════════════ */}
      {graveyard.length > 0 && (
        <motion.div variants={item} className="space-y-3">
          <div className="flex items-center gap-2">
            <Skull className="size-4 text-muted-foreground" />
            <h3 className="text-[14px] font-semibold tracking-tight text-muted-foreground">
              PDF Graveyard
            </h3>
            <span className="pill ml-1 bg-muted text-muted-foreground">{graveyard.length}</span>
          </div>

          <div className="space-y-2">
            {graveyard.slice(0, 5).map((book) => {
              const daysSince = Math.floor((Date.now() - book.lastReadAt) / (1000 * 60 * 60 * 24));
              return (
                <div key={book.id} className="card-lith p-3.5 flex items-center gap-3">
                  {/* Mini cover */}
                  <div className="w-9 h-13 rounded-lg overflow-hidden bg-muted/50 shrink-0">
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
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-border text-foreground hover:bg-muted transition-colors cursor-pointer"
                      onClick={() => openBook(book.id)}
                      title="Revive"
                    >
                      <Zap className="size-3" />
                    </button>
                    <button
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-border text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
                      onClick={() => archiveBook(book.id)}
                      title="Archive"
                    >
                      <Archive className="size-3" />
                    </button>
                    <button
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors cursor-pointer"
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

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 10: DAILY GOAL RING
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <div className="card-lith p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Target className="size-4 text-primary" />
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
              {/* SVG Ring with orange stroke */}
              <div className="relative w-20 h-20 shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    className="stroke-muted"
                    strokeWidth="6"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    className="stroke-primary"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringCircumference * (1 - goalPercent / 100)}
                    style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.25, 0.1, 0.25, 1)" }}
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
                <div className="h-1 bg-muted rounded-full overflow-hidden">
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
              className="w-full py-2.5 rounded-full text-[13px] font-medium border border-border text-foreground hover:bg-muted transition-colors cursor-pointer flex items-center justify-center gap-2"
              onClick={() => setCurrentPage("settings")}
            >
              <Target className="size-3.5" />
              Set a reading goal
            </button>
          )}
        </div>
      </motion.div>

      {/* Bottom safe spacer */}
      <div className="h-3 lg:hidden" />
    </motion.div>
  );
}
