"use client";

import { memo, useRef, useEffect, useCallback, useState } from "react";
import { Loader2, BookmarkCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { renderPageCancellable } from "@/lib/pdf-utils";
import TextLayer from "./TextLayer";
import type { Highlight, Bookmark, TextRect } from "@/lib/types";

interface PDFPageViewProps {
  pageNum: number;
  bookId: string;
  pdfDocRef: React.RefObject<Awaited<ReturnType<typeof import("@/lib/pdf-utils").getCachedPDFDocument>> | null>;
  dim: { width: number; height: number };
  containerWidth: number;
  zoom: number;
  rotation: number;
  pageBg: string;
  isDark: boolean;
  theme: string;
  highlights: Highlight[];
  bookmarkedPageMap: Map<number, Bookmark>;
  onTextSelected: (text: string, rects: TextRect[], pageNum: number) => void;
  focusHighlightId: string | null;
  onToggleBookmark: () => void;
  onPageCached: (pageNum: number, dataUrl: string) => void;
  cachedCanvasUrl?: string | null;
}

function PDFPageViewInner({
  pageNum,
  bookId,
  pdfDocRef,
  dim,
  containerWidth,
  zoom,
  rotation,
  pageBg,
  isDark,
  theme,
  highlights,
  bookmarkedPageMap,
  onTextSelected,
  focusHighlightId,
  onToggleBookmark,
  onPageCached,
  cachedCanvasUrl,
}: PDFPageViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const [isRendered, setIsRendered] = useState(false);

  const bm = bookmarkedPageMap.get(pageNum);
  const isBookmarked = !!bm;

  // Render the page via PDF.js (or restore from cachedCanvasUrl)
  useEffect(() => {
    const doc = pdfDocRef.current;
    if (!doc || dim.width <= 0) return;

    let cancelled = false;

    async function render() {
      const canvas = canvasRef.current;
      if (!canvas) return;

      // If we have a cached data URL from the parent, draw it instantly
      if (cachedCanvasUrl) {
        const img = new Image();
        img.onload = () => {
          if (!cancelled && canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) {
              canvas.width = img.width;
              canvas.height = img.height;
              ctx.drawImage(img, 0, 0);
              setIsRendered(true);
            }
          }
        };
        img.src = cachedCanvasUrl;
        return;
      }

      // Cancel any in-flight render
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }

      const effectiveWidth = dim.width > 0 ? dim.width : (containerWidth > 0 ? containerWidth * zoom : 800);
      const cappedDpr = Math.min(window.devicePixelRatio || 1, 2);
      const { promise, cancel } = renderPageCancellable(doc, pageNum, canvas, effectiveWidth, cappedDpr, rotation, bookId);
      renderTaskRef.current = { cancel };

      const success = await promise;
      if (!cancelled && success) {
        setIsRendered(true);

        // Cache the rendered canvas as data URL for instant future display
        try {
          const dataUrl = canvas.toDataURL("image/jpeg", 0.6);
          onPageCached(pageNum, dataUrl);
        } catch {
          // Cache best-effort
        }
      }
    }

    render();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNum, dim.width, dim.height, rotation, containerWidth, zoom, pdfDocRef.current, cachedCanvasUrl]);

  const handleTextSelected = useCallback(
    (text: string, rects: TextRect[]) => {
      onTextSelected(text, rects, pageNum);
    },
    [onTextSelected, pageNum]
  );

  return (
    <div
      className="flex justify-center"
      style={{ marginBottom: 8 }}
    >
      <div
        className="overflow-hidden relative transition-colors duration-200"
        style={{
          width: `${dim.width}px`,
          height: `${dim.height}px`,
          backgroundColor: pageBg,
          borderRadius: "2px",
          boxShadow: isDark
            ? "0 2px 8px rgba(0,0,0,0.6), 0 8px 24px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(255,255,255,0.04)"
            : theme === "sepia"
              ? "0 1px 3px rgba(0,0,0,0.15), 0 4px 12px rgba(0,0,0,0.1)"
              : "0 1px 3px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.08), 0 8px 24px rgba(0,0,0,0.06), inset 1px 0 0 rgba(0,0,0,0.04)",
        }}
      >
        <canvas
          ref={canvasRef}
          className="block"
          style={{
            width: `${dim.width}px`,
            height: `${dim.height}px`,
            willChange: "contents",
          }}
        />

        <TextLayer
          pageNum={pageNum}
          pdfDocRef={pdfDocRef}
          desiredWidth={dim.width > 0 ? dim.width : (containerWidth > 0 ? containerWidth * zoom : 0)}
          rotation={rotation}
          highlights={highlights}
          onTextSelected={handleTextSelected}
          focusHighlightId={focusHighlightId}
        />

        {!isRendered && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-muted/10">
            <Loader2 className="size-4 text-muted-foreground/40 animate-spin" />
          </div>
        )}

        {/* Bookmark ribbon */}
        <AnimatePresence>
          {isBookmarked && bm && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 28, opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 300 }}
              className="absolute top-0 right-2 flex flex-col items-center cursor-pointer z-10 group"
              onClick={(e) => { e.stopPropagation(); onToggleBookmark(); }}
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
                  animate={{ opacity: 1, y: 0 }}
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
}

export const PDFPageView = memo(PDFPageViewInner, (prev, next) => {
  return (
    prev.pageNum === next.pageNum &&
    prev.dim.width === next.dim.width &&
    prev.dim.height === next.dim.height &&
    prev.isDark === next.isDark &&
    prev.theme === next.theme &&
    prev.rotation === next.rotation &&
    prev.focusHighlightId === next.focusHighlightId &&
    prev.highlights === next.highlights &&
    prev.bookmarkedPageMap === next.bookmarkedPageMap
  );
});
