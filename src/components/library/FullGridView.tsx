import { motion } from "framer-motion";
import type { Book, CategoryConfig } from "@/lib/types";
import { ArrowLeft, BookOpen } from "lucide-react";
import BookCard from "./BookCard";

export default function FullGridView({
  category,
  books,
  onOpen,
  onArchive,
  onDelete,
  onBack,
}: {
  category: CategoryConfig;
  books: Book[];
  onOpen: (id: string) => void;
  onArchive: (id: string, title: string) => void;
  onDelete: (id: string, title: string) => void;
  onBack: () => void;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      {/* Header with back button */}
      <div className="flex items-center gap-3 px-1">
        <button
          onClick={onBack}
          className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
        >
          <ArrowLeft className="size-4" />
          Back to Library
        </button>
      </div>

      <div className="flex items-center gap-2.5 px-1">
        <span className="flex items-center justify-center text-foreground">
          {category.icon}
        </span>
        <h2 className="text-base font-semibold tracking-tight">{category.title}</h2>
        <span className="pill pill-orange tabular-nums">{books.length}</span>
      </div>

      {/* Grid */}
      {books.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <BookOpen className="size-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">{category.emptyMessage}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {books.map((book, i) => (
            <BookCard
              key={book.id}
              book={book}
              index={i}
              variant="grid"
              onOpen={onOpen}
              onArchive={onArchive}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </motion.section>
  );
}

// ═══════════════════════════════════════════════════════════════════
// Reading Debt Quick Bar (Lith style — horizontal pill row)
// ═══════════════════════════════════════════════════════════════════

