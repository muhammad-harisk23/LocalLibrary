"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock,
  Highlighter,
  Bookmark,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { SessionMemoryCard as SessionMemoryCardType } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  card: SessionMemoryCardType;
  onClick?: () => void;
}

export default function SessionMemoryCard({ card, onClick }: Props) {
  const [expanded, setExpanded] = useState(false);

  const hasReflection = card.reflection.trim().length > 0;

  return (
    <motion.div
      className={cn(
        "card-lith card-hover overflow-hidden cursor-pointer",
        "transition-colors"
      )}
      onClick={onClick}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      whileTap={{ scale: 0.99 }}
    >
      <div className="flex items-center gap-3 p-3 sm:p-4">
        {/* Book cover */}
        {card.coverImage && (
          <div className="shrink-0 w-10 h-14 rounded-md overflow-hidden shadow-sm border border-border">
            <img
              src={card.coverImage}
              alt={card.bookTitle}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Date row */}
          <p className="text-xs text-muted-foreground mb-0.5">
            {card.date}
          </p>

          {/* Book title */}
          <h3 className="text-sm font-semibold text-foreground truncate">
            {card.bookTitle}
          </h3>

          {/* Stats row */}
          <div className="flex items-center gap-3 mt-1.5">
            <span className="text-xs text-muted-foreground font-medium">
              {card.pagesRead}
            </span>
            {card.duration > 0 && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="size-3" />
                {card.duration}m
              </span>
            )}
            {card.highlights > 0 && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Highlighter className="size-3 text-brand" />
                {card.highlights}
              </span>
            )}
            {card.bookmarks > 0 && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Bookmark className="size-3 text-brand" />
                {card.bookmarks}
              </span>
            )}
          </div>
        </div>

        {/* Right side: sparkle icon for reflection, expand toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          {hasReflection && (
            <Sparkles className="size-4 text-brand" />
          )}
          {hasReflection && (
            <button
              className="p-1 rounded-full text-muted-foreground hover:bg-secondary transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((prev) => !prev);
              }}
              aria-label={expanded ? "Collapse reflection" : "Expand reflection"}
            >
              {expanded ? (
                <ChevronUp className="size-3.5" />
              ) : (
                <ChevronDown className="size-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Expandable reflection */}
      <AnimatePresence>
        {expanded && hasReflection && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-border px-3 sm:px-4 py-2.5 bg-secondary/30">
              <div className="flex items-center gap-1.5 mb-1">
                <Sparkles className="size-3 text-brand" />
                <p className="text-xs font-medium text-muted-foreground">
                  Reflection
                </p>
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed">
                {card.reflection}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
