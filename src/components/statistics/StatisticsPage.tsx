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
  Award,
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

const barChartConfig = {
  readingTime: { label: "Minutes", color: "#f59e0b" },
};

const pagesChartConfig = {
  pagesRead: { label: "Pages", color: "#10b981" },
};

const lineChartConfig = {
  readingTime: { label: "Minutes", color: "#f97316" },
};

const PIE_COLORS = ["#f59e0b", "#10b981", "#8b5cf6", "#06b6d4", "#ef4444", "#ec4899", "#f97316"];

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
      if (s.duration > longestSession) longestSession = s.duration;
      if (s.duration > 0) durations.push(s.duration);
    }

    const avgSession = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
    const finishedCount = books.filter((b) => b.status === "finished").length;
    const completionRate = books.length > 0 ? Math.round((finishedCount / books.length) * 100) : 0;

    return { totalTime, totalPages, avgSession, longestSession, completionRate };
  }, [dailyStats, sessions, books]);

  // 7-day reading time
  const weeklyTimeData = useMemo(() => {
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

  // 30-day reading time line chart
  const monthlyTimeData = useMemo(() => {
    const data = [];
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
    const data = [];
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

  // Session distribution by time of day
  const sessionDistribution = useMemo(() => {
    const hourBuckets: Record<string, number> = {
      "Morning (6-12)": 0,
      "Afternoon (12-18)": 0,
      "Evening (18-24)": 0,
      "Night (0-6)": 0,
    };

    for (const s of sessions) {
      const hour = new Date(s.startedAt).getHours();
      if (hour >= 6 && hour < 12) hourBuckets["Morning (6-12)"] += s.duration;
      else if (hour >= 12 && hour < 18) hourBuckets["Afternoon (12-18)"] += s.duration;
      else if (hour >= 18 && hour < 24) hourBuckets["Evening (18-24)"] += s.duration;
      else hourBuckets["Night (0-6)"] += s.duration;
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
      className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-6"
    >
      {/* Page Title */}
      <motion.div variants={item}>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Statistics</h1>
        <p className="text-muted-foreground mt-1">Deep insights into your reading habits</p>
      </motion.div>

      {/* ─── Summary Cards ─── */}
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <MiniStatCard
          icon={<Clock className="size-4 text-amber-500" />}
          label="Total Time"
          value={formatMinutes(summaryStats.totalTime)}
          color="amber"
        />
        <MiniStatCard
          icon={<Layers className="size-4 text-emerald-500" />}
          label="Total Pages"
          value={summaryStats.totalPages.toLocaleString()}
          color="emerald"
        />
        <MiniStatCard
          icon={<Timer className="size-4 text-orange-500" />}
          label="Avg Session"
          value={formatMinutes(summaryStats.avgSession)}
          color="orange"
        />
        <MiniStatCard
          icon={<Flame className="size-4 text-violet-500" />}
          label="Longest Session"
          value={formatMinutes(summaryStats.longestSession)}
          color="violet"
        />
        <MiniStatCard
          icon={<Zap className="size-4 text-rose-500" />}
          label="Completion Rate"
          value={`${summaryStats.completionRate}%`}
          color="rose"
        />
      </motion.div>

      {/* ─── Reading Time Charts Row ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 7-day Bar Chart */}
        <motion.div variants={item}>
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-2 pt-5 px-5">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm">
                  <Timer className="size-3.5 text-white" />
                </div>
                Reading Time (7 Days)
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <ChartContainer config={barChartConfig} className="h-[200px] w-full">
                <BarChart data={weeklyTimeData}>
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={35} />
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

        {/* 7-day Pages Chart */}
        <motion.div variants={item}>
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-2 pt-5 px-5">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-500 flex items-center justify-center shadow-sm">
                  <BookOpen className="size-3.5 text-white" />
                </div>
                Pages Read (7 Days)
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <ChartContainer config={pagesChartConfig} className="h-[200px] w-full">
                <BarChart data={weeklyPagesData}>
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={35} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="pagesRead"
                    fill="var(--color-pagesRead)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ─── 30-day Line Chart ─── */}
      <motion.div variants={item}>
        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2 pt-5 px-5">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center shadow-sm">
                <TrendingUp className="size-3.5 text-white" />
              </div>
              Reading Time (30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <ChartContainer config={lineChartConfig} className="h-[220px] w-full">
              <LineChart data={monthlyTimeData}>
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10 }}
                  interval={2}
                />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={35} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  type="monotone"
                  dataKey="readingTime"
                  stroke="var(--color-readingTime)"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, strokeWidth: 0, fill: "#f97316" }}
                />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Session Distribution & Heatmap Row ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Session Distribution Pie */}
        <motion.div variants={item}>
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-2 pt-5 px-5">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-400 to-violet-500 flex items-center justify-center shadow-sm">
                  <Clock className="size-3.5 text-white" />
                </div>
                Reading by Time of Day
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {sessionDistribution.length > 0 ? (
                <div className="flex items-center gap-4">
                  <div className="w-[140px] h-[140px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={sessionDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={35}
                          outerRadius={60}
                          dataKey="value"
                          strokeWidth={2}
                          stroke="var(--background)"
                        >
                          {sessionDistribution.map((_, index) => (
                            <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-2.5">
                    {sessionDistribution.map((entry, index) => (
                      <div key={entry.name} className="flex items-center gap-2.5 text-sm">
                        <div
                          className="w-3 h-3 rounded-md shrink-0"
                          style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                        />
                        <span className="flex-1 truncate font-medium">{entry.name}</span>
                        <span className="text-muted-foreground text-xs font-semibold">
                          {formatMinutes(entry.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-[140px] text-muted-foreground text-sm">
                  No session data yet
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Heatmap Calendar */}
        <motion.div variants={item}>
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-2 pt-5 px-5">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm">
                  <Calendar className="size-3.5 text-white" />
                </div>
                Reading Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <HeatmapCalendar dailyStats={dailyStats} days={90} />
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Spacer for mobile bottom nav */}
      <div className="h-4 lg:hidden" />
    </motion.div>
  );
}

const COLOR_MAP: Record<string, string> = {
  amber: "from-amber-500/5 to-transparent",
  emerald: "from-emerald-500/5 to-transparent",
  orange: "from-orange-500/5 to-transparent",
  violet: "from-violet-500/5 to-transparent",
  rose: "from-rose-500/5 to-transparent",
};

function MiniStatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <Card className="border-0 shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden">
      <CardContent className="p-0">
        <div className={`relative bg-gradient-to-br ${COLOR_MAP[color] || "to-transparent"} p-4`}>
          <div className="flex items-center gap-2.5 mb-2">{icon}</div>
          <p className="text-xl font-bold tracking-tight leading-none">{value}</p>
          <p className="text-[11px] text-muted-foreground font-medium mt-1.5">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
