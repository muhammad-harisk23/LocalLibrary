"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getCachedPDFDocument, renderPageCancellable, releaseCachedDocument, getPageViewport } from "@/lib/pdf-utils";
import { getPDFFile } from "@/lib/pdf-db";
import { useTheme } from "next-themes";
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
} from "lucide-react";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";

// How many pages beyond the visible area to pre-render
const RENDER_AHEAD = 2;
const RENDER_BEHIND = 1;

// A tracked render task — stores both the cancel fn and the promise
interface RenderTask {
  cancel: () => void;
  promise: Promise<boolean>;
}

export default function ReaderPage() {
  const currentBookId = useAppStore((s) => s.currentBookId);
  const books = useAppStore((s) => s.books);
  const goToPage = useAppStore((s) => s.goToPage);
  const closeBook = useAppStore((s) => s.closeBook);
  const sessionStartTime = useAppStore((s) => s.sessionStartTime);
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

  // State
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [sessionTime, setSessionTime] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [showZoomControls, setShowZoomControls] = useState(false);
  const [pageDimensions, setPageDimensions] = useState<Array<{ width: number; height: number }>>([]);
  const [renderedPagesSet, setRenderedPagesSet] = useState<Set<number>>(new Set());

  // ─── Measure container width (full width, no padding) ───
  const getContainerWidth = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return 600;
    return container.clientWidth;
  }, []);

  // ─── Recalculate page dimensions from scratch ───
  const recalcDimensions = useCallback(async (doc: Awaited<ReturnType<typeof getCachedPDFDocument>>, rotationAngle: number, zoomLevel: number) => {
    const containerWidth = getContainerWidth() * zoomLevel;
    const dims: Array<{ width: number; height: number }> = [];
    for (let i = 1; i <= doc.numPages; i++) {
      try {
        const vp = await getPageViewport(doc, i, containerWidth, rotationAngle);
        dims.push(vp);
      } catch {
        dims.push({ width: containerWidth, height: containerWidth * 1.414 });
      }
    }
    return dims;
  }, [getContainerWidth]);

  // ─── Cancel all in-flight renders AND wait for them to finish ───
  // This is critical: we must await all promises before starting new renders
  // on the same canvases, otherwise PDF.js throws "Cannot use the same canvas
  // during multiple render() operations"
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

        const dims = await recalcDimensions(doc, rotation, 1);
        setPageDimensions(dims);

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
  // KEY RULE: If a page already has an active render task, SKIP.
  // Never cancel + immediately re-render the same canvas — PDF.js needs
  // time to release the canvas lock after cancellation.
  const renderSinglePage = useCallback(async (pageNum: number) => {
    const doc = pdfDocRef.current;
    if (!doc || renderedPages.current.has(pageNum)) return;

    const canvas = canvasRefs.current.get(pageNum);
    if (!canvas) return;

    // If already rendering this page, don't start another — prevents the error
    if (renderTasks.current.has(pageNum)) return;

    const containerWidth = getContainerWidth() * zoom;
    const { promise, cancel } = renderPageCancellable(doc, pageNum, canvas, containerWidth, undefined, rotation);
    renderTasks.current.set(pageNum, { cancel, promise });

    const success = await promise;
    renderTasks.current.delete(pageNum);

    if (success) {
      renderedPages.current.add(pageNum);
      setRenderedPagesSet((prev) => new Set([...prev, pageNum]));
    }
  }, [zoom, getContainerWidth, rotation]);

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

        const dims = await recalcDimensions(pdfDocRef.current!, rotation, zoom);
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

        const dims = await recalcDimensions(pdfDocRef.current!, rotation, zoom);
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

  // ─── Session timer ───
  useEffect(() => {
    if (!sessionStartTime) return;
    const interval = setInterval(() => {
      setSessionTime(Math.round((Date.now() - sessionStartTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionStartTime]);

  // ─── Handlers ───
  const handleClose = useCallback(async () => {
    await cancelAllAndAwait();
    if (currentBookId) {
      await goToPage(currentPage);
    }
    closeBook();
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

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // Keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
      else if (e.key === "f" || e.key === "F") toggleFullscreen();
      else if (e.key === "+" || e.key === "=") handleZoomIn();
      else if (e.key === "-") handleZoomOut();
      else if (e.key === "r" || e.key === "R") handleRotate();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleClose, toggleFullscreen, handleZoomIn, handleZoomOut, handleRotate]);

  // Controls auto-hide
  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    controlsTimer.current = setTimeout(() => setShowControls(false), 3500);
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

  if (!book) return null;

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
            className="h-full bg-foreground/30 transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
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
            <div className="bg-background/85 backdrop-blur-2xl border-b border-border/20">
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
                          className="absolute right-0 top-full mt-1 bg-background border border-border/40 rounded-lg shadow-xl p-1 flex items-center gap-0.5 z-50"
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

      {/* ─── Continuous Scroll PDF — full-screen native reader layout ─── */}
      <div
        ref={scrollContainerRef}
        className={cn(
          "flex-1 overflow-auto",
          showControls ? "pt-12" : "pt-1"
        )}
      >
        {loading ? (
          <div className="flex flex-col items-center gap-4 pt-24">
            <Loader2 className="size-8 text-muted-foreground animate-spin" />
            <p className="text-sm text-muted-foreground font-medium">Loading book...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            {pageDimensions.map((dim, idx) => {
              const pageNum = idx + 1;
              return (
                <div
                  key={`page-${pageNum}`}
                  ref={(el) => setPageRef(pageNum, el)}
                  data-page={pageNum}
                  className="w-full flex justify-center"
                  style={{ height: dim?.height || undefined }}
                >
                  <div className="relative w-full" style={{ maxWidth: dim?.width || 600 }}>
                    <canvas
                      ref={(el) => setCanvasRef(pageNum, el)}
                      className={cn(
                        "block",
                        resolvedTheme === "dark" ? "brightness-[0.88]" : "",
                      )}
                      style={{
                        width: dim ? `${dim.width}px` : "100%",
                        height: dim ? `${dim.height}px` : "auto",
                      }}
                    />
                    {!renderedPagesSet.has(pageNum) && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <Loader2 className="size-4 text-muted-foreground/30 animate-spin" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div className="h-20" />
          </div>
        )}
      </div>

      {/* ─── Floating Bottom Bar ─── */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-0 left-0 right-0 z-20"
          >
            <div className="bg-background/85 backdrop-blur-2xl border-t border-border/20">
              <div className="flex items-center gap-3 px-4 py-2.5">
                <input
                  type="range"
                  min={1}
                  max={totalPages}
                  value={currentPage}
                  onChange={(e) => handleSliderChange(Number(e.target.value))}
                  className="flex-1 h-1 bg-muted rounded-full appearance-none cursor-pointer
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3
                    [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-foreground
                    [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer
                    [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full
                    [&::-moz-range-thumb]:bg-foreground [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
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

                <span className="flex items-center gap-1 text-xs text-muted-foreground font-medium shrink-0 tabular-nums">
                  <Timer className="size-3" />
                  {formatSessionTime(sessionTime)}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
