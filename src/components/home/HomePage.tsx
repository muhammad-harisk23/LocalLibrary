"use client";

import { useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { useAppStore } from "@/store/pdf-store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { format, isToday, isYesterday, formatDistanceToNow } from "date-fns";
import {
  Flame,
  ChevronRight,
  BookMarked,
  Clock,
  Target,
  Trophy,
  Upload,
  BookOpen,
  Zap,
  Library,
  Timer,
  Layers,
  ArrowRight,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Heart,
  Skull,
  Archive,
  Trash2,
  PlayCircle,
  CalendarDays,
  Hourglass,
  Crosshair,
  Megaphone,
  BrainCircuit,
  Loader2,
  Quote,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { getPDFFile } from "@/lib/pdf-db";
import { getCachedPDFDocument, extractPageText } from "@/lib/pdf-utils";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";

// ─── Animation variants ───
const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] } },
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

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

// ─── Stat Pill (reusable) ───
function StatPill({
  icon,
  value,
  label,
  highlight = false,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border/50 bg-card shadow-sm p-3.5 transition-colors">
      <div className="flex items-center gap-2 mb-2">{icon}</div>
      <p className="text-lg font-semibold tracking-tight leading-none tabular-nums">{value}</p>
      <p className="text-[10.5px] text-muted-foreground font-medium mt-1">{label}</p>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ─── MAIN HOMEPAGE ───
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

  // Feature 1: Last read book (the hero)
  const lastReadBook = useMemo(() => getLastReadBook(), [books, getLastReadBook]);

  // Currently reading book (for journey/predictor/coach features)
  const readingBook = useMemo(
    () => books.filter((b) => b.status === "reading").sort((a, b) => b.lastReadAt - a.lastReadAt)[0],
    [books]
  );

  // Feature 2: Reading Journey
  const journey = useMemo(
    () => (readingBook ? getReadingJourney(readingBook.id) : null),
    [readingBook, getReadingJourney, books, dailyStats]
  );

  // Feature 3: Momentum
  const momentum = useMemo(() => getMomentum(), [dailyStats, streak, getMomentum]);

  // Feature 4: Reading Debt
  const debt = useMemo(() => getReadingDebt(), [books, getReadingDebt]);

  // Feature 5: Finish Predictor
  const predictor = useMemo(
    () => (readingBook ? getFinishPredictor(readingBook.id) : null),
    [readingBook, getFinishPredictor, books, dailyStats]
  );

  // Feature 6: Finish Coach
  const coach = useMemo(
    () => (readingBook ? getFinishCoach(readingBook.id) : null),
    [readingBook, getFinishCoach, books, dailyStats]
  );

  // Feature 7: Abandoned books
  const abandoned = useMemo(() => getAbandonedBooks(), [books, dailyStats, getAbandonedBooks]);

  // Feature 8: Last session for reading book
  const lastSession = useMemo(
    () => (readingBook ? getLastSessionForBook(readingBook.id) : null),
    [readingBook, getLastSessionForBook, books]
  );

  // Feature 9: Graveyard
  const graveyard = useMemo(() => getGraveyard(), [books, getGraveyard]);

  // Feature 10: Goal progress
  const goalProgress = useMemo(() => getTodayGoalProgress(), [goal, dailyStats, getTodayGoalProgress]);
  const goalPercent = goalProgress.target > 0 ? Math.min(100, Math.round((goalProgress.current / goalProgress.target) * 100)) : 0;

  const hasCompletedBook = useMemo(
    () => books.some((b) => b.progress >= 100),
    [books]
  );

  const totalPagesRead = useMemo(
    () => dailyStats.reduce((acc, s) => acc + s.pagesRead, 0),
    [dailyStats]
  );

  const totalReadingTime = useMemo(
    () => dailyStats.reduce((acc, s) => acc + s.readingTime, 0),
    [dailyStats]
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
    } catch (err: any) {
      console.error("Recap failed:", err);
      setRecapResult("Failed to generate recap. Please try again.");
    } finally {
      setRecapLoading(false);
    }
  }, [readingBook]);

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-5 md:p-8 lg:p-10 max-w-4xl mx-auto space-y-6"
    >
      <CelebrationAnimation show={hasCompletedBook} />

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 1: ONE-TAP CONTINUE — MASSIVE HERO CARD
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        {lastReadBook && lastReadBook.status !== "finished" ? (
          <Card
            className={cn(
              "group overflow-hidden cursor-pointer border-0 shadow-lg hover:shadow-xl transition-all duration-300",
              isDark
                ? "bg-gradient-to-br from-emerald-950/40 via-card to-card"
                : "bg-gradient-to-br from-emerald-50 via-card to-card"
            )}
            onClick={() => openBook(lastReadBook.id)}
          >
            <CardContent className="p-5 md:p-7">
              <div className="flex flex-col sm:flex-row gap-5 md:gap-6">
                {/* Cover Image */}
                <div className="relative w-full sm:w-32 h-44 sm:h-44 rounded-xl overflow-hidden bg-muted/50 shrink-0 shadow-md ring-1 ring-black/5">
                  {lastReadBook.coverImage ? (
                    <img
                      src={lastReadBook.coverImage}
                      alt={lastReadBook.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/80">
                      <BookOpen className="size-10 text-muted-foreground/20" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    <Badge className="bg-foreground text-background border-0 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm">
                      {lastReadBook.progress}%
                    </Badge>
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <BookMarked className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-[0.08em]">
                        Continue reading
                      </span>
                    </div>
                    <h2 className="text-xl md:text-[22px] font-bold tracking-tight truncate leading-tight">
                      {lastReadBook.title}
                    </h2>
                    <p className="text-muted-foreground text-sm mt-1">{lastReadBook.author}</p>
                    <div className="flex items-center gap-3 mt-2 text-[12px] text-muted-foreground/80">
                      <span className="flex items-center gap-1">
                        <Clock className="size-3" />
                        Last read {formatLastRead(lastReadBook.lastReadAt)}
                      </span>
                      <span className="tabular-nums font-medium">
                        Page {lastReadBook.currentPage} of {lastReadBook.totalPages}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 mt-4 sm:mt-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground font-medium">
                        {lastReadBook.totalPages - lastReadBook.currentPage} pages remaining
                      </span>
                      <span className="font-bold tabular-nums text-base">{lastReadBook.progress}%</span>
                    </div>
                    <Progress value={lastReadBook.progress} className="h-2" />
                    <Button
                      className="w-full rounded-xl h-11 font-semibold text-[14px] shadow-md bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white"
                      onClick={(e) => {
                        e.stopPropagation();
                        openBook(lastReadBook.id);
                      }}
                    >
                      Continue Reading
                      <ArrowRight className="size-4 ml-2" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : lastReadBook && lastReadBook.status === "finished" ? (
          // Book was just finished — show congratulations + next option
          <Card
            className={cn(
              "overflow-hidden border-0 shadow-lg",
              isDark
                ? "bg-gradient-to-br from-amber-950/30 via-card to-card"
                : "bg-gradient-to-br from-amber-50 via-card to-card"
            )}
          >
            <CardContent className="py-10 flex flex-col items-center gap-4 px-6">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
                <Trophy className="size-7 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="text-center space-y-1.5">
                <h3 className="text-lg font-bold">Well done! 🎉</h3>
                <p className="text-muted-foreground text-sm">
                  You finished <span className="font-semibold text-foreground">{lastReadBook.title}</span>
                </p>
              </div>
              <Button
                onClick={() => setCurrentPage("library")}
                className="rounded-xl h-10 font-medium text-[13px] mt-1"
              >
                <Library className="size-4 mr-2" />
                Browse your library
              </Button>
            </CardContent>
          </Card>
        ) : books.length > 0 ? (
          // No reading book but has books — pick one
          <Card
            className="overflow-hidden border-0 shadow-lg bg-gradient-to-br from-muted/40 via-card to-card"
          >
            <CardContent className="py-12 flex flex-col items-center gap-5 px-6">
              <div className="w-14 h-14 rounded-2xl bg-muted/50 flex items-center justify-center">
                <BookOpen className="size-6 text-muted-foreground/40" />
              </div>
              <div className="text-center space-y-1.5">
                <h3 className="text-lg font-bold">Pick a book to read</h3>
                <p className="text-muted-foreground text-sm">
                  Choose from your library and start reading
                </p>
              </div>
              <Button
                onClick={() => setCurrentPage("library")}
                className="rounded-xl h-10 font-medium text-[13px]"
              >
                <Library className="size-4 mr-2" />
                Go to Library
              </Button>
            </CardContent>
          </Card>
        ) : (
          // No books at all
          <Card
            className="overflow-hidden border-0 shadow-lg bg-gradient-to-br from-muted/40 via-card to-card"
          >
            <CardContent className="py-14 flex flex-col items-center gap-5 px-6">
              <div className="w-14 h-14 rounded-2xl bg-muted/50 flex items-center justify-center">
                <Upload className="size-6 text-muted-foreground/40" />
              </div>
              <div className="text-center space-y-1.5">
                <h3 className="text-lg font-bold">Start your first book</h3>
                <p className="text-muted-foreground text-sm max-w-xs">
                  Upload a PDF to begin your reading journey
                </p>
              </div>
              <Button
                onClick={() => setCurrentPage("library")}
                variant="outline"
                className="rounded-xl h-10 font-medium text-[13px]"
              >
                <Upload className="size-4 mr-2" />
                Upload PDF
              </Button>
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 2: READING JOURNEY STATS
          ═══════════════════════════════════════════════════════════════ */}
      {journey && readingBook && (
        <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          <StatPill
            icon={<CalendarDays className="size-3.5 text-muted-foreground" />}
            value={`${journey.daysSinceStart}`}
            label={journey.daysSinceStart === 1 ? "Day since start" : "Days since start"}
          />
          <StatPill
            icon={<Timer className="size-3.5 text-muted-foreground" />}
            value={formatTime(journey.totalReadingMinutes)}
            label="Total reading time"
          />
          <StatPill
            icon={<Layers className="size-3.5 text-muted-foreground" />}
            value={`${journey.progress}%`}
            label="Complete"
          />
          <StatPill
            icon={<BookOpen className="size-3.5 text-muted-foreground" />}
            value={`${journey.pagesRemaining}`}
            label={journey.pagesRemaining === 1 ? "Page remaining" : "Pages remaining"}
          />
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 3: MOMENTUM + FEATURE 4: DEBT (side by side)
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* ── Feature 3: Reading Momentum ── */}
        <Card className="border-border/50 bg-card shadow-sm overflow-hidden">
          <CardContent className="p-4 md:p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <div
                className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                  momentum.level === "none" && "bg-muted/60",
                  momentum.level === "low" && "bg-amber-100 dark:bg-amber-900/30",
                  momentum.level === "medium" && "bg-teal-100 dark:bg-teal-900/30",
                  momentum.level === "high" && "bg-emerald-100 dark:bg-emerald-900/30"
                )}
              >
                <Flame
                  className={cn(
                    "size-4 transition-colors",
                    momentum.level === "none" && "text-muted-foreground/50",
                    momentum.level === "low" && "text-amber-500",
                    momentum.level === "medium" && "text-teal-500",
                    momentum.level === "high" && "text-emerald-500"
                  )}
                />
              </div>
              <h3 className="text-[13px] font-semibold tracking-tight">Reading Momentum</h3>
              {momentum.level === "high" && (
                <motion.div
                  animate={{ scale: [1, 1.15, 1], opacity: [1, 0.7, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                  className="ml-auto"
                >
                  <Badge className="bg-emerald-600 text-white border-0 text-[10px] font-bold px-2 py-0.5 rounded-md">
                    ON FIRE
                  </Badge>
                </motion.div>
              )}
            </div>

            <div className="space-y-2.5">
              {/* Momentum level bar */}
              <div className="flex gap-1.5">
                {(["none", "low", "medium", "high"] as const).map((lvl) => (
                  <div
                    key={lvl}
                    className={cn(
                      "h-1.5 flex-1 rounded-full transition-colors",
                      momentum.level === "none" && lvl === "none" && "bg-muted-foreground/30",
                      momentum.level === "none" && lvl !== "none" && "bg-muted/40",
                      momentum.level === "low" && (lvl === "none" || lvl === "low") && "bg-amber-400",
                      momentum.level === "low" && (lvl === "medium" || lvl === "high") && "bg-muted/40",
                      momentum.level === "medium" && (lvl === "none" || lvl === "low" || lvl === "medium") && "bg-teal-500",
                      momentum.level === "medium" && lvl === "high" && "bg-muted/40",
                      momentum.level === "high" && "bg-emerald-500"
                    )}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-[12px]">
                <span className="text-muted-foreground font-medium">
                  {momentum.consecutiveDays} consecutive day{momentum.consecutiveDays !== 1 ? "s" : ""}
                </span>
                <span className="text-muted-foreground font-medium">
                  {momentum.pagesThisWeek} pages this week
                </span>
              </div>

              <p
                className={cn(
                  "text-[12px] font-medium italic",
                  momentum.level === "none" && "text-muted-foreground",
                  momentum.level === "low" && "text-amber-600 dark:text-amber-400",
                  momentum.level === "medium" && "text-teal-600 dark:text-teal-400",
                  momentum.level === "high" && "text-emerald-600 dark:text-emerald-400"
                )}
              >
                {momentum.level === "none" && "Start a session to build momentum"}
                {momentum.level === "low" && "Warming up — keep going!"}
                {momentum.level === "medium" && "You're building a habit"}
                {momentum.level === "high" && "On fire — don't break the streak!"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* ── Feature 4: Reading Debt ── */}
        <Card className="border-border/50 bg-card shadow-sm overflow-hidden">
          <CardContent className="p-4 md:p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <div
                className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center",
                  debt.debt === 0
                    ? "bg-emerald-100 dark:bg-emerald-900/30"
                    : debt.debt <= 3
                      ? "bg-amber-100 dark:bg-amber-900/30"
                      : "bg-red-100 dark:bg-red-900/30"
                )}
              >
                {debt.debt === 0 ? (
                  <CheckCircle2 className="size-4 text-emerald-500" />
                ) : (
                  <AlertTriangle
                    className={cn(
                      "size-4",
                      debt.debt <= 3 ? "text-amber-500" : "text-red-500"
                    )}
                  />
                )}
              </div>
              <h3 className="text-[13px] font-semibold tracking-tight">Reading Debt</h3>
            </div>

            {debt.debt === 0 ? (
              <div className="flex flex-col items-center gap-2 py-3">
                <Trophy className="size-5 text-emerald-500" />
                <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  All caught up!
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Every uploaded book has been finished
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted-foreground font-medium">Uploaded</span>
                  <span className="font-semibold tabular-nums">{debt.uploaded}</span>
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted-foreground font-medium">Completed</span>
                  <span className="font-semibold tabular-nums">{debt.completed}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-[14px]">
                  <span className="font-semibold">Debt</span>
                  <span
                    className={cn(
                      "font-bold text-lg tabular-nums",
                      debt.debt <= 3
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-red-600 dark:text-red-400"
                    )}
                  >
                    {debt.debt}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 5: FINISH PREDICTOR + FEATURE 6: FINISH COACH (side by side)
          ═══════════════════════════════════════════════════════════════ */}
      {readingBook && readingBook.status === "reading" && predictor && coach && (
        <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* ── Feature 5: Finish Predictor ── */}
          <Card className="border-border/50 bg-card shadow-sm overflow-hidden">
            <CardContent className="p-4 md:p-5">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center">
                  <Crosshair className="size-4 text-violet-500" />
                </div>
                <h3 className="text-[13px] font-semibold tracking-tight">Finish Predictor</h3>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted-foreground font-medium">Pace</span>
                  <span className="font-semibold tabular-nums">
                    {predictor.pagesPerDay > 0 ? `${predictor.pagesPerDay} pages/day` : "No data yet"}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted-foreground font-medium">Est. finish</span>
                  <span className="font-semibold">
                    {predictor.estimatedFinishDate ?? "Keep reading to get a prediction"}
                  </span>
                </div>

                {predictor.pagesPerDay > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground font-medium text-[12px]">
                      Probability
                    </span>
                    <Badge
                      className={cn(
                        "border-0 text-[10px] font-bold px-2 py-0.5 rounded-md",
                        predictor.probability >= 60
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : predictor.probability >= 30
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                            : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                      )}
                    >
                      {predictor.probability}%
                    </Badge>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* ── Feature 6: Finish Coach ── */}
          <Card className="border-border/50 bg-card shadow-sm overflow-hidden">
            <CardContent className="p-4 md:p-5">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                  <Megaphone className="size-4 text-orange-500" />
                </div>
                <h3 className="text-[13px] font-semibold tracking-tight">Finish Coach</h3>
              </div>

              <div className="space-y-3">
                <p className="text-sm text-foreground leading-relaxed">
                  <span className="font-bold tabular-nums">{coach.pagesRemaining}</span>{" "}
                  {coach.pagesRemaining === 1 ? "page" : "pages"} left. At{" "}
                  <span className="font-bold tabular-nums">{coach.minutesPerDay}</span> min/day,
                  finish in{" "}
                  <span className="font-bold tabular-nums">
                    {coach.daysToFinish >= 365 ? "a while" : `${coach.daysToFinish} day${coach.daysToFinish !== 1 ? "s" : ""}`}
                  </span>
                  .
                </p>
                <div className="flex items-center gap-2">
                  <Hourglass className="size-3.5 text-muted-foreground" />
                  <span className="text-[12px] text-muted-foreground font-medium">
                    ~{coach.minutesPerDay} min/day · {coach.daysToFinish < 365 ? `${coach.daysToFinish} days to go` : "Start reading to estimate"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 7: ABANDONED PDF RECOVERY
          ═══════════════════════════════════════════════════════════════ */}
      {abandoned.length > 0 && (
        <motion.div variants={item} className="space-y-3">
          <div className="flex items-center gap-2.5">
            <Heart className="size-3.5 text-amber-500" />
            <h3 className="text-[13px] font-semibold tracking-tight">
              Abandoned Books
            </h3>
            <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-0 text-[10px] font-bold px-2 py-0.5 rounded-md ml-1">
              {abandoned.length}
            </Badge>
          </div>

          <div className="space-y-2">
            {abandoned.slice(0, 3).map(({ book, daysAgo, estTimeRemaining }) => (
              <Card
                key={book.id}
                className="border-border/50 bg-card shadow-sm overflow-hidden hover:shadow-md transition-shadow"
              >
                <CardContent className="p-3.5 flex items-center gap-3">
                  {/* Mini cover */}
                  <div className="w-10 h-14 rounded-md overflow-hidden bg-muted/50 shrink-0">
                    {book.coverImage ? (
                      <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <FileText className="size-3.5 text-muted-foreground/20" />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold truncate leading-tight">{book.title}</p>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                      <span className="tabular-nums">Page {book.currentPage}/{book.totalPages}</span>
                      <span>·</span>
                      <span>{daysAgo}d ago</span>
                      <span>·</span>
                      <span>~{estTimeRemaining} to finish</span>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    className="shrink-0 rounded-lg h-8 text-[11px] font-medium px-3"
                    onClick={() => openBook(book.id)}
                  >
                    <PlayCircle className="size-3 mr-1.5" />
                    Resume
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 8: SMART SESSION RESUME (AI RECAP)
          ═══════════════════════════════════════════════════════════════ */}
      {readingBook && readingBook.status === "reading" && lastSession && (
        <motion.div variants={item}>
          <Card className="border-border/50 bg-card shadow-sm overflow-hidden">
            <CardContent className="p-4 md:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                    <BrainCircuit className="size-4 text-purple-500" />
                  </div>
                  <div>
                    <h3 className="text-[13px] font-semibold tracking-tight">Smart Session Resume</h3>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Last session: {formatLastRead(lastSession.endedAt)} · {lastSession.pagesRead} pages · stopped at p.{lastSession.endPage}
                    </p>
                  </div>
                </div>
              </div>

              {/* Recap button */}
              {!recapResult && !recapLoading && (
                <Button
                  variant="outline"
                  className="w-full rounded-lg h-9 text-[13px] font-medium"
                  onClick={handleRecap}
                >
                  <Sparkles className="size-3.5 mr-2" />
                  Quick Recap? Get AI summary of where you left off
                </Button>
              )}

              {/* Loading state */}
              {recapLoading && (
                <div className="flex items-center justify-center gap-2 py-3">
                  <Loader2 className="size-4 animate-spin text-purple-500" />
                  <span className="text-[12px] text-muted-foreground font-medium">
                    Generating recap...
                  </span>
                </div>
              )}

              {/* Recap result */}
              {recapResult && !recapLoading && (
                <div className={cn(
                  "rounded-xl p-4 border",
                  isDark
                    ? "bg-purple-950/20 border-purple-800/30"
                    : "bg-purple-50 border-purple-200/60"
                )}>
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="size-4 text-purple-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider mb-1.5">
                        AI Recap
                      </p>
                      <p className="text-[13px] text-foreground leading-relaxed whitespace-pre-wrap">
                        {recapResult}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-3 rounded-lg h-7 text-[11px] font-medium text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300"
                    onClick={() => { setRecapResult(null); setRecapBookId(null); }}
                  >
                    Dismiss
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 9: PDF GRAVEYARD
          ═══════════════════════════════════════════════════════════════ */}
      {graveyard.length > 0 && (
        <motion.div variants={item} className="space-y-3">
          <div className="flex items-center gap-2.5">
            <Skull className="size-3.5 text-muted-foreground" />
            <h3 className="text-[13px] font-semibold tracking-tight text-muted-foreground">
              PDF Graveyard
            </h3>
            <Badge className="bg-muted text-muted-foreground border-0 text-[10px] font-bold px-2 py-0.5 rounded-md ml-1">
              {graveyard.length}
            </Badge>
          </div>

          <div className="space-y-2">
            {graveyard.slice(0, 5).map((book) => {
              const daysSince = Math.floor((Date.now() - book.lastReadAt) / (1000 * 60 * 60 * 24));
              return (
                <Card
                  key={book.id}
                  className={cn(
                    "border-border/30 shadow-sm overflow-hidden transition-shadow",
                    isDark ? "bg-card/60" : "bg-card/70"
                  )}
                >
                  <CardContent className="p-3.5 flex items-center gap-3">
                    {/* Mini cover */}
                    <div className={cn(
                      "w-10 h-14 rounded-md overflow-hidden shrink-0",
                      isDark ? "bg-muted/30" : "bg-muted/50"
                    )}>
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="w-full h-full object-cover opacity-60"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Skull className="size-3.5 text-muted-foreground/15" />
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium truncate text-muted-foreground leading-tight">{book.title}</p>
                      <p className="text-[11px] text-muted-foreground/60 mt-0.5">
                        Not opened for {daysSince} days
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-lg h-7 text-[11px] font-medium px-2 text-foreground hover:text-foreground"
                        onClick={() => openBook(book.id)}
                        title="Revive"
                      >
                        <Zap className="size-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-lg h-7 text-[11px] font-medium px-2 text-muted-foreground hover:text-muted-foreground"
                        onClick={() => archiveBook(book.id)}
                        title="Archive"
                      >
                        <Archive className="size-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-lg h-7 text-[11px] font-medium px-2 text-red-500 hover:text-red-600"
                        onClick={() => deleteBook(book.id)}
                        title="Delete"
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          FEATURE 10: DAILY GOAL PROGRESS RING
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <Card className="border-border/50 bg-card shadow-sm overflow-hidden">
          <CardContent className="p-4 md:p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <Target className="size-3.5 text-muted-foreground" />
                <h3 className="text-[13px] font-semibold tracking-tight">Daily Goal</h3>
              </div>
              {goal && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground rounded-lg h-7 text-[11px] font-medium"
                  onClick={() => setCurrentPage("settings")}
                >
                  Edit
                </Button>
              )}
            </div>

            {goal ? (
              <div className="flex items-center gap-5">
                {/* Ring */}
                <div className="relative w-20 h-20 shrink-0">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke="currentColor" className="text-muted/25"
                      strokeWidth="6"
                    />
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      className="text-foreground"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      strokeDashoffset={`${2 * Math.PI * 42 * (1 - goalPercent / 100)}`}
                      style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.25, 0.1, 0.25, 1)" }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-semibold tracking-tight tabular-nums">{goalPercent}%</span>
                    <span className="text-[9px] text-muted-foreground font-medium">
                      {goalProgress.unit}
                    </span>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5">
                  <Progress value={goalPercent} className="h-[5px]" />
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-muted-foreground font-medium">
                      {goalProgress.current} / {goalProgress.target} {goalProgress.unit}
                    </span>
                    {goalPercent >= 100 ? (
                      <span className="text-[11px] font-semibold flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <Zap className="size-3" />
                        Done
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground font-medium">
                        {goalProgress.target - goalProgress.current} to go
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                className="w-full rounded-lg h-9 font-medium text-[13px]"
                onClick={() => setCurrentPage("settings")}
              >
                <Target className="size-3.5 mr-2" />
                Set a reading goal
              </Button>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Mobile spacer */}
      <div className="h-3 lg:hidden" />
    </motion.div>
  );
}
