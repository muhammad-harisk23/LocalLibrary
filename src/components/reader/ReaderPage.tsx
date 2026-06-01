"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { getCachedPDFDocument, renderPageFromDoc, releaseCachedDocument } from "@/lib/pdf-utils";
import { getPDFFile } from "@/lib/pdf-db";
import { useTheme } from "next-themes";
import {
  ChevronLeft,
  ChevronRight,
  X,
  Maximize2,
  Minimize2,
  Loader2,
  Timer,
  BookOpen,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from "lucide-react";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";

export default function ReaderPage() {
  const currentBookId = useAppStore((s) => s.currentBookId);
  const books = useAppStore((s) => s.books);
  const goToPage = useAppStore((s) => s.goToPage);
  const closeBook = useAppStore((s) => s.closeBook);
  const sessionStartTime = useAppStore((s) => s.sessionStartTime);
  const { resolvedTheme } = useTheme();

  // Use a ref for the book to avoid dependency issues
  const bookRef = useRef(books.find((b) => b.id === currentBookId));
  if (currentBookId) {
    const found = books.find((b) => b.id === currentBookId);
    if (found) bookRef.current = found;
  }
  const book = bookRef.current;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pdfDocRef = useRef<Awaited<ReturnType<typeof getCachedPDFDocument>> | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const isRenderingRef = useRef(false);
  const currentRenderPageRef = useRef(0);
  const currentBookIdRef = useRef(currentBookId);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const controlsTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const [sessionTime, setSessionTime] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [showZoomControls, setShowZoomControls] = useState(false);

  // Load PDF document ONCE when book opens
  useEffect(() => {
    if (!currentBookId) return;

    let cancelled = false;

    async function loadPDF() {
      setLoading(true);
      try {
        // Release previous document if switching books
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

        // Set initial page from book state (read ONCE, not reactive)
        const currentBook = books.find((b) => b.id === currentBookId);
        const page = currentBook?.currentPage && currentBook.currentPage > 0 ? currentBook.currentPage : 1;
        setCurrentPage(page);
        setTotalPages(doc.numPages);
        currentRenderPageRef.current = page;
      } catch (err) {
        console.error("Failed to load PDF:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPDF();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentBookId]); // Only depend on bookId, NOT on book

  // Render page using the cached document — NO state dependencies
  const renderPDFPage = useCallback(
    async (pageNum: number) => {
      const doc = pdfDocRef.current;
      if (!doc || !canvasRef.current || !containerRef.current) return;

      // Prevent concurrent renders using ref (not state!)
      if (isRenderingRef.current && currentRenderPageRef.current === pageNum) return;
      isRenderingRef.current = true;
      currentRenderPageRef.current = pageNum;
      setRendering(true);

      try {
        const containerWidth = (containerRef.current.clientWidth - 32) * zoom;
        await renderPageFromDoc(doc, pageNum, canvasRef.current, containerWidth);
      } catch (err) {
        console.error("Failed to render page:", err);
      } finally {
        isRenderingRef.current = false;
        setRendering(false);
      }
    },
    [zoom] // Only re-create when zoom changes
  );

  // Render when page number changes — ONLY depends on currentPage and loading
  useEffect(() => {
    if (currentPage > 0 && !loading && pdfDocRef.current) {
      renderPDFPage(currentPage);
    }
  }, [currentPage, loading, renderPDFPage]);

  // Handle resize — debounced
  useEffect(() => {
    let resizeTimer: ReturnType<typeof setTimeout>;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (currentPage > 0 && pdfDocRef.current) {
          renderPDFPage(currentPage);
        }
      }, 200);
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(resizeTimer);
    };
  }, [currentPage, renderPDFPage]);

  // Cleanup document when closing
  useEffect(() => {
    return () => {
      if (currentBookIdRef.current) {
        // Don't release immediately — keep for potential re-open
      }
    };
  }, []);

  // Session time
  useEffect(() => {
    if (!sessionStartTime) return;

    const interval = setInterval(() => {
      setSessionTime(Math.round((Date.now() - sessionStartTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [sessionStartTime]);

  const handlePageChange = useCallback(
    (page: number) => {
      const clamped = Math.max(1, Math.min(page, totalPages));
      setCurrentPage(clamped);

      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        goToPage(clamped);
      }, 500);
    },
    [totalPages, goToPage]
  );

  const handlePrevPage = useCallback(() => {
    handlePageChange(currentPage - 1);
  }, [currentPage, handlePageChange]);

  const handleNextPage = useCallback(() => {
    handlePageChange(currentPage + 1);
  }, [currentPage, handlePageChange]);

  const handleClose = useCallback(async () => {
    if (currentBookId) {
      await goToPage(currentPage);
    }
    closeBook();
  }, [currentBookId, currentPage, goToPage, closeBook]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(z + 0.25, 3));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((z) => Math.max(z - 0.25, 0.5));
  }, []);

  const handleZoomReset = useCallback(() => {
    setZoom(1);
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        handlePrevPage();
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        handleNextPage();
      } else if (e.key === "Escape") {
        handleClose();
      } else if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      } else if (e.key === "+" || e.key === "=") {
        handleZoomIn();
      } else if (e.key === "-") {
        handleZoomOut();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlePrevPage, handleNextPage, handleClose, toggleFullscreen, handleZoomIn, handleZoomOut]);

  // Toggle controls auto-hide
  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    controlsTimer.current = setTimeout(() => setShowControls(false), 3000);
  }, []);

  const formatSessionTime = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const progress = totalPages > 0 ? Math.round((currentPage / totalPages) * 100) : 0;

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
            className="h-full bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 transition-all duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* ─── Top Header ─── */}
      <motion.div
        animate={{ opacity: showControls ? 1 : 0, y: showControls ? 0 : -60 }}
        transition={{ duration: 0.3 }}
        className="absolute top-[3px] left-0 right-0 z-20"
      >
        <div className="bg-background/80 backdrop-blur-2xl border-b border-border/20 shadow-sm">
          <div className="flex items-center justify-between px-4 py-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleClose}
                className="shrink-0 size-9 rounded-xl hover:bg-muted/50"
              >
                <X className="size-4" />
              </Button>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate max-w-[200px] md:max-w-lg">
                  {book.title}
                </p>
                <p className="text-[11px] text-muted-foreground font-medium">
                  Page {currentPage} of {totalPages}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {/* Zoom Controls */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowZoomControls(!showZoomControls)}
                  className="size-9 rounded-xl hover:bg-muted/50"
                >
                  <ZoomIn className="size-4" />
                </Button>
                <AnimatePresence>
                  {showZoomControls && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -5 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -5 }}
                      className="absolute right-0 top-full mt-1 bg-background/95 backdrop-blur-xl border border-border/30 rounded-xl shadow-xl p-1.5 flex items-center gap-1 z-50"
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleZoomOut}
                        disabled={zoom <= 0.5}
                        className="size-8 rounded-lg"
                      >
                        <ZoomOut className="size-3.5" />
                      </Button>
                      <span className="text-xs font-semibold w-10 text-center tabular-nums">
                        {Math.round(zoom * 100)}%
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleZoomIn}
                        disabled={zoom >= 3}
                        className="size-8 rounded-lg"
                      >
                        <ZoomIn className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleZoomReset}
                        className="size-8 rounded-lg"
                      >
                        <RotateCcw className="size-3.5" />
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <span className="hidden sm:flex items-center gap-1.5 text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2.5 py-1 rounded-lg">
                <BookOpen className="size-3" />
                {progress}%
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleFullscreen}
                className="size-9 rounded-xl hover:bg-muted/50"
              >
                {isFullscreen ? (
                  <Minimize2 className="size-4" />
                ) : (
                  <Maximize2 className="size-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ─── PDF Canvas ─── */}
      <div
        ref={containerRef}
        className="flex-1 flex items-start justify-center overflow-auto pt-14 pb-28 px-4"
      >
        {loading ? (
          <div className="flex flex-col items-center gap-4 pt-20">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/25">
              <Loader2 className="size-7 text-white animate-spin" />
            </div>
            <p className="text-sm text-muted-foreground font-medium">Loading book...</p>
          </div>
        ) : (
          <div className="relative py-4">
            <canvas
              ref={canvasRef}
              className={cn(
                "max-w-full shadow-2xl rounded-sm",
                resolvedTheme === "dark" ? "brightness-[0.88]" : "",
              )}
            />
          </div>
        )}
      </div>

      {/* ─── Bottom Controls ─── */}
      <motion.div
        animate={{ opacity: showControls ? 1 : 0, y: showControls ? 0 : 60 }}
        transition={{ duration: 0.3 }}
        className="absolute bottom-0 left-0 right-0 z-20"
      >
        <div className="bg-background/80 backdrop-blur-2xl border-t border-border/20 shadow-sm">
          {/* Page Slider */}
          <div className="px-5 pt-3">
            <Slider
              value={[currentPage]}
              min={1}
              max={totalPages}
              step={1}
              onValueChange={(v) => handlePageChange(v[0])}
              className="w-full"
            />
          </div>

          <div className="flex items-center justify-between px-5 pb-3 pt-1.5">
            {/* Left: Navigation */}
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePrevPage}
                disabled={currentPage <= 1}
                className="size-10 rounded-xl hover:bg-muted/50 disabled:opacity-30"
              >
                <ChevronLeft className="size-5" />
              </Button>
              <div className="flex items-center gap-1.5 min-w-[100px] justify-center">
                <span className="text-sm font-bold tabular-nums">{currentPage}</span>
                <span className="text-muted-foreground text-xs">/</span>
                <span className="text-sm tabular-nums text-muted-foreground">{totalPages}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleNextPage}
                disabled={currentPage >= totalPages}
                className="size-10 rounded-xl hover:bg-muted/50 disabled:opacity-30"
              >
                <ChevronRight className="size-5" />
              </Button>
            </div>

            {/* Right: Session Info */}
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                <Timer className="size-3.5" />
                {formatSessionTime(sessionTime)}
              </span>
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg">
                {progress}%
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
