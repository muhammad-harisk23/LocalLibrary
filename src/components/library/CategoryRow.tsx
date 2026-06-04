import { useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Book, CategoryConfig } from "@/lib/types";
import { ChevronRight, ChevronLeft } from "lucide-react";
import BookCard from "./BookCard";

export default function CategoryRow({
  category,
  books,
  onOpen,
  onArchive,
  onDelete,
  onSeeAll,
}: {
  category: CategoryConfig;
  books: Book[];
  onOpen: (id: string) => void;
  onArchive: (id: string, title: string) => void;
  onDelete: (id: string, title: string) => void;
  onSeeAll: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  const scroll = useCallback((direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const scrollAmount = scrollRef.current.clientWidth * 0.7;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  }, []);

  if (books.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="space-y-3"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center justify-center text-foreground">
            {category.icon}
          </span>
          <h2 className="text-base font-semibold tracking-tight">{category.title}</h2>
          <span className="pill pill-orange tabular-nums">{books.length}</span>
        </div>
        <button
          onClick={onSeeAll}
          className="text-xs font-semibold text-foreground hover:text-foreground/60 transition-colors gap-1 h-8 px-2 inline-flex items-center"
        >
          See All
          <ChevronRight className="size-3.5" />
        </button>
      </div>

      {/* Horizontal Scroll Container */}
      <div className="relative group/scroll">
        {/* Fade Edges */}
        <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none opacity-0 group-hover/scroll:opacity-100 transition-opacity" />
        <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none opacity-0 group-hover/scroll:opacity-100 transition-opacity" />

        {/* Scroll Buttons */}
        <AnimatePresence>
          {canScrollLeft && (
            <motion.button
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              onClick={() => scroll("left")}
              className="absolute left-1 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full bg-secondary/90 shadow-sm flex items-center justify-center opacity-0 group-hover/scroll:opacity-100 transition-opacity hover:bg-secondary"
            >
              <ChevronLeft className="size-4 text-foreground" />
            </motion.button>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {canScrollRight && (
            <motion.button
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              onClick={() => scroll("right")}
              className="absolute right-1 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full bg-secondary/90 shadow-sm flex items-center justify-center opacity-0 group-hover/scroll:opacity-100 transition-opacity hover:bg-secondary"
            >
              <ChevronRight className="size-4 text-foreground" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Scroll Area */}
        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          className="flex gap-4 overflow-x-auto scrollbar-none pb-2 scroll-smooth"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {books.map((book, i) => (
            <BookCard
              key={book.id}
              book={book}
              index={i}
              variant="row"
              onOpen={onOpen}
              onArchive={onArchive}
              onDelete={onDelete}
            />
          ))}
        </div>
      </div>
    </motion.section>
  );
}

// ═══════════════════════════════════════════════════════════════════
// Full Grid View (expanded category, Lith themed)
// ═══════════════════════════════════════════════════════════════════

