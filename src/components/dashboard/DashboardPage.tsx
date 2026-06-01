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
        "border border-border/40",
        "bg-card/60 backdrop-blur-sm",
        accent
          ? "ring-1 ring-primary/15 shadow-sm shadow-primary/5"
          : "hover:shadow-md hover:border-border/60"
      )}
    >
      <div
        className={cn(
          "w-8 h-8 rounded-xl flex items-center justify-center mb-3",
          iconBg || "bg-muted/60"
        )}
      >
        {icon}
      </div>
      <p className="text-xl md:text-2xl font-bold tracking-tight leading-none tabular-nums">
        {value}
      </p>
      <p className="text-[12px] font-semibold mt-1.5 text-foreground/70 uppercase tracking-wider">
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
          <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5">
            <Flame className="size-3.5 text-primary" />
            <span className="text-[12px] font-bold text-primary tabular-nums">
              {streak.currentStreak} day streak
            </span>
          </div>
        </div>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          HEATMAP — Full width, always visible
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <Card className="border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center shadow-sm shadow-orange-500/20">
                  <Calendar className="size-4 text-white" />
                </div>
                <div>
                  <h2 className="text-[14px] font-semibold tracking-tight">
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
          iconBg="bg-amber-500/10"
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
          iconBg="bg-emerald-500/10"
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
          iconBg="bg-emerald-500/10"
        />
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════
          STREAK HERO + GOAL — Side by side
          ═══════════════════════════════════════════════════════════════ */}
      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* ── Streak Card with gradient ── */}
        <Card className="border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden">
          <CardContent className="p-5 md:p-6">
            <div className="flex items-center gap-5">
              {/* Streak Ring */}
              <div className="relative shrink-0">
                <div className="w-24 h-24 md:w-28 md:h-28">
                  <svg className="w-24 h-24 md:w-28 md:h-28 -rotate-90" viewBox="0 0 100 100">
                    {/* Background ring */}
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke="currentColor" className="text-muted/15"
                      strokeWidth="5"
                    />
                    {/* Progress ring — gradient */}
                    <defs>
                      <linearGradient id="streakGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#F97316" />
                        <stop offset="100%" stopColor="#EAB308" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke="url(#streakGrad)"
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
                  <h3 className="text-[15px] font-semibold tracking-tight">
                    Current Streak
                  </h3>
                  <p className="text-[12px] text-muted-foreground mt-0.5 leading-relaxed">
                    {streak.currentStreak > 0
                      ? "You are on fire! Keep the momentum going."
                      : "Start reading today to build your streak."}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <div className="flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1.5">
                    <Trophy className="size-3 text-amber-500" />
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                      Best: {streak.bestStreak}
                    </span>
                  </div>
                  {streak.lastReadingDate && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-muted/50 px-2.5 py-1.5">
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
        <Card className="border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden">
          <CardContent className="p-5 md:p-6">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-sm shadow-emerald-500/20">
                <Target className="size-4 text-white" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold tracking-tight">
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
                    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" className="text-muted/15" strokeWidth="6" />
                    <defs>
                      <linearGradient id="goalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#10B981" />
                        <stop offset="100%" stopColor="#06B6D4" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke="url(#goalGrad)"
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
                  <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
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
                      <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg">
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
                <div className="w-12 h-12 rounded-2xl bg-muted/40 flex items-center justify-center">
                  <Target className="size-5 text-muted-foreground/40" />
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
          <Card className="border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center shadow-sm shadow-blue-500/20">
                  <TrendingUp className="size-4 text-white" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold tracking-tight">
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
          <Card className="border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-400 to-pink-500 flex items-center justify-center shadow-sm shadow-rose-500/20">
                  <BookOpen className="size-4 text-white" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold tracking-tight">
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
                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-muted/40 transition-colors group cursor-pointer"
                        onClick={() => useAppStore.getState().openBook(b.id)}
                      >
                        <div className="w-8 h-11 rounded-lg bg-muted/50 overflow-hidden shrink-0 shadow-sm">
                          {b.coverImage ? (
                            <img
                              src={b.coverImage}
                              alt={b.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen className="size-3 text-muted-foreground/30" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-medium truncate group-hover:text-primary transition-colors">
                            {b.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex-1 h-1.5 bg-muted/50 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-pink-400"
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
                  <Sparkles className="size-5 text-muted-foreground/30" />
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
          <Card className="border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center shadow-sm shadow-violet-500/20">
                  <Award className="size-4 text-white" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold tracking-tight">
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
                    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" className="text-muted/15" strokeWidth="6" />
                    <defs>
                      <linearGradient id="completionGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#8B5CF6" />
                        <stop offset="100%" stopColor="#A855F7" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke="url(#completionGrad)"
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
          <Card className="border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center shadow-sm shadow-teal-500/20">
                  <Timer className="size-4 text-white" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold tracking-tight">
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
                          className="flex items-center justify-between py-2 px-2.5 rounded-xl hover:bg-muted/40 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-5 h-5 rounded-md bg-muted/50 flex items-center justify-center text-[9px] font-bold text-muted-foreground shrink-0">
                              {i + 1}
                            </div>
                            <span className="text-[13px] font-medium truncate">
                              {sessionBook?.title || "Unknown"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                              {formatMinutes(s.duration)}
                            </span>
                            <span className="text-[10px] font-semibold tabular-nums text-primary bg-primary/10 px-1.5 py-0.5 rounded-md">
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
                  <Timer className="size-5 text-muted-foreground/30" />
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
