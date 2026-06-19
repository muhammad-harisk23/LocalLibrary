"use client";

import { memo, useEffect, useRef, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { getCachedPDFDocument, renderPageCancellable, releaseCachedDocument, getPageViewport } from "@/lib/pdf-utils";
import { getPDFFile } from "@/lib/pdf-db";
import { useTheme } from "next-themes";
import type { Bookmark, Highlight, TextRect, ReadingTheme, PageFitMode, MarginMode } from "@/lib/types";
import {
  X,
  Maximize2,
  Minimize2,
  Loader2,
  Timer,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  Pause,
  Bookmark as BookmarkIcon,
  BookmarkCheck,
  BookOpen,
  Highlighter,
  PenLine,
  ChevronLeft,
  ChevronRight,
  Settings2,
  Trash2,
  StickyNote,
  Plus,
  MoreVertical,
  Clock,
} from "lucide-react";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";
import { PDFPageView } from "@/components/reader/PDFPageView";
import HighlightPanel from "@/components/reader/HighlightPanel";
import NotesPanel from "@/components/reader/NotesPanel";
import ReadingSettingsPanel from "@/components/reader/ReadingSettingsPanel";
import MobileReadingToolbar from "@/components/reader/MobileReadingToolbar";
import { format } from "date-fns";

// How many pages beyond the visible area to keep in DOM
const RENDER_BEHIND = 1;
const RENDER_AHEAD = 2;

// Compare two highlight arrays by reference identity of each item.
// This lets us reuse previous array references when highlights haven't changed,
// so memo comparators in PDFPageView / TextLayer can bail out.
function arraysEqualByRef(a: Highlight[], b: Highlight[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

// ─── Shared session timer formatter — used by both desktop and mobile toolbars ───
function formatSessionTime(s: number) {
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${hrs}:${mins.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
}

// Bookmark accent colors
const BOOKMARK_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899",
];

interface RenderTask {
  cancel: () => void;
  promise: Promise<boolean>;
}

// ─── Theme → page background color mapping ───
const THEME_PAGE_BG: Record<ReadingTheme, string> = {
  light: "#faf8f5",
  sepia: "#f5ecd7",
  dark: "#1e1e22",
};

const THEME_CONTAINER_BG: Record<ReadingTheme, string> = {
  light: "#c8c4bc",
  sepia: "#c4b8a0",
  dark: "#1a1a1e",
};

// ─── Margin mode pixel values ───
const MARGIN_PX: Record<MarginMode, number> = {
  none: 0,
  narrow: 4,
  normal: 8,
  wide: 16,
};

// ═══════════════════════════════════════════════════════════════════
// ─── Rich Bookmark Panel Component ───
// ═══════════════════════════════════════════════════════════════════
const BookmarkPanel = memo(function BookmarkPanel({
  bookmarks,
  currentPage,
  onJumpToPage,
  onToggleBookmark,
  onDeleteBookmark,
  onUpdateLabel,
  isDark,
  visible,
  onClose,
}: {
  bookmarks: Bookmark[];
  currentPage: number;
  onJumpToPage: (page: number) => void;
  onToggleBookmark: () => void;
  onDeleteBookmark: (id: string) => void;
  onUpdateLabel: (id: string, label: string) => void;
  isDark: boolean;
  visible: boolean;
  onClose: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const startEdit = (bm: Bookmark) => {
    setEditingId(bm.id);
    setEditValue(bm.label);
  };

  const commitEdit = () => {
    if (editingId) {
      onUpdateLabel(editingId, editValue);
      setEditingId(null);
    }
  };

  const isCurrentBookmarked = bookmarks.some((b) => b.pageNumber === currentPage);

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
        maxHeight: "min(100vh - 100px, 500px)",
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
                style={{ backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }}
              >
                <BookmarkIcon className="size-3.5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">Bookmarks</h3>
                <p className="text-[10px] font-medium text-muted-foreground">
                  {bookmarks.length} saved
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="size-7 rounded-md">
              <X className="size-3.5" />
            </Button>
          </div>

          <Separator className="opacity-50" />

          {/* Add bookmark button */}
          <div className="px-3 pt-3 pb-1">
            <button
              onClick={onToggleBookmark}
              className={cn(
                "w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition-all",
                isCurrentBookmarked
                  ? "bg-[#7BAF8E]/10 text-[#7BAF8E] border border-[#7BAF8E]/20"
                  : "bg-secondary/50 hover:bg-secondary text-foreground border border-border/50"
              )}
            >
              {isCurrentBookmarked ? (
                <><BookmarkCheck className="size-3.5" /> Remove bookmark from page {currentPage}</>
              ) : (
                <><Plus className="size-3.5" /> Bookmark page {currentPage}</>
              )}
            </button>
          </div>

          <ScrollArea className="flex-1 px-3 pb-4">
            <div className="space-y-1.5 pt-2">
              {bookmarks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div
                    className="size-12 rounded-full flex items-center justify-center mb-3"
                    style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)" }}
                  >
                    <BookmarkIcon className="size-5 text-muted-foreground/50" />
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground/70">No bookmarks yet</p>
                  <p className="text-[11px] text-muted-foreground/50 mt-1 max-w-[200px]">
                    Tap the bookmark button to save your spot
                  </p>
                </div>
              ) : (
                bookmarks.map((bm) => {
                  const label = bm.label || "";
                  return (
                    <motion.div
                      key={bm.id}
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: "spring", damping: 24, stiffness: 300 }}
                      className={cn(
                        "group relative rounded-xl overflow-hidden cursor-pointer transition-all",
                        bm.pageNumber === currentPage
                          ? "bg-[#7BAF8E]/5 border border-[#7BAF8E]/15"
                          : "bg-secondary/30 hover:bg-secondary/50 border border-transparent hover:border-border"
                      )}
                      onClick={() => onJumpToPage(bm.pageNumber)}
                    >
                      {/* Color accent stripe */}
                      <div
                        className="absolute left-0 top-0 bottom-0 w-1"
                        style={{ backgroundColor: bm.color }}
                      />

                      <div className="flex items-start gap-3 p-3 pl-4">
                        {/* Page number badge */}
                        <div
                          className="size-9 rounded-xl flex items-center justify-center shadow-sm shrink-0"
                          style={{ backgroundColor: bm.color }}
                        >
                          <span className="text-[11px] font-bold text-white tabular-nums">{bm.pageNumber}</span>
                        </div>

                        <div className="flex-1 min-w-0 pt-0.5">
                          {/* Label */}
                          {editingId === bm.id ? (
                            <Input
                              autoFocus
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") commitEdit();
                                if (e.key === "Escape") setEditingId(null);
                              }}
                              onBlur={commitEdit}
                              placeholder="Add a label..."
                              className="h-6 text-[11px] font-medium px-1.5 py-0 rounded-md"
                              onClick={(e) => e.stopPropagation()}
                            />
                          ) : (
                            <p
                              className={cn(
                                "text-[12px] font-semibold truncate cursor-text",
                                label ? "text-foreground" : "text-muted-foreground/50 italic"
                              )}
                              onDoubleClick={(e) => { e.stopPropagation(); startEdit(bm); }}
                            >
                              {label || "Double-click to add label"}
                            </p>
                          )}

                          {/* Timestamp and page info */}
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-muted-foreground/60 tabular-nums">
                              Page {bm.pageNumber}
                            </span>
                            <span className="text-[10px] text-muted-foreground/40">·</span>
                            <span className="text-[10px] text-muted-foreground/50 flex items-center gap-1">
                              <Clock className="size-2.5" />
                              {format(bm.createdAt, "MMM d, h:mm a")}
                            </span>
                          </div>
                        </div>

                        {/* Actions (visible on hover) */}
                        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 rounded-lg"
                            onClick={(e) => { e.stopPropagation(); startEdit(bm); }}
                          >
                            <StickyNote className="size-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 rounded-lg text-destructive/70 hover:text-destructive"
                            onClick={(e) => { e.stopPropagation(); onDeleteBookmark(bm.id); }}
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </ScrollArea>
    </motion.div>
  );
});

// ═══════════════════════════════════════════════════════════════════
// ─── MAIN READER PAGE ───
// ═══════════════════════════════════════════════════════════════════
function ReaderPageInner() {
  const currentBookId = useAppStore((s) => s.currentBookId);
  const books = useAppStore((s) => s.books);
  const goToPage = useAppStore((s) => s.goToPage);
  const closeBook = useAppStore((s) => s.closeBook);
  const sessionStartTime = useAppStore((s) => s.sessionStartTime);
  const toggleBookmark = useAppStore((s) => s.toggleBookmark);
  const removeBookmark = useAppStore((s) => s.removeBookmark);
  const updateBookmarkLabel = useAppStore((s) => s.updateBookmarkLabel);
  const bookmarks = useAppStore((s) => s.bookmarks);
  const readerSettings = useAppStore((s) => s.settings.reader);
  const setReaderSettings = useAppStore((s) => s.setReaderSettings);
  const focusHighlightId = useAppStore((s) => s.focusHighlightId);
  const clearFocusHighlight = useAppStore((s) => s.clearFocusHighlight);
  const { resolvedTheme } = useTheme();

  const bookRef = useRef(books.find((b) => b.id === currentBookId));
  if (currentBookId) {
    const found = books.find((b) => b.id === currentBookId);
    if (found) bookRef.current = found;
  }
  const book = bookRef.current;

  // ─── Refs ───
  const pdfDocRef = useRef<Awaited<ReturnType<typeof getCachedPDFDocument>> | null>(null);
  const currentBookIdRef = useRef(currentBookId);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pageWrapperRef = useRef<HTMLDivElement>(null);
  const renderTasks = useRef<Map<number, RenderTask>>(new Map());
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const controlsTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const scrollRestoring = useRef(false);
  const accumulatedRef = useRef(0);
  const lastTickRef = useRef<number>(0);
  const isTabVisibleRef = useRef(true);
  // Canvas screenshot cache: pageNum → dataUrl
  const canvasCacheRef = useRef<Map<number, string>>(new Map());

  // ─── State ───
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [sessionTime, setSessionTime] = useState(0);
  const [isTimerPaused, setIsTimerPaused] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [showZoomControls, setShowZoomControls] = useState(false);
  const [pageDimensions, setPageDimensions] = useState<Array<{ width: number; height: number }>>([]);
  const [showBookmarkPanel, setShowBookmarkPanel] = useState(false);
  const [showHighlightPanel, setShowHighlightPanel] = useState(false);
  const [showNotesPanel, setShowNotesPanel] = useState(false);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);

  const handlePageCached = useCallback((pageNum: number, dataUrl: string) => {
    canvasCacheRef.current.set(pageNum, dataUrl);
  }, []);

  // Highlight system
  const allHighlights = useAppStore((s) => s.highlights);
  const addHighlightStore = useAppStore((s) => s.addHighlight);
  const [floatingHighlight, setFloatingHighlight] = useState<{
    text: string;
    rects: TextRect[];
    position: { top: number; left: number };
    pageNum: number;
  } | null>(null);
  const [selectedHighlightColor, setSelectedHighlightColor] = useState<Highlight["color"]>("yellow");
  const [copiedHighlight, setCopiedHighlight] = useState(false);
  const [highlightPreselectedText, setHighlightPreselectedText] = useState<string | undefined>(undefined);
  const floatingHighlightRef = useRef(floatingHighlight);
  floatingHighlightRef.current = floatingHighlight;
  const [containerWidth, setContainerWidth] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  // Track mobile viewport
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // ─── Panel close ───
  const closeAllPanels = useCallback(() => {
    setShowBookmarkPanel(false);
    setShowHighlightPanel(false);
    setShowNotesPanel(false);
    setShowSettingsPanel(false);
  }, []);

  const togglePanel = useCallback((panel: "bookmark" | "highlight" | "notes" | "settings") => {
    const isOpen = panel === "bookmark" ? showBookmarkPanel
      : panel === "highlight" ? showHighlightPanel
      : panel === "notes" ? showNotesPanel
      : showSettingsPanel;

    if (isOpen) {
      closeAllPanels();
    } else {
      closeAllPanels();
      setShowControls(true);
      if (controlsTimer.current) clearTimeout(controlsTimer.current);
      if (panel === "bookmark") setShowBookmarkPanel(true);
      else if (panel === "highlight") setShowHighlightPanel(true);
      else if (panel === "notes") setShowNotesPanel(true);
      else if (panel === "settings") setShowSettingsPanel(true);
    }
  }, [closeAllPanels, showBookmarkPanel, showHighlightPanel, showNotesPanel, showSettingsPanel]);

  // ─── Bookmarks ───
  const currentBookmarks = useMemo(() => {
    if (!currentBookId) return [];
    return bookmarks
      .filter((b) => b.bookId === currentBookId)
      .sort((a, b) => a.pageNumber - b.pageNumber);
  }, [bookmarks, currentBookId]);

  const isCurrentPageBookmarked = useMemo(() => {
    return currentBookmarks.some((b) => b.pageNumber === currentPage);
  }, [currentBookmarks, currentPage]);

  // ─── Virtual page range ───
  const visiblePages = useMemo(() => {
    const start = Math.max(1, currentPage - RENDER_BEHIND);
    const end = Math.min(totalPages, currentPage + RENDER_AHEAD);
    const pages: number[] = [];
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }, [currentPage, totalPages]);

  // ─── Compute spacer height for pages NOT in the visible window ───
  const totalContentHeight = useMemo(() => {
    if (pageDimensions.length === 0) return 0;
    let total = 0;
    for (const dim of pageDimensions) {
      total += (dim?.height || 800) + 8;
    }
    return total;
  }, [pageDimensions]);

  // ─── Compute height of the visible window (sum of visible page heights) ───
  const visibleWindowHeight = useMemo(() => {
    return visiblePages.reduce((sum, pn) => {
      const d = pageDimensions[pn - 1];
      return sum + (d?.height || 800) + 8;
    }, 0);
  }, [visiblePages, pageDimensions]);

  // ─── Compute offset of the visible window ───
  const windowOffset = useMemo(() => {
    if (pageDimensions.length === 0) return 0;
    // Find the first visible page and sum heights before it
    const firstVisible = visiblePages[0] || 1;
    let offset = 0;
    for (let i = 0; i < firstVisible - 1 && i < pageDimensions.length; i++) {
      offset += (pageDimensions[i]?.height || 800) + 8;
    }
    return offset;
  }, [visiblePages, pageDimensions]);

  // ─── Fit mode calculation ───
  const calculateEffectiveWidth = useCallback((fitMode: PageFitMode, pageW: number, pageH: number, contW: number, contH: number) => {
    const effectiveMargins = (isMobile && readerSettings.margins === "normal") ? "narrow" : readerSettings.margins;
    const marginPx = MARGIN_PX[effectiveMargins];
    const availW = Math.max(100, contW - marginPx * 2);
    const availH = Math.max(100, contH - marginPx * 2);

    if (fitMode === "page") {
      const scaleByHeight = availH / pageH;
      const scaleByWidth = availW / pageW;
      return Math.min(scaleByWidth, scaleByHeight) * pageW;
    }
    if (fitMode === "auto") {
      const fitWidth = availW;
      const fitPageScale = Math.min(availW / pageW, availH / pageH);
      const fitPageWidth = fitPageScale * pageW;
      const pageHeightAtWidth = (availW / pageW) * pageH;
      if (pageHeightAtWidth > availH * 1.1) {
        return fitWidth * zoom;
      }
      return fitPageWidth * zoom;
    }
    return availW * zoom;
  }, [isMobile, readerSettings.margins, zoom]);

  // ─── Width measurement ───
  const measureWidth = useCallback(() => {
    const wrapper = pageWrapperRef.current;
    if (wrapper && wrapper.clientWidth > 0) return wrapper.clientWidth;
    const el = scrollContainerRef.current;
    if (el && el.clientWidth > 0) return el.clientWidth;
    if (typeof window !== "undefined") return window.innerWidth;
    return 0;
  }, []);

  const measureHeight = useCallback(() => {
    const el = scrollContainerRef.current;
    if (el && el.clientHeight > 0) return el.clientHeight;
    if (typeof window !== "undefined") return window.innerHeight;
    return 0;
  }, []);

  useEffect(() => {
    const wrapper = pageWrapperRef.current;
    const container = scrollContainerRef.current;

    const updateDimensions = () => {
      const w = measureWidth();
      setContainerWidth((prev) => (prev !== w ? w : prev));
      const h = measureHeight();
      setContainerHeight((prev) => (prev !== h ? h : prev));
    };

    updateDimensions();
    const resizeObserver = new ResizeObserver(updateDimensions);
    if (wrapper) resizeObserver.observe(wrapper);
    else if (container) resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [measureWidth, measureHeight]);

  // ─── Recalculate page dimensions — compute first page, fill rest with uniform estimate ───
  const recalcDimensions = useCallback(async (
    doc: Awaited<ReturnType<typeof getCachedPDFDocument>>,
    rotationAngle: number,
    zoomLevel: number,
    width: number,
    height: number,
    fitMode: PageFitMode
  ) => {
    const baseWidth = width > 0 ? width : (typeof window !== "undefined" ? window.innerWidth : 800);
    const baseHeight = height > 0 ? height : (typeof window !== "undefined" ? window.innerHeight : 800);
    const total = doc.numPages;
    const dims: Array<{ width: number; height: number }> = [];

    // Compute just the first page to get the correct aspect ratio
    let estimateW = baseWidth;
    let estimateH = baseHeight * 1.414;
    try {
      const firstPage = await doc.getPage(1);
      const vp = firstPage.getViewport({ scale: 1, rotation: rotationAngle });
      const fittedWidth = calculateEffectiveWidth(fitMode, vp.width, vp.height, width > 0 ? width : baseWidth, height > 0 ? height : baseHeight);
      const scale = fittedWidth / vp.width;
      const scaled = firstPage.getViewport({ scale, rotation: rotationAngle });
      estimateW = scaled.width;
      estimateH = scaled.height;
    } catch { /* use defaults */ }

    // Only compute exact dimensions for pages near the start (first 5 pages, capped to total)
    const exactCount = Math.min(5, total);
    for (let i = 1; i <= total; i++) {
      if (i <= exactCount || i === total) {
        try {
          const page = await doc.getPage(i);
          const vp = page.getViewport({ scale: 1, rotation: rotationAngle });
          const fittedWidth = calculateEffectiveWidth(fitMode, vp.width, vp.height, width > 0 ? width : baseWidth, height > 0 ? height : baseHeight);
          const scale = fittedWidth / vp.width;
          const scaled = page.getViewport({ scale, rotation: rotationAngle });
          dims.push({ width: scaled.width, height: scaled.height });
        } catch {
          dims.push({ width: estimateW, height: estimateH });
        }
      } else {
        dims.push({ width: estimateW, height: estimateH });
      }
    }
    return dims;
  }, [calculateEffectiveWidth]);

  // ─── Cancel all renders ───
  const cancelAllAndAwait = useCallback(async () => {
    const tasks = Array.from(renderTasks.current.entries());
    renderTasks.current.clear();
    tasks.forEach(([, task]) => task.cancel());
    await Promise.allSettled(tasks.map(([, task]) => task.promise));
  }, []);

  // ─── Load PDF ───
  useEffect(() => {
    if (!currentBookId) return;
    let cancelled = false;

    async function loadPDF() {
      setLoading(true);
      await cancelAllAndAwait();

      try {
        if (currentBookIdRef.current && currentBookIdRef.current !== currentBookId) {
          releaseCachedDocument(currentBookIdRef.current);
        }
        currentBookIdRef.current = currentBookId;

        if (!currentBookId) return;
        const data = await getPDFFile(currentBookId);
        if (cancelled || !data) return;

        const doc = await getCachedPDFDocument(currentBookId, data);
        if (cancelled) { releaseCachedDocument(currentBookId); return; }

        pdfDocRef.current = doc;
        setTotalPages(doc.numPages);

        await new Promise((r) => setTimeout(r, 150));
        const w = measureWidth();
        const h = measureHeight();
        setContainerWidth(w);
        setContainerHeight(h);

        const dims = await recalcDimensions(doc, rotation, 1, w, h, readerSettings.pageFit);
        if (!cancelled) setPageDimensions(dims);

        const currentBook = books.find((b) => b.id === currentBookId);
        const startPage = currentBook?.currentPage && currentBook.currentPage > 0 ? currentBook.currentPage : 1;
        setCurrentPage(startPage);
      } catch (err) {
        console.error("Failed to load PDF:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPDF();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentBookId]);

  // ─── Re-render on container width change ───
  useEffect(() => {
    if (loading || !pdfDocRef.current || containerWidth <= 0) return;

    let cancelled = false;
    (async () => {
      await cancelAllAndAwait();
      if (cancelled) return;
      const dims = await recalcDimensions(pdfDocRef.current!, rotation, zoom, containerWidth, containerHeight, readerSettings.pageFit);
      if (cancelled) return;
      setPageDimensions(dims);
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerWidth, containerHeight, readerSettings.pageFit, readerSettings.margins]);

  // ─── Track current page from scroll ───
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || loading) return;

    const handleScroll = () => {
      if (floatingHighlightRef.current) setFloatingHighlight(null);
      if (scrollRestoring.current) return;
      const scrollTop = container.scrollTop;
      const containerHeight = container.clientHeight;
      const centerY = scrollTop + containerHeight / 3;

      let detectedPage = 1;
      let accumulatedHeight = 0;
      for (let i = 0; i < pageDimensions.length; i++) {
        const pageH = pageDimensions[i]?.height || 800;
        accumulatedHeight += pageH + 8;
        if (centerY < accumulatedHeight) {
          detectedPage = i + 1;
          break;
        }
      }

      setCurrentPage((prev) => {
        if (prev !== detectedPage) {
          if (debounceRef.current) clearTimeout(debounceRef.current);
          debounceRef.current = setTimeout(() => {
            goToPage(detectedPage);
          }, 600);
        }
        return detectedPage;
      });
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [loading, pageDimensions, goToPage]);

  // ─── Scroll to page ───
  const scrollToPage = useCallback((pageNum: number, smooth: boolean = true) => {
    const container = scrollContainerRef.current;
    if (!container || pageDimensions.length === 0) return;

    scrollRestoring.current = true;
    let offset = 0;
    for (let i = 0; i < pageNum - 1 && i < pageDimensions.length; i++) {
      offset += (pageDimensions[i]?.height || 800) + 8;
    }

    container.scrollTo({ top: offset, behavior: smooth ? "smooth" : "instant" });
    setTimeout(() => { scrollRestoring.current = false; }, smooth ? 400 : 50);
  }, [pageDimensions]);

  // ─── Initial scroll to start page after load ───
  useEffect(() => {
    if (!loading && pageDimensions.length > 0 && pdfDocRef.current) {
      const timer = setTimeout(() => {
        scrollToPage(currentPage, false);

        // If navigating to a specific highlight, scroll to its Y position within the page
        if (focusHighlightId) {
          const highlight = allHighlights.find(h => h.id === focusHighlightId);
          const hlRects = highlight?.rects;
          if (highlight && hlRects && hlRects.length > 0) {
            const pageDim = pageDimensions[highlight.pageNumber - 1];
            if (pageDim) {
              setTimeout(() => {
                const container = scrollContainerRef.current;
                if (!container) return;

                let pageTop = 0;
                for (let i = 0; i < highlight.pageNumber - 1 && i < pageDimensions.length; i++) {
                  pageTop += (pageDimensions[i]?.height || 800) + 8;
                }

                const yOffset = hlRects[0].y * pageDim.height;
                const buffer = 40;
                const adjustedOffset = Math.max(0, pageTop + yOffset - buffer);

                scrollRestoring.current = true;
                container.scrollTo({ top: adjustedOffset, behavior: "instant" });
                setTimeout(() => { scrollRestoring.current = false; }, 50);
              }, 100);
            }
          }
          setTimeout(() => clearFocusHighlight(), 1500);
        }
      }, 100);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, pageDimensions]);

  // ─── Zoom change ───
  useEffect(() => {
    if (!loading && pdfDocRef.current) {
      (async () => {
        await cancelAllAndAwait();
        const w = containerWidth > 0 ? containerWidth : measureWidth();
        const h = containerHeight > 0 ? containerHeight : measureHeight();
        const dims = await recalcDimensions(pdfDocRef.current!, rotation, zoom, w, h, readerSettings.pageFit);
        setPageDimensions(dims);
        canvasCacheRef.current.clear();
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom]);

  // ─── Rotation change ───
  useEffect(() => {
    if (!loading && pdfDocRef.current) {
      (async () => {
        await cancelAllAndAwait();
        const w = containerWidth > 0 ? containerWidth : measureWidth();
        const h = containerHeight > 0 ? containerHeight : measureHeight();
        const dims = await recalcDimensions(pdfDocRef.current!, rotation, zoom, w, h, readerSettings.pageFit);
        setPageDimensions(dims);
        canvasCacheRef.current.clear();
        scrollToPage(currentPage, false);
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotation]);

  // ─── Sync live reading time to store every 30 seconds ───
  const updateLiveReadingTime = useAppStore((s) => s.updateLiveReadingTime);
  const liveReadingBookId = currentBookId;
  const liveReadingTimeRef = useRef<ReturnType<typeof setInterval>>(null);

  useEffect(() => {
    if (!liveReadingBookId) return;
    liveReadingTimeRef.current = setInterval(() => {
      const seconds = accumulatedRef.current;
      if (seconds > 0 && liveReadingBookId) {
        updateLiveReadingTime(liveReadingBookId, seconds);
      }
    }, 30000); // every 30 seconds
    return () => {
      if (liveReadingTimeRef.current) {
        clearInterval(liveReadingTimeRef.current);
        liveReadingTimeRef.current = null;
      }
    };
  }, [liveReadingBookId, updateLiveReadingTime]);

  // ─── Session Timer ───
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        if (isTabVisibleRef.current && lastTickRef.current > 0) {
          accumulatedRef.current += Math.floor((Date.now() - lastTickRef.current) / 1000);
          lastTickRef.current = 0;
        }
        isTabVisibleRef.current = false;
        setIsTimerPaused(true);
      } else {
        isTabVisibleRef.current = true;
        lastTickRef.current = Date.now();
        setIsTimerPaused(false);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    if (!sessionStartTime) return;
    accumulatedRef.current = 0;
    lastTickRef.current = Date.now();
    isTabVisibleRef.current = !document.hidden;

    const interval = setInterval(() => {
      if (isTabVisibleRef.current && lastTickRef.current > 0) {
        const now = Date.now();
        accumulatedRef.current += Math.floor((now - lastTickRef.current) / 1000);
        lastTickRef.current = now;
      }
      setSessionTime(accumulatedRef.current);
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionStartTime]);

  // ─── Cleanup on unmount ───
  useEffect(() => {
    return () => {
      const state = useAppStore.getState();
      const bookId = currentBookIdRef.current;
      if (bookId && state.activeSession && accumulatedRef.current > 0) {
        if (lastTickRef.current > 0) {
          accumulatedRef.current += Math.floor((Date.now() - lastTickRef.current) / 1000);
        }
        const seconds = accumulatedRef.current;
        const book = state.books.find((b) => b.id === bookId);
        state.endSession(bookId, book?.currentPage || 1, seconds > 0 ? seconds : undefined);
        useAppStore.setState({
          currentBookId: null,
          currentPage: "home",
          activeSession: null,
          sessionStartTime: null,
        });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Handlers ───
  const handleClose = useCallback(async () => {
    if (lastTickRef.current > 0 && isTabVisibleRef.current) {
      accumulatedRef.current += Math.floor((Date.now() - lastTickRef.current) / 1000);
      lastTickRef.current = 0;
    }
    const seconds = accumulatedRef.current;
    // Step 1: Save page position FIRST — await completion before triggering close
    if (currentBookId) {
      try {
        await goToPage(currentPage);
      } catch {}
    }
    // Step 2: Then close the book (this triggers unmount/cleanup which calls endSession)
    closeBook(seconds > 0 ? seconds : undefined).catch(() => {});
  }, [currentBookId, currentPage, goToPage, closeBook]);

  const toggleFullscreen = useCallback(() => {
    try {
      if (!document.fullscreenElement) {
        const root = document.documentElement as HTMLElement & { requestFullscreen?: () => Promise<void> };
        const request = root.requestFullscreen?.bind(root) ?? (document as Document & { requestFullscreen?: () => Promise<void> }).requestFullscreen?.bind(document);
        if (request) {
          request().catch((err: unknown) => {
            if (typeof console !== "undefined" && console.debug) {
              console.debug("Fullscreen request denied:", err);
            }
          });
        }
      } else if (typeof document.exitFullscreen === "function") {
        document.exitFullscreen().catch((err: unknown) => {
          if (typeof console !== "undefined" && console.debug) {
            console.debug("Exit fullscreen denied:", err);
          }
        });
      }
    } catch (err) {
      if (typeof console !== "undefined" && console.debug) {
        console.debug("Fullscreen toggle failed:", err);
      }
    }
  }, []);

  const handleZoomIn = useCallback(() => setZoom((z) => Math.min(z + 0.25, 3)), []);
  const handleZoomOut = useCallback(() => setZoom((z) => Math.max(z - 0.25, 0.5)), []);
  const handleZoomReset = useCallback(() => setZoom(1), []);
  const handleRotate = useCallback(() => setRotation((r) => (r + 90) % 360), []);

  const handlePrevPage = useCallback(() => {
    if (currentPage > 1) scrollToPage(currentPage - 1, true);
  }, [currentPage, scrollToPage]);

  const handleNextPage = useCallback(() => {
    if (currentPage < totalPages) scrollToPage(currentPage + 1, true);
  }, [currentPage, totalPages, scrollToPage]);

  const handleSliderChange = useCallback((value: number) => {
    scrollToPage(value, true);
  }, [scrollToPage]);

  const handleToggleBookmark = useCallback(() => {
    if (currentBookId) toggleBookmark(currentBookId, currentPage);
  }, [currentBookId, currentPage, toggleBookmark]);

  const handleJumpToBookmark = useCallback((page: number) => {
    scrollToPage(page, true);
  }, [scrollToPage]);

  const handleDeleteBookmark = useCallback((id: string) => {
    removeBookmark(id);
  }, [removeBookmark]);

  const handleUpdateBookmarkLabel = useCallback((id: string, label: string) => {
    updateBookmarkLabel(id, label);
  }, [updateBookmarkLabel]);

  // ─── Reading settings handlers ───
  const handleApplyTheme = useCallback((theme: ReadingTheme) => {
    setReaderSettings({ theme });
  }, [setReaderSettings]);

  const handleApplyPageFit = useCallback((fit: PageFitMode) => {
    setReaderSettings({ pageFit: fit });
  }, [setReaderSettings]);

  const handleApplyMargins = useCallback((margins: MarginMode) => {
    setReaderSettings({ margins });
  }, [setReaderSettings]);

  // ─── Text Selection → Highlight ───
  // Use ref-based page-highlight map for stable references per page.
  // Only pages where highlights actually changed get new array references,
  // so PDFPageView / TextLayer memo comparators bail out for unaffected pages.
  const prevPageHighlightsRef = useRef<Map<number, Highlight[]>>(new Map());
  const pageHighlights = useMemo(() => {
    if (!currentBookId) return new Map<number, Highlight[]>();

    const prevMap = prevPageHighlightsRef.current;
    const resultMap = new Map<number, Highlight[]>();
    const tempGroups = new Map<number, Highlight[]>();

    // Group all highlights by page
    for (const hl of allHighlights) {
      if (hl.bookId === currentBookId) {
        const g = tempGroups.get(hl.pageNumber);
        if (g) { g.push(hl); } else { tempGroups.set(hl.pageNumber, [hl]); }
      }
    }

    // For each page, reuse the previous array if the content is the same
    for (const [pageNum, newArr] of tempGroups) {
      const prevArr = prevMap.get(pageNum);
      if (prevArr && arraysEqualByRef(prevArr, newArr)) {
        // Same content — reuse previous array reference for stable memo comparison
        resultMap.set(pageNum, prevArr);
      } else {
        resultMap.set(pageNum, newArr);
      }
    }

    // Update ref and return
    prevPageHighlightsRef.current = resultMap;
    return resultMap;
  }, [currentBookId, allHighlights]);

  const handleTextSelected = useCallback((text: string, rects: TextRect[], pageNum: number) => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const range = selection.getRangeAt(0);
    const clientRect = range.getBoundingClientRect();
    const readerRect = scrollContainerRef.current?.getBoundingClientRect();
    if (!readerRect) return;

    setFloatingHighlight({
      text,
      rects,
      pageNum,
      position: {
        top: clientRect.top - readerRect.top + scrollContainerRef.current!.scrollTop - 42,
        left: clientRect.left - readerRect.left + clientRect.width / 2 - 70,
      },
    });
  }, []);

  const handleCreateHighlight = useCallback((
    hlPageNum: number,
    hlText: string,
    hlColor: Highlight["color"],
    hlRects: TextRect[],
    hlStyle: Highlight["style"] = "highlight"
  ) => {
    if (!currentBookId) return;
    setSelectedHighlightColor(hlColor);
    addHighlightStore(currentBookId, hlPageNum, hlText, hlColor, hlRects, hlStyle);
    setFloatingHighlight(null);
    window.getSelection()?.removeAllRanges();
  }, [currentBookId, addHighlightStore]);

  // Dismiss floating highlight on click outside
  useEffect(() => {
    if (!floatingHighlight) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-floating-highlight]")) {
        setFloatingHighlight(null);
      }
    };
    const timer = setTimeout(() => {
      document.addEventListener("mousedown", handler);
    }, 200);
    return () => { clearTimeout(timer); document.removeEventListener("mousedown", handler); };
  }, [floatingHighlight]);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // Refs for panel state in keyboard handler
  const showBookmarkPanelRef = useRef(showBookmarkPanel);
  showBookmarkPanelRef.current = showBookmarkPanel;
  const showHighlightPanelRef = useRef(showHighlightPanel);
  showHighlightPanelRef.current = showHighlightPanel;
  const showNotesPanelRef = useRef(showNotesPanel);
  showNotesPanelRef.current = showNotesPanel;

  // Keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") { closeAllPanels(); handleClose(); }
      else if (e.key === "f" || e.key === "F") toggleFullscreen();
      else if (e.key === "+" || e.key === "=") handleZoomIn();
      else if (e.key === "-") handleZoomOut();
      else if (e.key === "r" || e.key === "R") handleRotate();
      else if (e.key === "b" || e.key === "B") handleToggleBookmark();
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); handlePrevPage(); }
      else if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); handleNextPage(); }
      else if (e.key === "h" || e.key === "H") {
        if (showHighlightPanelRef.current) closeAllPanels();
        else { closeAllPanels(); setShowControls(true); if (controlsTimer.current) clearTimeout(controlsTimer.current); setShowHighlightPanel(true); }
      } else if (e.key === "n" || e.key === "N") {
        if (showNotesPanelRef.current) closeAllPanels();
        else { closeAllPanels(); setShowControls(true); if (controlsTimer.current) clearTimeout(controlsTimer.current); setShowNotesPanel(true); }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleClose, toggleFullscreen, handleZoomIn, handleZoomOut, handleRotate, handleToggleBookmark, handlePrevPage, handleNextPage, closeAllPanels]);

  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    const anyPanelOpen = showBookmarkPanel || showHighlightPanel || showNotesPanel;
    if (!anyPanelOpen && !isMobile) {
      controlsTimer.current = setTimeout(() => setShowControls(false), 4000);
    }
  }, [showBookmarkPanel, showHighlightPanel, showNotesPanel, isMobile]);

  const progress = totalPages > 0 ? Math.round((currentPage / totalPages) * 100) : 0;

  const bookmarkedPageMap = useMemo(() => {
    const map = new Map<number, Bookmark>();
    for (const bm of currentBookmarks) map.set(bm.pageNumber, bm);
    return map;
  }, [currentBookmarks]);

  if (!book) return null;

  const isDark = resolvedTheme === "dark";
  const pageBg = THEME_PAGE_BG[readerSettings.theme];
  const containerBg = THEME_CONTAINER_BG[readerSettings.theme];

  return (
    <div
      className="fixed inset-0 flex flex-col z-50"
      onMouseMove={handleMouseMove}
      onTouchStart={handleMouseMove}
      style={{ backgroundColor: containerBg }}
    >
      <CelebrationAnimation show={progress >= 100} />

      {/* ─── Slim Progress Bar ─── */}
      <div className="absolute top-0 left-0 right-0 z-30">
        <div className="h-[3px] bg-muted/20">
          <div
            className="h-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%`, background: "#7BAF8E" }}
          />
        </div>
      </div>

      {/* ─── Floating Top Bar ─── */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="absolute top-[3px] left-0 right-0 z-[45]"
          >
            <div
              className="backdrop-blur-sm border-b border-border/50"
              style={{ backgroundColor: isDark ? "rgba(28,28,32,0.95)" : "rgba(255,255,255,0.95)" }}
            >
              <div className="flex items-center justify-between px-2 sm:px-3 py-1.5 sm:py-2">
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <Button variant="ghost" size="icon" onClick={handleClose} className="shrink-0 size-8 rounded-lg">
                    <X className="size-4" />
                  </Button>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate max-w-[120px] sm:max-w-[180px] md:max-w-md">{book.title}</p>
                    <p className="text-[11px] text-muted-foreground font-medium tabular-nums">
                      {currentPage}/{totalPages} · {progress}%
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  {/* Bookmark button */}
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleToggleBookmark}
                          className={cn("size-8 rounded-lg transition-all", isCurrentPageBookmarked && "text-[#7BAF8E]")}
                        >
                          <AnimatePresence mode="wait">
                            {isCurrentPageBookmarked ? (
                              <motion.div
                                key="bookmarked"
                                initial={{ scale: 0.5, rotate: -30 }}
                                animate={{ scale: 1, rotate: 0 }}
                                exit={{ scale: 0.5, rotate: 30 }}
                                transition={{ type: "spring", damping: 15, stiffness: 300 }}
                              >
                                <BookmarkCheck className="size-3.5" />
                              </motion.div>
                            ) : (
                              <motion.div key="not-bookmarked" initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 0.8 }}>
                                <BookmarkIcon className="size-3.5" />
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-[11px] hidden sm:block">
                        {isCurrentPageBookmarked ? "Remove bookmark (B)" : `Bookmark page ${currentPage} (B)`}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  {/* Panels toggle */}
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => togglePanel("bookmark")} className={cn("size-8 rounded-lg transition-all", showBookmarkPanel && "text-foreground")}>
                          <BookOpen className="size-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-[11px] hidden sm:block">Bookmarks</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  {/* Highlight & Notes — desktop only */}
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => togglePanel("highlight")} className={cn("size-8 rounded-lg transition-all hidden md:flex", showHighlightPanel && "text-foreground")}>
                          <Highlighter className="size-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-[11px]">Highlights (H)</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => togglePanel("notes")} className={cn("size-8 rounded-lg transition-all hidden md:flex", showNotesPanel && "text-foreground")}>
                          <PenLine className="size-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-[11px]">Notes (N)</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  {/* Settings panel toggle */}
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => togglePanel("settings")} className={cn("size-8 rounded-lg transition-all hidden sm:flex", showSettingsPanel && "text-foreground")}>
                          <Settings2 className="size-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-[11px]">Reading Settings</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <Separator orientation="vertical" className="h-4 mx-0.5 opacity-30 hidden sm:block" />

                  {/* Rotate */}
                  <Button variant="ghost" size="icon" onClick={handleRotate} className="size-8 rounded-lg hidden sm:flex" title="Rotate page (R)">
                    <RotateCw className={cn("size-3.5 transition-transform", rotation > 0 && "text-foreground")} />
                  </Button>

                  {/* Zoom controls */}
                  <div className="relative">
                    <Button variant="ghost" size="icon" onClick={() => setShowZoomControls(!showZoomControls)} className="size-8 rounded-lg">
                      <ZoomIn className="size-3.5" />
                    </Button>
                    <AnimatePresence>
                      {showZoomControls && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="absolute right-0 top-full mt-1 bg-card border border-border rounded-lg shadow-xl p-1 flex items-center gap-0.5 z-50"
                        >
                          <Button variant="ghost" size="icon" onClick={handleZoomOut} disabled={zoom <= 0.5} className="size-7 rounded-md">
                            <ZoomOut className="size-3" />
                          </Button>
                          <span className="text-[11px] font-semibold w-9 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
                          <Button variant="ghost" size="icon" onClick={handleZoomIn} disabled={zoom >= 3} className="size-7 rounded-md">
                            <ZoomIn className="size-3" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={handleZoomReset} className="size-7 rounded-md">
                            <RotateCcw className="size-3" />
                          </Button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Fullscreen */}
                  <Button variant="ghost" size="icon" onClick={toggleFullscreen} className="size-8 rounded-lg hidden sm:flex">
                    {isFullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════════════════════════════════════════ */}
      {/* ─── PDF Reader — virtual scrolling ─── */}
      {/* ═══════════════════════════════════════════════════ */}
      <div
        ref={scrollContainerRef}
        className={cn(
          "flex-1 min-w-0 overflow-auto transition-colors duration-200",
          showControls ? "pt-[46px]" : "pt-0",
          isMobile ? "pb-0" : "pb-14 sm:pb-[56px]"
        )}
        style={{ backgroundColor: containerBg }}
      >
        {loading ? (
          <div className="flex flex-col items-center gap-4 pt-24">
            <Loader2 className="size-8 text-muted-foreground animate-spin" />
            <p className="text-sm text-muted-foreground font-medium">Loading book...</p>
          </div>
        ) : (
          <div
            ref={pageWrapperRef}
            className={cn("mx-auto relative", `margin-mode-${isMobile && readerSettings.margins === "normal" ? "narrow" : readerSettings.margins}`)}
            style={{
              minWidth: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div className="reader-page-inner relative" style={{ width: "100%", maxWidth: "100%", minHeight: `${totalContentHeight}px` }}>
              {/* Spacer for pages before the visible window */}
              {windowOffset > 0 && (
                <div style={{ height: `${windowOffset}px` }} />
              )}

              {/* Visible pages */}
              {visiblePages.map((pageNum) => {
                const dim = pageDimensions[pageNum - 1];
                if (!dim) return null;

                const cachedUrl = canvasCacheRef.current.get(pageNum) || null;
                return (
                  <PDFPageView
                    key={`page-${pageNum}`}
                    pageNum={pageNum}
                    bookId={currentBookId || ""}
                    pdfDocRef={pdfDocRef}
                    dim={dim}
                    containerWidth={containerWidth}
                    zoom={zoom}
                    rotation={rotation}
                    pageBg={pageBg}
                    isDark={isDark}
                    theme={readerSettings.theme}
                    highlights={pageHighlights.get(pageNum) || []}
                    bookmarkedPageMap={bookmarkedPageMap}
                    onTextSelected={handleTextSelected}
                    focusHighlightId={focusHighlightId}
                    onToggleBookmark={handleToggleBookmark}
                    onPageCached={handlePageCached}
                    cachedCanvasUrl={cachedUrl}
                  />
                );
              })}

              {/* Spacer for pages after the visible window */}
              {totalContentHeight - windowOffset - visibleWindowHeight > 0 && (
                <div style={{
                  height: `${Math.max(0, totalContentHeight - windowOffset - visibleWindowHeight)}px`
                }} />
              )}

              <div className="h-4" />
            </div>
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════ */}
      {/* ─── Panels — bottom sheets on mobile, side on desktop ─── */}
      {/* ═══════════════════════════════════════════════════ */}

      {/* Backdrop for mobile panels */}
      <AnimatePresence>
        {(showBookmarkPanel || showHighlightPanel || showNotesPanel || showSettingsPanel) && isMobile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[54] bg-black/40"
            onClick={closeAllPanels}
          />
        )}
      </AnimatePresence>

      <BookmarkPanel
        bookmarks={currentBookmarks}
        currentPage={currentPage}
        onJumpToPage={handleJumpToBookmark}
        onToggleBookmark={handleToggleBookmark}
        onDeleteBookmark={handleDeleteBookmark}
        onUpdateLabel={handleUpdateBookmarkLabel}
        isDark={isDark}
        visible={showBookmarkPanel}
        onClose={closeAllPanels}
      />

      <HighlightPanel
        key={highlightPreselectedText || "highlight-panel"}
        visible={showHighlightPanel}
        onClose={() => {
          closeAllPanels();
          setHighlightPreselectedText(undefined);
        }}
        bookId={currentBookId}
        currentPage={currentPage}
        onJumpToPage={scrollToPage}
        preselectedText={highlightPreselectedText}
        onHighlightCreated={() => setHighlightPreselectedText(undefined)}
      />

      <NotesPanel
        visible={showNotesPanel}
        onClose={closeAllPanels}
        bookId={currentBookId}
        currentPage={currentPage}
        onJumpToPage={scrollToPage}
      />

      <ReadingSettingsPanel
        visible={showSettingsPanel}
        onClose={closeAllPanels}
        onApplyTheme={handleApplyTheme}
        onApplyPageFit={handleApplyPageFit}
        onApplyMargins={handleApplyMargins}
        currentTheme={readerSettings.theme}
        currentFit={readerSettings.pageFit}
        currentMargins={readerSettings.margins}
        isDark={isDark}
      />

      {/* ─── Floating Highlight Toolbar ─── */}
      <AnimatePresence>
        {floatingHighlight && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.92 }}
            transition={{ type: "spring", damping: 24, stiffness: 350 }}
            data-floating-highlight
            className="absolute z-40"
            style={{
              top: Math.max(50, floatingHighlight.position.top),
              left: Math.max(8, Math.min(floatingHighlight.position.left, (typeof window !== "undefined" ? window.innerWidth : 800) - 320)),
            }}
          >
            <div
              className="flex items-center gap-1 px-2 py-1.5 rounded-xl shadow-xl"
              style={{
                backgroundColor: isDark ? "rgba(28,28,32,0.96)" : "rgba(255,255,255,0.97)",
                backdropFilter: "blur(16px)",
                border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.06)",
              }}
            >
              {(["yellow", "green", "blue", "pink", "orange", "purple"] as const).map((color) => {
                const swatchColors: Record<string, string> = {
                  yellow: "#FFE53C",
                  green: "#50DC78",
                  blue: "#46A0FF",
                  pink: "#FF69B4",
                  orange: "#FFAA32",
                  purple: "#AA82FF",
                };
                return (
                  <button
                    key={color}
                    className={cn(
                      "rounded-full transition-all active:scale-90",
                      selectedHighlightColor === color
                        ? "size-6 ring-2 ring-offset-[2px] ring-offset-background shadow-sm"
                        : "size-[18px] hover:scale-110 opacity-60 hover:opacity-100"
                    )}
                    style={{ backgroundColor: swatchColors[color] }}
                    title={`${color} highlight`}
                    onClick={() => handleCreateHighlight(floatingHighlight.pageNum, floatingHighlight.text, color, floatingHighlight.rects, "highlight")}
                  />
                );
              })}

              {/* Separator */}
              <div className="w-px h-5 mx-1" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" }} />

              {/* Bookmark this text */}
              <button
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold transition-all active:scale-95 opacity-50 hover:opacity-100 hover:bg-secondary/50"
                style={{ color: isDark ? "#aaa" : "#555" }}
                title="Bookmark this page"
                onClick={() => {
                  if (currentBookId) toggleBookmark(currentBookId, currentPage);
                  setFloatingHighlight(null);
                  window.getSelection()?.removeAllRanges();
                }}
              >
                <BookmarkIcon className="size-3" />
                <span className="tracking-wide">Bookmark</span>
              </button>

              {/* Copy */}
              <button
                className={cn(
                  "flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold transition-all active:scale-95",
                  copiedHighlight
                    ? "text-[#7BAF8E] opacity-100 bg-[#7BAF8E]/10"
                    : "opacity-50 hover:opacity-100 hover:bg-secondary/50"
                )}
                style={{ color: copiedHighlight ? undefined : (isDark ? "#aaa" : "#555") }}
                title={copiedHighlight ? "Copied!" : "Copy text"}
                onClick={() => {
                  navigator.clipboard.writeText(floatingHighlight.text).catch(() => {});
                  setCopiedHighlight(true);
                  setTimeout(() => {
                    setCopiedHighlight(false);
                    setFloatingHighlight(null);
                    window.getSelection()?.removeAllRanges();
                  }, 600);
                }}
              >
                {copiedHighlight ? (
                  <>
                    <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                      <path d="M2.5 6 L5 8.5 L9.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="tracking-wide">Copied</span>
                  </>
                ) : (
                  <>
                    <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                      <rect x="3.5" y="1.5" width="7" height="8" rx="1" stroke="currentColor" strokeWidth="1.2" fill="none"/>
                      <path d="M1.5 4.5 L1.5 10.5 L7.5 10.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                    </svg>
                    <span className="tracking-wide">Copy</span>
                  </>
                )}
              </button>

              {/* Add Note */}
              <button
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold transition-all active:scale-95 opacity-50 hover:opacity-100 hover:bg-secondary/50"
                style={{ color: isDark ? "#aaa" : "#555" }}
                title="Highlight & add note"
                onClick={() => {
                  const text = floatingHighlight.text;
                  const rects = floatingHighlight.rects;
                  const pageNum = floatingHighlight.pageNum;
                  setFloatingHighlight(null);
                  window.getSelection()?.removeAllRanges();
                  setHighlightPreselectedText(text);
                  togglePanel("highlight");
                }}
              >
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                  <path d="M2 2 L10 2 L10 8 L7 8 L5 10 L5 8 L2 8 Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" fill="none"/>
                </svg>
                <span className="tracking-wide">Note</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════════════════════════════════════════ */}
      {/* ─── Bottom Bar ─── */}
      {/* ═══════════════════════════════════════════════════ */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
          >
            {isMobile ? (
              <MobileReadingToolbar
                currentPage={currentPage}
                totalPages={totalPages}
                zoom={zoom}
                isFullscreen={isFullscreen}
                isBookmarked={isCurrentPageBookmarked}
                onPrevPage={handlePrevPage}
                onNextPage={handleNextPage}
                onZoomIn={handleZoomIn}
                onZoomOut={handleZoomOut}
                onFullscreen={toggleFullscreen}
                onRotate={handleRotate}
                onToggleBookmark={handleToggleBookmark}
                onOpenHighlights={() => togglePanel("highlight")}
                onOpenNotes={() => togglePanel("notes")}
                onOpenSettings={() => togglePanel("settings")}
                onOpenBookmarks={() => togglePanel("bookmark")}
                onPageChange={handleSliderChange}
                isDark={isDark}
                sessionTime={sessionTime}
                isTimerPaused={isTimerPaused}
                formattedSessionTime={formatSessionTime(sessionTime)}
              />
            ) : (
              <div
                className={cn(
                  "absolute bottom-0 left-0 right-0 z-20",
                  (showBookmarkPanel || showHighlightPanel) && "lg:right-[300px]",
                  (showNotesPanel) && "lg:right-[320px]"
                )}
              >
                <div
                  className="backdrop-blur-sm border-t border-border/50"
                  style={{ backgroundColor: isDark ? "rgba(28,28,32,0.95)" : "rgba(255,255,255,0.95)" }}
                >
                  <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2">
                    {/* Prev page */}
                    <Button variant="ghost" size="icon" onClick={handlePrevPage} disabled={currentPage <= 1} className="size-7 rounded-md shrink-0">
                      <ChevronLeft className="size-3.5" />
                    </Button>

                    {/* Page slider */}
                    <input
                      type="range"
                      min={1}
                      max={totalPages}
                      value={currentPage}
                      onChange={(e) => handleSliderChange(Number(e.target.value))}
                      className="flex-1 h-1 bg-border rounded-full appearance-none cursor-pointer
                        [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3
                        [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#7BAF8E]
                        [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer
                        [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full
                        [&::-moz-range-thumb]:bg-[#7BAF8E] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                    />

                    {/* Next page */}
                    <Button variant="ghost" size="icon" onClick={handleNextPage} disabled={currentPage >= totalPages} className="size-7 rounded-md shrink-0">
                      <ChevronRight className="size-3.5" />
                    </Button>

                    {/* Page number */}
                    <div className="hidden sm:flex items-center gap-1 shrink-0 tabular-nums">
                      <input
                        type="number"
                        min={1}
                        max={totalPages}
                        value={currentPage}
                        onChange={(e) => {
                          const v = Math.max(1, Math.min(Number(e.target.value), totalPages));
                          scrollToPage(v, true);
                        }}
                        className="w-8 text-center text-xs font-semibold bg-transparent border-0 outline-none focus:ring-0 p-0 tabular-nums rounded"
                      />
                      <span className="text-muted-foreground text-[10px]">/ {totalPages}</span>
                    </div>

                    <Separator orientation="vertical" className="h-4 mx-1 opacity-30 hidden sm:block" />

                    {/* Timer */}
                    <div className={cn(
                      "flex items-center gap-1.5 shrink-0 tabular-nums text-xs font-medium",
                      isTimerPaused ? "text-muted-foreground" : "text-foreground"
                    )}>
                      {isTimerPaused ? <Pause className="size-3 text-muted-foreground" /> : <Timer className="size-3" />}
                      <span className={cn("min-w-[5.5rem] text-center", isTimerPaused && "opacity-60")}>
                        {formatSessionTime(sessionTime)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default memo(ReaderPageInner);
