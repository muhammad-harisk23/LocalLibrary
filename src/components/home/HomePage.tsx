"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { format, isToday, isYesterday, parseISO } from "date-fns";
import {
  Flame,
  ChevronRight,
  BookMarked,
  Clock,
  Target,
  Trophy,
  Upload,
  ArrowRight,
  BookOpen,
  Zap,
} from "lucide-react";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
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
  const getTodayGoalProgress = useAppStore((s) => s.getTodayGoalProgress);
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

  const goalProgress = useMemo(() => getTodayGoalProgress(), [goal, books, getTodayGoalProgress]);
  const goalPercent = goalProgress.target > 0 ? Math.min(100, Math.round((goalProgress.current / goalProgress.target) * 100)) : 0;

  // Smart Insights
  const mostAdvanced = useMemo(() => {
    const reading = books.filter((b) => b.status === "reading");
    return reading.length > 0 ? reading.sort((a, b) => b.progress - a.progress)[0] : null;
  }, [books]);

  const closestToFinish = useMemo(() => {
    const unfinished = books.filter((b) => b.status === "reading" && b.progress < 100);
    return unfinished.length > 0 ? unfinished.sort((a, b) => b.progress - a.progress)[0] : null;
  }, [books]);

  const mostNeglected = useMemo(() => {
    const reading = books.filter((b) => b.status === "reading");
    return reading.length > 0 ? reading.sort((a, b) => a.lastReadAt - b.lastReadAt)[0] : null;
  }, [books]);

  const hasCompletedBook = useMemo(
    () => books.some((b) => b.progress >= 100),
    [books]
  );

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto space-y-6"
    >
      <CelebrationAnimation show={hasCompletedBook} />

      {/* Greeting & Streak */}
      <motion.div variants={item} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">
            {getGreeting()}{" "}
            {streak.currentStreak > 0 && (
              <span className="inline-flex items-center gap-1.5 text-amber-500">
                <Flame className="size-6" />
                {streak.currentStreak} day streak
              </span>
            )}
          </h1>
          <p className="text-muted-foreground mt-1">
            {books.length === 0
              ? "Start your reading journey today"
              : `${books.length} book${books.length !== 1 ? "s" : ""} in your library`}
          </p>
        </div>
        {streak.currentStreak > 0 && (
          <div className="hidden sm:flex items-center gap-2 bg-amber-500/10 px-4 py-2 rounded-xl">
            <Trophy className="size-5 text-amber-500" />
            <div className="text-right">
              <div className="text-xs text-muted-foreground">Best Streak</div>
              <div className="text-sm font-bold text-amber-600 dark:text-amber-400">
                {streak.bestStreak} days
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* Continue Reading */}
      <motion.div variants={item}>
        {lastReadBook ? (
          <Card
            className="cursor-pointer overflow-hidden group hover:shadow-lg transition-shadow border-amber-500/20 dark:border-amber-500/10"
            onClick={() => openBook(lastReadBook.id)}
          >
            <CardContent className="p-0">
              <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 p-5 sm:p-6">
                {/* Cover */}
                <div className="relative w-full sm:w-36 h-48 sm:h-auto rounded-lg overflow-hidden bg-muted shrink-0">
                  {lastReadBook.coverImage ? (
                    <img
                      src={lastReadBook.coverImage}
                      alt={lastReadBook.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen className="size-12 text-muted-foreground/30" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2 bg-amber-500 text-white text-xs font-bold px-2 py-1 rounded-lg">
                    {lastReadBook.progress}%
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <h2 className="text-lg font-bold truncate">{lastReadBook.title}</h2>
                    <p className="text-muted-foreground text-sm mt-1">{lastReadBook.author}</p>
                    <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                      <Clock className="size-3" />
                      Last read {formatLastRead(lastReadBook.lastReadAt)}
                    </p>
                  </div>

                  <div className="space-y-3 mt-4 sm:mt-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Page {lastReadBook.currentPage} of {lastReadBook.totalPages}
                      </span>
                      <span className="font-medium text-amber-600 dark:text-amber-400">
                        {lastReadBook.progress}%
                      </span>
                    </div>
                    <Progress
                      value={lastReadBook.progress}
                      className="h-2.5 [&>div]:bg-amber-500"
                    />
                    <Button className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-white">
                      Continue Reading
                      <ArrowRight className="size-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card
            className="cursor-pointer hover:shadow-lg transition-shadow border-dashed"
            onClick={() => setCurrentPage("library")}
          >
            <CardContent className="flex flex-col items-center justify-center py-12 gap-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center">
                <Upload className="size-8 text-amber-500" />
              </div>
              <div className="text-center">
                <h3 className="font-semibold text-lg">Upload Your First Book</h3>
                <p className="text-muted-foreground text-sm mt-1">
                  Add a PDF to start your reading journey
                </p>
              </div>
              <Button className="bg-amber-500 hover:bg-amber-600 text-white">
                <Upload className="size-4 mr-2" />
                Upload PDF
              </Button>
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* Active Reading Shelf */}
      {currentlyReading.length > 1 && (
        <motion.div variants={item} className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <BookMarked className="size-5 text-amber-500" />
              Active Reading Shelf
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage("library")}
              className="text-amber-500"
            >
              View All <ChevronRight className="size-4" />
            </Button>
          </div>
          <ScrollArea className="w-full">
            <div className="flex gap-4 pb-2">
              {currentlyReading.slice(0, 10).map((book) => (
                <motion.div
                  key={book.id}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Card
                    className="cursor-pointer w-40 shrink-0 overflow-hidden hover:shadow-md transition-shadow"
                    onClick={() => openBook(book.id)}
                  >
                    <CardContent className="p-0">
                      <div className="w-full h-56 bg-muted relative">
                        {book.coverImage ? (
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="size-8 text-muted-foreground/30" />
                          </div>
                        )}
                      </div>
                      <div className="p-3 space-y-2">
                        <p className="text-sm font-medium truncate">{book.title}</p>
                        <Progress value={book.progress} className="h-1.5 [&>div]:bg-amber-500" />
                        <p className="text-xs text-muted-foreground">{book.progress}%</p>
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

      {/* Today's Goal */}
      <motion.div variants={item}>
        <Card className="border-amber-500/20 dark:border-amber-500/10">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <Target className="size-5 text-amber-500" />
              </div>
              <div>
                <h3 className="font-semibold">Today&apos;s Goal</h3>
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
                  className="ml-auto"
                  onClick={() => setCurrentPage("settings")}
                >
                  Edit
                </Button>
              )}
            </div>

            {goal ? (
              <div className="flex items-center gap-6">
                {/* Circular Progress */}
                <div className="relative w-24 h-24 shrink-0">
                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="currentColor"
                      className="text-muted/50"
                      strokeWidth="8"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="currentColor"
                      className="text-amber-500"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      strokeDashoffset={`${2 * Math.PI * 42 * (1 - goalPercent / 100)}`}
                      style={{ transition: "stroke-dashoffset 0.6s ease" }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-bold">{goalPercent}%</span>
                  </div>
                </div>

                <div className="flex-1 space-y-2">
                  <Progress value={goalPercent} className="h-3 [&>div]:bg-amber-500" />
                  {goalProgress.current < goalProgress.target ? (
                    <p className="text-sm text-muted-foreground">
                      <span className="text-amber-500 font-medium">
                        {goalProgress.target - goalProgress.current} more{" "}
                        {goalProgress.unit === "pages" ? "pages" : "minutes"}
                      </span>{" "}
                      to reach your goal
                    </p>
                  ) : (
                    <p className="text-sm text-emerald-500 font-medium flex items-center gap-1">
                      <Zap className="size-3" />
                      Goal completed!
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setCurrentPage("settings")}
              >
                <Target className="size-4 mr-2" />
                Set a Reading Goal
              </Button>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Smart Insights */}
      <motion.div variants={item} className="space-y-3">
        <h3 className="font-semibold text-lg flex items-center gap-2">
          <Zap className="size-5 text-amber-500" />
          Smart Insights
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Most Advanced */}
          {mostAdvanced && (
            <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => openBook(mostAdvanced.id)}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
                  <BookMarked className="size-5 text-emerald-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">Most Advanced</p>
                  <p className="text-sm font-medium truncate">{mostAdvanced.title}</p>
                </div>
                <span className="text-sm font-bold text-emerald-500">{mostAdvanced.progress}%</span>
              </CardContent>
            </Card>
          )}

          {/* Closest to Finish */}
          {closestToFinish && (
            <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => openBook(closestToFinish.id)}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
                  <Trophy className="size-5 text-amber-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">Closest to Finish</p>
                  <p className="text-sm font-medium truncate">{closestToFinish.title}</p>
                </div>
                <span className="text-sm font-bold text-amber-500">{closestToFinish.progress}%</span>
              </CardContent>
            </Card>
          )}

          {/* Most Neglected */}
          {mostNeglected && mostAdvanced && mostNeglected.id !== mostAdvanced.id && (
            <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => openBook(mostNeglected.id)}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center shrink-0">
                  <Clock className="size-5 text-rose-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">Most Neglected</p>
                  <p className="text-sm font-medium truncate">{mostNeglected.title}</p>
                </div>
                <span className="text-xs text-muted-foreground">{formatLastRead(mostNeglected.lastReadAt)}</span>
              </CardContent>
            </Card>
          )}

          {/* Best Streak */}
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center shrink-0">
                <Flame className="size-5 text-orange-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">Best Streak</p>
                <p className="text-sm font-medium">{streak.bestStreak} consecutive days</p>
              </div>
              <span className="text-sm font-bold text-orange-500">
                <Flame className="size-4" />
              </span>
            </CardContent>
          </Card>
        </div>
      </motion.div>

      {/* Spacer for mobile bottom nav */}
      <div className="h-4 lg:hidden" />
    </motion.div>
  );
}
