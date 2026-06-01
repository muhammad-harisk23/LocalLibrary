"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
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

        // Set initial page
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
        const containerWidth = containerRef.current.clientWidth - 32; // padding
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

      // Debounced save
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

      {/* Header */}
      <motion.div
        animate={{ opacity: showControls ? 1 : 0, y: showControls ? 0 : -60 }}
        transition={{ duration: 0.3 }}
        className="absolute top-0 left-0 right-0 z-20"
      >
        <div className="bg-background/80 backdrop-blur-lg border-b">
          {/* Progress bar at top */}
          <Progress value={progress} className="h-1 rounded-none [&>div]:bg-amber-500" />

          <div className="flex items-center justify-between px-3 py-2.5 md:px-4">
            <div className="flex items-center gap-2 min-w-0">
              <Button variant="ghost" size="icon" onClick={handleClose} className="shrink-0 size-8">
                <X className="size-4" />
              </Button>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate max-w-[200px] md:max-w-md">{book.title}</p>
                <p className="text-xs text-muted-foreground">
                  Page {currentPage} of {totalPages}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleFullscreen}
                className="size-8"
              >
                {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
              </Button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Canvas Area */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center overflow-auto pt-16 pb-24 px-4"
      >
        {loading ? (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="size-10 text-amber-500 animate-spin" />
            <p className="text-sm text-muted-foreground">Loading book...</p>
          </div>
        ) : (
          <motion.div
            key={currentPage}
            initial={{ opacity: 0.3 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="relative"
          >
            <canvas
              ref={canvasRef}
              className={cn(
                "max-w-full shadow-2xl rounded-sm",
                resolvedTheme === "dark" ? "brightness-90" : "",
                rendering && "opacity-80"
              )}
            />
            {rendering && (
              <div className="absolute top-4 right-4">
                <Loader2 className="size-5 text-amber-500 animate-spin" />
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* Bottom Controls */}
      <motion.div
        animate={{ opacity: showControls ? 1 : 0, y: showControls ? 0 : 60 }}
        transition={{ duration: 0.3 }}
        className="absolute bottom-0 left-0 right-0 z-20"
      >
        <div className="bg-background/80 backdrop-blur-lg border-t">
          {/* Page Slider */}
          <div className="px-4 pt-3 pb-1">
            <Slider
              value={[currentPage]}
              min={1}
              max={totalPages}
              step={1}
              onValueChange={(v) => handlePageChange(v[0])}
              className="w-full"
            />
          </div>

          <div className="flex items-center justify-between px-4 pb-3 pt-1">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={handlePrevPage} disabled={currentPage <= 1} className="size-9">
                <ChevronLeft className="size-5" />
              </Button>
              <span className="text-sm font-medium tabular-nums min-w-[80px] text-center">
                {currentPage} / {totalPages}
              </span>
              <Button variant="ghost" size="icon" onClick={handleNextPage} disabled={currentPage >= totalPages} className="size-9">
                <ChevronRight className="size-5" />
              </Button>
            </div>

            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Timer className="size-3" />
                {formatSessionTime(sessionTime)}
              </span>
              <span className="font-medium text-amber-500">{progress}%</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
