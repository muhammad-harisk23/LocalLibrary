"use client";

import { useMemo } from "react";
import { format, subDays, startOfWeek, addDays, getDay } from "date-fns";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { DailyStats } from "@/lib/types";

interface HeatmapCalendarProps {
  dailyStats: DailyStats[];
  days?: number;
}

function getIntensity(minutes: number): number {
  if (minutes === 0) return 0;
  if (minutes <= 5) return 1;
  if (minutes <= 15) return 2;
  if (minutes <= 30) return 3;
  return 4;
}

const INTENSITY_COLORS: Record<number, string> = {
  0: "bg-muted/50 dark:bg-muted/20",
  1: "bg-amber-200 dark:bg-amber-900/60",
  2: "bg-amber-400 dark:bg-amber-700",
  3: "bg-amber-600 dark:bg-amber-500",
  4: "bg-amber-800 dark:bg-amber-300",
};

export default function HeatmapCalendar({ dailyStats, days = 90 }: HeatmapCalendarProps) {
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

  const dayLabels = ["Mon", "", "Wed", "", "Fri", "", ""];

  return (
    <div className="overflow-x-auto">
      <div className="inline-flex flex-col gap-1 min-w-fit">
        {/* Month labels */}
        <div className="flex gap-[3px] ml-8">
          {monthLabels.map((m, i) => (
            <div
              key={i}
              className="text-[10px] text-muted-foreground"
              style={{
                position: "relative",
                left: `${m.col * 15}px`,
                width: "50px",
                textAlign: "left",
              }}
            >
              {m.label}
            </div>
          ))}
        </div>

        <div className="flex gap-1">
          {/* Day labels */}
          <div className="flex flex-col gap-[3px]">
            {dayLabels.map((d, i) => (
              <div key={i} className="h-[11px] w-6 text-[10px] text-muted-foreground leading-[11px]">
                {d}
              </div>
            ))}
          </div>

          {/* Grid */}
          <div className="flex gap-[3px]">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.map((cell, di) => {
                  if (!cell) {
                    return <div key={di} className="h-[11px] w-[11px]" />;
                  }
                  const intensity = getIntensity(cell.minutes);
                  return (
                    <Tooltip key={di}>
                      <TooltipTrigger asChild>
                        <div
                          className={`h-[11px] w-[11px] rounded-[2px] transition-colors ${INTENSITY_COLORS[intensity]}`}
                        />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        <p>{format(new Date(cell.date + "T00:00:00"), "MMM d, yyyy")}</p>
                        <p>{cell.minutes} min read</p>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 ml-8 mt-2">
          <span className="text-[10px] text-muted-foreground">Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <div
              key={level}
              className={`h-[11px] w-[11px] rounded-[2px] ${INTENSITY_COLORS[level]}`}
            />
          ))}
          <span className="text-[10px] text-muted-foreground">More</span>
        </div>
      </div>
    </div>
  );
}
