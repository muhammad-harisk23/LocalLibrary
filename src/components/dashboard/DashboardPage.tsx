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
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

function formatMinutes(mins: number): string {
  if (mins < 1) return "<1m";
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// Animated number component
function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  return (
    <motion.span
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={className}
    >
      {Math.round(value).toLocaleString()}
    </motion.span>
  );
}

const weeklyChartConfig = {
  readingTime: { label: "Minutes", color: "#f59e0b" },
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

  // Recent sessions
  const recentSessions = useMemo(() => sessions.slice(0, 8), [sessions]);

  // Streak calendar data
  const streakCalendarDays = useMemo(() => {
    const days = Math.min(streak.currentStreak * 2 + 7, 30);
    return days;
  }, [streak.currentStreak]);

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-6"
    >
      {/* Page Title */}
      <motion.div variants={item}>
        <h1 className="text-2xl md:text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Your reading at a glance</p>
      </motion.div>

      {/* Streak Card */}
      <motion.div variants={item}>
        <Card className="border-amber-500/20 dark:border-amber-500/10 overflow-hidden relative">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row items-center gap-6">
              {/* Streak Number */}
              <div className="relative">
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/25">
                  <Flame className="size-14 text-white drop-shadow" />
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-background px-3 py-1 rounded-full shadow-md border">
                  <span className="text-2xl font-bold text-amber-500">
                    <AnimatedNumber value={streak.currentStreak} />
                  </span>
                  <span className="text-xs text-muted-foreground ml-1">days</span>
                </div>
              </div>

              {/* Streak Info */}
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-xl font-bold">Current Streak</h2>
                <p className="text-muted-foreground mt-1">
                  {streak.currentStreak > 0
                    ? "Keep going! You're on fire! 🔥"
                    : "Start reading today to build your streak!"}
                </p>
                <div className="flex flex-wrap gap-4 mt-4 justify-center md:justify-start">
                  <div className="flex items-center gap-2">
                    <Trophy className="size-4 text-amber-500" />
                    <span className="text-sm">
                      Best: <strong>{streak.bestStreak} days</strong>
                    </span>
                  </div>
                  {streak.lastReadingDate && (
                    <div className="flex items-center gap-2">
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
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
        <StatCard
          icon={<Clock className="size-5 text-amber-500" />}
          label="Today's Reading"
          value={formatMinutes(stats.todayTime)}
          sublabel={`${stats.todayPages} pages`}
        />
        <StatCard
          icon={<Timer className="size-5 text-emerald-500" />}
          label="This Week"
          value={formatMinutes(stats.weekTime)}
          sublabel={`${stats.weekPages} pages`}
        />
        <StatCard
          icon={<Eye className="size-5 text-orange-500" />}
          label="This Month"
          value={formatMinutes(stats.monthTime)}
          sublabel={`${stats.monthPages} pages`}
        />
        <StatCard
          icon={<BookOpen className="size-5 text-violet-500" />}
          label="Pages Today"
          value={String(stats.todayPages)}
          sublabel="pages read"
        />
        <StatCard
          icon={<BookOpen className="size-5 text-cyan-500" />}
          label="Pages This Week"
          value={String(stats.weekPages)}
          sublabel="pages read"
        />
        <StatCard
          icon={<CheckCircle2 className="size-5 text-emerald-500" />}
          label="Books Completed"
          value={String(finishedBooks.length)}
          sublabel={`of ${books.length} total`}
        />
      </motion.div>

      {/* Goal & Weekly Chart Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Goal Progress */}
        <motion.div variants={item}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="size-5 text-amber-500" />
                Daily Goal
              </CardTitle>
            </CardHeader>
            <CardContent>
              {goal ? (
                <div className="flex items-center gap-6">
                  <div className="relative w-20 h-20 shrink-0">
                    <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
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
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold">{goalPercent}%</span>
                    </div>
                  </div>
                  <div className="flex-1 space-y-2">
                    <Progress value={goalPercent} className="h-2.5 [&>div]:bg-amber-500" />
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {goalProgress.current} / {goalProgress.target} {goalProgress.unit}
                      </span>
                      {goalPercent >= 100 && (
                        <span className="text-emerald-500 font-medium flex items-center gap-1">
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
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="size-5 text-amber-500" />
                Weekly Reading
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={weeklyChartConfig} className="h-[140px] w-full">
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
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Bottom Row: Active Books & Completion Rate */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Active Books */}
        <motion.div variants={item}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <BookOpen className="size-5 text-amber-500" />
                Active Books
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeBooks.length > 0 ? (
                <ScrollArea className="max-h-48">
                  <div className="space-y-2">
                    {activeBooks.slice(0, 5).map((b) => (
                      <div key={b.id} className="flex items-center gap-3">
                        <div className="w-8 h-10 rounded bg-muted overflow-hidden shrink-0">
                          {b.coverImage ? (
                            <img src={b.coverImage} alt={b.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen className="size-3 text-muted-foreground/40" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{b.title}</p>
                          <Progress value={b.progress} className="h-1 mt-1 [&>div]:bg-amber-500" />
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0">{b.progress}%</span>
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
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Award className="size-5 text-amber-500" />
                Completion Rate
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 shrink-0">
                  <svg className="w-16 h-16 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" className="text-muted/50" strokeWidth="8" />
                    <circle
                      cx="50" cy="50" r="42" fill="none" stroke="currentColor" className="text-emerald-500"
                      strokeWidth="8" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      strokeDashoffset={`${2 * Math.PI * 42 * (1 - completionRate / 100)}`}
                      style={{ transition: "stroke-dashoffset 0.6s ease" }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-bold">{completionRate}%</span>
                  </div>
                </div>
                <div className="text-sm">
                  <p>{finishedBooks.length} of {books.length} books finished</p>
                  <p className="text-muted-foreground">
                    {books.length - finishedBooks.length - books.filter((b) => b.status === "archived").length} remaining
                  </p>
                </div>
              </div>

              {/* Recent Sessions */}
              {recentSessions.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground font-medium">Recent Sessions</p>
                  <ScrollArea className="max-h-32">
                    <div className="space-y-1.5">
                      {recentSessions.slice(0, 4).map((s) => {
                        const sessionBook = books.find((b) => b.id === s.bookId);
                        return (
                          <div key={s.id} className="flex items-center justify-between text-xs">
                            <span className="truncate max-w-[120px]">
                              {sessionBook?.title || "Unknown"}
                            </span>
                            <span className="text-muted-foreground">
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
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sublabel: string;
}) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-muted">{icon}</div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-xl font-bold mt-0.5">{value}</p>
            <p className="text-xs text-muted-foreground">{sublabel}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
