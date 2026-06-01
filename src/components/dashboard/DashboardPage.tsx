"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { format, subDays } from "date-fns";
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
} from "lucide-react";
import HeatmapCalendar from "@/components/shared/HeatmapCalendar";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },
  },
};

const item = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.3 } },
};

function formatMinutes(mins: number): string {
  if (mins < 1) return "<1m";
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

const weeklyChartConfig = {
  readingTime: { label: "Minutes", color: "oklch(0.55 0.01 60)" },
};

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
      className="p-5 md:p-8 lg:p-10 max-w-6xl mx-auto space-y-6"
    >
      {/* Page Title */}
      <motion.div variants={item}>
        <h1 className="text-2xl font-semibold tracking-tighter">Dashboard</h1>
        <p className="text-muted-foreground text-sm font-medium mt-0.5">Your reading at a glance</p>
      </motion.div>

      {/* ─── Streak Hero ─── */}
      <motion.div variants={item}>
        <Card className="border border-border/60 bg-card/70 backdrop-blur-sm overflow-hidden">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10">
              {/* Streak Ring */}
              <div className="relative shrink-0">
                <div className="w-32 h-32">
                  <svg className="w-32 h-32 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke="currentColor" className="text-muted/25"
                      strokeWidth="5"
                    />
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      className="text-foreground"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      strokeDashoffset={`${2 * Math.PI * 42 * (1 - Math.min(streak.currentStreak, 30) / 30)}`}
                      style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)" }}
                    />
                  </svg>
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <Flame className="size-5 text-muted-foreground mb-0.5" />
                  <span className="text-3xl font-semibold tracking-tight">{streak.currentStreak}</span>
                  <span className="text-[10px] text-muted-foreground font-medium mt-0.5">days</span>
                </div>
              </div>

              {/* Streak Info */}
              <div className="flex-1 text-center md:text-left space-y-3">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">Current streak</h2>
                  <p className="text-muted-foreground text-sm mt-0.5">
                    {streak.currentStreak > 0
                      ? "Keep going — consistency builds habits."
                      : "Start reading today to build your streak."}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                  <div className="flex items-center gap-2 rounded-lg bg-secondary/50 px-3 py-1.5">
                    <Trophy className="size-3.5 text-muted-foreground" />
                    <span className="text-xs font-medium">
                      Best: <strong className="font-semibold">{streak.bestStreak} days</strong>
                    </span>
                  </div>
                  {streak.lastReadingDate && (
                    <div className="flex items-center gap-2 rounded-lg bg-secondary/50 px-3 py-1.5">
                      <Calendar className="size-3.5 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground font-medium">
                        Last: {format(new Date(streak.lastReadingDate + "T00:00:00"), "MMM d")}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Mini Heatmap */}
              <div className="hidden lg:block">
                <HeatmapCalendar dailyStats={dailyStats} days={30} />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Stats Grid ─── */}
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <DashboardStat icon={<Clock className="size-4" />} label="Today" value={formatMinutes(stats.todayTime)} sub={`${stats.todayPages} pages`} />
        <DashboardStat icon={<TrendingUp className="size-4" />} label="This week" value={formatMinutes(stats.weekTime)} sub={`${stats.weekPages} pages`} />
        <DashboardStat icon={<Calendar className="size-4" />} label="This month" value={formatMinutes(stats.monthTime)} sub={`${stats.monthPages} pages`} />
        <DashboardStat icon={<BookOpen className="size-4" />} label="Pages today" value={String(stats.todayPages)} sub="pages read" />
        <DashboardStat icon={<BarChart3 className="size-4" />} label="Pages this week" value={String(stats.weekPages)} sub="pages read" />
        <DashboardStat icon={<CheckCircle2 className="size-4" />} label="Completed" value={String(finishedBooks.length)} sub={`of ${books.length} total`} />
      </motion.div>

      {/* ─── Goal & Weekly Chart ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Goal Progress */}
        <motion.div variants={item}>
          <Card className="border border-border/60 bg-card/70 backdrop-blur-sm">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Target className="size-4 text-muted-foreground" />
                Daily goal
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {goal ? (
                <div className="flex items-center gap-5">
                  {/* Ring */}
                  <div className="relative w-20 h-20 shrink-0">
                    <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" className="text-muted/20" strokeWidth="6" />
                      <circle
                        cx="50" cy="50" r="42" fill="none" className="text-foreground"
                        strokeWidth="6" strokeLinecap="round"
                        strokeDasharray={`${2 * Math.PI * 42}`}
                        strokeDashoffset={`${2 * Math.PI * 42 * (1 - goalPercent / 100)}`}
                        style={{ transition: "stroke-dashoffset 0.6s cubic-bezier(0.4, 0, 0.2, 1)" }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-base font-semibold">{goalPercent}%</span>
                    </div>
                  </div>
                  <div className="flex-1 space-y-2">
                    <Progress value={goalPercent} className="h-1.5" />
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground font-medium">
                        {goalProgress.current} / {goalProgress.target} {goalProgress.unit}
                      </span>
                      {goalPercent >= 100 && (
                        <span className="font-semibold flex items-center gap-1">
                          <Zap className="size-3" /> Done
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No goal set. Set one in Settings.</p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Weekly Chart */}
        <motion.div variants={item}>
          <Card className="border border-border/60 bg-card/70 backdrop-blur-sm">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <TrendingUp className="size-4 text-muted-foreground" />
                Weekly reading
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <ChartContainer config={weeklyChartConfig} className="h-[140px] w-full">
                <BarChart data={weeklyChartData}>
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="readingTime" fill="var(--color-readingTime)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ─── Bottom Row ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Active Books */}
        <motion.div variants={item}>
          <Card className="border border-border/60 bg-card/70 backdrop-blur-sm">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <BookOpen className="size-4 text-muted-foreground" />
                Active books
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {activeBooks.length > 0 ? (
                <ScrollArea className="max-h-48">
                  <div className="space-y-3">
                    {activeBooks.slice(0, 5).map((b) => (
                      <div key={b.id} className="flex items-center gap-3">
                        <div className="w-7 h-10 rounded-md bg-muted/60 overflow-hidden shrink-0">
                          {b.coverImage ? (
                            <img src={b.coverImage} alt={b.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen className="size-3 text-muted-foreground/20" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{b.title}</p>
                          <Progress value={b.progress} className="h-1 mt-1" />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground shrink-0">{b.progress}%</span>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <p className="text-sm text-muted-foreground">No active books</p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Completion & Sessions */}
        <motion.div variants={item}>
          <Card className="border border-border/60 bg-card/70 backdrop-blur-sm">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Award className="size-4 text-muted-foreground" />
                Completion rate
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5 space-y-4">
              <div className="flex items-center gap-4">
                {/* Ring */}
                <div className="relative w-16 h-16 shrink-0">
                  <svg className="w-16 h-16 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" className="text-muted/20" strokeWidth="6" />
                    <circle
                      cx="50" cy="50" r="42" fill="none" className="text-emerald-600 dark:text-emerald-400"
                      strokeWidth="6" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      strokeDashoffset={`${2 * Math.PI * 42 * (1 - completionRate / 100)}`}
                      style={{ transition: "stroke-dashoffset 0.6s cubic-bezier(0.4, 0, 0.2, 1)" }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-semibold">{completionRate}%</span>
                  </div>
                </div>
                <div className="text-sm">
                  <p className="font-medium">{finishedBooks.length} of {books.length} finished</p>
                  <p className="text-muted-foreground text-xs mt-0.5">
                    {books.length - finishedBooks.length - books.filter((b) => b.status === "archived").length} remaining
                  </p>
                </div>
              </div>

              {/* Recent Sessions */}
              {recentSessions.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">Recent sessions</p>
                  <ScrollArea className="max-h-28">
                    <div className="space-y-1.5">
                      {recentSessions.slice(0, 4).map((s) => {
                        const sessionBook = books.find((b) => b.id === s.bookId);
                        return (
                          <div key={s.id} className="flex items-center justify-between text-xs">
                            <span className="truncate max-w-[120px] font-medium">
                              {sessionBook?.title || "Unknown"}
                            </span>
                            <span className="text-muted-foreground font-medium">
                              {formatMinutes(s.duration)} · {s.pagesRead}p
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Mobile spacer */}
      <div className="h-4 lg:hidden" />
    </motion.div>
  );
}

function DashboardStat({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-sm p-4">
      <div className="flex items-center gap-2 text-muted-foreground mb-2">{icon}</div>
      <p className="text-xl font-semibold tracking-tight leading-none">{value}</p>
      <p className="text-[11px] text-muted-foreground font-medium mt-1">{label}</p>
      <p className="text-[10px] text-muted-foreground/70 font-medium mt-0.5">{sub}</p>
    </div>
  );
}
