"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart, XAxis } from "recharts";
import { format, subDays } from "date-fns";
import { cn } from "@/lib/utils";
import {
  Flame,
  Clock,
  BookOpen,
  CheckCircle2,
  Trophy,
  Calendar,
  Target,
  TrendingUp,
  Zap,
  Award,
  BarChart3,
  ArrowUpRight,
  Sparkles,
  Timer,
} from "lucide-react";
import HeatmapCalendar from "@/components/shared/HeatmapCalendar";

// ─── Animation variants ───
const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] },
  },
};

// ─── Utility ───
function formatMinutes(mins: number): string {
  if (mins < 1) return "<1m";
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

const weeklyChartConfig = {
  readingTime: { label: "Minutes", color: "oklch(0.7 0.15 55)" },
};

// ═══════════════════════════════════════════════════════════════════
// Premium Stat Card
// ═══════════════════════════════════════════════════════════════════

function PremiumStat({
  icon,
  label,
  value,
  sub,
  accent = false,
  iconBg,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
  iconBg?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl p-4 md:p-5 transition-all duration-200",
        "border border-border",
        "bg-card",
        accent
          ? "border-[#7BAF8E]/30"
          : "hover:border-border"
      )}
    >
      <div
        className={cn(
          "w-8 h-8 rounded-xl flex items-center justify-center mb-3",
          iconBg || "bg-secondary"
        )}
      >
        {icon}
      </div>
      <p className="text-xl md:text-2xl font-bold tracking-tight leading-none tabular-nums">
        {value}
      </p>
      <p className="text-[12px] font-semibold mt-1.5 text-muted-foreground uppercase tracking-wider">
        {label}
      </p>
      <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
        {sub}
      </p>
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
  const sessions = useAppStore((s) => s.sessions);
  const getReadingStats = useAppStore((s) => s.getReadingStats);
  const getTodayGoalProgress = useAppStore((s) => s.getTodayGoalProgress);

  const stats = useMemo(() => getReadingStats(), [dailyStats, getReadingStats]);
  const goalProgress = useMemo(() => getTodayGoalProgress(), [goal, dailyStats, getTodayGoalProgress]);
  const goalPercent = goalProgress.target > 0 ? Math.min(100, Math.round((goalProgress.current / goalProgress.target) * 100)) : 0;

  const activeBooks = useMemo(() => books.filter((b) => b.status === "reading"), [books]);
  const finishedBooks = useMemo(() => books.filter((b) => b.status === "finished"), [books]);
  const completionRate = books.length > 0 ? Math.round((finishedBooks.length / books.length) * 100) : 0;

  // Weekly chart data
  const weeklyChartData = useMemo(() => {
    const data = [];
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

  const recentSessions = useMemo(() => sessions.slice(0, 8), [sessions]);

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-5"
    >
      {/* ─── Page Header ─── */}
      <motion.div variants={item} className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="text-[13px] text-muted-foreground font-medium mt-0.5">
            Your reading at a glance
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-[#7BAF8E]/10 px-3 py-1.5">
            <Flame className="size-3.5 text-[#7BAF8E]" />
            <span className="text-[12px] font-bold text-[#7BAF8E] tabular-nums">
              {streak.currentStreak} day streak
            </span>
          </div>
        </div>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          HEATMAP — Full width, always visible
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <Card className="bg-card border-border overflow-hidden">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center">
                  <Calendar className="size-4 text-orange-400" />
                </div>
                <div>
                  <h2 className="text-[14px] font-semibold tracking-tight text-foreground">
                    Reading Activity
                  </h2>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    Last 90 days
                  </p>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-2">
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                  <ArrowUpRight className="size-3 text-emerald-500" />
                  <span className="tabular-nums">
                    {dailyStats.filter((d) => d.readingTime > 0).length} active days
                  </span>
                </div>
              </div>
            </div>
            <HeatmapCalendar dailyStats={dailyStats} days={90} />
          </CardContent>
        </Card>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          STATS GRID — 6 premium stat cards
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <PremiumStat
          icon={<Clock className="size-4 text-amber-500" />}
          label="Today"
          value={formatMinutes(stats.todayTime)}
          sub={`${stats.todayPages} pages read`}
          accent={stats.todayTime > 0}
          iconBg="bg-[#7BAF8E]/10"
        />
        <PremiumStat
          icon={<TrendingUp className="size-4 text-blue-500" />}
          label="This week"
          value={formatMinutes(stats.weekTime)}
          sub={`${stats.weekPages} pages read`}
          accent={stats.weekTime > 0}
          iconBg="bg-blue-500/10"
        />
        <PremiumStat
          icon={<Calendar className="size-4 text-violet-500" />}
          label="This month"
          value={formatMinutes(stats.monthTime)}
          sub={`${stats.monthPages} pages read`}
          accent={stats.monthTime > 0}
          iconBg="bg-violet-500/10"
        />
        <PremiumStat
          icon={<BookOpen className="size-4 text-emerald-500" />}
          label="Pages today"
          value={String(stats.todayPages)}
          sub="pages turned"
          iconBg="bg-[#34C759]/10"
        />
        <PremiumStat
          icon={<BarChart3 className="size-4 text-rose-500" />}
          label="Total books"
          value={String(books.length)}
          sub={`${activeBooks.length} currently reading`}
          iconBg="bg-rose-500/10"
        />
        <PremiumStat
          icon={<CheckCircle2 className="size-4 text-emerald-500" />}
          label="Completed"
          value={String(finishedBooks.length)}
          sub={`${completionRate}% completion rate`}
          iconBg="bg-[#34C759]/10"
        />
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          STREAK HERO + GOAL — Side by side
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* ── Streak Card ── */}
        <Card className="bg-card border-border overflow-hidden">
          <CardContent className="p-5 md:p-6">
            <div className="flex items-center gap-5">
              {/* Streak Ring */}
              <div className="relative shrink-0">
                <div className="w-24 h-24 md:w-28 md:h-28">
                  <svg className="w-24 h-24 md:w-28 md:h-28 -rotate-90" viewBox="0 0 100 100">
                    {/* Background ring */}
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke="var(--border)"
                      strokeWidth="5"
                    />
                    {/* Progress ring */}
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke="#7BAF8E"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      strokeDashoffset={`${2 * Math.PI * 42 * (1 - Math.min(streak.currentStreak, 30) / 30)}`}
                      style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1)" }}
                    />
                  </svg>
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <Flame className="size-4 text-orange-500 mb-0.5" />
                  <span className="text-2xl md:text-3xl font-bold tracking-tight tabular-nums">
                    {streak.currentStreak}
                  </span>
                  <span className="text-[9px] text-muted-foreground font-medium">
                    days
                  </span>
                </div>
              </div>

              {/* Streak Info */}
              <div className="flex-1 min-w-0 space-y-3">
                <div>
                  <h3 className="text-[15px] font-semibold tracking-tight text-foreground">
                    Current Streak
                  </h3>
                  <p className="text-[12px] text-muted-foreground mt-0.5 leading-relaxed">
                    {streak.currentStreak > 0
                      ? "You are on fire! Keep the momentum going."
                      : "Start reading today to build your streak."}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <div className="flex items-center gap-1.5 rounded-lg bg-[#7BAF8E]/10 px-2.5 py-1.5">
                    <Trophy className="size-3 text-[#7BAF8E]" />
                    <span className="text-[11px] font-semibold text-[#7BAF8E] tabular-nums">
                      Best: {streak.bestStreak}
                    </span>
                  </div>
                  {streak.lastReadingDate && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1.5">
                      <Calendar className="size-3 text-muted-foreground" />
                      <span className="text-[11px] text-muted-foreground font-medium">
                        Last: {format(new Date(streak.lastReadingDate + "T00:00:00"), "MMM d")}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Goal Progress Card ── */}
        <Card className="bg-card border-border overflow-hidden">
          <CardContent className="p-5 md:p-6">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center">
                <Target className="size-4 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold tracking-tight text-foreground">
                  Daily Goal
                </h3>
                <p className="text-[11px] text-muted-foreground font-medium">
                  {goal
                    ? `${goal.type === "pages" ? "Pages" : "Minutes"} target: ${goal.dailyTarget}/day`
                    : "Set a goal in Settings"}
                </p>
              </div>
            </div>

            {goal ? (
              <div className="flex items-center gap-5">
                {/* Goal Ring */}
                <div className="relative w-20 h-20 shrink-0">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="var(--border)" strokeWidth="6" />
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke="#34C759"
                      strokeWidth="6" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      strokeDashoffset={`${2 * Math.PI * 42 * (1 - goalPercent / 100)}`}
                      style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)" }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-[17px] font-bold tabular-nums">{goalPercent}%</span>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5">
                  {/* Progress bar */}
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-[#34C759]"
                      initial={{ width: 0 }}
                      animate={{ width: `${goalPercent}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-muted-foreground font-medium tabular-nums">
                      {goalProgress.current} / {goalProgress.target} {goalProgress.unit}
                    </span>
                    {goalPercent >= 100 ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-[#34C759] bg-[#34C759]/10 px-2 py-0.5 rounded-lg">
                        <Zap className="size-3" />
                        Done!
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground font-medium tabular-nums">
                        {goalProgress.target - goalProgress.current} to go
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6 gap-3">
                <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center">
                  <Target className="size-5 text-muted-foreground" />
                </div>
                <p className="text-[13px] text-muted-foreground text-center">
                  No goal set yet
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          WEEKLY CHART + ACTIVE BOOKS
          ═══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Weekly Reading Chart */}
        <motion.div variants={item}>
          <Card className="bg-card border-border overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center">
                  <TrendingUp className="size-4 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold tracking-tight text-foreground">
                    Weekly Reading
                  </h3>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    Minutes per day
                  </p>
                </div>
              </div>
              <ChartContainer config={weeklyChartConfig} className="h-[150px] w-full">
                <BarChart data={weeklyChartData}>
                  <XAxis
                    dataKey="day"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fontWeight: 500, fill: "var(--color-muted-foreground)" }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="readingTime"
                    fill="var(--color-readingTime)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                  />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Active Books */}
        <motion.div variants={item}>
          <Card className="bg-card border-border overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center">
                  <BookOpen className="size-4 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold tracking-tight text-foreground">
                    Active Books
                  </h3>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {activeBooks.length} in progress
                  </p>
                </div>
              </div>
              {activeBooks.length > 0 ? (
                <ScrollArea className="max-h-[180px]">
                  <div className="space-y-3 pr-2">
                    {activeBooks.slice(0, 5).map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-secondary transition-colors group cursor-pointer"
                        onClick={() => useAppStore.getState().openBook(b.id)}
                      >
                        <div className="w-8 h-11 rounded-lg bg-secondary overflow-hidden shrink-0">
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
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-medium truncate group-hover:text-[#7BAF8E] transition-colors text-foreground">
                            {b.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#7BAF8E]"
                                style={{ width: `${b.progress}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold tabular-nums text-muted-foreground shrink-0">
                              {b.progress}%
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 gap-2">
                  <Sparkles className="size-5 text-muted-foreground" />
                  <p className="text-[12px] text-muted-foreground font-medium">
                    No active books
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          COMPLETION RATE + RECENT SESSIONS
          ═══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Completion Rate */}
        <motion.div variants={item}>
          <Card className="bg-card border-border overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center">
                  <Award className="size-4 text-violet-400" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold tracking-tight text-foreground">
                    Completion Rate
                  </h3>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    Books finished vs total
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-5">
                {/* Ring */}
                <div className="relative w-20 h-20 shrink-0">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="var(--border)" strokeWidth="6" />
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke="#B794F4"
                      strokeWidth="6" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      strokeDashoffset={`${2 * Math.PI * 42 * (1 - completionRate / 100)}`}
                      style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)" }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-[17px] font-bold tabular-nums">{completionRate}%</span>
                  </div>
                </div>

                <div className="flex-1 space-y-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[22px] font-bold tabular-nums">{finishedBooks.length}</span>
                    <span className="text-[13px] text-muted-foreground font-medium">
                      of {books.length}
                    </span>
                  </div>
                  <p className="text-[12px] text-muted-foreground">
                    {books.length - finishedBooks.length - books.filter((b) => b.status === "archived").length} remaining
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Sessions */}
        <motion.div variants={item}>
          <Card className="bg-card border-border overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center">
                  <Timer className="size-4 text-teal-400" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold tracking-tight text-foreground">
                    Recent Sessions
                  </h3>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    Your last {Math.min(recentSessions.length, 5)} sessions
                  </p>
                </div>
              </div>

              {recentSessions.length > 0 ? (
                <ScrollArea className="max-h-[180px]">
                  <div className="space-y-1.5 pr-2">
                    {recentSessions.slice(0, 5).map((s, i) => {
                      const sessionBook = books.find((b) => b.id === s.bookId);
                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between py-2 px-2.5 rounded-xl hover:bg-secondary transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-5 h-5 rounded-md bg-secondary flex items-center justify-center text-[9px] font-bold text-muted-foreground shrink-0">
                              {i + 1}
                            </div>
                            <span className="text-[13px] font-medium truncate text-foreground">
                              {sessionBook?.title || "Unknown"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                              {formatMinutes(s.duration)}
                            </span>
                            <span className="text-[10px] font-semibold tabular-nums text-[#7BAF8E] bg-[#7BAF8E]/10 px-1.5 py-0.5 rounded-md">
                              {s.pagesRead}p
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 gap-2">
                  <Timer className="size-5 text-muted-foreground" />
                  <p className="text-[12px] text-muted-foreground font-medium">
                    No sessions yet
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Bottom safe spacer */}
      <div className="h-4 lg:hidden" />
    </motion.div>
  );
}
