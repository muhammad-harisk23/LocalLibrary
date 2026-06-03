"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import type { Highlight, TextRect } from "@/lib/types";

// Highlight overlay colors — physical highlighter pen style
// Uses mix-blend-mode: multiply so text remains readable through the highlight.
// On white/cream paper backgrounds, multiply keeps dark text dark while tinting it.
// Colors are saturated to be clearly distinguishable from each other.
const HIGHLIGHT_OVERLAY_COLORS: Record<Highlight["color"], string> = {
  yellow: "rgba(250, 204, 21, 0.45)",
  green: "rgba(34, 197, 94, 0.42)",
  blue: "rgba(59, 130, 246, 0.40)",
  pink: "rgba(236, 72, 153, 0.40)",
  orange: "rgba(249, 115, 22, 0.42)",
  purple: "rgba(139, 92, 246, 0.40)",
};

interface TextItemData {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
}

interface PositionedSpan {
  str: string;
  left: number;
  top: number;
  fontSize: number;
  width: number;
  hasEOL?: boolean;
}

interface TextLayerProps {
  pageNum: number;
  pdfDocRef: React.RefObject<Awaited<ReturnType<typeof import("@/lib/pdf-utils").getCachedPDFDocument>> | null>;
  desiredWidth: number;
  rotation: number;
  highlights: Highlight[];
  onTextSelected: (text: string, rects: TextRect[]) => void;
}

/**
 * Multiply two PDF.js 2D transform matrices [a, b, c, d, e, f].
 * Matrix layout:
 *   | a  c  e |
 *   | b  d  f |
 *   | 0  0  1 |
 */
function combineTransform(m1: number[], m2: number[]): number[] {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

export default function TextLayer({
  pageNum,
  pdfDocRef,
  desiredWidth,
  rotation,
  highlights,
  onTextSelected,
}: TextLayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [textItems, setTextItems] = useState<TextItemData[]>([]);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [vpTransform, setVpTransform] = useState<number[]>([]);

  // Extract text items and compute viewport for this page
  useEffect(() => {
    const doc = pdfDocRef.current;
    if (!doc || desiredWidth <= 0) return;
    let cancelled = false;

    (async () => {
      try {
        const page = await doc.getPage(pageNum);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1, rotation });
        const scale = desiredWidth / baseViewport.width;
        const viewport = page.getViewport({ scale, rotation });

        if (cancelled) return;

        const textContent = await page.getTextContent();
        if (cancelled) return;

        const items: TextItemData[] = textContent.items
          .filter((item: any) => typeof item.str === "string" && item.str.length > 0)
          .map((item: any) => ({
            str: item.str,
            transform: item.transform as number[],
            width: item.width,
            height: item.height,
            hasEOL: item.hasEOL,
          }));

        setTextItems(items);
        setViewportWidth(viewport.width);
        setViewportHeight(viewport.height);
        setVpTransform(viewport.transform);
      } catch (err) {
        // Silently fail - text layer is optional
        console.debug(`TextLayer: Failed to extract text for page ${pageNum}`, err);
      }
    })();

    return () => {
      cancelled = true;
      setTextItems([]);
      setVpTransform([]);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNum, desiredWidth, rotation]);

  // Compute positioned spans from text items + viewport transform
  const positionedSpans = useMemo((): PositionedSpan[] => {
    if (!textItems.length || !vpTransform.length) return [];

    return textItems
      .map((item) => {
        const tx = combineTransform(vpTransform, item.transform);
        const fontSize = Math.hypot(tx[2], tx[3]);

        return {
          str: item.str,
          left: tx[4],
          top: tx[5] - fontSize,
          fontSize: Math.max(fontSize, 1),
          width: item.width,
          hasEOL: item.hasEOL,
        };
      })
      .filter((s) => s.str.trim().length > 0);
  }, [textItems, vpTransform]);

  // Handle text selection (mouseup)
  const handleMouseUp = useCallback(() => {
    setTimeout(() => {
      processSelection();
    }, 10);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewportWidth, viewportHeight]);

  // Handle text selection (touchend)
  const handleTouchEnd = useCallback(() => {
    setTimeout(() => {
      processSelection();
    }, 300);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewportWidth, viewportHeight]);

  const processSelection = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !containerRef.current) return;
    if (viewportWidth <= 0 || viewportHeight <= 0) return;

    const text = selection.toString().trim();
    if (!text) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const range = selection.getRangeAt(0);
    const clientRects = Array.from(range.getClientRects());

    if (clientRects.length === 0) return;

    const rects: TextRect[] = clientRects.map((r) => ({
      x: (r.left - containerRect.left) / viewportWidth,
      y: (r.top - containerRect.top) / viewportHeight,
      width: r.width / viewportWidth,
      height: r.height / viewportHeight,
    }));

    onTextSelected(text, rects);
  }, [viewportWidth, viewportHeight, onTextSelected]);

  // Don't render if no viewport data
  if (!vpTransform.length || viewportWidth <= 0 || viewportHeight <= 0) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden"
      style={{
        userSelect: "text",
        touchAction: "manipulation",
      }}
      onMouseUp={handleMouseUp}
      onTouchEnd={handleTouchEnd}
    >
      {/* Invisible but selectable text spans */}
      <div
        className="absolute"
        style={{
          left: 0,
          top: 0,
          width: `${viewportWidth}px`,
          height: `${viewportHeight}px`,
          lineHeight: 1,
          textSizeAdjust: "none",
        }}
        aria-hidden="true"
      >
        {positionedSpans.map((span, i) => (
          <span
            key={i}
            style={{
              position: "absolute",
              left: `${span.left}px`,
              top: `${span.top}px`,
              fontSize: `${span.fontSize}px`,
              fontFamily: "sans-serif",
              color: "transparent",
              whiteSpace: "pre",
              transformOrigin: "0% 0%",
              pointerEvents: "auto",
              userSelect: "text",
              display: "block",
            }}
          >
            {span.str}
          </span>
        ))}
      </div>

      {/* Highlight overlays — physical highlighter pen style */}
      {/* mix-blend-mode: multiply keeps dark text visible through the color overlay,
          mimicking a real highlighter pen on paper */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" style={{ mixBlendMode: "multiply" }}>
        {highlights.map((hl) => {
          if (!hl.rects?.length) return null;
          return (
            <div key={hl.id}>
              {hl.rects.map((rect, ri) => (
                <div
                  key={ri}
                  className="absolute"
                  style={{
                    left: `${rect.x * 100}%`,
                    top: `${rect.y * 100}%`,
                    width: `${rect.width * 100}%`,
                    height: `${Math.max(rect.height * 100, 1.2)}%`,
                    backgroundColor: HIGHLIGHT_OVERLAY_COLORS[hl.color],
                    borderRadius: "1px",
                  }}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
