"use client";

import { motion } from "framer-motion";
import type React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  X,
  Sun,
  Moon,
  BookImage,
  Maximize2,
  Minimize2,
  AlignCenter,
  AlignJustify,
} from "lucide-react";
import type { ReadingTheme, PageFitMode, MarginMode } from "@/lib/types";

const THEMES: { value: ReadingTheme; label: string; icon: React.ReactNode }[] = [
  { value: "light", label: "Light", icon: <Sun className="size-4" /> },
  { value: "sepia", label: "Sepia", icon: <BookImage className="size-4" /> },
  { value: "dark", label: "Dark", icon: <Moon className="size-4" /> },
];

const FIT_MODES: { value: PageFitMode; label: string; icon: React.ReactNode }[] = [
  { value: "width", label: "Fit Width", icon: <Minimize2 className="size-4" /> },
  { value: "page", label: "Fit Page", icon: <Maximize2 className="size-4" /> },
  { value: "auto", label: "Auto", icon: <AlignCenter className="size-4" /> },
];

const MARGIN_OPTIONS: { value: MarginMode; label: string; icon: React.ReactNode }[] = [
  { value: "none", label: "None", icon: <Minimize2 className="size-4" /> },
  { value: "narrow", label: "Narrow", icon: <AlignJustify className="size-4" /> },
  { value: "normal", label: "Normal", icon: <AlignCenter className="size-4" /> },
  { value: "wide", label: "Wide", icon: <Maximize2 className="size-4" /> },
];

interface ReadingSettingsPanelProps {
  visible: boolean;
  onClose: () => void;
  onApplyTheme: (theme: ReadingTheme) => void;
  onApplyPageFit: (fit: PageFitMode) => void;
  onApplyMargins: (margins: MarginMode) => void;
  currentTheme: ReadingTheme;
  currentFit: PageFitMode;
  currentMargins: MarginMode;
  isDark: boolean;
}

export default function ReadingSettingsPanel({
  visible,
  onClose,
  onApplyTheme,
  onApplyPageFit,
  onApplyMargins,
  currentTheme,
  currentFit,
  currentMargins,
  isDark,
}: ReadingSettingsPanelProps) {
  return (
    <motion.div
      initial={false}
      animate={visible ? { y: 0, opacity: 1 } : { y: 300, opacity: 0 }}
      transition={{ type: "spring", damping: 28, stiffness: 300 }}
      className="fixed sm:absolute right-0 bottom-0 sm:bottom-auto sm:top-[46px] z-[55] flex flex-col w-full sm:w-[320px] rounded-t-2xl sm:rounded-t-none"
      style={{
        backgroundColor: isDark ? "#1C1C20" : "#FFFFFF",
        borderLeft: `1px solid ${isDark ? "#333338" : "#DDDDD8"}`,
        borderTop: `1px solid ${isDark ? "#333338" : "#DDDDD8"}`,
        boxShadow: isDark
          ? "0 -8px 32px rgba(0,0,0,0.4)"
          : "0 -8px 32px rgba(0,0,0,0.1)",
        maxHeight: "min(100vh - 100px, 480px)",
        overflow: "hidden",
        pointerEvents: visible ? 'auto' as const : 'none' as const,
      } as React.CSSProperties}
    >
          {/* Handle bar for mobile */}
          <div className="sm:hidden flex justify-center pt-2 pb-1">
            <div className="w-8 h-1 rounded-full bg-muted-foreground/30" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between px-4 pt-3 pb-3">
            <div className="flex items-center gap-2">
              <div
                className="size-7 rounded-lg flex items-center justify-center"
                style={{
                  backgroundColor: isDark
                    ? "rgba(255,255,255,0.08)"
                    : "rgba(0,0,0,0.05)",
                }}
              >
                <BookImage className="size-3.5" />
              </div>
              <h3 className="text-sm font-bold">Reading Settings</h3>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="size-7 rounded-md"
            >
              <X className="size-3.5" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-5">
            {/* ─── Theme ─── */}
            <div>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Theme
              </p>
              <div className="flex gap-2">
                {THEMES.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => onApplyTheme(t.value)}
                    className={cn(
                      "flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl transition-all",
                      currentTheme === t.value
                        ? "bg-[#7BAF8E]/10 ring-1 ring-[#7BAF8E]/30"
                        : "bg-secondary/50 hover:bg-secondary"
                    )}
                  >
                    <div
                      className={cn(
                        "size-8 rounded-full flex items-center justify-center transition-colors",
                        currentTheme === t.value
                          ? "text-[#7BAF8E]"
                          : "text-muted-foreground"
                      )}
                    >
                      {t.icon}
                    </div>
                    <span
                      className={cn(
                        "text-[11px] font-semibold",
                        currentTheme === t.value
                          ? "text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {t.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <Separator className="opacity-50" />

            {/* ─── Page Fit ─── */}
            <div>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Page Fit
              </p>
              <div className="flex gap-2">
                {FIT_MODES.map((f) => (
                  <button
                    key={f.value}
                    onClick={() => onApplyPageFit(f.value)}
                    className={cn(
                      "flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl transition-all",
                      currentFit === f.value
                        ? "bg-[#7BAF8E]/10 ring-1 ring-[#7BAF8E]/30"
                        : "bg-secondary/50 hover:bg-secondary"
                    )}
                  >
                    <div
                      className={cn(
                        "size-8 rounded-full flex items-center justify-center",
                        currentFit === f.value
                          ? "text-[#7BAF8E]"
                          : "text-muted-foreground"
                      )}
                    >
                      {f.icon}
                    </div>
                    <span
                      className={cn(
                        "text-[11px] font-semibold",
                        currentFit === f.value
                          ? "text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {f.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <Separator className="opacity-50" />

            {/* ─── Margins ─── */}
            <div>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Margins
              </p>
              <div className="flex gap-2">
                {MARGIN_OPTIONS.map((m) => (
                  <button
                    key={m.value}
                    onClick={() => onApplyMargins(m.value)}
                    className={cn(
                      "flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl transition-all",
                      currentMargins === m.value
                        ? "bg-[#7BAF8E]/10 ring-1 ring-[#7BAF8E]/30"
                        : "bg-secondary/50 hover:bg-secondary"
                    )}
                  >
                    <div
                      className={cn(
                        "size-8 rounded-full flex items-center justify-center",
                        currentMargins === m.value
                          ? "text-[#7BAF8E]"
                          : "text-muted-foreground"
                      )}
                    >
                      {m.icon}
                    </div>
                    <span
                      className={cn(
                        "text-[11px] font-semibold",
                        currentMargins === m.value
                          ? "text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {m.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
    </motion.div>
  );
}
