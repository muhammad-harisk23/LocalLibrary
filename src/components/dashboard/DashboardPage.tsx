"use client";

import { useMemo, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Bar, BarChart, XAxis } from "recharts";
import { format, subDays, differenceInDays } from "date-fns";
import HeatmapCalendar from "@/components/shared/HeatmapCalendar";
import { Flame, BookOpen, Target, Clock, Trophy, Calendar, Infinity, BookMarked, Library } from "lucide-react";
import { toast } from "sonner";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";
import type { ReadingGoalProgress, ReadingGoal } from "@/lib/types";

// ═══════════════════════════════════════════════════════════════════
// Animation variants
// ═══════════════════════════════════════════════════════════════════
const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3 },
  },
};

// ═══════════════════════════════════════════════════════════════════
// Utility — format duration in hours, minutes, seconds
// ═══════════════════════════════════════════════════════════════════

/**
 * Format minutes into a human-readable duration string.
 * Shows HH:MM:SS when hours are present, otherwise MM:SS.
 * For very short values, shows "<1m" or just seconds.
 */
function formatDuration(mins: number): string {
  if (mins < 1) return "<1m";
  const totalSeconds = Math.round(mins * 60);
  const hrs = Math.floor(totalSeconds / 3600);
  const minsRemain = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hrs > 0) {
    return `${hrs}:${minsRemain.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${minsRemain}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Format minutes with one decimal place — e.g. "0.5 min", "1.3 min", "2.0 min"
 */
function formatMinutesToDisplay(minutes: number): string {
  return `${(minutes).toFixed(1)} min`;
}

/**
 * Short label for time duration — e.g. "2h 15m 30s"
 */
function formatDurationLong(mins: number): string {
  if (mins < 1) return "<1m";
  const totalSeconds = Math.round(mins * 60);
  const hrs = Math.floor(totalSeconds / 3600);
  const minsRemain = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  const parts: string[] = [];
  if (hrs > 0) parts.push(`${hrs}h`);
  if (minsRemain > 0) parts.push(`${minsRemain}m`);
  if (secs > 0 && hrs === 0) parts.push(`${secs}s`);
  return parts.join(" ") || "<1m";
}

function formatRelativeDate(timestamp: number): string {
  const days = differenceInDays(Date.now(), timestamp);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return format(new Date(timestamp), "MMM d");
}

const weeklyChartConfig = {
  readingTime: { label: "Minutes", color: "#7BAF8E" },
};

// ═══════════════════════════════════════════════════════════════════
// Goal Progress Bar component
// ═══════════════════════════════════════════════════════════════════
function GoalProgressBar({ progress }: { progress: ReadingGoalProgress }) {
  const { goal, current, target, percent, achieved } = progress;
  const label = goal.scope === "global"
    ? "Daily Goal"
    : goal.bookTitle || "Book Goal";
  const unit = goal.type === "pages" ? "pages" : "min";

  // Format the current value based on type
  const displayCurrent = goal.type === "minutes"
    ? current.toFixed(1)
    : Math.round(current).toString();

  return (
    <div className="card-lith-stat p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div className="size-5 rounded-lg flex items-center justify-center" style={{
            backgroundColor: goal.scope === "global"
              ? "rgba(123,175,142,0.12)"
              : "rgba(107,158,196,0.12)"
          }}>
            {goal.scope === "global" ? (
              <Target className="size-2.5" style={{ color: "#7BAF8E" }} />
            ) : (
              <BookMarked className="size-2.5" style={{ color: "#6B9EC4" }} />
            )}
          </div>
          <span className="text-[11px] font-semibold text-muted-foreground truncate max-w-[120px]">
            {label}
          </span>
        </div>
        <AnimatePresence mode="wait">
          {achieved ? (
            <motion.span
              key="done"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex items-center gap-0.5 text-[10px] font-bold text-[#10B981]"
            >
              <Trophy className="size-2.5" /> Done!
            </motion.span>
          ) : (
            <motion.span
              key="percent"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-[10px] font-medium tabular-nums text-muted-foreground"
            >
              {percent}%
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground tabular-nums">
          {displayCurrent} / {target} {unit}
        </span>
        {goal.scope !== "global" && goal.type === "minutes" && (
          <span className="text-[10px] text-muted-foreground/60">
            {formatMinutesToDisplay(current)} / {formatMinutesToDisplay(target)}
          </span>
        )}
      </div>

      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: achieved ? "#F59E0B" : "#10B981" }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, percent)}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// MAIN DASHBOARD
// ═══════════════════════════════════════════════════════════════════
export default function DashboardPage() {
  const books = useAppStore((s) => s.books);
  const dailyStats = useAppStore((s) => s.dailyStats);
  const streak = useAppStore((s) => s.streak);
  const goal = useAppStore((s) => s.goal);
  const goals = useAppStore((s) => s.goals);
  const getReadingStats = useAppStore((s) => s.getReadingStats);
  const getTodayGoalProgress = useAppStore((s) => s.getTodayGoalProgress);
  const getAllGoalsProgress = useAppStore((s) => s.getAllGoalsProgress);
  const liveReadingSeconds = useAppStore((s) => s.liveReadingSeconds);

  const [showGoalCelebration, setShowGoalCelebration] = useState(false);
  const previousGoalAchievedRef = useRef(false);

  // ─── Derived data ───
  const stats = useMemo(() => getReadingStats(), [dailyStats, getReadingStats]);
  const goalProgress = useMemo(
    () => getTodayGoalProgress(),
    [goal, dailyStats, getTodayGoalProgress, liveReadingSeconds]
  );
  const goalPercent =
    goalProgress.target > 0
      ? Math.min(100, Math.round((goalProgress.current / goalProgress.target) * 100))
      : 0;
  const goalAchieved = goalProgress.target > 0 && goalProgress.current >= goalProgress.target;

  // ─── All goals progress (including per-book) ───
  const allGoalsProgress = useMemo(
    () => getAllGoalsProgress(),
    [goals, dailyStats, getAllGoalsProgress, liveReadingSeconds]
  );
  const globalProgress = allGoalsProgress.find((p) => p.goal.scope === "global");
  const bookGoals = allGoalsProgress.filter((p) => p.goal.scope !== "global");

  const activeBooks = useMemo(
    () => books.filter((b) => b.status === "reading"),
    [books]
  );
  const finishedBooks = useMemo(
    () => books.filter((b) => b.status === "finished"),
    [books]
  );

  // ─── Live reading timer for display ───
  const liveMinutes = liveReadingSeconds / 60;
  const [liveDisplay, setLiveDisplay] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveDisplay((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // ─── Weekly chart data ───
  const weeklyChartData = useMemo(() => {
    const data: { day: string; readingTime: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = format(subDays(new Date(), i), "yyyy-MM-dd");
      const dayStats = dailyStats.find((s) => s.date === date);
      data.push({
        day: format(subDays(new Date(), i), "EEE"),
        readingTime: dayStats?.readingTime || 0,
      });
    }
    return data;
  }, [dailyStats]);

  const activeDaysCount = useMemo(
    () => dailyStats.filter((d) => d.readingTime > 0).length,
    [dailyStats]
  );

  // ─── Goal achievement celebration ───
  useEffect(() => {
    if (goalAchieved && !previousGoalAchievedRef.current) {
      setShowGoalCelebration(true);
      toast.success("You've achieved your daily goal!", {
        description: `Target: ${goalProgress.target} ${goalProgress.unit} — Great job!`,
        duration: 5000,
      });
      const timer = setTimeout(() => setShowGoalCelebration(false), 4000);
      return () => clearTimeout(timer);
    }
    previousGoalAchievedRef.current = goalAchieved;
  }, [goalAchieved, goalProgress.target, goalProgress.unit]);

  // Hide everything if no data at all
  const hasAnyData = books.length > 0 || stats.todayTime > 0 || streak.currentStreak > 0;

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto space-y-6"
    >
      <CelebrationAnimation show={showGoalCelebration} />

      {/* ═══════════════════════════════════════════════════════════
          1. HEADER
          ═══════════════════════════════════════════════════════════ */}
      <motion.div variants={item} className="flex items-center justify-between">
        <h1 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
          Dashboard
        </h1>
        {streak.currentStreak > 0 && (
          <div className="flex items-center gap-1.5 text-amber-500">
            <Flame className="size-4" />
            <span className="text-sm font-semibold tabular-nums">
              {streak.currentStreak}
            </span>
          </div>
        )}
      </motion.div>

      {!hasAnyData ? (
        <motion.div variants={item} className="py-16 text-center">
          <p className="text-sm text-muted-foreground">
            Upload a PDF to start tracking your reading.
          </p>
        </motion.div>
      ) : (
        <>
          {/* ═══════════════════════════════════════════════════════════
              2. READING TIME CARDS — Today, This Week, This Month, This Year, All Time
              ═══════════════════════════════════════════════════════════ */}
          <motion.div variants={item} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {/* Today (with live reading time included) */}
            <div className="card-lith-stat p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="size-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(123,175,142,0.12)" }}>
                  <Clock className="size-3" style={{ color: "#7BAF8E" }} />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Today</span>
              </div>
              <p className="text-lg font-bold tabular-nums text-foreground leading-none">
                {formatDuration(stats.todayTime + (liveReadingSeconds > 0 ? liveReadingSeconds / 60 : 0))}
              </p>
              {liveReadingSeconds > 0 && (
                <p className="text-[9px] text-[#7BAF8E] font-medium animate-pulse">
                  ● {formatMinutesToDisplay(liveReadingSeconds / 60)} live
                </p>
              )}
              <p className="text-[10px] text-muted-foreground">{stats.todayPages} pages</p>
            </div>

            {/* This Week */}
            <div className="card-lith-stat p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="size-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(107,158,196,0.12)" }}>
                  <Calendar className="size-3" style={{ color: "#6B9EC4" }} />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Week</span>
              </div>
              <p className="text-lg font-bold tabular-nums text-foreground leading-none">{formatDuration(stats.weekTime)}</p>
              <p className="text-[10px] text-muted-foreground">{stats.weekPages} pages</p>
            </div>

            {/* This Month */}
            <div className="card-lith-stat p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="size-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(196,168,107,0.12)" }}>
                  <Calendar className="size-3" style={{ color: "#C4A86B" }} />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Month</span>
              </div>
              <p className="text-lg font-bold tabular-nums text-foreground leading-none">{formatDuration(stats.monthTime)}</p>
              <p className="text-[10px] text-muted-foreground">{stats.monthPages} pages</p>
            </div>

            {/* This Year */}
            <div className="card-lith-stat p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="size-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(138,111,163,0.12)" }}>
                  <Trophy className="size-3" style={{ color: "#8A6FA3" }} />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Year</span>
              </div>
              <p className="text-lg font-bold tabular-nums text-foreground leading-none">{formatDuration(stats.yearTime)}</p>
              <p className="text-[10px] text-muted-foreground">{stats.yearPages} pages</p>
            </div>

            {/* All Time */}
            <div className="card-lith p-3.5 space-y-1.5 col-span-2 sm:col-span-1">
              <div className="flex items-center gap-1.5">
                <div className="size-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(93,142,114,0.15)" }}>
                  <Infinity className="size-3" style={{ color: "#5D8E72" }} />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">All Time</span>
              </div>
              <p className="text-lg font-bold tabular-nums text-foreground leading-none">{formatDuration(stats.totalTime)}</p>
              <p className="text-[10px] text-muted-foreground">{stats.totalPages} pages</p>
            </div>
          </motion.div>

          {/* ═══════════════════════════════════════════════════════════
              3. SHOW LIVE READING INDICATOR (when active)
              ═══════════════════════════════════════════════════════════ */}
          {liveReadingSeconds > 0 && (
            <motion.div
              variants={item}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#7BAF8E]/5 border border-[#7BAF8E]/20 rounded-lg px-3 py-2 flex items-center gap-2"
            >
              <span className="relative flex size-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#7BAF8E] opacity-75"></span>
                <span className="relative inline-flex rounded-full size-2 bg-[#7BAF8E]"></span>
              </span>
              <span className="text-xs font-medium text-[#7BAF8E]">
                Reading now — {formatMinutesToDisplay(liveMinutes)} accumulated
              </span>
            </motion.div>
          )}

          {/* ═══════════════════════════════════════════════════════════
              4. GOALS SECTION — Overall + Per-Book
              ═══════════════════════════════════════════════════════════ */}
          <motion.div variants={item}>
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Target className="size-3" />
              Goal Progress
            </h2>

            <div className="space-y-2">
              {/* Global goal (if exists) */}
              {globalProgress && <GoalProgressBar progress={globalProgress} />}

              {/* Per-book/document goals */}
              {bookGoals.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {bookGoals.map((gp) => (
                    <GoalProgressBar key={gp.goal.id} progress={gp} />
                  ))}
                </div>
              )}

              {goals.length === 0 && (
                <p className="text-[11px] text-muted-foreground px-1">
                  No goals set — go to Settings to create one.
                </p>
              )}
            </div>
          </motion.div>

          {/* ═══════════════════════════════════════════════════════════
              5. QUICK SUMMARY LINE
              ═══════════════════════════════════════════════════════════ */}
          <motion.div variants={item} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span>
              <span className="font-semibold text-foreground tabular-nums">{books.length}</span>{" "}
              book{books.length !== 1 ? "s" : ""}
            </span>
            <span className="text-border">·</span>
            <span>
              <span className="font-semibold text-foreground tabular-nums">{stats.totalPages.toLocaleString()}</span>{" "}
              pages read
            </span>
            <span className="text-border">·</span>
            <span>
              <span className="font-semibold text-foreground tabular-nums">{finishedBooks.length}</span>{" "}
              finished
            </span>
            <span className="text-border">·</span>
            <span>
              <span className="font-semibold text-foreground tabular-nums">{formatDurationLong(stats.totalTime)}</span>{" "}
              total reading
            </span>
          </motion.div>

          {/* ═══════════════════════════════════════════════════════════
              6. ACTIVE BOOKS LIST
              ═══════════════════════════════════════════════════════════ */}
          {activeBooks.length > 0 && (
            <motion.div variants={item}>
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Active Books
              </h2>
              <ScrollArea className="max-h-[220px]">
                <div className="space-y-1 pr-2">
                  {activeBooks.slice(0, 6).map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-secondary/60 transition-colors group cursor-pointer"
                      onClick={() => useAppStore.getState().openBook(b.id)}
                    >
                      {/* Book Cover */}
                      <div className="w-8 h-11 rounded bg-secondary overflow-hidden shrink-0">
                        {b.coverImage ? (
                          <img
                            src={b.coverImage}
                            alt={b.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="size-3 text-muted-foreground" />
                          </div>
                        )}
                      </div>

                      {/* Book Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-medium truncate group-hover:text-[#7BAF8E] transition-colors text-foreground">
                          {b.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          pg {b.currentPage}/{b.totalPages} · {formatRelativeDate(b.lastReadAt)}
                        </p>
                      </div>

                      {/* Progress */}
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="w-16 h-1 bg-secondary rounded-full overflow-hidden">
                          <motion.div
                            className="h-full rounded-full bg-[#7BAF8E]"
                            initial={{ width: 0 }}
                            animate={{ width: `${b.progress}%` }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                          />
                        </div>
                        <span className="text-[11px] font-medium tabular-nums text-muted-foreground w-7 text-right">
                          {b.progress}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </motion.div>
          )}

          {/* ═══════════════════════════════════════════════════════════
              7. STREAK
              ═══════════════════════════════════════════════════════════ */}
          <motion.div variants={item}>
            <div className="flex items-center gap-1.5 mb-1">
              <Flame className="size-3.5 text-orange-500" />
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Streak</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tabular-nums">{streak.currentStreak}</span>
              <span className="text-xs text-muted-foreground">days</span>
            </div>
            {streak.bestStreak > 0 && (
              <p className="text-[11px] text-muted-foreground mt-0.5">
                best: {streak.bestStreak}
              </p>
            )}
          </motion.div>

          {/* ═══════════════════════════════════════════════════════════
              8. READING ACTIVITY HEATMAP
              ═══════════════════════════════════════════════════════════ */}
          <motion.div variants={item}>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Reading Activity
              </h2>
              <span className="text-[11px] text-muted-foreground font-medium tabular-nums">
                {activeDaysCount} active days
              </span>
            </div>
            <HeatmapCalendar dailyStats={dailyStats} days={90} />
          </motion.div>

          {/* ═══════════════════════════════════════════════════════════
              9. WEEKLY CHART
              ═══════════════════════════════════════════════════════════ */}
          <motion.div variants={item}>
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              This Week
            </h2>
            <ChartContainer
              config={weeklyChartConfig}
              className="h-[140px] w-full"
            >
              <BarChart data={weeklyChartData}>
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tick={{
                    fontSize: 11,
                    fontWeight: 500,
                    fill: "var(--color-muted-foreground)",
                  }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar
                  dataKey="readingTime"
                  fill="var(--color-readingTime)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ChartContainer>
          </motion.div>
        </>
      )}

      {/* Bottom safe spacer */}
      <div className="h-4 lg:hidden" />
    </motion.div>
  );
}