"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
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
import type { Bookmark, Highlight, TextRect } from "@/lib/types";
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
  PanelRightOpen,
  PanelRightClose,
  Trash2,
  ChevronRight,
  StickyNote,
  Plus,
  Highlighter,
  PenLine,
  ChevronLeft,
} from "lucide-react";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";
import HighlightPanel from "@/components/reader/HighlightPanel";
import TextLayer from "@/components/reader/TextLayer";
import NotesPanel from "@/components/reader/NotesPanel";

// How many pages beyond the visible area to pre-render
const RENDER_AHEAD = 2;
const RENDER_BEHIND = 1;

// Bookmark accent colors
const BOOKMARK_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899",
];

interface RenderTask {
  cancel: () => void;
  promise: Promise<boolean>;
}

// ─── Bookmark Panel Component ───
function BookmarkPanel({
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
            boxShadow: isDark ? "-8px 0 32px rgba(0,0,0,0.4)" : "-8px 0 32px rgba(0,0,0,0.1)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-4 pt-5 pb-3">
            <div className="flex items-center gap-2">
              <div className="size-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }}>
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
          <div className="px-3 pt-3 pb-1">
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onToggleBookmark}
                    className={cn(
                      "w-full justify-start gap-2 text-xs font-medium rounded-lg h-9 transition-all",
                      bookmarks.some((b) => b.pageNumber === currentPage)
                        ? "border-foreground/20 bg-foreground/5"
                        : ""
                    )}
                  >
                    {bookmarks.some((b) => b.pageNumber === currentPage) ? (
                      <><BookmarkCheck className="size-3.5" />Remove bookmark from page {currentPage}</>
                    ) : (
                      <><Plus className="size-3.5" />Bookmark page {currentPage}</>
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-[11px]">
                  {bookmarks.some((b) => b.pageNumber === currentPage) ? "Remove this bookmark" : "Add a bookmark to remember this page"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <ScrollArea className="flex-1 px-3 pb-4">
            <div className="space-y-1 pt-2">
              {bookmarks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="size-12 rounded-full flex items-center justify-center mb-3" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)" }}>
                    <BookmarkIcon className="size-5 text-muted-foreground/50" />
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground/70">No bookmarks yet</p>
                  <p className="text-[11px] text-muted-foreground/50 mt-1 max-w-[200px]">
                    Click the bookmark button to save your spot
                  </p>
                </div>
              ) : (
                bookmarks.map((bm) => (
                  <motion.div
                    key={bm.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "group relative rounded-lg p-2.5 cursor-pointer transition-colors",
                      bm.pageNumber === currentPage ? "bg-white/8" : "hover:bg-white/5"
                    )}
                    onClick={() => onJumpToPage(bm.pageNumber)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <div className="size-5 rounded-md flex items-center justify-center shadow-sm" style={{ backgroundColor: bm.color }}>
                          <span className="text-[9px] font-bold text-white">{bm.pageNumber}</span>
                        </div>
                        <ChevronRight className="size-2.5 text-muted-foreground/40" />
                      </div>
                      <div className="flex-1 min-w-0">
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
                            placeholder="Add a note..."
                            className="h-6 text-[11px] font-medium px-1.5 py-0 rounded-md"
                            onClick={(e) => e.stopPropagation()}
                          />
                        ) : (
                          <p
                            className={cn("text-[11px] font-medium truncate", bm.label ? "" : "text-muted-foreground/50 italic")}
                            onDoubleClick={(e) => { e.stopPropagation(); startEdit(bm); }}
                          >
                            {bm.label || "No label — double-click to edit"}
                          </p>
                        )}
                        <p className="text-[10px] text-muted-foreground/60 mt-0.5 tabular-nums">Page {bm.pageNumber}</p>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="size-6 rounded-md" onClick={(e) => { e.stopPropagation(); startEdit(bm); }}>
                          <StickyNote className="size-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="size-6 rounded-md text-destructive/70 hover:text-destructive" onClick={(e) => { e.stopPropagation(); onDeleteBookmark(bm.id); }}>
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    </div>
                    {bm.pageNumber === currentPage && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-foreground/60" />
                    )}
                  </motion.div>
                ))
              )}
            </div>
          </ScrollArea>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function ReaderPage() {
  const currentBookId = useAppStore((s) => s.currentBookId);
  const books = useAppStore((s) => s.books);
  const goToPage = useAppStore((s) => s.goToPage);
  const closeBook = useAppStore((s) => s.closeBook);
  const sessionStartTime = useAppStore((s) => s.sessionStartTime);
  const toggleBookmark = useAppStore((s) => s.toggleBookmark);
  const removeBookmark = useAppStore((s) => s.removeBookmark);
  const updateBookmarkLabel = useAppStore((s) => s.updateBookmarkLabel);
  const bookmarks = useAppStore((s) => s.bookmarks);
  const { resolvedTheme } = useTheme();

  const bookRef = useRef(books.find((b) => b.id === currentBookId));
  if (currentBookId) {
    const found = books.find((b) => b.id === currentBookId);
    if (found) bookRef.current = found;
  }
  const book = bookRef.current;

  // Refs
  const pdfDocRef = useRef<Awaited<ReturnType<typeof getCachedPDFDocument>> | null>(null);
  const currentBookIdRef = useRef(currentBookId);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pageWrapperRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const canvasRefs = useRef<Map<number, HTMLCanvasElement>>(new Map());
  const renderTasks = useRef<Map<number, RenderTask>>(new Map());
  const renderedPages = useRef<Set<number>>(new Set());
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const controlsTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const scrollRestoring = useRef(false);

  // Timer refs
  const accumulatedRef = useRef(0);
  const lastTickRef = useRef<number>(0);
  const isTabVisibleRef = useRef(true);

  // State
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
  const [renderedPagesSet, setRenderedPagesSet] = useState<Set<number>>(new Set());
  const [showBookmarkPanel, setShowBookmarkPanel] = useState(false);
  const [showHighlightPanel, setShowHighlightPanel] = useState(false);
  const [showNotesPanel, setShowNotesPanel] = useState(false);

  // Highlight system
  const allHighlights = useAppStore((s) => s.highlights);
  const addHighlightStore = useAppStore((s) => s.addHighlight);
  const [floatingHighlight, setFloatingHighlight] = useState<{
    text: string;
    rects: TextRect[];
    position: { top: number; left: number };
    pageNum: number;
  } | null>(null);
  // Track the last selected highlight color
  const [selectedHighlightColor, setSelectedHighlightColor] = useState<Highlight["color"]>("yellow");

  // Ref to track floating highlight in event handlers without stale closures
  const floatingHighlightRef = useRef(floatingHighlight);
  floatingHighlightRef.current = floatingHighlight;
  // Initialize to 0 — set after mount to avoid hydration mismatch
  const [containerWidth, setContainerWidth] = useState(0);

  const closeAllPanels = useCallback(() => {
    setShowBookmarkPanel(false);
    setShowHighlightPanel(false);
    setShowNotesPanel(false);
  }, []);

  const togglePanel = useCallback((panel: "bookmark" | "highlight" | "notes") => {
    const isOpen = panel === "bookmark" ? showBookmarkPanel
      : panel === "highlight" ? showHighlightPanel
      : showNotesPanel;

    if (isOpen) {
      // Panel already open — close it
      closeAllPanels();
    } else {
      // Open requested panel, close others
      closeAllPanels();
      setShowControls(true);
      if (controlsTimer.current) clearTimeout(controlsTimer.current);
      if (panel === "bookmark") setShowBookmarkPanel(true);
      else if (panel === "highlight") setShowHighlightPanel(true);
      else if (panel === "notes") setShowNotesPanel(true);
    }
  }, [closeAllPanels, showBookmarkPanel, showHighlightPanel, showNotesPanel]);

  const currentBookmarks = useMemo(() => {
    if (!currentBookId) return [];
    return bookmarks
      .filter((b) => b.bookId === currentBookId)
      .sort((a, b) => a.pageNumber - b.pageNumber);
  }, [bookmarks, currentBookId]);

  const isCurrentPageBookmarked = useMemo(() => {
    return currentBookmarks.some((b) => b.pageNumber === currentPage);
  }, [currentBookmarks, currentPage]);

  // ─── Width measurement ───
  // Measure the actual inner wrapper (pageWrapperRef) width.
  const measureWidth = useCallback(() => {
    const wrapper = pageWrapperRef.current;
    if (wrapper && wrapper.clientWidth > 0) return wrapper.clientWidth;
    const el = scrollContainerRef.current;
    if (el && el.clientWidth > 0) return el.clientWidth;
    if (typeof window !== "undefined") return window.innerWidth;
    return 0;
  }, []);

  useEffect(() => {
    const wrapper = pageWrapperRef.current;
    const container = scrollContainerRef.current;

    const updateWidth = () => {
      const w = measureWidth();
      setContainerWidth((prev) => (prev !== w ? w : prev));
    };

    // Measure immediately
    updateWidth();

    const resizeObserver = new ResizeObserver(updateWidth);
    // Observe the wrapper for accurate inner width
    if (wrapper) resizeObserver.observe(wrapper);
    // Also observe the scroll container as fallback
    else if (container) resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [measureWidth]);

  // ─── Recalculate page dimensions ───
  const recalcDimensions = useCallback(async (
    doc: Awaited<ReturnType<typeof getCachedPDFDocument>>,
    rotationAngle: number,
    zoomLevel: number,
    width: number
  ) => {
    const effectiveWidth = width > 0 ? width * zoomLevel : (typeof window !== "undefined" ? window.innerWidth : 800) * zoomLevel;
    const dims: Array<{ width: number; height: number }> = [];
    for (let i = 1; i <= doc.numPages; i++) {
      try {
        const vp = await getPageViewport(doc, i, effectiveWidth, rotationAngle);
        dims.push(vp);
      } catch {
        dims.push({ width: effectiveWidth, height: effectiveWidth * 1.414 });
      }
    }
    return dims;
  }, []);

  // ─── Cancel all renders ───
  const cancelAllAndAwait = useCallback(async () => {
    const tasks = Array.from(renderTasks.current.entries());
    renderTasks.current.clear();
    tasks.forEach(([, task]) => task.cancel());
    await Promise.allSettled(tasks.map(([, task]) => task.promise));
    renderedPages.current.clear();
    setRenderedPagesSet(new Set());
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

        const data = await getPDFFile(currentBookId);
        if (cancelled || !data) return;

        const doc = await getCachedPDFDocument(currentBookId, data);
        if (cancelled) {
          releaseCachedDocument(currentBookId);
          return;
        }

        pdfDocRef.current = doc;
        setTotalPages(doc.numPages);

        // Wait for the container to be laid out properly
        await new Promise((r) => setTimeout(r, 150));
        const w = measureWidth();
        setContainerWidth(w);

        const dims = await recalcDimensions(doc, rotation, 1, w);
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
      const dims = await recalcDimensions(pdfDocRef.current!, rotation, zoom, containerWidth);
      if (cancelled) return;
      setPageDimensions(dims);
      await new Promise((r) => setTimeout(r, 30));
      if (cancelled) return;
      const start = Math.max(1, currentPage - RENDER_BEHIND);
      const end = Math.min(totalPages, currentPage + RENDER_AHEAD);
      for (let i = start; i <= end; i++) {
        const doc = pdfDocRef.current;
        if (!doc || renderedPages.current.has(i)) continue;
        const canvas = canvasRefs.current.get(i);
        if (!canvas || renderTasks.current.has(i)) continue;
        const effectiveWidth = containerWidth * zoom;
        const cappedDpr = Math.min(window.devicePixelRatio || 1, 2);
        const { promise, cancel: cancelFn } = renderPageCancellable(doc, i, canvas, effectiveWidth, cappedDpr, rotation);
        renderTasks.current.set(i, { cancel: cancelFn, promise });
        promise.then((success) => {
          renderTasks.current.delete(i);
          if (success && !cancelled) {
            renderedPages.current.add(i);
            setRenderedPagesSet((prev) => new Set([...prev, i]));
          }
        });
      }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerWidth]);

  // ─── IntersectionObserver for lazy rendering ───
  useEffect(() => {
    if (loading || !pdfDocRef.current || pageDimensions.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const pageNum = Number(entry.target.getAttribute("data-page"));
          if (entry.isIntersecting) {
            renderVisiblePages(pageNum);
          }
        });
      },
      { root: scrollContainerRef.current, rootMargin: "300px 0px 300px 0px", threshold: 0.01 }
    );

    pageRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, pageDimensions]);

  // ─── Render a single page ───
  const renderSinglePage = useCallback(async (pageNum: number) => {
    const doc = pdfDocRef.current;
    if (!doc || renderedPages.current.has(pageNum)) return;
    const canvas = canvasRefs.current.get(pageNum);
    if (!canvas || renderTasks.current.has(pageNum)) return;

    const effectiveWidth = containerWidth > 0 ? containerWidth * zoom : (typeof window !== "undefined" ? window.innerWidth : 800) * zoom;
    const { promise, cancel } = renderPageCancellable(doc, pageNum, canvas, effectiveWidth, undefined, rotation);
    renderTasks.current.set(pageNum, { cancel, promise });

    const success = await promise;
    renderTasks.current.delete(pageNum);
    if (success) {
      renderedPages.current.add(pageNum);
      setRenderedPagesSet((prev) => new Set([...prev, pageNum]));
    }
  }, [zoom, containerWidth, rotation]);

  const renderVisiblePages = useCallback((centerPage: number) => {
    if (!pdfDocRef.current) return;
    const start = Math.max(1, centerPage - RENDER_BEHIND);
    const end = Math.min(totalPages, centerPage + RENDER_AHEAD);
    for (let i = start; i <= end; i++) {
      renderSinglePage(i);
    }
  }, [totalPages, renderSinglePage]);

  // ─── Initial render after load ───
  useEffect(() => {
    if (!loading && pageDimensions.length > 0 && pdfDocRef.current) {
      const timer = setTimeout(() => {
        renderVisiblePages(currentPage);
        scrollToPage(currentPage, false);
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
        const dims = await recalcDimensions(pdfDocRef.current!, rotation, zoom, w);
        setPageDimensions(dims);
        // Wait for React to commit new canvas CSS dimensions to DOM
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        renderVisiblePages(currentPage);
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
        const dims = await recalcDimensions(pdfDocRef.current!, rotation, zoom, w);
        setPageDimensions(dims);
        // Wait for React to commit new canvas CSS dimensions to DOM
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        renderVisiblePages(currentPage);
        scrollToPage(currentPage, false);
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotation]);

  // ─── Track current page from scroll ───
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || loading) return;

    const handleScroll = () => {
      // Dismiss floating highlight popup on scroll
      if (floatingHighlightRef.current) setFloatingHighlight(null);
      if (scrollRestoring.current) return;
      const scrollTop = container.scrollTop;
      const containerHeight = container.clientHeight;
      const centerY = scrollTop + containerHeight / 3;

      let detectedPage = 1;
      let accumulatedHeight = 0;
      for (let i = 0; i < pageDimensions.length; i++) {
        const pageH = pageDimensions[i]?.height || 800;
        accumulatedHeight += pageH + 8; // 8px gap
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
    // Save page progress and close immediately — don't block on render cancellation
    if (currentBookId) {
      goToPage(currentPage).catch(() => {});
    }
    closeBook(seconds > 0 ? seconds : undefined).catch(() => {});
  }, [currentBookId, currentPage, goToPage, closeBook]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen();
    else document.exitFullscreen();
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

  // ─── Text Selection → Highlight ───
  const pageHighlights = useMemo(() => {
    if (!currentBookId) return new Map<number, Highlight[]>();
    const map = new Map<number, Highlight[]>();
    for (const hl of allHighlights) {
      if (hl.bookId === currentBookId) {
        const existing = map.get(hl.pageNumber) || [];
        existing.push(hl);
        map.set(hl.pageNumber, existing);
      }
    }
    return map;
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
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handler);
    };
  }, [floatingHighlight]);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // Keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") handleClose();
      else if (e.key === "f" || e.key === "F") toggleFullscreen();
      else if (e.key === "+" || e.key === "=") handleZoomIn();
      else if (e.key === "-") handleZoomOut();
      else if (e.key === "r" || e.key === "R") handleRotate();
      else if (e.key === "b" || e.key === "B") handleToggleBookmark();
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); handlePrevPage(); }
      else if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); handleNextPage(); }
      else if (e.key === "h" || e.key === "H") togglePanel("highlight");
      else if (e.key === "n" || e.key === "N") togglePanel("notes");
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleClose, toggleFullscreen, handleZoomIn, handleZoomOut, handleRotate, handleToggleBookmark, handlePrevPage, handleNextPage]);

  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    // Don't auto-hide controls while a panel is open
    const anyPanelOpen = showBookmarkPanel || showHighlightPanel || showNotesPanel;
    if (!anyPanelOpen) {
      controlsTimer.current = setTimeout(() => setShowControls(false), 4000);
    }
  }, [showBookmarkPanel, showHighlightPanel, showNotesPanel]);

  const formatSessionTime = (s: number) => {
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${hrs}:${mins.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const progress = totalPages > 0 ? Math.round((currentPage / totalPages) * 100) : 0;

  const setPageRef = useCallback((pageNum: number, el: HTMLDivElement | null) => {
    if (el) pageRefs.current.set(pageNum, el);
    else pageRefs.current.delete(pageNum);
  }, []);

  const setCanvasRef = useCallback((pageNum: number, el: HTMLCanvasElement | null) => {
    if (el) canvasRefs.current.set(pageNum, el);
    else canvasRefs.current.delete(pageNum);
  }, []);

  const bookmarkedPageMap = useMemo(() => {
    const map = new Map<number, Bookmark>();
    for (const bm of currentBookmarks) map.set(bm.pageNumber, bm);
    return map;
  }, [currentBookmarks]);

  if (!book) return null;

  const isDark = resolvedTheme === "dark";

  return (
    <div className="fixed inset-0 bg-background flex flex-col z-50" onMouseMove={handleMouseMove} onTouchStart={handleMouseMove}>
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
            <div className="bg-background/95 backdrop-blur-sm border-b border-border/50">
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
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleToggleBookmark}
                          className={cn("size-8 rounded-lg transition-all", isCurrentPageBookmarked && "text-foreground")}
                        >
                          <AnimatePresence mode="wait">
                            {isCurrentPageBookmarked ? (
                              <motion.div key="bookmarked" initial={{ scale: 0.5, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0.5, rotate: 30 }} transition={{ type: "spring", damping: 15, stiffness: 300 }}>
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

                  {/* Panels toggle — hidden on very small screens */}
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => togglePanel("bookmark")} className={cn("size-8 rounded-lg transition-all hidden sm:flex", showBookmarkPanel && "text-foreground")}>
                          {showBookmarkPanel || showHighlightPanel || showNotesPanel ? <PanelRightClose className="size-3.5" /> : <PanelRightOpen className="size-3.5" />}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-[11px]">Toggle panels</TooltipContent>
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

                  <Separator orientation="vertical" className="h-4 mx-0.5 opacity-30 hidden sm:block" />

                  {/* Rotate — desktop only */}
                  <Button variant="ghost" size="icon" onClick={handleRotate} className="size-8 rounded-lg hidden sm:flex" title="Rotate page (R)">
                    <RotateCw className={cn("size-3.5 transition-transform", rotation > 0 && "text-foreground")} />
                  </Button>

                  {/* Zoom */}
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
                  {/* Fullscreen — desktop only */}
                  <Button variant="ghost" size="icon" onClick={toggleFullscreen} className="size-8 rounded-lg hidden sm:flex">
                    {isFullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════════════════════════════════════ */}
      {/* ─── PDF Reader — continuous scroll ─── */}
      {/* ═══════════════════════════════════════════════ */}
      <div
        ref={scrollContainerRef}
        className={cn(
          "flex-1 min-w-0 overflow-auto",
          isDark ? "bg-[#1a1a1e]" : "bg-[#c8c4bc]",
          showControls ? "pt-[46px]" : "pt-0",
          "pb-14 sm:pb-[56px]"
        )}
      >
        {loading ? (
          <div className="flex flex-col items-center gap-4 pt-24">
            <Loader2 className="size-8 text-muted-foreground animate-spin" />
            <p className="text-sm text-muted-foreground font-medium">Loading book...</p>
          </div>
        ) : (
          <div ref={pageWrapperRef} className="mx-auto px-2 sm:px-4 py-2 sm:py-3" style={{ minWidth: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
            {pageDimensions.map((dim, idx) => {
              const pageNum = idx + 1;
              const bm = bookmarkedPageMap.get(pageNum);
              const isBookmarked = !!bm;

              return (
                <div
                  key={`page-${pageNum}`}
                  ref={(el) => setPageRef(pageNum, el)}
                  data-page={pageNum}
                  className="flex justify-center"
                  style={{ marginBottom: 8 }}
                >
                  {/* ─── Page with realistic book shadow ─── */}
                  <div
                    className="overflow-hidden relative"
                    style={{
                      width: `${dim.width}px`,
                      height: `${dim.height}px`,
                      backgroundColor: isDark ? "#1e1e22" : "#faf8f5",
                      borderRadius: "2px",
                      boxShadow: isDark
                        ? "0 2px 8px rgba(0,0,0,0.6), 0 8px 24px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(255,255,255,0.04)"
                        : "0 1px 3px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.08), 0 8px 24px rgba(0,0,0,0.06), inset 1px 0 0 rgba(0,0,0,0.04)",
                    }}
                  >
                    <canvas
                      ref={(el) => setCanvasRef(pageNum, el)}
                      className="block"
                      style={{
                        width: `${dim.width}px`,
                        height: `${dim.height}px`,
                        // Prevent canvas from causing layout shifts during highlight creation
                        willChange: "contents",
                      }}
                    />
                    {/* ─── Text Layer (transparent, selectable) ─── */}
                    <TextLayer
                      pageNum={pageNum}
                      pdfDocRef={pdfDocRef}
                      desiredWidth={containerWidth > 0 ? containerWidth * zoom : 0}
                      rotation={rotation}
                      highlights={pageHighlights.get(pageNum) || []}
                      onTextSelected={(text, rects) => handleTextSelected(text, rects, pageNum)}
                    />
                    {!renderedPagesSet.has(pageNum) && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-muted/10">
                        <Loader2 className="size-4 text-muted-foreground/40 animate-spin" />
                      </div>
                    )}

                    {/* ─── Bookmark ribbon ─── */}
                    <AnimatePresence>
                      {isBookmarked && bm && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 28, opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ type: "spring", damping: 20, stiffness: 300 }}
                          className="absolute top-0 right-2 flex flex-col items-center cursor-pointer z-10 group"
                          onClick={(e) => { e.stopPropagation(); handleToggleBookmark(); }}
                        >
                          <div
                            className="flex items-center justify-center rounded-b-md shadow-md group-hover:shadow-lg transition-shadow"
                            style={{ backgroundColor: bm.color, width: 28, height: 28 }}
                          >
                            <BookmarkCheck className="size-3 text-white drop-shadow-sm" />
                          </div>
                          {bm.label && (
                            <motion.div
                              initial={{ opacity: 0, y: -2 }}
                              whileHover={{ opacity: 1, y: 0 }}
                              className="absolute top-full right-0 mt-1 px-2 py-1 rounded-md text-[10px] font-medium text-white whitespace-nowrap shadow-lg pointer-events-none"
                              style={{ backgroundColor: bm.color }}
                            >
                              {bm.label}
                            </motion.div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              );
            })}
            <div className="h-4" />
          </div>
        )}
      </div>

      {/* ─── Panels (outside scroll container, below toolbar so buttons stay clickable) ─── */}
      <div className="absolute inset-0 top-[46px] pointer-events-none z-[60]">
        {/* Backdrop — clicking outside panel closes it */}
        {(showBookmarkPanel || showHighlightPanel || showNotesPanel) && (
          <div className="absolute inset-0 pointer-events-auto" onClick={closeAllPanels} />
        )}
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
          visible={showHighlightPanel}
          onClose={closeAllPanels}
          bookId={currentBookId}
          currentPage={currentPage}
          onJumpToPage={scrollToPage}
        />

        <NotesPanel
          visible={showNotesPanel}
          onClose={closeAllPanels}
          bookId={currentBookId}
          currentPage={currentPage}
          onJumpToPage={scrollToPage}
        />
      </div>

      {/* ─── Floating Highlight Toolbar — minimal, no box, like a real book ─── */}
      <AnimatePresence>
        {floatingHighlight && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ type: "spring", damping: 28, stiffness: 400 }}
            data-floating-highlight
            className="absolute z-40"
            style={{
              top: Math.max(50, floatingHighlight.position.top),
              left: Math.max(8, Math.min(floatingHighlight.position.left, (typeof window !== "undefined" ? window.innerWidth : 800) - 320)),
            }}
          >
            {/* Compact toolbar — small circles, no boxed look */}
            <div
              className="flex items-center gap-1.5 px-1.5 py-1 rounded-full shadow-lg"
              style={{
                backgroundColor: isDark ? "rgba(30,30,34,0.92)" : "rgba(255,255,255,0.94)",
                backdropFilter: "blur(12px)",
              }}
            >
              {(["yellow", "green", "blue", "pink", "orange", "purple"] as const).map((color) => {
                const swatchColors: Record<string, string> = {
                  yellow: "#fde047",
                  green: "#86efac",
                  blue: "#93c5fd",
                  pink: "#f9a8d4",
                  orange: "#fdba74",
                  purple: "#c4b5fd",
                };
                return (
                  <button
                    key={color}
                    className={cn(
                      "rounded-full transition-all active:scale-90",
                      selectedHighlightColor === color
                        ? "size-6 ring-2 ring-offset-1 ring-offset-background shadow-md"
                        : "size-5 hover:scale-110 opacity-70 hover:opacity-100"
                    )}
                    style={{
                      backgroundColor: swatchColors[color],
                      ringColor: selectedHighlightColor === color ? swatchColors[color] : undefined,
                    }}
                    title={`${color} highlight`}
                    onClick={() => handleCreateHighlight(floatingHighlight.pageNum, floatingHighlight.text, color, floatingHighlight.rects, "highlight")}
                  />
                );
              })}

              {/* Divider */}
              <div
                className="w-px h-4 mx-0.5"
                style={{ backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)" }}
              />

              {/* Underline button */}
              <button
                className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold transition-all active:scale-95 opacity-60 hover:opacity-100"
                style={{ color: isDark ? "#aaa" : "#555" }}
                title="Underline text"
                onClick={() => handleCreateHighlight(floatingHighlight.pageNum, floatingHighlight.text, selectedHighlightColor, floatingHighlight.rects, "underline")}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M2 2 L6 2 L6 8 M2 10 L10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>U</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Floating Bottom Bar ─── */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-0 left-0 right-0 z-20"
            style={{ right: showBookmarkPanel || showHighlightPanel || showNotesPanel ? 300 : 0 }}
          >
            <div className="bg-background/95 backdrop-blur-sm border-t border-border/50">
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

                {/* Page number — desktop only */}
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
