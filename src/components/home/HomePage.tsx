"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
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
  ArrowRight,
  Sparkles,
} from "lucide-react";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const item = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] } },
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
      className="p-5 md:p-8 lg:p-10 max-w-4xl mx-auto space-y-7"
    >
      <CelebrationAnimation show={hasCompletedBook} />

      {/* ─── Greeting ─── */}
      <motion.div variants={item}>
        <div className="space-y-1">
          <h1 className="text-[22px] md:text-2xl font-semibold tracking-tight">
            {getGreeting()}
          </h1>
          <p className="text-muted-foreground text-[13px] font-medium">
            {books.length > 0
              ? `${books.length} book${books.length !== 1 ? "s" : ""} in your library`
              : "Start your reading journey today"}
          </p>
        </div>
      </motion.div>

      {/* ─── Continue Reading ─── */}
      <motion.div variants={item}>
        {lastReadBook ? (
          <Card
            className="group overflow-hidden border-border/50 bg-card shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
            onClick={() => openBook(lastReadBook.id)}
          >
            <CardContent className="p-4 md:p-5">
              <div className="flex flex-col sm:flex-row gap-4 md:gap-5">
                {/* Cover */}
                <div className="relative w-full sm:w-24 h-36 sm:h-36 rounded-lg overflow-hidden bg-muted/50 shrink-0">
                  {lastReadBook.coverImage ? (
                    <img
                      src={lastReadBook.coverImage}
                      alt={lastReadBook.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen className="size-7 text-muted-foreground/15" />
                    </div>
                  )}
                  <div className="absolute top-1.5 right-1.5">
                    <Badge className="bg-foreground text-background border-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-md">
                      {lastReadBook.progress}%
                    </Badge>
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <BookMarked className="size-3 text-muted-foreground" />
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.06em]">
                        Continue reading
                      </span>
                    </div>
                    <h2 className="text-[15px] font-semibold tracking-tight truncate leading-snug">
                      {lastReadBook.title}
                    </h2>
                    <p className="text-muted-foreground text-[13px] mt-0.5">{lastReadBook.author}</p>
                    <p className="text-[11px] text-muted-foreground/70 mt-1.5 flex items-center gap-1.5">
                      <Clock className="size-3" />
                      Last read {formatLastRead(lastReadBook.lastReadAt)}
                    </p>
                  </div>

                  <div className="space-y-2.5 mt-3 sm:mt-0">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-muted-foreground font-medium">
                        Page {lastReadBook.currentPage} of {lastReadBook.totalPages}
                      </span>
                      <span className="font-semibold tabular-nums">{lastReadBook.progress}%</span>
                    </div>
                    <Progress value={lastReadBook.progress} className="h-[5px]" />
                    <Button className="w-full sm:w-auto rounded-lg h-9 font-medium text-[13px] shadow-sm">
                      Continue
                      <ArrowRight className="size-3.5 ml-1.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden border-border/50 bg-card shadow-sm">
            <CardContent className="py-14 flex flex-col items-center gap-5 px-6">
              <div className="w-12 h-12 rounded-xl bg-muted/50 flex items-center justify-center">
                <Upload className="size-5 text-muted-foreground" />
              </div>
              <div className="text-center space-y-1">
                <h3 className="text-[15px] font-semibold">Your library is empty</h3>
                <p className="text-muted-foreground text-[13px] max-w-xs">
                  Upload a PDF to begin your reading journey
                </p>
              </div>
              <Button
                onClick={() => setCurrentPage("library")}
                variant="outline"
                className="rounded-lg h-9 font-medium text-[13px]"
              >
                <Upload className="size-3.5 mr-2" />
                Upload PDF
              </Button>
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* ─── Stats Row ─── */}
      {books.length > 0 && (
        <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          <StatPill
            icon={<Library className="size-3.5 text-muted-foreground" />}
            value={String(books.length)}
            label="Books"
          />
          <StatPill
            icon={<Layers className="size-3.5 text-muted-foreground" />}
            value={String(totalPagesRead)}
            label="Pages read"
          />
          <StatPill
            icon={<Timer className="size-3.5 text-muted-foreground" />}
            value={formatTime(totalReadingTime)}
            label="Reading time"
          />
          <StatPill
            icon={<Flame className="size-3.5 text-muted-foreground" />}
            value={String(streak.currentStreak)}
            label="Day streak"
            highlight={streak.currentStreak > 0}
          />
        </motion.div>
      )}

      {/* ─── Active Shelf ─── */}
      {currentlyReading.length > 1 && (
        <motion.div variants={item} className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-semibold tracking-tight flex items-center gap-2">
              <BookMarked className="size-3.5 text-muted-foreground" />
              Active shelf
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage("library")}
              className="text-muted-foreground rounded-lg h-7 text-[11px] font-medium"
            >
              View all <ChevronRight className="size-3 ml-0.5" />
            </Button>
          </div>
          <ScrollArea className="w-full">
            <div className="flex gap-2.5 pb-2">
              {currentlyReading.slice(0, 10).map((book) => (
                <Card
                  key={book.id}
                  className="cursor-pointer w-24 shrink-0 overflow-hidden border-border/50 bg-card shadow-sm hover:shadow-md transition-all duration-200 group"
                  onClick={() => openBook(book.id)}
                >
                  <CardContent className="p-0">
                    <div className="w-full aspect-[3/4] bg-muted/50 relative overflow-hidden">
                      {book.coverImage ? (
                        <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <BookOpen className="size-5 text-muted-foreground/12" />
                        </div>
                      )}
                    </div>
                    <div className="p-2 space-y-1.5">
                      <p className="text-[11px] font-medium truncate leading-tight">{book.title}</p>
                      <Progress value={book.progress} className="h-[3px]" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </motion.div>
      )}

      {/* ─── Today's Goal ─── */}
      <motion.div variants={item}>
        <Card className="border-border/50 bg-card shadow-sm overflow-hidden">
          <CardContent className="p-4 md:p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <Target className="size-3.5 text-muted-foreground" />
                <h3 className="text-[13px] font-semibold tracking-tight">Daily goal</h3>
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
