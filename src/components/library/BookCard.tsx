import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Book } from "@/lib/types";
import { FileText, MoreVertical, BookOpen, Archive, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

export default function BookCard({
  book,
  index,
  onOpen,
  onArchive,
  onDelete,
  variant = "row",
}: {
  book: Book;
  index: number;
  onOpen: (id: string) => void;
  onArchive: (id: string, title: string) => void;
  onDelete: (id: string, title: string) => void;
  variant?: "row" | "grid";
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.05, 0.5),
        ease: "easeOut",
      }}
    >
      <div
        className={cn(
          "card-lith card-hover cursor-pointer overflow-hidden group",
          variant === "row"
            ? "min-w-[160px] w-[160px] sm:min-w-[180px] sm:w-[180px] md:min-w-[200px] md:w-[200px]"
            : ""
        )}
        onClick={() => onOpen(book.id)}
      >
        {/* Cover */}
        <div className="w-full aspect-[2/3] bg-secondary relative overflow-hidden">
          {book.coverImage ? (
            <img
              src={book.coverImage}
              alt={book.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2">
              <FileText className="size-8 text-muted-foreground/50" />
              <span className="text-[10px] text-muted-foreground font-medium">PDF</span>
            </div>
          )}

          {/* Hover Actions Overlay */}
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="secondary"
                  size="icon"
                  className="size-7 bg-secondary/90 rounded-lg shadow-sm"
                >
                  <MoreVertical className="size-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuItem onClick={() => onOpen(book.id)}>
                  <BookOpen className="size-4 mr-2" />
                  Open Book
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onArchive(book.id, book.title)}>
                  <Archive className="size-4 mr-2" />
                  Archive
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDelete(book.id, book.title)} className="text-destructive">
                  <Trash2 className="size-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Progress bar overlay for reading books */}
          {book.status === "reading" && book.progress > 0 && (
            <div className="absolute bottom-0 left-0 right-0 px-2 pb-2 pt-6 bg-gradient-to-t from-black/20 to-transparent">
              <div className="w-full bg-black/20 h-1 rounded-full overflow-hidden">
                <motion.div
                  className="h-full progress-bar-lith"
                  initial={{ width: 0 }}
                  animate={{ width: `${book.progress}%` }}
                  transition={{ duration: 0.6, delay: 0.2 + index * 0.05, ease: "easeOut" }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-3 space-y-1">
          <p className="text-[14px] font-semibold truncate leading-tight">{book.title}</p>
          <p className="text-[12px] text-muted-foreground truncate">{book.author}</p>

          {/* Progress text for reading books */}
          {book.status === "reading" && book.progress > 0 && (
            <div className="pt-1">
              <div className="w-full bg-secondary h-1 rounded-full overflow-hidden">
                <div
                  className="h-full progress-bar-lith"
                  style={{ width: `${book.progress}%` }}
                />
              </div>
              <span className="text-[10px] text-foreground font-semibold tabular-nums mt-0.5 inline-block">
                {book.progress}%
              </span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// Horizontal Scroll Row (Netflix-style, Lith themed)
// ═══════════════════════════════════════════════════════════════════

