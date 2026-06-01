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
  Timer,
  Calendar,
  Eye,
  Target,
  TrendingUp,
  Zap,
  Award,
  Layers,
  BarChart3,
} from "lucide-react";
import HeatmapCalendar from "@/components/shared/HeatmapCalendar";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

function formatMinutes(mins: number): string {
  if (mins < 1) return "<1m";
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

const weeklyChartConfig = {
  readingTime: { label: "Minutes", color: "#f59e0b" },
};

const PIE_COLORS = ["#f59e0b", "#10b981", "#f97316", "#8b5cf6", "#06b6d4", "#ef4444"];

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

  // Weekly chart data (last 7 days)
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
      className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-6"
    >
      {/* Page Title */}
      <motion.div variants={item}>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Your reading at a glance</p>
      </motion.div>

      {/* ─── Streak Hero Card ─── */}
      <motion.div variants={item}>
        <Card className="border-0 shadow-lg overflow-hidden">
          <CardContent className="p-0">
            <div className="relative">
              {/* Gradient Background */}
              <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent" />
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
              <div className="absolute bottom-0 left-1/4 w-48 h-48 bg-orange-500/5 rounded-full blur-3xl translate-y-1/3" />

              <div className="relative p-6 md:p-8">
                <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
                  {/* Streak Number */}
                  <div className="relative shrink-0">
                    <div className="w-32 h-32 rounded-full bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 flex items-center justify-center shadow-xl shadow-amber-500/25">
                      <Flame className="size-14 text-white drop-shadow-lg" />
                    </div>
                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-background px-4 py-1.5 rounded-full shadow-lg border border-border/50">
                      <span className="text-2xl font-bold text-amber-500">
                        {streak.currentStreak}
                      </span>
                      <span className="text-xs text-muted-foreground ml-1.5 font-medium">days</span>
                    </div>
                  </div>

                  {/* Streak Info */}
                  <div className="flex-1 text-center md:text-left">
                    <h2 className="text-2xl font-bold tracking-tight">Current Streak</h2>
                    <p className="text-muted-foreground mt-1.5">
                      {streak.currentStreak > 0
                        ? "Keep going! You're on fire!"
                        : "Start reading today to build your streak!"}
                    </p>
                    <div className="flex flex-wrap gap-4 mt-4 justify-center md:justify-start">
                      <div className="flex items-center gap-2 bg-background/50 px-3 py-1.5 rounded-xl">
                        <Trophy className="size-4 text-amber-500" />
                        <span className="text-sm font-medium">
                          Best: <strong className="text-amber-600 dark:text-amber-400">{streak.bestStreak} days</strong>
                        </span>
                      </div>
                      {streak.lastReadingDate && (
                        <div className="flex items-center gap-2 bg-background/50 px-3 py-1.5 rounded-xl">
                          <Calendar className="size-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">
                            Last: {format(new Date(streak.lastReadingDate + "T00:00:00"), "MMM d")}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Mini Calendar */}
                  <div className="hidden lg:block">
                    <HeatmapCalendar dailyStats={dailyStats} days={30} />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Stats Grid ─── */}
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
        <StatCard
          icon={<Clock className="size-5 text-amber-500" />}
          label="Today's Reading"
          value={formatMinutes(stats.todayTime)}
          sublabel={`${stats.todayPages} pages`}
          borderColor="border-l-amber-500"
          bgClass="from-amber-500/5 to-transparent"
        />
        <StatCard
          icon={<Timer className="size-5 text-emerald-500" />}
          label="This Week"
          value={formatMinutes(stats.weekTime)}
          sublabel={`${stats.weekPages} pages`}
          borderColor="border-l-emerald-500"
          bgClass="from-emerald-500/5 to-transparent"
        />
        <StatCard
          icon={<Eye className="size-5 text-orange-500" />}
          label="This Month"
          value={formatMinutes(stats.monthTime)}
          sublabel={`${stats.monthPages} pages`}
          borderColor="border-l-orange-500"
          bgClass="from-orange-500/5 to-transparent"
        />
        <StatCard
          icon={<BookOpen className="size-5 text-violet-500" />}
          label="Pages Today"
          value={String(stats.todayPages)}
          sublabel="pages read"
          borderColor="border-l-violet-500"
          bgClass="from-violet-500/5 to-transparent"
        />
        <StatCard
          icon={<BarChart3 className="size-5 text-cyan-500" />}
          label="Pages This Week"
          value={String(stats.weekPages)}
          sublabel="pages read"
          borderColor="border-l-cyan-500"
          bgClass="from-cyan-500/5 to-transparent"
        />
        <StatCard
          icon={<CheckCircle2 className="size-5 text-rose-500" />}
          label="Books Completed"
          value={String(finishedBooks.length)}
          sublabel={`of ${books.length} total`}
          borderColor="border-l-rose-500"
          bgClass="from-rose-500/5 to-transparent"
        />
      </motion.div>

      {/* ─── Goal & Weekly Chart Row ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Goal Progress */}
        <motion.div variants={item}>
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-2 pt-5 px-5">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm">
                  <Target className="size-4 text-white" />
                </div>
                Daily Goal
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {goal ? (
                <div className="flex items-center gap-6">
                  {/* Big Circular Progress */}
                  <div className="relative w-24 h-24 shrink-0">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="currentColor"
                        className="text-muted/20"
                        strokeWidth="7"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="url(#dashGoalGradient)"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={`${2 * Math.PI * 42}`}
                        strokeDashoffset={`${2 * Math.PI * 42 * (1 - goalPercent / 100)}`}
                        style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)" }}
                      />
                      <defs>
                        <linearGradient id="dashGoalGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#f59e0b" />
                          <stop offset="100%" stopColor="#f97316" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xl font-bold">{goalPercent}%</span>
                    </div>
                  </div>
                  <div className="flex-1 space-y-3">
                    <Progress
                      value={goalPercent}
                      className="h-2.5 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-amber-400 [&>div]:to-orange-500 [&>div]:rounded-full"
                    />
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground font-medium">
                        {goalProgress.current} / {goalProgress.target} {goalProgress.unit}
                      </span>
                      {goalPercent >= 100 && (
                        <span className="text-emerald-500 font-bold flex items-center gap-1">
                          <Zap className="size-3" /> Done!
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No goal set. Set one in Settings!
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Weekly Chart */}
        <motion.div variants={item}>
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-2 pt-5 px-5">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm">
                  <TrendingUp className="size-4 text-white" />
                </div>
                Weekly Reading
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <ChartContainer config={weeklyChartConfig} className="h-[150px] w-full">
                <BarChart data={weeklyChartData}>
                  <XAxis
                    dataKey="day"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12 }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="readingTime"
                    fill="var(--color-readingTime)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ─── Bottom Row: Active Books & Completion Rate ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Active Books */}
        <motion.div variants={item}>
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-2 pt-5 px-5">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm">
                  <BookOpen className="size-4 text-white" />
                </div>
                Active Books
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {activeBooks.length > 0 ? (
                <ScrollArea className="max-h-48">
                  <div className="space-y-3">
                    {activeBooks.slice(0, 5).map((b) => (
                      <div key={b.id} className="flex items-center gap-3">
                        <div className="w-8 h-11 rounded-lg bg-muted/50 overflow-hidden shrink-0 shadow-sm">
                          {b.coverImage ? (
                            <img src={b.coverImage} alt={b.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen className="size-3 text-muted-foreground/30" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">{b.title}</p>
                          <Progress value={b.progress} className="h-1.5 mt-1.5 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-amber-400 [&>div]:to-orange-500 [&>div]:rounded-full" />
                        </div>
                        <span className="text-xs font-semibold text-muted-foreground shrink-0">{b.progress}%</span>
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

        {/* Completion & Recent Sessions */}
        <motion.div variants={item}>
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-2 pt-5 px-5">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm">
                  <Award className="size-4 text-white" />
                </div>
                Completion Rate
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5 space-y-4">
              <div className="flex items-center gap-5">
                {/* Completion Ring */}
                <div className="relative w-20 h-20 shrink-0">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" className="text-muted/20" strokeWidth="7" />
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="url(#completionGradient)"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      strokeDashoffset={`${2 * Math.PI * 42 * (1 - completionRate / 100)}`}
                      style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)" }}
                    />
                    <defs>
                      <linearGradient id="completionGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#059669" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-lg font-bold">{completionRate}%</span>
                  </div>
                </div>
                <div className="text-sm">
                  <p className="font-medium">{finishedBooks.length} of {books.length} books finished</p>
                  <p className="text-muted-foreground mt-0.5">
                    {books.length - finishedBooks.length - books.filter((b) => b.status === "archived").length} remaining
                  </p>
                </div>
              </div>

              {/* Recent Sessions */}
              {recentSessions.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider">Recent Sessions</p>
                  <ScrollArea className="max-h-32">
                    <div className="space-y-2">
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

      {/* Spacer for mobile bottom nav */}
      <div className="h-4 lg:hidden" />
    </motion.div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sublabel,
  borderColor,
  bgClass,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sublabel: string;
  borderColor: string;
  bgClass: string;
}) {
  return (
    <Card className="border-0 shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden">
      <CardContent className="p-0">
        <div className={`relative border-l-[3px] ${borderColor} bg-gradient-to-br ${bgClass} p-4`}>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-background/80 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-sm">
              {icon}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider">{label}</p>
              <p className="text-xl font-bold tracking-tight mt-1 leading-none">{value}</p>
              <p className="text-[11px] text-muted-foreground font-medium mt-1">{sublabel}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
