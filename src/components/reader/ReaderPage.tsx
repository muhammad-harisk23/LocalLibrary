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
import type { Bookmark } from "@/lib/types";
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
} from "lucide-react";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";
import HighlightPanel from "@/components/reader/HighlightPanel";
import NotesPanel from "@/components/reader/NotesPanel";

// How many pages beyond the visible area to pre-render
const RENDER_AHEAD = 2;
const RENDER_BEHIND = 1;

// Bookmark accent colors for ribbons
const BOOKMARK_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899",
];

// A tracked render task — stores both the cancel fn and the promise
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
          className="absolute right-0 top-0 bottom-0 w-[300px] z-30 flex flex-col"
          style={{
            backgroundColor: isDark ? "#1C1C20" : "#FFFFFF",
            borderLeft: `1px solid ${isDark ? "#333338" : "#DDDDD8"}`,
            boxShadow: isDark ? "-8px 0 32px rgba(0,0,0,0.4)" : "-8px 0 32px rgba(0,0,0,0.1)",
          }}
        >
          {/* Header */}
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

          {/* Bookmark This Page Button */}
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
                      <>
                        <BookmarkCheck className="size-3.5" />
                        Remove bookmark from page {currentPage}
                      </>
                    ) : (
                      <>
                        <Plus className="size-3.5" />
                        Bookmark page {currentPage}
                      </>
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-[11px]">
                  {bookmarks.some((b) => b.pageNumber === currentPage)
                    ? "Remove this bookmark"
                    : "Add a bookmark to remember this page"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          {/* Bookmark List */}
          <ScrollArea className="flex-1 px-3 pb-4">
            <div className="space-y-1 pt-2">
              {bookmarks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="size-12 rounded-full flex items-center justify-center mb-3" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)" }}>
                    <BookmarkIcon className="size-5 text-muted-foreground/50" />
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground/70">
                    No bookmarks yet
                  </p>
                  <p className="text-[11px] text-muted-foreground/50 mt-1 max-w-[200px]">
                    Click the bookmark button or tap &quot;Bookmark this page&quot; to save your spot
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
                      bm.pageNumber === currentPage
                        ? "bg-white/8"
                        : "hover:bg-white/5"
                    )}
                    onClick={() => onJumpToPage(bm.pageNumber)}
                  >
                    <div className="flex items-start gap-2.5">
                      {/* Color indicator + page number */}
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <div
                          className="size-5 rounded-md flex items-center justify-center shadow-sm"
                          style={{ backgroundColor: bm.color }}
                        >
                          <span className="text-[9px] font-bold text-white">
                            {bm.pageNumber}
                          </span>
                        </div>
                        <ChevronRight className="size-2.5 text-muted-foreground/40" />
                      </div>

                      {/* Label / Edit area */}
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
                            className={cn(
                              "text-[11px] font-medium truncate",
                              bm.label ? "" : "text-muted-foreground/50 italic"
                            )}
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              startEdit(bm);
                            }}
                          >
                            {bm.label || "No label — double-click to edit"}
                          </p>
                        )}
                        <p className="text-[10px] text-muted-foreground/60 mt-0.5 tabular-nums">
                          Page {bm.pageNumber}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6 rounded-md"
                          onClick={(e) => {
                            e.stopPropagation();
                            startEdit(bm);
                          }}
                        >
                          <StickyNote className="size-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6 rounded-md text-destructive/70 hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteBookmark(bm.id);
                          }}
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    </div>

                    {/* Active indicator */}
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

  // Book ref (non-reactive)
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
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const canvasRefs = useRef<Map<number, HTMLCanvasElement>>(new Map());
  const renderTasks = useRef<Map<number, RenderTask>>(new Map());
  const renderedPages = useRef<Set<number>>(new Set());
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const controlsTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const scrollRestoring = useRef(false);

  // ─── Real timer refs — tracks actual reading time, pauses on tab switch ───
  const accumulatedRef = useRef(0); // total accumulated seconds of actual reading
  const lastTickRef = useRef<number>(0); // last timestamp when timer was running
  const isTabVisibleRef = useRef(true); // whether the browser tab is visible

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
  const [containerWidth, setContainerWidth] = useState(0);

  // Close all panels helper
  const closeAllPanels = useCallback(() => {
    setShowBookmarkPanel(false);
    setShowHighlightPanel(false);
    setShowNotesPanel(false);
  }, []);

  // Toggle panel (only one open at a time)
  const togglePanel = useCallback((panel: 'bookmark' | 'highlight' | 'notes') => {
    closeAllPanels();
    if (panel === 'bookmark') setShowBookmarkPanel(true);
    else if (panel === 'highlight') setShowHighlightPanel(true);
    else if (panel === 'notes') setShowNotesPanel(true);
  }, [closeAllPanels]);

  // ─── Bookmarks for current book ───
  const currentBookmarks = useMemo(() => {
    if (!currentBookId) return [];
    return bookmarks
      .filter((b) => b.bookId === currentBookId)
      .sort((a, b) => a.pageNumber - b.pageNumber);
  }, [bookmarks, currentBookId]);

  const isCurrentPageBookmarked = useMemo(() => {
    return currentBookmarks.some((b) => b.pageNumber === currentPage);
  }, [currentBookmarks, currentPage]);

  // ─── Measure container width using ResizeObserver ───
  const containerWidthRef = useRef(containerWidth);
  containerWidthRef.current = containerWidth;

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const updateWidth = () => {
      const w = container.clientWidth;
      if (w > 0) {
        setContainerWidth(w);
      }
    };

    updateWidth();

    const resizeObserver = new ResizeObserver(updateWidth);
    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []); // No dependencies — observer lives for the component lifetime

  // ─── Recalculate page dimensions from scratch ───
  const recalcDimensions = useCallback(async (doc: Awaited<ReturnType<typeof getCachedPDFDocument>>, rotationAngle: number, zoomLevel: number, width: number) => {
    const effectiveWidth = width > 0 ? width * zoomLevel : 600;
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

  // ─── Cancel all in-flight renders AND wait for them to finish ───
  const cancelAllAndAwait = useCallback(async () => {
    const tasks = Array.from(renderTasks.current.entries());
    renderTasks.current.clear();

    // Cancel all tasks first
    tasks.forEach(([, task]) => task.cancel());

    // Wait for every cancelled render to actually finish releasing the canvas
    await Promise.allSettled(tasks.map(([, task]) => task.promise));

    // Now safe to clear rendered pages
    renderedPages.current.clear();
    setRenderedPagesSet(new Set());
  }, []);

  // ─── Load PDF document ───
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

        // Wait a tick for the scroll container to have real dimensions
        await new Promise((r) => setTimeout(r, 50));
        const w = scrollContainerRef.current?.clientWidth || 600;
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

  // ─── Re-render when container width changes (responsive refit) ───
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
      // Re-render visible pages at the new size
      const start = Math.max(1, currentPage - RENDER_BEHIND);
      const end = Math.min(totalPages, currentPage + RENDER_AHEAD);
      for (let i = start; i <= end; i++) {
        const doc = pdfDocRef.current;
        if (!doc || renderedPages.current.has(i)) continue;
        const canvas = canvasRefs.current.get(i);
        if (!canvas || renderTasks.current.has(i)) continue;
        const effectiveWidth = containerWidth * zoom;
        const { promise, cancel: cancelFn } = renderPageCancellable(doc, i, canvas, effectiveWidth, undefined, rotation);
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

  // ─── Render visible pages (IntersectionObserver) ───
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
      {
        root: scrollContainerRef.current,
        rootMargin: "300px 0px 300px 0px",
        threshold: 0.01,
      }
    );

    pageRefs.current.forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, pageDimensions]);

  // ─── Render a single page ───
  const renderSinglePage = useCallback(async (pageNum: number) => {
    const doc = pdfDocRef.current;
    if (!doc || renderedPages.current.has(pageNum)) return;

    const canvas = canvasRefs.current.get(pageNum);
    if (!canvas) return;

    // If already rendering this page, skip — prevents concurrent canvas use
    if (renderTasks.current.has(pageNum)) return;

    const effectiveWidth = containerWidth > 0 ? containerWidth * zoom : 600;
    const { promise, cancel } = renderPageCancellable(doc, pageNum, canvas, effectiveWidth, undefined, rotation);
    renderTasks.current.set(pageNum, { cancel, promise });

    const success = await promise;
    renderTasks.current.delete(pageNum);

    if (success) {
      renderedPages.current.add(pageNum);
      setRenderedPagesSet((prev) => new Set([...prev, pageNum]));
    }
  }, [zoom, containerWidth, rotation]);

  // ─── Render pages around a given page number ───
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

  // ─── Handle zoom change — cancel all, await, then re-render ───
  useEffect(() => {
    if (!loading && pdfDocRef.current) {
      (async () => {
        await cancelAllAndAwait();

        const w = containerWidth > 0 ? containerWidth : scrollContainerRef.current?.clientWidth || 600;
        const dims = await recalcDimensions(pdfDocRef.current!, rotation, zoom, w);
        setPageDimensions(dims);

        // Small delay to ensure canvases are fully released
        await new Promise((r) => setTimeout(r, 20));

        renderVisiblePages(currentPage);
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom]);

  // ─── Handle rotation change — cancel all, await, then re-render ───
  useEffect(() => {
    if (!loading && pdfDocRef.current) {
      (async () => {
        await cancelAllAndAwait();

        const w = containerWidth > 0 ? containerWidth : scrollContainerRef.current?.clientWidth || 600;
        const dims = await recalcDimensions(pdfDocRef.current!, rotation, zoom, w);
        setPageDimensions(dims);

        await new Promise((r) => setTimeout(r, 20));

        renderVisiblePages(currentPage);
        scrollToPage(currentPage, false);
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotation]);

  // ─── Track current page from scroll position ───
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || loading) return;

    const handleScroll = () => {
      if (scrollRestoring.current) return;

      const scrollTop = container.scrollTop;
      const containerHeight = container.clientHeight;
      const centerY = scrollTop + containerHeight / 3;

      let detectedPage = 1;
      let accumulatedHeight = 0;

      for (let i = 0; i < pageDimensions.length; i++) {
        const pageH = pageDimensions[i]?.height || 800;
        accumulatedHeight += pageH;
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
    return () => {
      container.removeEventListener("scroll", handleScroll);
    };
  }, [loading, pageDimensions, goToPage]);

  // ─── Scroll to a specific page ───
  const scrollToPage = useCallback((pageNum: number, smooth: boolean = true) => {
    const container = scrollContainerRef.current;
    if (!container || pageDimensions.length === 0) return;

    scrollRestoring.current = true;
    let offset = 0;
    for (let i = 0; i < pageNum - 1 && i < pageDimensions.length; i++) {
      offset += pageDimensions[i]?.height || 800;
    }

    container.scrollTo({
      top: offset,
      behavior: smooth ? "smooth" : "instant",
    });

    setTimeout(() => {
      scrollRestoring.current = false;
    }, smooth ? 400 : 50);
  }, [pageDimensions]);

  // ═══════════════════════════════════════════════════════════════
  // ─── REAL SESSION TIMER — pauses when tab hidden ───
  // ═══════════════════════════════════════════════════════════════

  // Visibility change: pause timer when user switches browser tabs
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        // Tab is now hidden — flush accumulated time and pause
        if (isTabVisibleRef.current && lastTickRef.current > 0) {
          accumulatedRef.current += Math.floor((Date.now() - lastTickRef.current) / 1000);
          lastTickRef.current = 0;
        }
        isTabVisibleRef.current = false;
        setIsTimerPaused(true);
      } else {
        // Tab is visible again — resume counting
        isTabVisibleRef.current = true;
        lastTickRef.current = Date.now();
        setIsTimerPaused(false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Session timer — counts real reading seconds, pauses when tab hidden
  useEffect(() => {
    if (!sessionStartTime) return;

    // Reset on new session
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

  // ─── Cleanup on unmount: save session with actual reading time ───
  useEffect(() => {
    return () => {
      const state = useAppStore.getState();
      const bookId = currentBookIdRef.current;

      if (bookId && state.activeSession && accumulatedRef.current > 0) {
        // Flush remaining time
        if (lastTickRef.current > 0) {
          accumulatedRef.current += Math.floor((Date.now() - lastTickRef.current) / 1000);
        }

        const minutes = Math.max(1, Math.round(accumulatedRef.current / 60));
        const book = state.books.find((b) => b.id === bookId);
        state.endSession(bookId, book?.currentPage || 1, minutes);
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
    // Flush remaining accumulated time
    if (lastTickRef.current > 0 && isTabVisibleRef.current) {
      accumulatedRef.current += Math.floor((Date.now() - lastTickRef.current) / 1000);
      lastTickRef.current = 0;
    }

    await cancelAllAndAwait();
    if (currentBookId) {
      await goToPage(currentPage);
    }
    const minutes = Math.max(0, Math.round(accumulatedRef.current / 60));
    closeBook(minutes > 0 ? minutes : undefined);
  }, [currentBookId, currentPage, goToPage, closeBook, cancelAllAndAwait]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, []);

  const handleZoomIn = useCallback(() => setZoom((z) => Math.min(z + 0.25, 3)), []);
  const handleZoomOut = useCallback(() => setZoom((z) => Math.max(z - 0.25, 0.5)), []);
  const handleZoomReset = useCallback(() => setZoom(1), []);

  const handleRotate = useCallback(() => {
    setRotation((r) => (r + 90) % 360);
  }, []);

  const handleSliderChange = useCallback((value: number) => {
    scrollToPage(value, true);
  }, [scrollToPage]);

  const handleToggleBookmark = useCallback(() => {
    if (currentBookId) {
      toggleBookmark(currentBookId, currentPage);
    }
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

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // Keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return; // Don't capture when typing in inputs
      if (e.key === "Escape") handleClose();
      else if (e.key === "f" || e.key === "F") toggleFullscreen();
      else if (e.key === "+" || e.key === "=") handleZoomIn();
      else if (e.key === "-") handleZoomOut();
      else if (e.key === "r" || e.key === "R") handleRotate();
      else if (e.key === "b" || e.key === "B") handleToggleBookmark();
      else if (e.key === "h" || e.key === "H") togglePanel('highlight');
      else if (e.key === "n" || e.key === "N") togglePanel('notes');
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleClose, toggleFullscreen, handleZoomIn, handleZoomOut, handleRotate, handleToggleBookmark]);

  // Controls auto-hide
  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    controlsTimer.current = setTimeout(() => setShowControls(false), 4000);
  }, []);

  const formatSessionTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const progress = totalPages > 0 ? Math.round((currentPage / totalPages) * 100) : 0;

  // ─── Register page/canvas refs ───
  const setPageRef = useCallback((pageNum: number, el: HTMLDivElement | null) => {
    if (el) pageRefs.current.set(pageNum, el);
    else pageRefs.current.delete(pageNum);
  }, []);

  const setCanvasRef = useCallback((pageNum: number, el: HTMLCanvasElement | null) => {
    if (el) canvasRefs.current.set(pageNum, el);
    else canvasRefs.current.delete(pageNum);
  }, []);

  // ─── Build bookmarked page set for fast lookup during render ───
  const bookmarkedPageMap = useMemo(() => {
    const map = new Map<number, Bookmark>();
    for (const bm of currentBookmarks) {
      map.set(bm.pageNumber, bm);
    }
    return map;
  }, [currentBookmarks]);

  if (!book) return null;

  const isDark = resolvedTheme === "dark";

  // Calculate bottom padding for the floating bottom bar
  const bottomBarHeight = 48;

  return (
    <div
      className="fixed inset-0 bg-background flex flex-col z-50"
      onMouseMove={handleMouseMove}
    >
      <CelebrationAnimation show={progress >= 100} />

      {/* ─── Slim Progress Bar ─── */}
      <div className="absolute top-0 left-0 right-0 z-30">
        <div className="h-[3px] bg-muted/20">
          <div
            className="h-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%`, background: '#7BAF8E' }}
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
            className="absolute top-[3px] left-0 right-0 z-20"
          >
            <div className="bg-background border-b border-border/50">
              <div className="flex items-center justify-between px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleClose}
                    className="shrink-0 size-8 rounded-lg"
                  >
                    <X className="size-4" />
                  </Button>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate max-w-[180px] md:max-w-md">
                      {book.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-medium tabular-nums">
                      Page {currentPage} of {totalPages} · {progress}%
                      {rotation > 0 && <span className="ml-1.5 text-muted-foreground/60">Rotated {rotation}°</span>}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  {/* ─── BOOKMARK TOGGLE BUTTON ─── */}
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleToggleBookmark}
                          className={cn(
                            "size-8 rounded-lg transition-all",
                            isCurrentPageBookmarked && "text-foreground"
                          )}
                          title={`Bookmark page ${currentPage} (B)`}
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
                              <motion.div
                                key="not-bookmarked"
                                initial={{ scale: 0.8 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0.8 }}
                              >
                                <BookmarkIcon className="size-3.5" />
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-[11px]">
                        {isCurrentPageBookmarked
                          ? "Remove bookmark (B)"
                          : `Bookmark page ${currentPage} (B)`}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  {/* ─── PANEL TOGGLES: Bookmark, Highlight, Notes ─── */}
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => togglePanel(showBookmarkPanel ? 'bookmark' : 'bookmark')}
                          className={cn("size-8 rounded-lg transition-all", showBookmarkPanel && "text-foreground")}
                        >
                          {showBookmarkPanel || showHighlightPanel || showNotesPanel ? <PanelRightClose className="size-3.5" /> : <PanelRightOpen className="size-3.5" />}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-[11px]">Toggle panels</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => togglePanel('highlight')} className={cn("size-8 rounded-lg transition-all", showHighlightPanel && "text-foreground")} title="Highlights (H)">
                          <Highlighter className="size-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-[11px]">Highlights (H)</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => togglePanel('notes')} className={cn("size-8 rounded-lg transition-all", showNotesPanel && "text-foreground")} title="Notes (N)">
                          <PenLine className="size-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-[11px]">Notes (N)</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <Separator orientation="vertical" className="h-4 mx-0.5 opacity-30" />

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleRotate}
                    className="size-8 rounded-lg"
                    title="Rotate page (R)"
                  >
                    <RotateCw className={cn("size-3.5 transition-transform", rotation > 0 && "text-foreground")} />
                  </Button>

                  <div className="relative">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowZoomControls(!showZoomControls)}
                      className="size-8 rounded-lg"
                    >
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
                          <span className="text-[11px] font-semibold w-9 text-center tabular-nums">
                            {Math.round(zoom * 100)}%
                          </span>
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
                  <Button variant="ghost" size="icon" onClick={toggleFullscreen} className="size-8 rounded-lg">
                    {isFullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* ─── PDF Reader — native book-like continuous scroll ─── */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <div
        ref={scrollContainerRef}
        className={cn(
          "flex-1 min-w-0 overflow-auto",
          // Reading surface background — visible only in gaps between pages
          isDark ? "bg-[#000000]" : "bg-[#E8E8ED]",
          showControls ? "pt-[46px]" : "pt-0",
          // Bottom padding for floating bottom bar
          "pb-[52px]"
        )}
      >
        {loading ? (
          <div className="flex flex-col items-center gap-4 pt-24">
            <Loader2 className="size-8 text-muted-foreground animate-spin" />
            <p className="text-sm text-muted-foreground font-medium">Loading book...</p>
          </div>
        ) : (
          <div className="min-h-full flex justify-center">
            <div
              style={{
                width: containerWidth > 0 ? `${containerWidth * zoom}px` : undefined,
                flexShrink: 0,
              }}
            >
              {pageDimensions.map((dim, idx) => {
                const pageNum = idx + 1;
                const bm = bookmarkedPageMap.get(pageNum);
                const isBookmarked = !!bm;

                return (
                  <div
                    key={`page-${pageNum}`}
                    ref={(el) => setPageRef(pageNum, el)}
                    data-page={pageNum}
                    className="relative flex justify-center"
                    style={{
                      paddingTop: "10px",
                      paddingBottom: "10px",
                    }}
                  >
                    {/* ─── Paper-like page with shadow ─── */}
                    <div
                      className="overflow-hidden relative rounded-sm"
                      style={{
                        width: dim ? `${dim.width}px` : "100%",
                        height: dim ? `${dim.height}px` : undefined,
                        backgroundColor: isDark ? "#1C1C1E" : "#ffffff",
                        boxShadow: isDark
                          ? "0 1px 6px rgba(0,0,0,0.5), 0 4px 16px rgba(0,0,0,0.3)"
                          : "0 1px 3px rgba(0,0,0,0.06), 0 2px 8px rgba(0,0,0,0.03)",
                      }}
                    >
                      <canvas
                        ref={(el) => setCanvasRef(pageNum, el)}
                        className="block"
                        style={{
                          width: dim ? `${dim.width}px` : "100%",
                          height: dim ? `${dim.height}px` : "auto",
                        }}
                      />
                      {!renderedPagesSet.has(pageNum) && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-muted/10">
                          <Loader2 className="size-4 text-muted-foreground/40 animate-spin" />
                        </div>
                      )}

                      {/* ─── BOOKMARK RIBBON on bookmarked pages ─── */}
                      <AnimatePresence>
                        {isBookmarked && bm && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 28, opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ type: "spring", damping: 20, stiffness: 300 }}
                            className="absolute top-0 right-2 flex flex-col items-center cursor-pointer z-10 group"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleBookmark();
                            }}
                          >
                            {/* Ribbon tab */}
                            <div
                              className="flex items-center justify-center rounded-b-md shadow-md group-hover:shadow-lg transition-shadow"
                              style={{
                                backgroundColor: bm.color,
                                width: 28,
                                height: 28,
                              }}
                            >
                              <BookmarkCheck className="size-3 text-white drop-shadow-sm" />
                            </div>
                            {/* Label tooltip on hover */}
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

                    {/* ─── Page number label below ─── */}
                    <div
                      className={cn(
                        "text-center text-[10px] font-medium py-1 select-none",
                        isDark ? "text-white/25" : "text-black/20"
                      )}
                      style={{ width: dim ? `${dim.width}px` : "100%" }}
                    >
                      {pageNum}
                    </div>
                  </div>
                );
              })}
              <div className="h-4" />
            </div>
          </div>
        )}
      </div>

      {/* ─── BOOKMARK PANEL ─── */}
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

      {/* ─── HIGHLIGHT PANEL ─── */}
      <HighlightPanel
        visible={showHighlightPanel}
        onClose={closeAllPanels}
        bookId={currentBookId}
        currentPage={currentPage}
        onJumpToPage={scrollToPage}
      />

      {/* ─── NOTES PANEL ─── */}
      <NotesPanel
        visible={showNotesPanel}
        onClose={closeAllPanels}
        bookId={currentBookId}
        currentPage={currentPage}
        onJumpToPage={scrollToPage}
      />

      {/* ─── Floating Bottom Bar ─── */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-0 left-0 right-0 z-20"
            style={{ right: (showBookmarkPanel ? 300 : 0) || (showHighlightPanel ? 300 : 0) || (showNotesPanel ? 320 : 0) }}
          >
            <div className="bg-background border-t border-border/50">
              <div className="flex items-center gap-3 px-4 py-2.5">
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

                <div className="flex items-center gap-1 shrink-0 tabular-nums">
                  <input
                    type="number"
                    min={1}
                    max={totalPages}
                    value={currentPage}
                    onChange={(e) => {
                      const v = Math.max(1, Math.min(Number(e.target.value), totalPages));
                      scrollToPage(v, true);
                    }}
                    className="w-10 text-center text-xs font-semibold bg-transparent border-0 outline-none focus:ring-0 p-0 tabular-nums rounded"
                  />
                  <span className="text-muted-foreground text-xs">/</span>
                  <span className="text-xs text-muted-foreground">{totalPages}</span>
                </div>

                {/* ─── Real Timer Display ─── */}
                <div className={cn(
                  "flex items-center gap-1.5 shrink-0 tabular-nums text-xs font-medium",
                  isTimerPaused ? "text-muted-foreground" : "text-foreground"
                )}>
                  {isTimerPaused ? (
                    <Pause className="size-3 text-muted-foreground" />
                  ) : (
                    <Timer className="size-3" />
                  )}
                  <span className={cn(
                    "min-w-[3rem] text-center",
                    isTimerPaused && "opacity-60"
                  )}>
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
