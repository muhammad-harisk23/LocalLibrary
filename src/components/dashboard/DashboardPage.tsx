"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Bar, BarChart, XAxis } from "recharts";
import { format, subDays, differenceInDays } from "date-fns";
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
  Activity,
  AlertTriangle,
  Ghost,
  Library,
  BookX,
  RotateCcw,
  Gauge,
  Layers,
  ShieldCheck,
} from "lucide-react";
import HeatmapCalendar from "@/components/shared/HeatmapCalendar";

// ═══════════════════════════════════════════════════════════════════
// Animation variants
// ═══════════════════════════════════════════════════════════════════
const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] },
  },
};

// ═══════════════════════════════════════════════════════════════════
// Utility
// ═══════════════════════════════════════════════════════════════════
function formatMinutes(mins: number): string {
  if (mins < 1) return "<1m";
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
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
// PremiumStat Card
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
        accent ? "border-[#7BAF8E]/30" : "hover:border-border"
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
// Ring Score Component (reusable circular progress ring)
// ═══════════════════════════════════════════════════════════════════
function RingScore({
  value,
  max,
  size = 100,
  strokeWidth = 6,
  color = "#7BAF8E",
  children,
}: {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  children?: React.ReactNode;
}) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const percent = max > 0 ? Math.min(1, value / max) : 0;
  const offset = circumference * (1 - percent);

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        className="-rotate-90"
        width={size}
        height={size}
        viewBox="0 0 100 100"
      >
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// Health Metric Card (small pill for Reading Health Dashboard)
// ═══════════════════════════════════════════════════════════════════
function HealthMetric({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div className="rounded-xl bg-secondary/60 p-3 flex items-center gap-2.5">
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${color}18` }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
          {label}
        </p>
        <p className="text-[15px] font-bold tabular-nums" style={{ color }}>
          {value}
        </p>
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
  const sessions = useAppStore((s) => s.sessions);
  const streak = useAppStore((s) => s.streak);
  const goal = useAppStore((s) => s.goal);
  const getReadingStats = useAppStore((s) => s.getReadingStats);
  const getTodayGoalProgress = useAppStore((s) => s.getTodayGoalProgress);
  const getReadingDebt = useAppStore((s) => s.getReadingDebt);
  const getMomentum = useAppStore((s) => s.getMomentum);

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

  const activeBooks = useMemo(
    () => books.filter((b) => b.status === "reading"),
    [books]
  );
  const finishedBooks = useMemo(
    () => books.filter((b) => b.status === "finished"),
    [books]
  );
  const completionRate =
    books.length > 0 ? Math.round((finishedBooks.length / books.length) * 100) : 0;

  const readingDebt = useMemo(() => getReadingDebt(), [books, getReadingDebt]);
  const momentum = useMemo(() => getMomentum(), [dailyStats, sessions, getMomentum]);

  // ─── Completion Score Calculation ───
  const completionScore = useMemo(() => {
    if (books.length === 0) return 0;

    // completed_rate: finished books / total non-archived books
    const nonArchived = books.filter((b) => b.status !== "archived");
    const completedRate =
      nonArchived.length > 0 ? finishedBooks.length / nonArchived.length : 0;

    // consistency_bonus: based on current streak (up to 15)
    const consistencyBonus = Math.min(15, (streak.currentStreak / 7) * 15);

    // return_rate: books resumed after 7+ day pause
    const { resumedCount, pausedCount } = calculateReturnData(books, sessions);
    const returnRate = pausedCount > 0 ? resumedCount / pausedCount : 0;

    // active_progress_bonus: average progress of active books (up to 5)
    const activeProgress =
      activeBooks.length > 0
        ? activeBooks.reduce((sum, b) => sum + b.progress, 0) / activeBooks.length
        : 0;
    const activeProgressBonus = (activeProgress / 100) * 5;

    // Abandoned penalty (small)
    const abandonedBooks = books.filter((b) => {
      if (b.status !== "reading" || b.progress < 10) return false;
      return differenceInDays(Date.now(), b.lastReadAt) >= 30;
    });
    const abandonedPenalty = Math.min(10, abandonedBooks.length * 2);

    const score = Math.round(
      50 +
        completedRate * 20 +
        consistencyBonus +
        returnRate * 10 +
        activeProgressBonus -
        abandonedPenalty
    );

    return Math.max(0, Math.min(100, score));
  }, [books, finishedBooks, activeBooks, streak, sessions]);

  const scoreColor = useMemo(() => {
    if (completionScore < 40) return "#EF4444";
    if (completionScore < 60) return "#F59E0B";
    if (completionScore < 80) return "#7BAF8E";
    return "#10B981";
  }, [completionScore]);

  // ─── Return Rate Calculation ───
  const returnRateData = useMemo(() => {
    const { resumedCount, pausedCount } = calculateReturnData(books, sessions);
    const rate = pausedCount > 0 ? Math.round((resumedCount / pausedCount) * 100) : 0;
    return { resumedCount, pausedCount, rate };
  }, [books, sessions]);

  // ─── Reading Health Metrics ───
  const healthMetrics = useMemo(() => {
    const now = Date.now();
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;

    const atRiskBooks = books.filter(
      (b) =>
        b.status === "reading" &&
        b.progress > 10 &&
        b.lastReadAt < sevenDaysAgo &&
        b.lastReadAt >= thirtyDaysAgo
    );

    const abandonedBooks = books.filter(
      (b) =>
        b.status === "reading" &&
        b.lastReadAt < thirtyDaysAgo
    );

    return {
      activeReads: activeBooks.length,
      atRiskReads: atRiskBooks.length,
      abandonedReads: abandonedBooks.length,
      completedReads: finishedBooks.length,
      readingDebt: readingDebt.debt,
      completionRate,
      returnRate: returnRateData.rate,
      momentumScore: momentum.consecutiveDays,
    };
  }, [
    books,
    activeBooks,
    finishedBooks,
    readingDebt,
    completionRate,
    returnRateData,
    momentum,
  ]);

  // ─── Weekly chart data ───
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

  // ─── Momentum label ───
  const momentumLabel = useMemo(() => {
    switch (momentum.level) {
      case "high":
        return { text: "High", color: "#7BAF8E" };
      case "medium":
        return { text: "Medium", color: "#F59E0B" };
      case "low":
        return { text: "Low", color: "#F97316" };
      default:
        return { text: "None", color: "#7A7A80" };
    }
  }, [momentum]);

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-5"
    >
      {/* ═══════════════════════════════════════════════════════════
          1. PAGE HEADER
          ═══════════════════════════════════════════════════════════ */}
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
          {streak.currentStreak > 0 && (
            <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-[#7BAF8E]/10 px-3 py-1.5">
              <Flame className="size-3.5 text-[#7BAF8E]" />
              <span className="text-[12px] font-bold text-[#7BAF8E] tabular-nums">
                {streak.currentStreak} day streak
              </span>
            </div>
          )}
        </div>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════
          2. COMPLETION SCORE — Hero card
          ═══════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <Card className="bg-card border-border overflow-hidden">
          <CardContent className="p-5 md:p-6">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center">
                <ShieldCheck className="size-4 text-[#7BAF8E]" />
              </div>
              <div>
                <h2 className="text-[14px] font-semibold tracking-tight text-foreground">
                  Completion Score
                </h2>
                <p className="text-[11px] text-muted-foreground font-medium">
                  Measures your overall reading discipline
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 md:gap-8">
              {/* Score Ring */}
              <RingScore
                value={completionScore}
                max={100}
                size={130}
                strokeWidth={7}
                color={scoreColor}
              >
                <div className="flex flex-col items-center">
                  <span
                    className="text-[28px] md:text-[32px] font-bold tracking-tight tabular-nums leading-none"
                    style={{ color: scoreColor }}
                  >
                    {completionScore}
                  </span>
                  <span className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">
                    out of 100
                  </span>
                </div>
              </RingScore>

              {/* Score Breakdown */}
              <div className="flex-1 min-w-0 space-y-3">
                <ScoreBreakdownRow
                  label="Completed Rate"
                  value={
                    books.filter((b) => b.status !== "archived").length > 0
                      ? Math.round(
                          (finishedBooks.length /
                            books.filter((b) => b.status !== "archived").length) *
                            100
                        )
                      : 0
                  }
                  max={100}
                  color="#7BAF8E"
                />
                <ScoreBreakdownRow
                  label="Consistency"
                  value={Math.min(100, Math.round((streak.currentStreak / 7) * 100))}
                  max={100}
                  color="#F59E0B"
                />
                <ScoreBreakdownRow
                  label="Return Rate"
                  value={returnRateData.rate}
                  max={100}
                  color="#6366F1"
                />
                <ScoreBreakdownRow
                  label="Active Progress"
                  value={
                    activeBooks.length > 0
                      ? Math.round(
                          activeBooks.reduce((sum, b) => sum + b.progress, 0) /
                            activeBooks.length
                        )
                      : 0
                  }
                  max={100}
                  color="#0EA5E9"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════
          3. STATS GRID — 6 premium stat cards, 3x2
          ═══════════════════════════════════════════════════════════ */}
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
          icon={<Library className="size-4 text-emerald-500" />}
          label="Total books"
          value={String(books.length)}
          sub={`${activeBooks.length} currently reading`}
          iconBg="bg-emerald-500/10"
        />
        <PremiumStat
          icon={<CheckCircle2 className="size-4 text-emerald-500" />}
          label="Completed"
          value={String(finishedBooks.length)}
          sub={`${completionRate}% completion rate`}
          iconBg="bg-[#7BAF8E]/10"
        />
        <PremiumStat
          icon={<Layers className="size-4 text-rose-500" />}
          label="Total pages"
          value={stats.totalPages.toLocaleString()}
          sub="all time"
          iconBg="bg-rose-500/10"
        />
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════
          4. READING HEALTH DASHBOARD
          ═══════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <Card className="bg-card border-border overflow-hidden">
          <CardContent className="p-5 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center">
                  <Activity className="size-4 text-[#7BAF8E]" />
                </div>
                <div>
                  <h2 className="text-[14px] font-semibold tracking-tight text-foreground">
                    Reading Health
                  </h2>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    Overview of your reading ecosystem
                  </p>
                </div>
              </div>
              <div className="pill pill-green">
                <Gauge className="size-3" />
                {momentumLabel.text} momentum
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <HealthMetric
                icon={<BookOpen className="size-4" style={{ color: "#7BAF8E" }} />}
                label="Active Reads"
                value={healthMetrics.activeReads}
                color="#7BAF8E"
              />
              <HealthMetric
                icon={<AlertTriangle className="size-4" style={{ color: "#F59E0B" }} />}
                label="At-Risk Reads"
                value={healthMetrics.atRiskReads}
                color="#F59E0B"
              />
              <HealthMetric
                icon={<Ghost className="size-4" style={{ color: "#EF4444" }} />}
                label="Abandoned Reads"
                value={healthMetrics.abandonedReads}
                color="#EF4444"
              />
              <HealthMetric
                icon={<CheckCircle2 className="size-4" style={{ color: "#10B981" }} />}
                label="Completed Reads"
                value={healthMetrics.completedReads}
                color="#10B981"
              />
              <HealthMetric
                icon={<BookX className="size-4" style={{ color: "#F97316" }} />}
                label="Reading Debt"
                value={healthMetrics.readingDebt}
                color="#F97316"
              />
              <HealthMetric
                icon={<Trophy className="size-4" style={{ color: "#7BAF8E" }} />}
                label="Completion Rate"
                value={`${healthMetrics.completionRate}%`}
                color="#7BAF8E"
              />
              <HealthMetric
                icon={<RotateCcw className="size-4" style={{ color: "#6366F1" }} />}
                label="Return Rate"
                value={`${healthMetrics.returnRate}%`}
                color="#6366F1"
              />
              <HealthMetric
                icon={<Flame className="size-4" style={{ color: momentumLabel.color }} />}
                label="Momentum"
                value={`${healthMetrics.momentumScore}d`}
                color={momentumLabel.color}
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════
          5. READING ACTIVITY HEATMAP
          ═══════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <Card className="bg-card border-border overflow-hidden">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center">
                  <Calendar className="size-4 text-amber-500" />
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

      {/* ═══════════════════════════════════════════════════════════
          6. STREAK + GOAL — Side by side
          ═══════════════════════════════════════════════════════════ */}
      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* ── Streak Card ── */}
        <Card className="bg-card border-border overflow-hidden">
          <CardContent className="p-5 md:p-6">
            <div className="flex items-center gap-5">
              {/* Streak Ring */}
              <RingScore
                value={streak.currentStreak}
                max={30}
                size={110}
                strokeWidth={5}
                color="#7BAF8E"
              >
                <div className="flex flex-col items-center">
                  <Flame className="size-4 text-orange-500 mb-0.5" />
                  <span className="text-2xl md:text-3xl font-bold tracking-tight tabular-nums">
                    {streak.currentStreak}
                  </span>
                  <span className="text-[9px] text-muted-foreground font-medium">
                    days
                  </span>
                </div>
              </RingScore>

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
                <RingScore
                  value={goalPercent}
                  max={100}
                  size={100}
                  strokeWidth={6}
                  color="#10B981"
                >
                  <span className="text-[17px] font-bold tabular-nums">{goalPercent}%</span>
                </RingScore>

                <div className="flex-1 space-y-2.5">
                  {/* Progress bar */}
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-[#10B981]"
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
                      <span className="flex items-center gap-1 text-[11px] font-bold text-[#10B981] bg-[#10B981]/10 px-2 py-0.5 rounded-lg">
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

      {/* ═══════════════════════════════════════════════════════════
          7. WEEKLY CHART
          ═══════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <Card className="bg-card border-border overflow-hidden">
          <CardContent className="p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center">
                <BarChart3 className="size-4 text-[#7BAF8E]" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold tracking-tight text-foreground">
                  Weekly Reading
                </h3>
                <p className="text-[11px] text-muted-foreground font-medium">
                  Minutes per day — last 7 days
                </p>
              </div>
              <div className="ml-auto pill pill-green">
                <ArrowUpRight className="size-3" />
                {formatMinutes(stats.weekTime)} total
              </div>
            </div>
            <ChartContainer
              config={weeklyChartConfig}
              className="h-[160px] w-full"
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
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════
          8. ACTIVE BOOKS LIST
          ═══════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <Card className="bg-card border-border overflow-hidden">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center">
                  <BookOpen className="size-4 text-[#7BAF8E]" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold tracking-tight text-foreground">
                    Active Books
                  </h3>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {activeBooks.length} book{activeBooks.length !== 1 ? "s" : ""} in progress
                  </p>
                </div>
              </div>
            </div>

            {activeBooks.length > 0 ? (
              <ScrollArea className="max-h-[240px]">
                <div className="space-y-2 pr-2">
                  {activeBooks.slice(0, 6).map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-secondary transition-colors group cursor-pointer"
                      onClick={() => useAppStore.getState().openBook(b.id)}
                    >
                      {/* Book Cover */}
                      <div className="w-10 h-14 rounded-lg bg-secondary overflow-hidden shrink-0 border border-border">
                        {b.coverImage ? (
                          <img
                            src={b.coverImage}
                            alt={b.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="size-4 text-muted-foreground" />
                          </div>
                        )}
                      </div>

                      {/* Book Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold truncate group-hover:text-[#7BAF8E] transition-colors text-foreground">
                          {b.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground font-medium truncate mt-0.5">
                          {b.author} · pg {b.currentPage}/{b.totalPages}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                            <motion.div
                              className="h-full rounded-full bg-[#7BAF8E]"
                              initial={{ width: 0 }}
                              animate={{ width: `${b.progress}%` }}
                              transition={{ duration: 0.6, ease: "easeOut" }}
                            />
                          </div>
                          <span className="text-[11px] font-bold tabular-nums text-muted-foreground shrink-0">
                            {b.progress}%
                          </span>
                        </div>
                      </div>

                      {/* Time indicator */}
                      <div className="hidden sm:flex flex-col items-end shrink-0">
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {formatRelativeDate(b.lastReadAt)}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-medium mt-0.5">
                          {formatMinutes(b.readingTime)} read
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <Sparkles className="size-5 text-muted-foreground" />
                <p className="text-[13px] text-muted-foreground font-medium">
                  No active books
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Upload a PDF to start reading
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════
          9. COMPLETION RATE + RECENT SESSIONS — Side by side
          ═══════════════════════════════════════════════════════════ */}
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
                <RingScore
                  value={completionRate}
                  max={100}
                  size={100}
                  strokeWidth={6}
                  color="#A78BFA"
                >
                  <span className="text-[17px] font-bold tabular-nums">
                    {completionRate}%
                  </span>
                </RingScore>

                <div className="flex-1 space-y-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[22px] font-bold tabular-nums">
                      {finishedBooks.length}
                    </span>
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

      {/* ═══════════════════════════════════════════════════════════
          10. RETURN RATE — Highlight card
          ═══════════════════════════════════════════════════════════ */}
      <motion.div variants={item}>
        <Card className="bg-card border-border overflow-hidden">
          <CardContent className="p-5 md:p-6">
            <div className="flex items-center gap-5">
              {/* Return Rate Ring */}
              <RingScore
                value={returnRateData.rate}
                max={100}
                size={110}
                strokeWidth={5}
                color="#6366F1"
              >
                <div className="flex flex-col items-center">
                  <RotateCcw className="size-4 mb-0.5" style={{ color: "#6366F1" }} />
                  <span
                    className="text-[22px] font-bold tracking-tight tabular-nums leading-none"
                    style={{ color: "#6366F1" }}
                  >
                    {returnRateData.rate}%
                  </span>
                  <span className="text-[9px] text-muted-foreground font-medium mt-0.5">
                    return
                  </span>
                </div>
              </RingScore>

              <div className="flex-1 min-w-0 space-y-3">
                <div>
                  <h3 className="text-[15px] font-semibold tracking-tight text-foreground">
                    Return Rate
                  </h3>
                  <p className="text-[12px] text-muted-foreground mt-0.5 leading-relaxed">
                    {returnRateData.rate >= 50
                      ? "Great resilience! You consistently return to paused books."
                      : returnRateData.rate > 0
                        ? "You sometimes return to paused books. Keep pushing!"
                        : "Start by finishing paused books to build your return rate."}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <div
                    className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5"
                    style={{ backgroundColor: "rgba(99,102,241,0.1)" }}
                  >
                    <RotateCcw className="size-3" style={{ color: "#6366F1" }} />
                    <span
                      className="text-[11px] font-semibold tabular-nums"
                      style={{ color: "#6366F1" }}
                    >
                      {returnRateData.resumedCount} resumed
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1.5">
                    <Pause className="size-3 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground font-medium tabular-nums">
                      {returnRateData.pausedCount} paused (7+ days)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Bottom safe spacer */}
      <div className="h-4 lg:hidden" />
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// Helper: Score Breakdown Row
// ═══════════════════════════════════════════════════════════════════
function ScoreBreakdownRow({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const pct = max > 0 ? Math.min(100, value) : 0;

  return (
    <div className="flex items-center gap-3">
      <span className="text-[11px] font-medium text-muted-foreground w-[90px] shrink-0">
        {label}
      </span>
      <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-[11px] font-bold tabular-nums text-foreground w-8 text-right">
        {value}%
      </span>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// Helper: Calculate return rate data from sessions
// ═══════════════════════════════════════════════════════════════════
function calculateReturnData(
  books: { id: string; lastReadAt: number; addedAt: number }[],
  sessions: { bookId: string; startedAt: number; endedAt: number }[]
) {
  // Group sessions by book, sorted by startedAt
  const bookSessions: Record<
    string,
    { startedAt: number; endedAt: number }[]
  > = {};
  for (const s of sessions) {
    if (s.endedAt === 0) continue;
    if (!bookSessions[s.bookId]) bookSessions[s.bookId] = [];
    bookSessions[s.bookId].push({ startedAt: s.startedAt, endedAt: s.endedAt });
  }

  let resumedCount = 0;
  let pausedCount = 0;

  for (const bookId in bookSessions) {
    const sorted = bookSessions[bookId].sort((a, b) => a.startedAt - b.startedAt);
    for (let i = 1; i < sorted.length; i++) {
      const gapMs = sorted[i].startedAt - sorted[i - 1].endedAt;
      const gapDays = gapMs / (1000 * 60 * 60 * 24);
      if (gapDays >= 7) {
        pausedCount++;
        // Check if this book had another session after the gap (it resumed)
        if (i + 1 < sorted.length || sorted[i].endedAt > 0) {
          resumedCount++;
        }
      }
    }
  }

  return { resumedCount, pausedCount };
}

// ═══════════════════════════════════════════════════════════════════
// Pause icon (for return rate card)
// ═══════════════════════════════════════════════════════════════════
function Pause({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="14" y="4" width="4" height="16" rx="1" />
      <rect x="6" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}
