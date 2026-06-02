import { motion } from "framer-motion";
import type { Book } from "@/lib/types";
import { Skull, Archive, FileText, Clock, Heart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { differenceInDays } from "date-fns";

function getDaysSinceLastRead(timestamp: number): number {
  return differenceInDays(Date.now(), timestamp);
}

export default function GraveyardSection({
  books,
  onRevive,
  onArchive,
  onDelete,
  onCleanAll,
}: {
  books: Book[];
  onRevive: (id: string) => void;
  onArchive: (id: string, title: string) => void;
  onDelete: (id: string, title: string) => void;
  onCleanAll: () => void;
}) {
  if (books.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="space-y-3"
    >
      {/* Divider */}
      <div className="h-px bg-border mx-1" />

      {/* Wrapper */}
      <div className="card-lith p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Skull className="size-4 text-muted-foreground" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold tracking-tight text-muted-foreground">
                  PDF Graveyard
                </h2>
                <span className="pill pill-orange tabular-nums">{books.length} books</span>
              </div>
              <p className="text-[11px] text-muted-foreground/70 mt-0.5">
                Not opened for 90+ days
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onCleanAll}
            className="text-xs font-medium h-8 px-3 rounded-xl text-foreground border-border hover:bg-muted"
          >
            <Archive className="size-3 mr-1.5" />
            Archive All
          </Button>
        </div>

        {/* Horizontal scroll of dead PDFs */}
        <div
          className="flex gap-3 overflow-x-auto pb-1"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {books.map((book, i) => {
            const daysAgo = getDaysSinceLastRead(book.lastReadAt);
            return (
              <motion.div
                key={book.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: i * 0.06 }}
                className="min-w-[220px] w-[220px] shrink-0"
              >
                <div className="card-lith p-3 space-y-2.5 transition-colors hover:bg-secondary">
                  {/* Book info */}
                  <div className="flex items-start gap-3">
                    <div className="size-10 rounded-xl overflow-hidden bg-secondary shrink-0">
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="w-full h-full object-cover opacity-60 grayscale"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FileText className="size-4 text-muted-foreground/50" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-medium truncate leading-tight text-muted-foreground">
                        {book.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground/60 truncate">{book.author}</p>
                    </div>
                  </div>

                  {/* Days counter */}
                  <div className="flex items-center gap-1.5">
                    <Clock className="size-3 text-muted-foreground/40" />
                    <span className="text-[11px] font-medium text-muted-foreground/60 tabular-nums">
                      {daysAgo} days ago
                    </span>
                  </div>

                  {/* Action buttons */}
                  <div className="flex gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onRevive(book.id)}
                      className="flex-1 text-[11px] font-medium h-7 px-2 gap-1 rounded-lg text-[#7BAF8E] border-[#7BAF8E]/30 hover:bg-[#7BAF8E]/10"
                    >
                      <Heart className="size-3" />
                      Revive
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onArchive(book.id, book.title)}
                      className="text-[11px] h-7 w-7 p-0 rounded-lg text-foreground border-border hover:bg-muted"
                    >
                      <Archive className="size-3" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onDelete(book.id, book.title)}
                      className="text-[11px] h-7 w-7 p-0 rounded-lg text-destructive/60 border-destructive/20 hover:bg-destructive/5 hover:text-destructive"
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
}

// ═══════════════════════════════════════════════════════════════════
// Main Library Page
// ═══════════════════════════════════════════════════════════════════

