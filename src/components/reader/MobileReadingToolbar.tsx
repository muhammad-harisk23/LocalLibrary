"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Bookmark,
  BookmarkCheck,
  Highlighter,
  PenLine,
  Settings2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  BookOpen,
  Timer,
  Pause,
} from "lucide-react";

interface MobileReadingToolbarProps {
  currentPage: number;
  totalPages: number;
  zoom: number;
  isFullscreen: boolean;
  isBookmarked: boolean;
  onPrevPage: () => void;
  onNextPage: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFullscreen: () => void;
  onRotate: () => void;
  onToggleBookmark: () => void;
  onOpenHighlights: () => void;
  onOpenNotes: () => void;
  onOpenSettings: () => void;
  onOpenBookmarks: () => void;
  onOpenSearch?: () => void;
  onPageChange: (page: number) => void;
  isDark: boolean;
  /** Session reading timer — live-updating seconds count */
  sessionTime: number;
  /** Whether the timer is paused (tab hidden) */
  isTimerPaused: boolean;
  /** Pre-formatted time string (HH:MM:SS) — uses same formatSessionTime as desktop */
  formattedSessionTime: string;
}

export default function MobileReadingToolbar({
  currentPage,
  totalPages,
  zoom,
  isFullscreen,
  isBookmarked,
  onPrevPage,
  onNextPage,
  onZoomIn,
  onZoomOut,
  onFullscreen,
  onRotate,
  onToggleBookmark,
  onOpenHighlights,
  onOpenNotes,
  onOpenSettings,
  onOpenBookmarks,
  onOpenSearch,
  onPageChange,
  isDark,
  isTimerPaused,
  formattedSessionTime,
}: MobileReadingToolbarProps) {
  const [showOverflow, setShowOverflow] = useState(false);
  const [showPagePicker, setShowPagePicker] = useState(false);
  const [pageInput, setPageInput] = useState(String(currentPage));
  const overflowRef = useRef<HTMLDivElement>(null);

  // Close overflow on click outside
  useEffect(() => {
    if (!showOverflow) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-overflow-menu]")) {
        setShowOverflow(false);
      }
    };
    const t = setTimeout(() => document.addEventListener("mousedown", handler), 50);
    return () => { clearTimeout(t); document.removeEventListener("mousedown", handler); };
  }, [showOverflow]);

  const primaryActions = [
    {
      id: "bookmark",
      icon: isBookmarked ? BookmarkCheck : Bookmark,
      label: isBookmarked ? "Bookmarked" : "Bookmark",
      onClick: onToggleBookmark,
      active: isBookmarked,
    },
    {
      id: "highlight",
      icon: Highlighter,
      label: "Highlights",
      onClick: onOpenHighlights,
    },
    {
      id: "notes",
      icon: PenLine,
      label: "Notes",
      onClick: onOpenNotes,
    },
    {
      id: "bookmarks",
      icon: BookOpen,
      label: "Bookmarks",
      onClick: onOpenBookmarks,
    },
    {
      id: "settings",
      icon: Settings2,
      label: "Settings",
      onClick: onOpenSettings,
    },
  ];

  const overflowActions = [
    { id: "zoom-in", icon: ZoomIn, label: "Zoom In", onClick: onZoomIn },
    { id: "zoom-out", icon: ZoomOut, label: "Zoom Out", onClick: onZoomOut },
    { id: "rotate", icon: RotateCw, label: "Rotate", onClick: onRotate },
    {
      id: "fullscreen",
      icon: isFullscreen ? Minimize2 : Maximize2,
      label: isFullscreen ? "Exit Fullscreen" : "Fullscreen",
      onClick: onFullscreen,
    },
  ];

  return (
    <div
      className="flex flex-col"
      style={{
        backgroundColor: isDark ? "rgba(28,28,32,0.97)" : "rgba(255,255,255,0.97)",
        backdropFilter: "blur(16px)",
        borderTop: `1px solid ${isDark ? "#333338" : "#DDDDD8"}`,
      }}
    >
      {/* ─── Page slider row ─── */}
      <div className="flex items-center gap-2 px-3 pt-2 pb-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={onPrevPage}
          disabled={currentPage <= 1}
          className="size-8 rounded-lg shrink-0"
        >
          <ChevronLeft className="size-4" />
        </Button>

        <input
          type="range"
          min={1}
          max={totalPages}
          value={currentPage}
          onChange={(e) => onPageChange(Number(e.target.value))}
          className="flex-1 h-1.5 bg-border rounded-full appearance-none cursor-pointer
            [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
            [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#7BAF8E]
            [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer
            [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:active:scale-110
            [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full
            [&::-moz-range-thumb]:bg-[#7BAF8E] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
        />

        <Button
          variant="ghost"
          size="icon"
          onClick={onNextPage}
          disabled={currentPage >= totalPages}
          className="size-8 rounded-lg shrink-0"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>

      {/* ─── Page number indicator + session timer ─── */}
      <div className="flex justify-center items-center gap-2 pb-1">
        <button
          onClick={() => {
            const nextOpen = !showPagePicker;
            setShowPagePicker(nextOpen);
            if (nextOpen) setPageInput(String(currentPage));
          }}
          className="text-[11px] font-semibold text-muted-foreground/70 hover:text-foreground transition-colors px-2 py-0.5 rounded-md tabular-nums"
        >
          {currentPage} / {totalPages} · {Math.round((currentPage / totalPages) * 100)}%
        </button>

        <span className="text-[10px] text-muted-foreground/30">|</span>

        {/* Session timer — same source of truth as desktop */}
        <div className={cn(
          "flex items-center gap-1 tabular-nums text-[11px] font-medium",
          isTimerPaused ? "text-muted-foreground" : "text-foreground"
        )}>
          {isTimerPaused ? (
            <Pause className="size-2.5 text-muted-foreground" />
          ) : (
            <Timer className="size-2.5" />
          )}
          <span className={cn(isTimerPaused && "opacity-60")}>
            {formattedSessionTime}
          </span>
        </div>

        <AnimatePresence>
          {showPagePicker && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="absolute bottom-full mb-2 bg-card border border-border rounded-xl shadow-xl p-3 z-50 flex items-center gap-2"
            >
              <span className="text-xs text-muted-foreground">Go to page:</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const v = Math.max(1, Math.min(Number(pageInput), totalPages));
                    onPageChange(v);
                    setShowPagePicker(false);
                  }
                  if (e.key === "Escape") setShowPagePicker(false);
                }}
                className="w-16 text-center text-sm font-semibold bg-secondary border-0 outline-none p-1.5 tabular-nums rounded-md"
                autoFocus
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ─── Primary actions row ─── */}
      <div className="flex items-center justify-around px-2 pb-2 pt-0.5">
        {primaryActions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              onClick={action.onClick}
              className={cn(
                "flex flex-col items-center gap-0.5 py-1.5 px-3 rounded-xl transition-all min-w-[52px]",
                action.active
                  ? "text-[#7BAF8E]"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              )}
            >
              <Icon className={cn("size-5", action.active && "fill-[#7BAF8E]")} />
              <span className={cn("text-[9px] font-semibold", action.active && "text-[#7BAF8E]")}>
                {action.label}
              </span>
            </button>
          );
        })}

        {/* Overflow menu trigger */}
        <div className="relative" data-overflow-menu>
          <button
            onClick={() => setShowOverflow(!showOverflow)}
            className="flex flex-col items-center gap-0.5 py-1.5 px-3 rounded-xl transition-all text-muted-foreground hover:text-foreground hover:bg-secondary/50 min-w-[52px]"
          >
            <MoreHorizontal className="size-5" />
            <span className="text-[9px] font-semibold">More</span>
          </button>

          <AnimatePresence>
            {showOverflow && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -4 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 bottom-full mb-2 bg-card border border-border rounded-xl shadow-xl z-50 min-w-[160px] py-1.5"
              >
                {overflowActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.id}
                      onClick={() => {
                        action.onClick();
                        setShowOverflow(false);
                      }}
                      className="w-full px-3 py-2.5 text-left text-sm font-medium text-foreground hover:bg-muted transition-colors flex items-center gap-2.5"
                    >
                      <Icon className="size-4 text-muted-foreground" />
                      {action.label}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
