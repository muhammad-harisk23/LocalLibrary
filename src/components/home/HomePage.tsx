"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { format, isToday, isYesterday } from "date-fns";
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
} from "lucide-react";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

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

export default function HomePage() {
  const books = useAppStore((s) => s.books);
  const streak = useAppStore((s) => s.streak);
  const goal = useAppStore((s) => s.goal);
  const dailyStats = useAppStore((s) => s.dailyStats);
  const getTodayGoalProgress = useAppStore((s) => s.getTodayGoalProgress);
  const getReadingStats = useAppStore((s) => s.getReadingStats);
  const setCurrentPage = useAppStore((s) => s.setCurrentPage);
  const openBook = useAppStore((s) => s.openBook);

  const currentlyReading = useMemo(
    () =>
      books
        .filter((b) => b.status === "reading")
        .sort((a, b) => b.lastReadAt - a.lastReadAt),
    [books]
  );

  const lastReadBook = useMemo(
    () =>
      books
        .filter((b) => b.status === "reading" || b.status === "finished")
        .sort((a, b) => b.lastReadAt - a.lastReadAt)[0],
    [books]
  );

  const goalProgress = useMemo(() => getTodayGoalProgress(), [goal, dailyStats, getTodayGoalProgress]);
  const goalPercent = goalProgress.target > 0 ? Math.min(100, Math.round((goalProgress.current / goalProgress.target) * 100)) : 0;

  const stats = useMemo(() => getReadingStats(), [dailyStats, getReadingStats]);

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

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto space-y-6"
    >
      <CelebrationAnimation show={hasCompletedBook} />

      {/* ─── Hero / Greeting Section ─── */}
      <motion.div variants={item}>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent p-6 md:p-8">
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-orange-500/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />

          <div className="relative">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
                  {getGreeting()}
                </h1>
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  {streak.currentStreak > 0 && (
                    <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 px-3 py-1 shadow-md shadow-amber-500/20">
                      <Flame className="size-3.5 mr-1" />
                      {streak.currentStreak} day streak
                    </Badge>
                  )}
                  {books.length > 0 && (
                    <span className="text-muted-foreground text-sm">
                      {books.length} book{books.length !== 1 ? "s" : ""} in your library
                    </span>
                  )}
                </div>
              </div>
              {streak.currentStreak > 0 && (
                <div className="hidden sm:flex items-center gap-3 bg-background/60 backdrop-blur-sm px-4 py-2.5 rounded-2xl border border-border/50 shadow-sm">
                  <Trophy className="size-5 text-amber-500" />
                  <div className="text-right">
                    <div className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">Best</div>
                    <div className="text-sm font-bold text-amber-600 dark:text-amber-400">
                      {streak.bestStreak} days
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Mini Stats Row */}
            {(books.length > 0 || dailyStats.length > 0) && (
              <div className="grid grid-cols-3 gap-3 mt-6">
                <div className="text-center py-3 px-2 bg-background/50 rounded-xl">
                  <p className="text-xl md:text-2xl font-bold tracking-tight">{books.length}</p>
                  <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Books</p>
                </div>
                <div className="text-center py-3 px-2 bg-background/50 rounded-xl">
                  <p className="text-xl md:text-2xl font-bold tracking-tight">{totalPagesRead}</p>
                  <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Pages Read</p>
                </div>
                <div className="text-center py-3 px-2 bg-background/50 rounded-xl">
                  <p className="text-xl md:text-2xl font-bold tracking-tight">{formatTime(totalReadingTime)}</p>
                  <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Reading Time</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* ─── Continue Reading ─── */}
      <motion.div variants={item}>
        {lastReadBook ? (
          <Card
            className="cursor-pointer overflow-hidden group border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
            onClick={() => openBook(lastReadBook.id)}
          >
            <CardContent className="p-0">
              <div className="flex flex-col sm:flex-row">
                {/* Gradient Left Accent (Desktop) */}
                <div className="hidden sm:block w-1.5 bg-gradient-to-b from-amber-400 via-orange-500 to-amber-600 shrink-0" />

                <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 p-5 sm:p-6 flex-1">
                  {/* Cover */}
                  <div className="relative w-full sm:w-36 h-48 sm:h-52 rounded-xl overflow-hidden bg-muted/50 shrink-0 shadow-md">
                    {lastReadBook.coverImage ? (
                      <img
                        src={lastReadBook.coverImage}
                        alt={lastReadBook.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
                        <BookOpen className="size-12 text-muted-foreground/25" />
                      </div>
                    )}
                    <div className="absolute top-2.5 right-2.5 bg-amber-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-sm">
                      {lastReadBook.progress}%
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <BookMarked className="size-3.5 text-amber-500" />
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                          Continue Reading
                        </span>
                      </div>
                      <h2 className="text-xl font-bold truncate">{lastReadBook.title}</h2>
                      <p className="text-muted-foreground text-sm mt-1">{lastReadBook.author}</p>
                      <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1.5">
                        <Clock className="size-3" />
                        Last read {formatLastRead(lastReadBook.lastReadAt)}
                      </p>
                    </div>

                    <div className="space-y-3 mt-4 sm:mt-0">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground font-medium">
                          Page {lastReadBook.currentPage} of {lastReadBook.totalPages}
                        </span>
                        <span className="font-bold text-amber-600 dark:text-amber-400">
                          {lastReadBook.progress}%
                        </span>
                      </div>
                      <Progress
                        value={lastReadBook.progress}
                        className="h-2.5 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-amber-400 [&>div]:to-orange-500 [&>div]:rounded-full"
                      />
                      <Button className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl shadow-md shadow-amber-500/20 h-11 font-semibold">
                        Continue Reading
                        <ChevronRight className="size-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          /* ─── Empty State ─── */
          <Card className="overflow-hidden border-0 shadow-lg">
            <CardContent className="p-0">
              <div className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent" />
                <div className="absolute top-4 right-8 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl" />
                <div className="absolute bottom-4 left-8 w-24 h-24 bg-orange-500/10 rounded-full blur-3xl" />
                <div className="relative flex flex-col items-center justify-center py-16 px-6 gap-5">
                  <div className="relative">
                    <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/25">
                      <Upload className="size-9 text-white" />
                    </div>
                    <div className="absolute -inset-2 bg-amber-500/15 rounded-[1.75rem] animate-pulse" />
                  </div>
                  <div className="text-center">
                    <h3 className="text-xl font-bold">Your library is empty</h3>
                    <p className="text-muted-foreground mt-1.5 max-w-sm">
                      Upload a PDF to begin your reading journey
                    </p>
                  </div>
                  <Button
                    onClick={() => setCurrentPage("library")}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl shadow-md shadow-amber-500/20 h-11 px-8 font-semibold"
                  >
                    <Upload className="size-4 mr-2" />
                    Upload PDF
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* ─── Active Reading Shelf ─── */}
      {currentlyReading.length > 1 && (
        <motion.div variants={item} className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <BookMarked className="size-5 text-amber-500" />
              Active Reading Shelf
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage("library")}
              className="text-amber-500 hover:text-amber-600 hover:bg-amber-500/10 rounded-xl"
            >
              View All <ChevronRight className="size-4" />
            </Button>
          </div>
          <ScrollArea className="w-full">
            <div className="flex gap-4 pb-2">
              {currentlyReading.slice(0, 10).map((book) => (
                <motion.div
                  key={book.id}
                  whileHover={{ scale: 1.03, y: -4 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                >
                  <Card
                    className="cursor-pointer w-36 shrink-0 overflow-hidden border-0 shadow-md hover:shadow-lg transition-shadow duration-300"
                    onClick={() => openBook(book.id)}
                  >
                    <CardContent className="p-0">
                      <div className="w-full h-52 bg-muted/50 relative">
                        {book.coverImage ? (
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
                            <BookOpen className="size-8 text-muted-foreground/20" />
                          </div>
                        )}
                      </div>
                      <div className="p-3 space-y-2">
                        <p className="text-sm font-semibold truncate">{book.title}</p>
                        <Progress value={book.progress} className="h-1.5 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-amber-400 [&>div]:to-orange-500 [&>div]:rounded-full" />
                        <p className="text-[11px] text-muted-foreground font-medium">{book.progress}%</p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </motion.div>
      )}

      {/* ─── Quick Stats Row ─── */}
      <motion.div variants={item}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <QuickStatCard
            icon={<Library className="size-5 text-amber-500" />}
            value={String(books.length)}
            label="Books Uploaded"
            bgClass="from-amber-500/5 to-transparent"
          />
          <QuickStatCard
            icon={<Layers className="size-5 text-emerald-500" />}
            value={String(totalPagesRead)}
            label="Pages Read"
            bgClass="from-emerald-500/5 to-transparent"
          />
          <QuickStatCard
            icon={<Timer className="size-5 text-orange-500" />}
            value={formatTime(totalReadingTime)}
            label="Reading Time"
            bgClass="from-orange-500/5 to-transparent"
          />
          <QuickStatCard
            icon={<Flame className="size-5 text-rose-500" />}
            value={String(streak.currentStreak)}
            label="Current Streak"
            bgClass="from-rose-500/5 to-transparent"
          />
        </div>
      </motion.div>

      {/* ─── Today's Goal ─── */}
      <motion.div variants={item}>
        <Card className="border-0 shadow-md overflow-hidden">
          <CardContent className="p-0">
            <div className="relative">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-400 to-orange-500" />
              <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
              <div className="relative p-5 sm:p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm shadow-amber-500/20">
                    <Target className="size-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold">Today&apos;s Goal</h3>
                    <p className="text-sm text-muted-foreground">
                      {goal
                        ? `${goalProgress.current} / ${goalProgress.target} ${goalProgress.unit}`
                        : "No goal set"}
                    </p>
                  </div>
                  {goal && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-amber-500 hover:text-amber-600 hover:bg-amber-500/10 rounded-xl"
                      onClick={() => setCurrentPage("settings")}
                    >
                      Edit
                    </Button>
                  )}
                </div>

                {goal ? (
                  <div className="flex items-center gap-6">
                    {/* Circular Progress */}
                    <div className="relative w-28 h-28 shrink-0">
                      <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke="currentColor"
                          className="text-muted/30"
                          strokeWidth="7"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke="url(#goalGradient)"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray={`${2 * Math.PI * 42}`}
                          strokeDashoffset={`${2 * Math.PI * 42 * (1 - goalPercent / 100)}`}
                          style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)" }}
                        />
                        <defs>
                          <linearGradient id="goalGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#f59e0b" />
                            <stop offset="100%" stopColor="#f97316" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold">{goalPercent}%</span>
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {goalProgress.unit}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 space-y-3">
                      <Progress
                        value={goalPercent}
                        className="h-2.5 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-amber-400 [&>div]:to-orange-500 [&>div]:rounded-full"
                      />
                      {goalProgress.current < goalProgress.target ? (
                        <p className="text-sm text-muted-foreground">
                          <span className="text-amber-500 font-semibold">
                            {goalProgress.target - goalProgress.current} more{" "}
                            {goalProgress.unit === "pages" ? "pages" : "minutes"}
                          </span>{" "}
                          to reach your goal
                        </p>
                      ) : (
                        <p className="text-sm text-emerald-500 font-semibold flex items-center gap-1.5">
                          <Zap className="size-3.5" />
                          Goal completed!
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full rounded-xl h-11 font-medium"
                    onClick={() => setCurrentPage("settings")}
                  >
                    <Target className="size-4 mr-2" />
                    Set a Reading Goal
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Spacer for mobile bottom nav */}
      <div className="h-4 lg:hidden" />
    </motion.div>
  );
}

function QuickStatCard({
  icon,
  value,
  label,
  bgClass,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  bgClass: string;
}) {
  return (
    <Card className="border-0 shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden">
      <CardContent className="p-0">
        <div className={`relative bg-gradient-to-br ${bgClass} p-4`}>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-background/80 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-sm">
              {icon}
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold tracking-tight leading-none mt-0.5">{value}</p>
              <p className="text-[11px] text-muted-foreground font-medium mt-1">{label}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
