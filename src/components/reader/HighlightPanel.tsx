"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type React from "react";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import type { Highlight } from "@/lib/types";
import { X, Plus, Check, Trash2, ChevronRight, Highlighter, StickyNote, Sparkles } from "lucide-react";

// ─── Realistic marker ink colors for the panel swatches ───
const HIGHLIGHT_COLORS: Record<Highlight["color"], string> = {
  yellow: "#FFE53C",
  green: "#50DC78",
  blue: "#46A0FF",
  pink: "#FF69B4",
  orange: "#FFAA32",
  purple: "#AA82FF",
};

// ─── Dark theme variants — slightly muted for readability ───
const HIGHLIGHT_COLORS_DARK: Record<Highlight["color"], string> = {
  yellow: "#E8D038",
  green: "#45C86A",
  blue: "#3D90E0",
  pink: "#E05FA0",
  orange: "#E09830",
  purple: "#9675E0",
};

interface HighlightPanelProps {
  visible: boolean;
  onClose: () => void;
  bookId: string | null;
  currentPage: number;
  onJumpToPage?: (page: number) => void;
  preselectedText?: string;
  onHighlightCreated?: () => void;
}

export default function HighlightPanel({
  visible,
  onClose,
  bookId,
  currentPage,
  onJumpToPage,
  preselectedText,
  onHighlightCreated,
}: HighlightPanelProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const addHighlight = useAppStore((s) => s.addHighlight);
  const deleteHighlight = useAppStore((s) => s.deleteHighlight);
  const highlights = useAppStore((s) => s.highlights);

  const [showForm, setShowForm] = useState(!!preselectedText);
  const [formText, setFormText] = useState(preselectedText || "");
  const [noteText, setNoteText] = useState("");
  const [selectedColor, setSelectedColor] = useState<Highlight["color"]>("yellow");
  const [showNoteField, setShowNoteField] = useState(false);
  const [savedHighlightId, setSavedHighlightId] = useState<string | null>(null);

  const colors = isDark ? HIGHLIGHT_COLORS_DARK : HIGHLIGHT_COLORS;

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
    // Save the note directly on the highlight — Kindle/Moon Reader/ReadEra style.
    // The note is embedded in the annotation itself, not a separate entity.
    const id = await addHighlight(bookId, currentPage, formText.trim(), selectedColor, undefined, undefined, noteText.trim() || undefined);
    setSavedHighlightId(id || null);

    // Brief success animation, then reset
    setTimeout(() => {
      setFormText("");
      setNoteText("");
      setSelectedColor("yellow");
      setShowNoteField(false);
      if (!preselectedText) setShowForm(false);
      setSavedHighlightId(null);
      onHighlightCreated?.();
    }, 800);
  };

  const handleDelete = async (id: string) => {
    await deleteHighlight(id);
    if (savedHighlightId === id) setSavedHighlightId(null);
  };

  return (
    <motion.div
      initial={false}
      animate={visible ? { x: 0, opacity: 1, y: 0 } : { x: 320, opacity: 0, y: 400 }}
      transition={{ type: "spring", damping: 28, stiffness: 300 }}
      className="fixed sm:absolute right-0 bottom-0 sm:bottom-auto sm:top-[46px] z-[55] flex flex-col w-full sm:w-[300px] rounded-t-2xl sm:rounded-t-none"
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
          {/* Mobile handle */}
          <div className="sm:hidden flex justify-center pt-2 pb-1">
            <div className="w-8 h-1 rounded-full bg-muted-foreground/30" />
          </div>

          <div className="flex items-center justify-between px-4 pt-2 pb-3">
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
            <Button variant="ghost" size="icon" onClick={onClose} className="size-7 rounded-md">
              <X className="size-3.5" />
            </Button>
          </div>

          <Separator className="opacity-50" />

          {/* ─── Combined Highlight + Note Form ─── */}
          <div className="px-3 pt-3 pb-1">
            {!showForm ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowForm(true)}
                className="w-full justify-start gap-2 text-xs font-medium rounded-lg h-9"
              >
                <Plus className="size-3.5" />
                New Highlight
              </Button>
            ) : (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2.5 pb-1"
              >
                {/* Success animation */}
                <AnimatePresence>
                  {savedHighlightId && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="flex items-center gap-2 py-2 px-3 rounded-lg bg-[#7BAF8E]/10 text-[#7BAF8E]"
                    >
                      <Check className="size-3.5" />
                      <span className="text-xs font-semibold">Highlight saved!</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Color picker — realistic marker swatches */}
                <div className="flex items-center gap-2">
                  <p className="text-[10px] font-semibold text-muted-foreground shrink-0">Color:</p>
                  <div className="flex items-center gap-1.5">
                    {(Object.keys(colors) as Highlight["color"][]).map((color) => (
                      <button
                        key={color}
                        className={cn(
                          "size-7 rounded-full transition-all active:scale-90",
                          selectedColor === color && "ring-2 ring-offset-1 ring-offset-background scale-110"
                        )}
                        style={{
                          backgroundColor: colors[color],
                          boxShadow: selectedColor === color
                            ? `0 0 0 2px ${isDark ? "#333" : "#fff"}, 0 0 0 4px ${colors[color]}`
                            : "0 1px 2px rgba(0,0,0,0.15)",
                        }}
                        title={color}
                        onClick={() => setSelectedColor(color)}
                      />
                    ))}
                  </div>
                </div>

                {/* Highlight text input */}
                <Textarea
                  autoFocus
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  placeholder="Enter highlighted text..."
                  className="min-h-[50px] text-xs rounded-lg resize-none p-2"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setShowForm(false);
                      setFormText("");
                      setNoteText("");
                      setShowNoteField(false);
                    }
                    if (e.key === "Enter" && e.metaKey) {
                      handleSaveHighlight();
                    }
                  }}
                />

                {/* Toggle note field */}
                {!showNoteField ? (
                  <button
                    onClick={() => setShowNoteField(true)}
                    className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <StickyNote className="size-3" />
                    Add a note...
                  </button>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <StickyNote className="size-3 text-muted-foreground" />
                      <p className="text-[10px] font-semibold text-muted-foreground">Note (optional)</p>
                    </div>
                    <Textarea
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Capture your insight..."
                      className="min-h-[40px] text-xs rounded-lg resize-none p-2"
                    />
                  </motion.div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowForm(false);
                      setFormText("");
                      setNoteText("");
                      setShowNoteField(false);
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
                    <Sparkles className="size-3 mr-1" />
                    Save{noteText.trim() ? " + Note" : ""}
                  </Button>
                </div>
              </motion.div>
            )}
          </div>

          {/* ─── Highlights List ─── */}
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
                    Select text from the page and add highlights to remember key passages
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
                          hl.pageNumber === currentPage ? "bg-white/8" : "hover:bg-white/5"
                        )}
                        onClick={() => onJumpToPage?.(hl.pageNumber)}
                      >
                        <div className="flex items-start gap-2.5">
                          {/* Realistic color indicator — full-width swatch strip */}
                          <div
                            className="w-1 h-full absolute left-0 top-0 bottom-0 rounded-l-lg"
                            style={{ backgroundColor: colors[hl.color] }}
                          />
                          {/* Color dot */}
                          <div
                            className="size-4 rounded-full shrink-0 mt-0.5 ml-2 shadow-sm"
                            style={{ backgroundColor: colors[hl.color] }}
                          />
                          {/* Text */}
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-medium leading-relaxed line-clamp-2">
                              &ldquo;{hl.text}&rdquo;
                            </p>
                            {/* Show optional note — Kindle/Moon Reader style annotation note */}
                            {hl.note && (
                              <div
                                className="mt-1 px-1.5 py-1 rounded text-[10px] leading-relaxed line-clamp-2"
                                style={{
                                  backgroundColor: isDark
                                    ? "rgba(255,255,255,0.04)"
                                    : "rgba(0,0,0,0.03)",
                                  borderLeft: "2px solid",
                                  borderColor: colors[hl.color],
                                }}
                              >
                                <span className="font-semibold text-muted-foreground/70 text-[9px]">note — </span>
                                {hl.note}
                              </div>
                            )}
                            <p className="text-[10px] text-muted-foreground/60 mt-0.5 tabular-nums">
                              Page {hl.pageNumber} · {hl.style === "underline" ? "Underline" : "Highlight"}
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
  );
}
