"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import type { Highlight, TextRect } from "@/lib/types";

// ───────────────────────────────────────────────────────────────────
// Highlight colors — mimics a real highlighter pen on paper.
// Semi-transparent wash that covers text while keeping it readable.
// No blend modes — just clean, bold, unmistakable color overlays.
// ───────────────────────────────────────────────────────────────────
const HIGHLIGHT_COLORS: Record<Highlight["color"], { bg: string }> = {
  yellow:  { bg: "rgba(255, 230, 50, 0.42)" },
  green:   { bg: "rgba(100, 220, 120, 0.38)" },
  blue:    { bg: "rgba(80, 160, 240, 0.38)" },
  pink:    { bg: "rgba(240, 100, 160, 0.38)" },
  orange:  { bg: "rgba(255, 160, 40, 0.42)" },
  purple:  { bg: "rgba(160, 120, 255, 0.38)" },
};

// ───────────────────────────────────────────────────────────────────
// Underline colors — bold, saturated pen-ink tones.
// Solid 2.5px lines that are impossible to miss.
// ───────────────────────────────────────────────────────────────────
const UNDERLINE_COLORS: Record<Highlight["color"], string> = {
  yellow:  "#C8960A",
  green:   "#1B8C3E",
  blue:    "#1976D2",
  pink:    "#C2185B",
  orange:  "#E65100",
  purple:  "#6A1B9A",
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
  height: number;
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
        const lineHeight = fontSize * 1.15;

        return {
          str: item.str,
          left: tx[4],
          top: tx[5] - fontSize,
          fontSize: Math.max(fontSize, 1),
          width: item.width,
          height: lineHeight,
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
        zIndex: 1,
      }}
      onMouseUp={handleMouseUp}
      onTouchEnd={handleTouchEnd}
    >
      {/* ═══════════════════════════════════════════════════════
          Invisible but selectable text spans
          Positioned to match canvas text exactly so the user
          can select text naturally with mouse/touch.
          ═══════════════════════════════════════════════════════ */}
      <div
        className="absolute"
        style={{
          left: 0,
          top: 0,
          width: `${viewportWidth}px`,
          height: `${viewportHeight}px`,
          lineHeight: 1,
          textSizeAdjust: "none",
          background: "transparent",
          opacity: 1,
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
              lineHeight: `${span.fontSize * 1.15}px`,
              transformOrigin: "0% 0%",
              pointerEvents: "auto",
              userSelect: "text",
              display: "block",
              height: `${span.height}px`,
              overflow: "hidden",
              textRendering: "geometricPrecision",
            }}
          >
            {span.str}
          </span>
        ))}
      </div>

      {/* ═══════════════════════════════════════════════════════
          Highlight & underline overlay layer
          Clean semi-transparent overlays — NO blend modes.
          This is how real highlighter pens look on paper:
          a translucent color wash that sits on top of the text,
          keeping the text visible underneath.
          ═══════════════════════════════════════════════════════ */}
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden"
      >
        {highlights.map((hl) => {
          if (!hl.rects?.length) return null;
          const isUnderline = hl.style === "underline";

          return (
            <div key={hl.id}>
              {hl.rects.map((rect, ri) => {
                // ─── UNDERLINE STYLE ───
                // A bold line beneath the text baseline.
                if (isUnderline) {
                  const lineWidth = rect.width > 0 ? rect.width : 0.02;
                  const yPos = (rect.y + rect.height) * 100;

                  return (
                    <div
                      key={ri}
                      className="absolute"
                      style={{
                        left: `${rect.x * 100}%`,
                        top: `${yPos - 0.3}%`,
                        width: `${lineWidth * 100}%`,
                        height: "2.5px",
                        backgroundColor: UNDERLINE_COLORS[hl.color],
                        opacity: 1,
                        borderRadius: "1px",
                      }}
                    />
                  );
                }

                // ─── HIGHLIGHT STYLE ───
                // Semi-transparent colored rectangle extending
                // slightly beyond text vertically — exactly like
                // a real highlighter pen stroke on paper.
                const padY = 0.20;
                const adjustedTop = Math.max(0, rect.y - padY * rect.height);
                const adjustedHeight = rect.height + 2 * padY * rect.height;

                return (
                  <div
                    key={ri}
                    className="absolute"
                    style={{
                      left: `${rect.x * 100}%`,
                      top: `${adjustedTop * 100}%`,
                      width: `${rect.width * 100}%`,
                      height: `${adjustedHeight * 100}%`,
                      backgroundColor: HIGHLIGHT_COLORS[hl.color].bg,
                      borderRadius: "1px",
                    }}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
