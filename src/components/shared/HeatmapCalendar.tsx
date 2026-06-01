"use client";

import { useMemo, useState } from "react";
import { format, subDays, getDay } from "date-fns";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { DailyStats } from "@/lib/types";

interface HeatmapCalendarProps {
  dailyStats: DailyStats[];
  days?: number;
  compact?: boolean;
}

function getIntensity(minutes: number): number {
  if (minutes === 0) return 0;
  if (minutes <= 5) return 1;
  if (minutes <= 15) return 2;
  if (minutes <= 30) return 3;
  return 4;
}

// Brand-aligned orange/amber heatmap colors
const CELL_COLORS_LIGHT: Record<number, string> = {
  0: "#F1F5F9",
  1: "#FED7AA",
  2: "#FB923C",
  3: "#EA580C",
  4: "#C2410C",
};

const CELL_COLORS_DARK: Record<number, string> = {
  0: "#292524",
  1: "#78350F",
  2: "#B45309",
  3: "#D97706",
  4: "#F59E0B",
};

export default function HeatmapCalendar({
  dailyStats,
  days = 90,
  compact = false,
}: HeatmapCalendarProps) {
  const [isDark, setIsDark] = useState(false);

  // Detect dark mode
  useMemo(() => {
    if (typeof window !== "undefined") {
      setIsDark(document.documentElement.classList.contains("dark"));
      const observer = new MutationObserver(() => {
        setIsDark(document.documentElement.classList.contains("dark"));
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
      return () => observer.disconnect();
    }
  }, []);

  const colors = isDark ? CELL_COLORS_DARK : CELL_COLORS_LIGHT;

  const statsMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of dailyStats) {
      if (s.readingTime > 0) map[s.date] = s.readingTime;
    }
    return map;
  }, [dailyStats]);

  const { cells, monthLabels } = useMemo(() => {
    const today = new Date();
    const cells: { date: string; dayOfWeek: number; minutes: number }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(today, i);
      const dateStr = format(date, "yyyy-MM-dd");
      const dayOfWeek = getDay(date);
      cells.push({
        date: dateStr,
        dayOfWeek,
        minutes: statsMap[dateStr] || 0,
      });
    }

    const monthLabels: { label: string; col: number }[] = [];
    let lastMonth = "";
    let col = 0;

    for (let i = 0; i < cells.length; i++) {
      const month = format(new Date(cells[i].date), "MMM");
      if (month !== lastMonth) {
        lastMonth = month;
        monthLabels.push({ label: month, col });
      }
      const dayOfWeek = getDay(new Date(cells[i].date));
      if (dayOfWeek === 0) {
        col++;
      }
    }

    return { cells, monthLabels };
  }, [days, statsMap]);

  const weeks = useMemo(() => {
    const result: (typeof cells[number] | null)[][] = [];
    let currentWeek: (typeof cells[number] | null)[] = new Array(7).fill(null);
    let weekIndex = 0;

    for (const cell of cells) {
      const dayIndex = cell.dayOfWeek === 0 ? 6 : cell.dayOfWeek - 1;
      currentWeek[dayIndex] = cell;
      if (dayIndex === 6) {
        result.push(currentWeek);
        currentWeek = new Array(7).fill(null);
      }
    }
    if (currentWeek.some((c) => c !== null)) {
      result.push(currentWeek);
    }
    return result;
  }, [cells]);

  const cellSize = compact ? 10 : 13;
  const gap = compact ? 2.5 : 3;
  const dayLabels = ["M", "", "W", "", "F", "", ""];

  // Count totals
  const totalDays = useMemo(() => {
    return cells.filter((c) => c.minutes > 0).length;
  }, [cells]);

  const totalMinutes = useMemo(() => {
    return cells.reduce((sum, c) => sum + c.minutes, 0);
  }, [cells]);

  return (
    <div className="w-full">
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex flex-col gap-0.5 min-w-fit">
          {/* Month labels row */}
          <div className="flex gap-[3px]" style={{ marginLeft: compact ? 22 : 28 }}>
            {monthLabels.map((m, i) => (
              <div
                key={i}
                className="text-[10px] font-medium"
                style={{
                  color: isDark ? "#9A8A82" : "#94A3B8",
                  position: "relative",
                  left: `${m.col * (cellSize + gap)}px`,
                  width: "45px",
                  textAlign: "left",
                  fontSize: compact ? 9 : 10,
                }}
              >
                {m.label}
              </div>
            ))}
          </div>

          <div className="flex gap-1">
            {/* Day labels column */}
            <div className="flex flex-col" style={{ gap: `${gap}px` }}>
              {dayLabels.map((d, i) => (
                <div
                  key={i}
                  className="font-medium"
                  style={{
                    height: cellSize,
                    width: compact ? 16 : 20,
                    fontSize: compact ? 8 : 9,
                    lineHeight: `${cellSize}px`,
                    color: isDark ? "#9A8A82" : "#94A3B8",
                    textAlign: "right",
                    paddingRight: 4,
                  }}
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Grid */}
            <div className="flex" style={{ gap: `${gap}px` }}>
              {weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col" style={{ gap: `${gap}px` }}>
                  {week.map((cell, di) => {
                    if (!cell) {
                      return (
                        <div
                          key={di}
                          style={{ width: cellSize, height: cellSize }}
                        />
                      );
                    }
                    const intensity = getIntensity(cell.minutes);
                    const cellColor = colors[intensity];
                    return (
                      <Tooltip key={di}>
                        <TooltipTrigger asChild>
                          <div
                            style={{
                              width: cellSize,
                              height: cellSize,
                              backgroundColor: cellColor,
                              borderRadius: compact ? 2 : 3,
                              transition: "transform 0.12s ease, box-shadow 0.12s ease",
                              cursor: "default",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = "scale(1.3)";
                              e.currentTarget.style.boxShadow = `0 0 0 2px ${isDark ? "#3D302A" : "#E2E8F0"}`;
                              e.currentTarget.style.zIndex = "10";
                              e.currentTarget.style.position = "relative";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = "scale(1)";
                              e.currentTarget.style.boxShadow = "none";
                              e.currentTarget.style.zIndex = "0";
                              e.currentTarget.style.position = "static";
                            }}
                          />
                        </TooltipTrigger>
                        <TooltipContent
                          side="top"
                          className="text-xs rounded-lg"
                        >
                          <p className="font-semibold">
                            {format(new Date(cell.date + "T00:00:00"), "EEE, MMM d, yyyy")}
                          </p>
                          <p className="text-muted-foreground">
                            {cell.minutes > 0
                              ? `${cell.minutes} min of reading`
                              : "No reading activity"}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Legend row */}
          <div
            className="flex items-center gap-2 mt-2"
            style={{ marginLeft: compact ? 22 : 28 }}
          >
            <span
              className="font-medium"
              style={{
                fontSize: compact ? 9 : 10,
                color: isDark ? "#9A8A82" : "#94A3B8",
              }}
            >
              Less
            </span>
            {[0, 1, 2, 3, 4].map((level) => (
              <div
                key={level}
                style={{
                  width: compact ? 10 : 12,
                  height: compact ? 10 : 12,
                  backgroundColor: colors[level],
                  borderRadius: compact ? 2 : 3,
                }}
              />
            ))}
            <span
              className="font-medium"
              style={{
                fontSize: compact ? 9 : 10,
                color: isDark ? "#9A8A82" : "#94A3B8",
              }}
            >
              More
            </span>

            {/* Summary */}
            {!compact && (
              <span
                className="ml-auto font-medium"
                style={{
                  fontSize: 10,
                  color: isDark ? "#9A8A82" : "#94A3B8",
                }}
              >
                {totalDays} active days &middot; {Math.round(totalMinutes / 60)}h{" "}
                {totalMinutes % 60}m total
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
