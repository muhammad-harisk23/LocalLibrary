"use client";

import { memo, useEffect, useRef, useState, useMemo, useCallback } from "react";
import type { Highlight, TextRect } from "@/lib/types";
import HighlightLayer from "./HighlightLayer";

interface TextItemData {
  str: string;
  transform: number[];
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
  focusHighlightId?: string | null;
}

function combineTransforms(m1: number[], m2: number[]): number[] {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function TextLayerInner({
  pageNum,
  pdfDocRef,
  desiredWidth,
  rotation,
  highlights,
  onTextSelected,
  focusHighlightId,
}: TextLayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const renderId = useRef(0);

  const [textItems, setTextItems] = useState<TextItemData[]>([]);
  const [vpWidth, setVpWidth] = useState(0);
  const [vpHeight, setVpHeight] = useState(0);
  const [vpTransform, setVpTransform] = useState<number[]>([]);
  const [flashId, setFlashId] = useState<string | null>(null);

  // ─── Extract text items and viewport data ───
  useEffect(() => {
    const doc = pdfDocRef.current;
    if (!doc || desiredWidth <= 0) return;
    let cancelled = false;
    ++renderId.current;

    setTextItems([]);
    setVpWidth(0);
    setVpHeight(0);
    setVpTransform([]);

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
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .filter((item: any) => typeof item.str === "string" && item.str.length > 0)
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((item: any) => ({
            str: item.str,
            transform: item.transform as number[],
            width: item.width,
            height: item.height,
            hasEOL: item.hasEOL,
          }));

        if (cancelled) return;

        setTextItems(items);
        setVpWidth(viewport.width);
        setVpHeight(viewport.height);
        setVpTransform(viewport.transform);
      } catch (err) {
        console.debug("TextLayer fetch error:", err);
      }
    })();

    return () => {
      cancelled = true;
      setTextItems([]);
      setVpWidth(0);
      setVpHeight(0);
      setVpTransform([]);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNum, desiredWidth, rotation]);

  // Flash animation
  useEffect(() => {
    if (focusHighlightId && focusHighlightId !== flashId) {
      setFlashId(focusHighlightId);
      const timer = setTimeout(() => setFlashId(null), 1200);
      return () => clearTimeout(timer);
    }
  }, [focusHighlightId, flashId]);

  // Compute positioned spans
  const positionedSpans = useMemo(() => {
    if (!textItems.length || !vpTransform.length || vpWidth <= 0) {
      return [];
    }
    return textItems
      .map((item) => {
        const combined = combineTransforms(vpTransform, item.transform);
        const left = combined[4];
        const baseline = combined[5];
        const fontSize = Math.hypot(combined[2], combined[3]);
        const scaleX = vpTransform[0];
        return {
          str: item.str,
          left,
          top: baseline - fontSize,
          fontSize: Math.max(fontSize, 1),
          width: item.width * scaleX,
          hasEOL: item.hasEOL,
        };
      })
      .filter((s) => s.str.length > 0);
  }, [textItems, vpTransform, vpWidth]);

  // ─── Process text selection ───
  const processSelection = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !containerRef.current) return;
    if (vpWidth <= 0 || vpHeight <= 0) return;

    const text = selection.toString().trim();
    if (!text) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const range = selection.getRangeAt(0);
    const clientRects = Array.from(range.getClientRects());

    if (clientRects.length === 0) return;

    const rectsUnmerged: TextRect[] = clientRects.map((r) => ({
      x: (r.left - containerRect.left) / vpWidth,
      y: (r.top - containerRect.top) / vpHeight,
      width: r.width / vpWidth,
      height: r.height / vpHeight,
    }));

    // ──────────────────────────────────────────────────────────────
    // Approach B: merge fragmented rects into line-level regions
    // before calling onTextSelected().
    //
    // Algorithm:
    // 1) sort by y then x
    // 2) group into lines by adaptive y-tolerance derived from median height
    // 3) union rects within each line into a single merged rect
    // ──────────────────────────────────────────────────────────────

    const rectsSorted = [...rectsUnmerged].sort((a, b) => a.y - b.y || a.x - b.x);
    if (rectsSorted.length <= 1) {
      onTextSelected(text, rectsSorted);
      return;
    }

    const heights = rectsSorted.map((r) => r.height).sort((a, b) => a - b);
    const medianH = heights[Math.floor(heights.length / 2)] || 0;

    // Normalized-space vertical tolerance for “same line” grouping.
    // Tuned to be small relative to typical line heights.
    const lineGapEps = Math.min(0.02, Math.max(0.002, medianH * 0.25));

    type LineGroup = { representativeY: number; rects: TextRect[] };

    const lineGroups: LineGroup[] = [];
    for (const r of rectsSorted) {
      const current = lineGroups[lineGroups.length - 1];
      if (!current) {
        lineGroups.push({ representativeY: r.y, rects: [r] });
        continue;
      }

      const dy = Math.abs(r.y - current.representativeY);
      if (dy <= lineGapEps) {
        current.rects.push(r);
        // keep representativeY stable but responsive
        current.representativeY = (current.representativeY * 0.7 + r.y * 0.3);
      } else {
        lineGroups.push({ representativeY: r.y, rects: [r] });
      }
    }

    // Union within each line group.
    // Additional optional safety checks (horizontal continuity) can be added,
    // but to keep regression risk low, we do a straightforward union.
    const rectsMerged: TextRect[] = lineGroups
      .map((g) => {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        for (const r of g.rects) {
          minX = Math.min(minX, r.x);
          minY = Math.min(minY, r.y);
          maxX = Math.max(maxX, r.x + r.width);
          maxY = Math.max(maxY, r.y + r.height);
        }

        // Guard against pathological values
        if (!Number.isFinite(minX) || !Number.isFinite(minY) || maxX < minX || maxY < minY) return null;

        return {
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
        } satisfies TextRect;
      })
      .filter((r): r is TextRect => !!r);

    onTextSelected(text, rectsMerged);
  }, [vpWidth, vpHeight, onTextSelected]);

  const lastSelectionRef = useRef("");
  const lastCallRef = useRef(0);

  const debouncedProcessSelection = useCallback(() => {
    const now = Date.now();
    const currentText = window.getSelection()?.toString()?.trim() || "";
    if (currentText === lastSelectionRef.current && now - lastCallRef.current < 500) return;
    lastSelectionRef.current = currentText;
    lastCallRef.current = now;
    processSelection();
  }, [processSelection]);

  const handleMouseUp = useCallback(() => {
    setTimeout(debouncedProcessSelection, 30);
  }, [debouncedProcessSelection]);

  const handleTouchEnd = useCallback(() => {
    setTimeout(debouncedProcessSelection, 400);
  }, [debouncedProcessSelection]);

  useEffect(() => {
    const handler = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) return;
      const container = containerRef.current;
      if (container && container.contains(sel.anchorNode)) {
        debouncedProcessSelection();
      }
    };
    document.addEventListener("selectionchange", handler);
    return () => document.removeEventListener("selectionchange", handler);
  }, [debouncedProcessSelection]);

  // ─── Don't render anything until we have data ───
  if (vpWidth <= 0 || vpHeight <= 0) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="absolute overflow-hidden"
      style={{
        left: 0,
        top: 0,
        userSelect: "text",
        touchAction: "manipulation",
        zIndex: 1,
        width: `${vpWidth}px`,
        height: `${vpHeight}px`,
      }}
      onMouseUp={handleMouseUp}
      onTouchEnd={handleTouchEnd}
    >
      {/* ─── Highlight overlay — sits beneath text spans ─── */}
      <HighlightLayer
        highlights={highlights}
        vpWidth={vpWidth}
        vpHeight={vpHeight}
        flashId={flashId}
      />

      {/* ─── Invisible text spans for selection — sit above highlight for clean click-through ─── */}
      <div
        className="absolute"
        style={{
          left: 0,
          top: 0,
          width: `${vpWidth}px`,
          height: `${vpHeight}px`,
          lineHeight: 1,
          color: "transparent",
          WebkitTextFillColor: "transparent",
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
              WebkitTextFillColor: "transparent",
              whiteSpace: "pre",
              lineHeight: `${span.fontSize * 1.2}px`,
              pointerEvents: "auto",
              userSelect: "text",
              overflow: "hidden",
              textRendering: "geometricPrecision",
            }}
          >
            {span.str}
          </span>
        ))}
      </div>
    </div>
  );
}

export default memo(TextLayerInner, (prev, next) => {
  return (
    prev.pageNum === next.pageNum &&
    prev.desiredWidth === next.desiredWidth &&
    prev.rotation === next.rotation &&
    prev.focusHighlightId === next.focusHighlightId &&
    prev.highlights === next.highlights &&
    prev.onTextSelected === next.onTextSelected
  );
});
