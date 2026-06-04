"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import type { Highlight } from "@/lib/types";
import { X, Plus, Check, Trash2, ChevronRight, Highlighter } from "lucide-react";

const HIGHLIGHT_COLORS: Record<Highlight["color"], string> = {
  yellow: "#FEF08A",
  green: "#BBF7D0",
  blue: "#BFDBFE",
  pink: "#FBCFE8",
  orange: "#FED7AA",
  purple: "#DDD6FE",
};

interface HighlightPanelProps {
  visible: boolean;
  onClose: () => void;
  bookId: string | null;
  currentPage: number;
  onJumpToPage?: (page: number) => void;
}

export default function HighlightPanel({
  visible,
  onClose,
  bookId,
  currentPage,
  onJumpToPage,
}: HighlightPanelProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const addHighlight = useAppStore((s) => s.addHighlight);
  const deleteHighlight = useAppStore((s) => s.deleteHighlight);
  const highlights = useAppStore((s) => s.highlights);

  const [showForm, setShowForm] = useState(false);
  const [formText, setFormText] = useState("");
  const [selectedColor, setSelectedColor] = useState<Highlight["color"]>("yellow");

  const bookHighlights = useMemo(() => {
    if (!bookId) return [];
    return useAppStore.getState().getHighlightsForBook(bookId);
  }, [bookId, highlights]);

  // Group highlights by page number
  const groupedHighlights = useMemo(() => {
    const groups: Map<number, Highlight[]> = new Map();
    for (const hl of bookHighlights) {
      const existing = groups.get(hl.pageNumber) || [];
      existing.push(hl);
      groups.set(hl.pageNumber, existing);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  }, [bookHighlights]);

  const handleSaveHighlight = async () => {
    if (!bookId || !formText.trim()) return;
    await addHighlight(bookId, currentPage, formText.trim(), selectedColor);
    setFormText("");
    setSelectedColor("yellow");
    setShowForm(false);
  };

  const handleDelete = async (id: string) => {
    await deleteHighlight(id);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ x: 320, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 320, opacity: 0 }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className="absolute right-0 top-0 bottom-0 w-[300px] z-30 flex flex-col pointer-events-auto"
          style={{
            backgroundColor: isDark ? "#1C1C20" : "#FFFFFF",
            borderLeft: `1px solid ${isDark ? "#333338" : "#DDDDD8"}`,
            boxShadow: isDark
              ? "-8px 0 32px rgba(0,0,0,0.4)"
              : "-8px 0 32px rgba(0,0,0,0.1)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-4 pt-5 pb-3">
            <div className="flex items-center gap-2">
              <div
                className="size-7 rounded-lg flex items-center justify-center"
                style={{
                  backgroundColor: isDark
                    ? "rgba(255,255,255,0.08)"
                    : "rgba(0,0,0,0.05)",
                }}
              >
                <Highlighter className="size-3.5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold">Highlights</h3>
                  {bookHighlights.length > 0 && (
                    <span className="pill-green pill" style={{ padding: "1px 6px", fontSize: "10px" }}>
                      {bookHighlights.length}
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-medium text-muted-foreground">
                  {bookHighlights.length} saved
                </p>
              </div>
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

          <Separator className="opacity-50" />

          {/* Add Highlight Button */}
          <div className="px-3 pt-3 pb-1">
            {!showForm ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowForm(true)}
                className="w-full justify-start gap-2 text-xs font-medium rounded-lg h-9"
              >
                <Plus className="size-3.5" />
                Add Highlight
              </Button>
            ) : (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2.5 pb-1"
              >
                <Textarea
                  autoFocus
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  placeholder="Enter highlighted text..."
                  className="min-h-[60px] text-xs rounded-lg resize-none p-2"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setShowForm(false);
                      setFormText("");
                    }
                  }}
                />
                <div className="flex items-center justify-between">
                  {/* Color picker */}
                  <div className="flex items-center gap-1.5">
                    {(Object.keys(HIGHLIGHT_COLORS) as Highlight["color"][]).map(
                      (color) => (
                        <button
                          key={color}
                          className={cn(
                            "size-5 rounded-full transition-transform",
                            selectedColor === color && "scale-125 ring-2 ring-offset-1 ring-offset-background",
                          )}
                          style={{
                            backgroundColor: HIGHLIGHT_COLORS[color],
                            ringColor:
                              selectedColor === color
                                ? HIGHLIGHT_COLORS[color]
                                : undefined,
                          }}
                          onClick={() => setSelectedColor(color)}
                        />
                      ),
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowForm(false);
                        setFormText("");
                      }}
                      className="h-7 text-[11px] rounded-md px-2"
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleSaveHighlight}
                      disabled={!formText.trim()}
                      className="h-7 text-[11px] rounded-md px-2.5 brand-gradient"
                    >
                      <Check className="size-3 mr-0.5" />
                      Save
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Highlight List */}
          <ScrollArea className="flex-1 px-3 pb-4">
            <div className="space-y-1 pt-2">
              {bookHighlights.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div
                    className="size-12 rounded-full flex items-center justify-center mb-3"
                    style={{
                      backgroundColor: isDark
                        ? "rgba(255,255,255,0.05)"
                        : "rgba(0,0,0,0.03)",
                    }}
                  >
                    <Highlighter className="size-5 text-muted-foreground/50" />
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground/70">
                    No highlights yet
                  </p>
                  <p className="text-[11px] text-muted-foreground/50 mt-1 max-w-[200px]">
                    Select text from the page and add highlights to remember key
                    passages
                  </p>
                </div>
              ) : (
                groupedHighlights.map(([pageNum, items]) => (
                  <div key={pageNum}>
                    {/* Page group header */}
                    <div className="flex items-center gap-1 px-1 py-1">
                      <ChevronRight className="size-2.5 text-muted-foreground/40" />
                      <span className="text-[10px] font-semibold text-muted-foreground/60 tabular-nums">
                        Page {pageNum}
                      </span>
                      <span className="text-[10px] text-muted-foreground/40">
                        ({items.length})
                      </span>
                    </div>
                    {items.map((hl) => (
                      <motion.div
                        key={hl.id}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn(
                          "group relative rounded-lg p-2.5 cursor-pointer transition-colors",
                          hl.pageNumber === currentPage
                            ? "bg-white/8"
                            : "hover:bg-white/5",
                        )}
                        onClick={() => onJumpToPage?.(hl.pageNumber)}
                      >
                        <div className="flex items-start gap-2.5">
                          {/* Color indicator */}
                          <div
                            className="size-5 rounded-md shrink-0 mt-0.5"
                            style={{
                              backgroundColor: HIGHLIGHT_COLORS[hl.color],
                            }}
                          />
                          {/* Text */}
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-medium leading-relaxed line-clamp-2">
                              &ldquo;{hl.text}&rdquo;
                            </p>
                            <p className="text-[10px] text-muted-foreground/60 mt-0.5 tabular-nums">
                              Page {hl.pageNumber}
                            </p>
                          </div>
                          {/* Delete */}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-6 rounded-md shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive/70 hover:text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(hl.id);
                            }}
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                        {/* Active page indicator */}
                        {hl.pageNumber === currentPage && (
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-foreground/60" />
                        )}
                      </motion.div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
