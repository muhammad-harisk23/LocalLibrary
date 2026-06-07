"use client";

import { memo } from "react";
import type { Highlight } from "@/lib/types";

// ─── Physical marker colors — warm, muted, like real highlighters ───
// Single-layer design: background fill + box-shadow inset for edge "bleed".
// Opacity targets 20-25% for realistic marker feel with text fully readable.
const MARKER_COLORS: Record<Highlight["color"], {
  fill: string;
  edge: string;
  underline: string;
}> = {
  yellow:  { fill: "rgba(255, 225, 40, 0.22)", edge: "rgba(255, 200, 10, 0.15)", underline: "#C49000" },
  green:   { fill: "rgba(120, 215, 120, 0.22)", edge: "rgba(90, 200, 90, 0.15)", underline: "#2E7D32" },
  blue:    { fill: "rgba(100, 185, 255, 0.20)", edge: "rgba(70, 160, 245, 0.15)", underline: "#1565C0" },
  pink:    { fill: "rgba(255, 145, 205, 0.22)", edge: "rgba(245, 115, 190, 0.15)", underline: "#AD1457" },
  orange:  { fill: "rgba(255, 185, 70, 0.22)",  edge: "rgba(250, 160, 40, 0.15)", underline: "#BF360C" },
  purple:  { fill: "rgba(190, 155, 255, 0.22)", edge: "rgba(170, 135, 245, 0.15)", underline: "#6A1B9A" },
};

interface HighlightLayerProps {
  highlights: Highlight[];
  vpWidth: number;
  vpHeight: number;
  flashId: string | null;
}

function HighlightLayerInner({ highlights, vpWidth, vpHeight, flashId }: HighlightLayerProps) {
  if (vpWidth <= 0 || vpHeight <= 0 || highlights.length === 0) return null;

  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden"
      style={{
        mixBlendMode: "multiply",
        width: `${vpWidth}px`,
        height: `${vpHeight}px`,
      }}
    >
      {highlights.map((hl) => {
        if (!hl.rects?.length) return null;
        const isUnderline = hl.style === "underline";
        const isFocused = flashId === hl.id;
        const colors = MARKER_COLORS[hl.color];

        // Simplified flash: just a subtle brightness boost
        const flashStyle = isFocused
          ? { filter: "brightness(1.3)", transition: "filter 0.3s ease" }
          : undefined;

        return (
          <div key={hl.id}>
            {hl.rects.map((rect, ri) => {
              const pixelX = rect.x * vpWidth;
              const pixelY = rect.y * vpHeight;
              const pixelW = rect.width * vpWidth;
              const pixelH = rect.height * vpHeight;

              if (isUnderline) {
                const yPos = pixelY + pixelH;
                return (
                  <div
                    key={ri}
                    className="absolute"
                    style={{
                      left: `${pixelX}px`,
                      top: `${yPos - 1}px`,
                      width: `${Math.max(pixelW, 2)}px`,
                      height: "2.5px",
                      backgroundColor: colors.underline,
                      borderRadius: "2px",
                      ...flashStyle,
                    }}
                  />
                );
              }

              // Physical marker styling — single div with:
              // - Background fill at 20-22% opacity
              // - Inset shadow for subtle edge "bleed"
              // - Consistent 4px rounded corners
              // - Slight vertical padding for natural marker overlap
              const padY = Math.max(1.5, pixelH * 0.12);
              const adjustedTop = Math.max(0, pixelY - padY);
              const adjustedHeight = pixelH + 2 * padY;
              const isLastRect = ri === hl.rects!.length - 1;

              return (
                <div
                  key={ri}
                  className="absolute"
                  style={{
                    left: `${pixelX}px`,
                    top: `${adjustedTop}px`,
                    width: `${pixelW}px`,
                    height: `${adjustedHeight}px`,
                    zIndex: 0,
                    backgroundColor: colors.fill,
                    borderRadius: "4px",
                    boxShadow: `inset 0 0 0 1px ${colors.edge}`,
                    ...flashStyle,
                  }}
                >
                  {/* Note indicator — only visible on last rect of highlights with notes */}
                  {isLastRect && hl.note && (
                    <div
                      className="absolute pointer-events-auto cursor-help group"
                      style={{ top: 1, right: "2px", width: "14px", height: "14px", zIndex: 2 }}
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ filter: "drop-shadow(0 1px 1px rgba(0,0,0,0.15))" }}>
                        <rect x="1" y="1" width="11" height="11" rx="1.5" fill="rgba(255,255,255,0.85)" stroke={colors.underline} strokeWidth="0.9" />
                        <path d="M8 1 L8 5 L12 5" fill="rgba(255,255,255,0.6)" stroke={colors.underline} strokeWidth="0.6" strokeLinejoin="round" />
                        <line x1="3.5" y1="6" x2="9.5" y2="6" stroke={colors.underline} strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
                        <line x1="3.5" y1="8" x2="7.5" y2="8" stroke={colors.underline} strokeWidth="0.8" strokeLinecap="round" opacity="0.5" />
                      </svg>
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 rounded-md text-[10px] leading-tight whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-50"
                        style={{ backgroundColor: "rgba(0,0,0,0.85)", color: "#fff", maxWidth: "220px", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {hl.note}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export default memo(HighlightLayerInner);
