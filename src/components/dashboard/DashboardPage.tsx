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
import { Flame, BookOpen, Target, Clock, Trophy, Calendar, Infinity } from "lucide-react";
import { toast } from "sonner";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";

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
// MAIN DASHBOARD
// ═══════════════════════════════════════════════════════════════════
export default function DashboardPage() {
  const books = useAppStore((s) => s.books);
  const dailyStats = useAppStore((s) => s.dailyStats);
  const streak = useAppStore((s) => s.streak);
  const goal = useAppStore((s) => s.goal);
  const getReadingStats = useAppStore((s) => s.getReadingStats);
  const getTodayGoalProgress = useAppStore((s) => s.getTodayGoalProgress);

  const [showGoalCelebration, setShowGoalCelebration] = useState(false);
  const previousGoalAchievedRef = useRef(false);

  // ─── Derived data ───
  const stats = useMemo(() => getReadingStats(), [dailyStats, getReadingStats]);
  const goalProgress = useMemo(
    () => getTodayGoalProgress(),
    [goal, dailyStats, getTodayGoalProgress]
  );
  const goalPercent =
    goalProgress.target > 0
      ? Math.min(100, Math.round((goalProgress.current / goalProgress.target) * 100))
      : 0;
  const goalAchieved = goalProgress.target > 0 && goalProgress.current >= goalProgress.target;

  const activeBooks = useMemo(
    () => books.filter((b) => b.status === "reading"),
    [books]
  );
  const finishedBooks = useMemo(
    () => books.filter((b) => b.status === "finished"),
    [books]
  );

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
            {/* Today */}
            <div className="card-lith-stat p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="size-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(123,175,142,0.12)" }}>
                  <Clock className="size-3" style={{ color: "#7BAF8E" }} />
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Today</span>
              </div>
              <p className="text-lg font-bold tabular-nums text-foreground leading-none">{formatDuration(stats.todayTime)}</p>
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
              3. QUICK SUMMARY LINE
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
              4. ACTIVE BOOKS LIST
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
              5. STREAK + GOAL — Side by side, flat
              ═══════════════════════════════════════════════════════════ */}
          <motion.div variants={item} className="grid grid-cols-2 gap-4">
            {/* Streak */}
            <div>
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
            </div>

            {/* Goal */}
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <Target className="size-3.5 text-muted-foreground" />
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Daily Goal
                </span>
              </div>
              {goal ? (
                <>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {goalProgress.current} / {goalProgress.target} {goalProgress.unit}
                    </span>
                    <AnimatePresence mode="wait">
                      {goalPercent >= 100 ? (
                        <motion.span
                          key="done"
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="flex items-center gap-0.5 text-[10px] font-bold text-[#10B981]"
                        >
                          <Trophy className="size-2.5" /> Achieved!
                        </motion.span>
                      ) : (
                        <motion.span
                          key="percent"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-[11px] font-medium tabular-nums text-muted-foreground"
                        >
                          {goalPercent}%
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                  <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: goalPercent >= 100 ? "#F59E0B" : "#10B981" }}
                      initial={{ width: 0 }}
                      animate={{ width: `${goalPercent}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                    />
                  </div>
                  {goalPercent >= 100 && (
                    <p className="text-[10px] text-[#10B981] font-semibold mt-1">
                      Daily goal achieved!
                    </p>
                  )}
                </>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  No goal set — go to Settings
                </p>
              )}
            </div>
          </motion.div>

          {/* ═══════════════════════════════════════════════════════════
              6. READING ACTIVITY HEATMAP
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
              7. WEEKLY CHART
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
