"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  Bar,
  BarChart,
  XAxis,
  YAxis,
  Line,
  LineChart,
  Pie,
  PieChart,
  Cell,
  ResponsiveContainer,
} from "recharts";
import { format, subDays } from "date-fns";
import {
  Clock,
  BookOpen,
  Timer,
  TrendingUp,
  Calendar,
  Layers,
  Flame,
  Zap,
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

const barChartConfig = {
  readingTime: { label: "Minutes", color: "oklch(0.55 0.01 60)" },
};

const pagesChartConfig = {
  pagesRead: { label: "Pages", color: "oklch(0.6 0.12 160)" },
};

const lineChartConfig = {
  readingTime: { label: "Minutes", color: "oklch(0.6 0.1 50)" },
};

const PIE_COLORS = [
  "oklch(0.75 0.12 75)",
  "oklch(0.65 0.12 160)",
  "oklch(0.6 0.15 280)",
  "oklch(0.65 0.15 195)",
  "oklch(0.6 0.2 350)",
];

export default function StatisticsPage() {
  const dailyStats = useAppStore((s) => s.dailyStats);
  const sessions = useAppStore((s) => s.sessions);
  const books = useAppStore((s) => s.books);

  // Summary stats
  const summaryStats = useMemo(() => {
    let totalTime = 0;
    let totalPages = 0;
    let longestSession = 0;
    const durations: number[] = [];

    for (const s of dailyStats) {
      totalTime += s.readingTime;
      totalPages += s.pagesRead;
    }

    for (const s of sessions) {
      const durMin = s.duration / 60;
      if (durMin > longestSession) longestSession = durMin;
      if (s.duration > 0) durations.push(durMin);
    }

    const avgSession = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
    const finishedCount = books.filter((b) => b.status === "finished").length;
    const completionRate = books.length > 0 ? Math.round((finishedCount / books.length) * 100) : 0;

    return { totalTime, totalPages, avgSession, longestSession, completionRate };
  }, [dailyStats, sessions, books]);

  // 7-day reading time
  const weeklyTimeData = useMemo(() => {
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

  // 30-day reading time line chart
  const monthlyTimeData = useMemo(() => {
    const data: { day: string; date: string; readingTime: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = format(subDays(new Date(), i), "yyyy-MM-dd");
      const dayStats = dailyStats.find((s) => s.date === date);
      data.push({
        day: format(subDays(new Date(), i), "d"),
        date,
        readingTime: dayStats?.readingTime || 0,
      });
    }
    return data;
  }, [dailyStats]);

  // 7-day pages read
  const weeklyPagesData = useMemo(() => {
    const data: { day: string; pagesRead: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = format(subDays(new Date(), i), "yyyy-MM-dd");
      const dayStats = dailyStats.find((s) => s.date === date);
      data.push({
        day: format(subDays(new Date(), i), "EEE"),
        pagesRead: dayStats?.pagesRead || 0,
      });
    }
    return data;
  }, [dailyStats]);

  // Session distribution
  const sessionDistribution = useMemo(() => {
    const hourBuckets: Record<string, number> = {
      "Morning (6–12)": 0,
      "Afternoon (12–18)": 0,
      "Evening (18–24)": 0,
      "Night (0–6)": 0,
    };

    for (const s of sessions) {
      const hour = new Date(s.startedAt).getHours();
      const durMin = s.duration / 60;
      if (hour >= 6 && hour < 12) hourBuckets["Morning (6–12)"] += durMin;
      else if (hour >= 12 && hour < 18) hourBuckets["Afternoon (12–18)"] += durMin;
      else if (hour >= 18 && hour < 24) hourBuckets["Evening (18–24)"] += durMin;
      else hourBuckets["Night (0–6)"] += durMin;
    }

    return Object.entries(hourBuckets)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value }));
  }, [sessions]);

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-5 md:p-8 lg:p-10 max-w-6xl mx-auto space-y-6"
    >
      {/* Page Title */}
      <motion.div variants={item}>
        <h1 className="text-2xl font-semibold tracking-tighter">Statistics</h1>
        <p className="text-muted-foreground text-sm font-medium mt-0.5">Deep insights into your reading habits</p>
      </motion.div>

      {/* ─── Summary Cards ─── */}
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <MiniStat icon={<Clock className="size-4" />} label="Total time" value={formatMinutes(summaryStats.totalTime)} />
        <MiniStat icon={<Layers className="size-4" />} label="Total pages" value={summaryStats.totalPages.toLocaleString()} />
        <MiniStat icon={<Timer className="size-4" />} label="Avg session" value={formatMinutes(summaryStats.avgSession)} />
        <MiniStat icon={<Flame className="size-4" />} label="Longest session" value={formatMinutes(summaryStats.longestSession)} />
        <MiniStat icon={<Zap className="size-4" />} label="Completion" value={`${summaryStats.completionRate}%`} />
      </motion.div>

      {/* ─── 7-Day Charts ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Bar Chart */}
        <motion.div variants={item}>
          <Card className="bg-card border-border">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Timer className="size-4 text-muted-foreground" />
                Reading time (7 days)
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <ChartContainer config={barChartConfig} className="h-[180px] w-full">
                <BarChart data={weeklyTimeData}>
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={35} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="readingTime" fill="var(--color-readingTime)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Pages Chart */}
        <motion.div variants={item}>
          <Card className="bg-card border-border">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <BookOpen className="size-4 text-muted-foreground" />
                Pages read (7 days)
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <ChartContainer config={pagesChartConfig} className="h-[180px] w-full">
                <BarChart data={weeklyPagesData}>
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={35} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="pagesRead" fill="var(--color-pagesRead)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ─── 30-Day Line ─── */}
      <motion.div variants={item}>
        <Card className="bg-card border-border">
          <CardHeader className="pb-3 pt-5 px-5">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="size-4 text-muted-foreground" />
              Reading time (30 days)
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <ChartContainer config={lineChartConfig} className="h-[200px] w-full">
              <LineChart data={monthlyTimeData}>
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} interval={2} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={35} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  type="monotone"
                  dataKey="readingTime"
                  stroke="var(--color-readingTime)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0, fill: "oklch(0.6 0.1 50)" }}
                />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Distribution & Heatmap ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Pie */}
        <motion.div variants={item}>
          <Card className="bg-card border-border">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Clock className="size-4 text-muted-foreground" />
                Reading by time of day
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {sessionDistribution.length > 0 ? (
                <div className="flex items-center gap-4">
                  <div className="w-[130px] h-[130px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={sessionDistribution}
                          cx="50%" cy="50%" innerRadius={32} outerRadius={55}
                          dataKey="value" strokeWidth={2} stroke="var(--background)"
                        >
                          {sessionDistribution.map((_, index) => (
                            <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-2">
                    {sessionDistribution.map((entry, index) => (
                      <div key={entry.name} className="flex items-center gap-2 text-sm">
                        <div
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                        />
                        <span className="flex-1 truncate font-medium text-xs">{entry.name}</span>
                        <span className="text-muted-foreground text-xs font-medium">
                          {formatMinutes(entry.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-[130px] text-muted-foreground text-sm">
                  No session data yet
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Heatmap */}
        <motion.div variants={item}>
          <Card className="bg-card border-border">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Calendar className="size-4 text-muted-foreground" />
                Reading activity
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <HeatmapCalendar dailyStats={dailyStats} days={90} />
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Mobile spacer */}
      <div className="h-4 lg:hidden" />
    </motion.div>
  );
}

function MiniStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-card border-border p-4">
      <div className="text-muted-foreground mb-2">{icon}</div>
      <p className="text-lg font-semibold tracking-tight leading-none">{value}</p>
      <p className="text-[11px] text-muted-foreground font-medium mt-1">{label}</p>
    </div>
  );
}
