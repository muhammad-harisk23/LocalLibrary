"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { renderPage } from "@/lib/pdf-utils";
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
} from "lucide-react";
import CelebrationAnimation from "@/components/shared/CelebrationAnimation";

export default function ReaderPage() {
  const currentBookId = useAppStore((s) => s.currentBookId);
  const books = useAppStore((s) => s.books);
  const goToPage = useAppStore((s) => s.goToPage);
  const closeBook = useAppStore((s) => s.closeBook);
  const sessionStartTime = useAppStore((s) => s.sessionStartTime);
  const { resolvedTheme } = useTheme();

  const book = useMemo(() => books.find((b) => b.id === currentBookId), [books, currentBookId]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const pdfDataRef = useRef<ArrayBuffer | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const prevPageRef = useRef<number>(0);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const controlsTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const [sessionTime, setSessionTime] = useState(0);

  // Load PDF
  useEffect(() => {
    if (!currentBookId) return;

    let cancelled = false;

    async function loadPDF() {
      setLoading(true);
      try {
        const data = await getPDFFile(currentBookId);
        if (cancelled || !data) return;
        pdfDataRef.current = data;

        if (book) {
          const page = book.currentPage > 0 ? book.currentPage : 1;
          setCurrentPage(page);
          prevPageRef.current = page;
          setTotalPages(book.totalPages);
        }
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
  }, [currentBookId, book]);

  // Render page
  const renderPDFPage = useCallback(
    async (pageNum: number) => {
      if (!pdfDataRef.current || !canvasRef.current || !containerRef.current) return;
      if (rendering) return;

      setRendering(true);
      try {
        const containerWidth = containerRef.current.clientWidth - 32;
        await renderPage(pdfDataRef.current, pageNum, canvasRef.current, containerWidth);
      } catch (err) {
        console.error("Failed to render page:", err);
      } finally {
        setRendering(false);
      }
    },
    [rendering]
  );

  // Render when page changes
  useEffect(() => {
    if (currentPage > 0 && !loading && pdfDataRef.current) {
      renderPDFPage(currentPage);
    }
  }, [currentPage, loading, renderPDFPage]);

  // Handle resize
  useEffect(() => {
    const handleResize = () => {
      if (currentPage > 0 && pdfDataRef.current) {
        renderPDFPage(currentPage);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [currentPage, renderPDFPage]);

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
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlePrevPage, handleNextPage, handleClose, toggleFullscreen]);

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

      {/* ─── Amber Progress Bar at very top ─── */}
      <div className="absolute top-0 left-0 right-0 z-30">
        <div className="h-1 bg-muted/30">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* ─── Header ─── */}
      <motion.div
        animate={{ opacity: showControls ? 1 : 0, y: showControls ? 0 : -60 }}
        transition={{ duration: 0.3 }}
        className="absolute top-1 left-0 right-0 z-20"
      >
        <div className="bg-background/70 backdrop-blur-xl border-b border-border/30">
          <div className="flex items-center justify-between px-3 py-2.5 md:px-5">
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
                <p className="text-sm font-semibold truncate max-w-[200px] md:max-w-md">
                  {book.title}
                </p>
                <p className="text-[11px] text-muted-foreground font-medium">
                  Page {currentPage} of {totalPages}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:flex items-center gap-1.5 text-xs text-amber-500 font-semibold bg-amber-500/10 px-2.5 py-1 rounded-lg">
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

      {/* ─── Canvas Area ─── */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center overflow-auto pt-16 pb-28 px-4"
      >
        {loading ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/25">
              <Loader2 className="size-7 text-white animate-spin" />
            </div>
            <p className="text-sm text-muted-foreground font-medium">Loading book...</p>
          </div>
        ) : (
          <motion.div
            key={currentPage}
            initial={{ opacity: 0.3 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="relative"
          >
            <canvas
              ref={canvasRef}
              className={cn(
                "max-w-full shadow-2xl rounded-md",
                resolvedTheme === "dark" ? "brightness-[0.88]" : "",
                rendering && "opacity-80"
              )}
            />
            {rendering && (
              <div className="absolute top-3 right-3 bg-background/80 backdrop-blur-sm rounded-lg p-2 shadow-sm">
                <Loader2 className="size-4 text-amber-500 animate-spin" />
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* ─── Bottom Controls ─── */}
      <motion.div
        animate={{ opacity: showControls ? 1 : 0, y: showControls ? 0 : 60 }}
        transition={{ duration: 0.3 }}
        className="absolute bottom-0 left-0 right-0 z-20"
      >
        <div className="bg-background/70 backdrop-blur-xl border-t border-border/30">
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

          <div className="flex items-center justify-between px-5 pb-3.5 pt-1.5">
            {/* Left: Navigation */}
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePrevPage}
                disabled={currentPage <= 1}
                className="size-10 rounded-xl hover:bg-muted/50 disabled:opacity-30"
              >
                <ChevronLeft className="size-5" />
              </Button>
              <span className="text-sm font-semibold tabular-nums min-w-[90px] text-center">
                {currentPage}{" "}
                <span className="text-muted-foreground font-normal">/</span>{" "}
                {totalPages}
              </span>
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
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                <Timer className="size-3.5" />
                {formatSessionTime(sessionTime)}
              </span>
              <span className="text-xs font-bold text-amber-500 bg-amber-500/10 px-2.5 py-1 rounded-lg">
                {progress}%
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
