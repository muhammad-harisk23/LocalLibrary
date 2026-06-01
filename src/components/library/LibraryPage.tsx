"use client";

import { useState, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { extractPDFInfo } from "@/lib/pdf-utils";
import { savePDFFile } from "@/lib/pdf-db";
import { differenceInDays } from "date-fns";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Grid3X3,
  List,
  Upload,
  BookOpen,
  Trash2,
  Archive,
  MoreVertical,
  FileText,
  CheckCircle2,
  Loader2,
  Pencil,
  Skull,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  Sparkles,
  Clock,
  Wind,
  Heart,
  Eye,
} from "lucide-react";
import type { Book, LibraryFilter } from "@/lib/types";

// ═══════════════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════════════

type CategoryKey = "reading" | "unread" | "finished" | "archived";

interface CategoryConfig {
  key: CategoryKey;
  title: string;
  icon: React.ReactNode;
  emptyMessage: string;
}

const CATEGORIES: CategoryConfig[] = [
  {
    key: "reading",
    title: "Reading Now",
    icon: <BookOpen className="size-4" />,
    emptyMessage: "No books being read",
  },
  {
    key: "unread",
    title: "Up Next",
    icon: <Sparkles className="size-4" />,
    emptyMessage: "Queue is empty - add some books!",
  },
  {
    key: "finished",
    title: "Completed",
    icon: <CheckCircle2 className="size-4" />,
    emptyMessage: "No completed books yet",
  },
  {
    key: "archived",
    title: "Archived",
    icon: <Archive className="size-4" />,
    emptyMessage: "No archived books",
  },
];

const FILTERS: { value: LibraryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "reading", label: "Reading" },
  { value: "finished", label: "Finished" },
  { value: "unread", label: "Unread" },
  { value: "archived", label: "Archived" },
];

// ═══════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════

function getDaysSinceLastRead(timestamp: number): number {
  return differenceInDays(Date.now(), timestamp);
}

function filterBooksBySearch(books: Book[], search: string): Book[] {
  if (!search.trim()) return books;
  const q = search.toLowerCase();
  return books.filter(
    (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
  );
}

// ═══════════════════════════════════════════════════════════════════
// Book Card (Lith style — cover prominent, rounded corners, orange progress)
// ═══════════════════════════════════════════════════════════════════

function BookCard({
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
        <div className="w-full aspect-[2/3] bg-[#F7FAFC] relative overflow-hidden">
          {book.coverImage ? (
            <img
              src={book.coverImage}
              alt={book.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2">
              <FileText className="size-8 text-[#CBD5E0]" />
              <span className="text-[10px] text-[#A0AEC0] font-medium">PDF</span>
            </div>
          )}

          {/* Hover Actions Overlay */}
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="secondary"
                  size="icon"
                  className="size-7 bg-white/90 dark:bg-[#231C18]/90 backdrop-blur-sm rounded-lg shadow-sm"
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
              <span className="text-[10px] text-[#FF6B35] font-semibold tabular-nums mt-0.5 inline-block">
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

function CategoryRow({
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
          <span className="flex items-center justify-center text-[#FF6B35] dark:text-[#FF8C5A]">
            {category.icon}
          </span>
          <h2 className="text-base font-semibold tracking-tight">{category.title}</h2>
          <span className="pill pill-orange tabular-nums">{books.length}</span>
        </div>
        <button
          onClick={onSeeAll}
          className="text-xs font-semibold text-[#FF6B35] dark:text-[#FF8C5A] hover:text-[#E85D2C] dark:hover:text-[#FFB088] transition-colors gap-1 h-8 px-2 inline-flex items-center"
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
              className="absolute left-1 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full bg-white/90 dark:bg-[#231C18]/90 backdrop-blur-sm shadow-sm flex items-center justify-center opacity-0 group-hover/scroll:opacity-100 transition-opacity hover:bg-white dark:hover:bg-[#2D221C]"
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
              className="absolute right-1 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full bg-white/90 dark:bg-[#231C18]/90 backdrop-blur-sm shadow-sm flex items-center justify-center opacity-0 group-hover/scroll:opacity-100 transition-opacity hover:bg-white dark:hover:bg-[#2D221C]"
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

function FullGridView({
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
        <span className="flex items-center justify-center text-[#FF6B35] dark:text-[#FF8C5A]">
          {category.icon}
        </span>
        <h2 className="text-base font-semibold tracking-tight">{category.title}</h2>
        <span className="pill pill-orange tabular-nums">{books.length}</span>
      </div>

      {/* Grid */}
      {books.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <BookOpen className="size-8 text-[#CBD5E0]" />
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

function ReadingDebtBar({
  reading,
  upNext,
  completed,
  archived,
  debt,
}: {
  reading: number;
  upNext: number;
  completed: number;
  archived: number;
  debt: number;
}) {
  const total = reading + upNext + completed + archived;
  if (total === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="flex items-center gap-1.5 flex-wrap px-1"
    >
      {reading > 0 && (
        <span className="pill pill-orange tabular-nums">
          <BookOpen className="size-3" />
          Reading {reading}
        </span>
      )}
      {upNext > 0 && (
        <span className="pill pill-blue tabular-nums">
          <Sparkles className="size-3" />
          Up Next {upNext}
        </span>
      )}
      {completed > 0 && (
        <span className="pill pill-green tabular-nums">
          <CheckCircle2 className="size-3" />
          Completed {completed}
        </span>
      )}
      {archived > 0 && (
        <span className="pill tabular-nums bg-[#F7FAFC] dark:bg-[#2D221C] text-muted-foreground">
          <Archive className="size-3" />
          Archived {archived}
        </span>
      )}
      {debt > 0 && (
        <span className="pill bg-[#FF6B35] text-white tabular-nums">
          <Wind className="size-3" />
          {debt} unread
        </span>
      )}
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// PDF Graveyard Section (Lith style — muted, soft, no heavy borders)
// ═══════════════════════════════════════════════════════════════════

function GraveyardSection({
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
      <div className="h-px bg-[#E2E8F0] dark:bg-[#3D302A] mx-1" />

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
            className="text-xs font-medium h-8 px-3 rounded-xl text-[#FF6B35] dark:text-[#FF8C5A] border-[#FF6B35]/30 dark:border-[#FF8C5A]/30 hover:bg-[#FFF0EB] dark:hover:bg-[#3D2A1E]"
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
                <div className="card-lith p-3 space-y-2.5 transition-colors hover:bg-white dark:hover:bg-[#2D221C]">
                  {/* Book info */}
                  <div className="flex items-start gap-3">
                    <div className="size-10 rounded-xl overflow-hidden bg-[#F7FAFC] dark:bg-[#2D221C] shrink-0">
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="w-full h-full object-cover opacity-60 grayscale"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FileText className="size-4 text-[#CBD5E0] dark:text-[#9A8A82]" />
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
                      className="flex-1 text-[11px] font-medium h-7 px-2 gap-1 rounded-lg text-[#3B82F6] border-[#3B82F6]/30 hover:bg-[#EFF6FF] dark:hover:bg-[#1A2535]"
                    >
                      <Heart className="size-3" />
                      Revive
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onArchive(book.id, book.title)}
                      className="text-[11px] h-7 w-7 p-0 rounded-lg text-[#FF6B35] dark:text-[#FF8C5A] border-[#FF6B35]/30 dark:border-[#FF8C5A]/30 hover:bg-[#FFF0EB] dark:hover:bg-[#3D2A1E]"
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

export default function LibraryPage() {
  // Store
  const books = useAppStore((s) => s.books);
  const libraryFilter = useAppStore((s) => s.libraryFilter);
  const librarySearch = useAppStore((s) => s.librarySearch);
  const libraryView = useAppStore((s) => s.libraryView);
  const setLibraryFilter = useAppStore((s) => s.setLibraryFilter);
  const setLibrarySearch = useAppStore((s) => s.setLibrarySearch);
  const setLibraryView = useAppStore((s) => s.setLibraryView);
  const addBook = useAppStore((s) => s.addBook);
  const deleteBook = useAppStore((s) => s.deleteBook);
  const archiveBook = useAppStore((s) => s.archiveBook);
  const openBook = useAppStore((s) => s.openBook);

  // Computed helpers
  const getReadingNow = useAppStore((s) => s.getReadingNow);
  const getUpNext = useAppStore((s) => s.getUpNext);
  const getCompletedBooks = useAppStore((s) => s.getCompletedBooks);
  const getArchivedBooks = useAppStore((s) => s.getArchivedBooks);
  const getGraveyard = useAppStore((s) => s.getGraveyard);
  const getReadingDebt = useAppStore((s) => s.getReadingDebt);

  // Local state
  const [expandedCategory, setExpandedCategory] = useState<CategoryKey | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Upload dialog state
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingInfo, setPendingInfo] = useState<{
    title: string;
    author: string;
    totalPages: number;
    coverImage: string;
  } | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAuthor, setEditAuthor] = useState("");
  const [extracting, setExtracting] = useState(false);

  // --- Computed data ---
  const readingNow = useMemo(() => getReadingNow(), [books]);
  const upNext = useMemo(() => getUpNext(), [books]);
  const completed = useMemo(() => getCompletedBooks(), [books]);
  const archived = useMemo(() => getArchivedBooks(), [books]);
  const graveyard = useMemo(() => getGraveyard(), [books]);
  const readingDebt = useMemo(() => getReadingDebt(), [books]);

  // Apply search filter to categories
  const filteredReadingNow = useMemo(() => filterBooksBySearch(readingNow, librarySearch), [readingNow, librarySearch]);
  const filteredUpNext = useMemo(() => filterBooksBySearch(upNext, librarySearch), [upNext, librarySearch]);
  const filteredCompleted = useMemo(() => filterBooksBySearch(completed, librarySearch), [completed, librarySearch]);
  const filteredArchived = useMemo(() => filterBooksBySearch(archived, librarySearch), [archived, librarySearch]);

  const categoryBooks: Record<CategoryKey, Book[]> = {
    reading: filteredReadingNow,
    unread: filteredUpNext,
    finished: filteredCompleted,
    archived: filteredArchived,
  };

  // --- Process selected file ---
  const processFile = useCallback(async (file: File) => {
    if (!file || !file.name.endsWith(".pdf")) {
      toast.error("Please select a valid PDF file");
      return;
    }

    setExtracting(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const info = await extractPDFInfo(arrayBuffer, 1, 300, file.name);

      setPendingFile(file);
      setPendingInfo(info);
      setEditTitle(info.title);
      setEditAuthor(info.author || "Unknown Author");
    } catch (err) {
      console.error("Extraction error:", err);
      toast.error("Failed to read PDF. The file may be corrupted.");
      setPendingFile(null);
      setPendingInfo(null);
    } finally {
      setExtracting(false);
    }
  }, []);

  // --- Final upload ---
  const handleConfirmUpload = useCallback(async () => {
    if (!pendingFile || !pendingInfo) return;

    const title = editTitle.trim() || pendingInfo.title;
    if (!title) {
      toast.error("Please enter a book title");
      return;
    }

    setUploading(true);
    try {
      const arrayBuffer = await pendingFile.arrayBuffer();
      const bookId = await addBook(title, editAuthor.trim() || "Unknown Author", pendingInfo.totalPages, pendingInfo.coverImage);
      await savePDFFile(bookId, arrayBuffer);
      toast.success(`"${title}" added to your library`);
      resetUploadDialog();
      setUploadOpen(false);
    } catch (err) {
      console.error("Upload error:", err);
      toast.error("Failed to upload PDF. Please try again.");
    } finally {
      setUploading(false);
    }
  }, [pendingFile, pendingInfo, editTitle, editAuthor, addBook]);

  // --- Reset upload dialog ---
  const resetUploadDialog = useCallback(() => {
    setPendingFile(null);
    setPendingInfo(null);
    setEditTitle("");
    setEditAuthor("");
    setExtracting(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleFileDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      const file = e.dataTransfer.files[0];
      processFile(file);
    },
    [processFile]
  );

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else {
      setDragActive(false);
    }
  }, []);

  const handleDelete = async (id: string, title: string) => {
    await deleteBook(id);
    toast.success(`"${title}" removed from library`);
  };

  const handleArchive = async (id: string, title: string) => {
    await archiveBook(id);
    toast.success(`"${title}" archived`);
  };

  const handleCleanAll = async () => {
    for (const book of graveyard) {
      await archiveBook(book.id);
    }
    toast.success(`${graveyard.length} book${graveyard.length !== 1 ? "s" : ""} archived`);
  };

  // Check if any category is expanded
  const isExpanded = expandedCategory !== null;

  // Get the filtered view based on libraryFilter
  const visibleCategories = useMemo(() => {
    if (libraryFilter === "all") return CATEGORIES;
    return CATEGORIES.filter((c) => c.key === libraryFilter);
  }, [libraryFilter]);

  // --- Empty state check ---
  const totalBooks =
    filteredReadingNow.length +
    filteredUpNext.length +
    filteredCompleted.length +
    filteredArchived.length;

  return (
    <div className="p-5 md:p-8 lg:p-10 max-w-7xl mx-auto space-y-6">
      {/* --- Header --- */}
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-bold tracking-tight">Library</h1>
        <Button
          onClick={() => {
            resetUploadDialog();
            setUploadOpen(true);
          }}
          className="brand-gradient text-white rounded-xl h-10 font-medium text-sm hover:opacity-90 transition-opacity"
        >
          <Plus className="size-4 mr-1.5" />
          Add Book
        </Button>
      </div>

      {/* --- Reading Debt Quick Bar --- */}
      <ReadingDebtBar
        reading={readingNow.length}
        upNext={upNext.length}
        completed={completed.length}
        archived={archived.length}
        debt={readingDebt.debt}
      />

      {/* --- Search + Filter Pills + View Toggle --- */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search bar (search-lith class) */}
        <div className="relative flex-1 search-lith">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search by title or author..."
            value={librarySearch}
            onChange={(e) => setLibrarySearch(e.target.value)}
            className="pl-10 h-10 rounded-[12px] border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Filter Pills — active = brand-gradient, inactive = transparent */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => {
                  setLibraryFilter(f.value);
                  setExpandedCategory(null);
                }}
                className={cn(
                  "text-xs font-medium rounded-full px-3.5 h-8 transition-all duration-200",
                  libraryFilter === f.value
                    ? "brand-gradient text-white shadow-sm"
                    : "text-muted-foreground hover:bg-[#F7FAFC] dark:hover:bg-[#2D221C]"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* View Toggle */}
          <div className="flex bg-[#F7FAFC] dark:bg-[#2D221C] rounded-xl p-0.5">
            <button
              onClick={() => setLibraryView("grid")}
              className={cn(
                "p-2 rounded-lg transition-all duration-150",
                libraryView === "grid"
                  ? "bg-white dark:bg-[#231C18] shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Grid3X3 className="size-3.5" />
            </button>
            <button
              onClick={() => setLibraryView("list")}
              className={cn(
                "p-2 rounded-lg transition-all duration-150",
                libraryView === "list"
                  ? "bg-white dark:bg-[#231C18] shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* --- Content --- */}
      {totalBooks === 0 && !librarySearch && libraryFilter === "all" ? (
        /* Empty state — no books at all */
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-20 gap-4"
        >
          <div className="w-14 h-14 rounded-2xl bg-[#FFF0EB] dark:bg-[#3D2A1E] flex items-center justify-center">
            <BookOpen className="size-6 text-[#FF6B35] dark:text-[#FF8C5A]" />
          </div>
          <div className="text-center space-y-1">
            <h3 className="text-base font-semibold">No books yet</h3>
            <p className="text-muted-foreground text-sm">
              Upload a PDF to get started
            </p>
          </div>
          <Button
            onClick={() => {
              resetUploadDialog();
              setUploadOpen(true);
            }}
            variant="outline"
            className="rounded-xl h-10 font-medium text-sm border-[#FF6B35]/30 text-[#FF6B35] dark:text-[#FF8C5A] hover:bg-[#FFF0EB] dark:hover:bg-[#3D2A1E]"
          >
            <Upload className="size-4 mr-2" />
            Upload PDF
          </Button>
        </motion.div>
      ) : totalBooks === 0 ? (
        /* Empty state — no results */
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-20 gap-4"
        >
          <div className="w-14 h-14 rounded-2xl bg-[#F7FAFC] dark:bg-[#2D221C] flex items-center justify-center">
            <Eye className="size-6 text-muted-foreground/40" />
          </div>
          <div className="text-center space-y-1">
            <h3 className="text-base font-semibold">No matching books</h3>
            <p className="text-muted-foreground text-sm">
              Try adjusting your search or filters
            </p>
          </div>
        </motion.div>
      ) : isExpanded ? (
        /* Expanded category — full grid view */
        <AnimatePresence mode="wait">
          <FullGridView
            key={expandedCategory}
            category={CATEGORIES.find((c) => c.key === expandedCategory)!}
            books={categoryBooks[expandedCategory]}
            onOpen={openBook}
            onArchive={handleArchive}
            onDelete={handleDelete}
            onBack={() => setExpandedCategory(null)}
          />
        </AnimatePresence>
      ) : (
        /* Netflix-style category rows */
        <div className="space-y-8">
          {visibleCategories.map((category) => (
            <CategoryRow
              key={category.key}
              category={category}
              books={categoryBooks[category.key]}
              onOpen={openBook}
              onArchive={handleArchive}
              onDelete={handleDelete}
              onSeeAll={() => setExpandedCategory(category.key)}
            />
          ))}

          {/* PDF Graveyard */}
          <GraveyardSection
            books={filterBooksBySearch(graveyard, librarySearch)}
            onRevive={openBook}
            onArchive={handleArchive}
            onDelete={handleDelete}
            onCleanAll={handleCleanAll}
          />
        </div>
      )}

      {/* --- Upload Dialog (two-step, Lith themed) --- */}
      <Dialog
        open={uploadOpen}
        onOpenChange={(open) => {
          if (!open) resetUploadDialog();
          setUploadOpen(open);
        }}
      >
        <DialogContent
          className="sm:max-w-md rounded-2xl"
          onPointerDownOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Add a book</DialogTitle>
            <DialogDescription className="text-sm">
              Upload a PDF file to add it to your library
            </DialogDescription>
          </DialogHeader>

          {/* Step 1: File selection — drag and drop zone */}
          {!pendingInfo && (
            <div
              className={cn(
                "card-lith border-2 border-dashed rounded-2xl p-10 flex flex-col items-center gap-4 transition-all duration-200",
                dragActive
                  ? "border-[#FF6B35]/40 bg-[#FFF0EB]/50 dark:bg-[#3D2A1E]/50"
                  : extracting
                    ? "border-[#E2E8F0]/60 dark:border-[#3D302A]/60 bg-[#F7FAFC]/30 dark:bg-[#2D221C]/30"
                    : "border-[#E2E8F0] dark:border-[#3D302A] hover:border-[#FF6B35]/30 cursor-pointer"
              )}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleFileDrop}
              onClick={() => !extracting && fileInputRef.current?.click()}
            >
              <div className="w-12 h-12 rounded-xl bg-[#FFF0EB] dark:bg-[#3D2A1E] flex items-center justify-center">
                {extracting ? (
                  <Loader2 className="size-5 text-[#FF6B35] dark:text-[#FF8C5A] animate-spin" />
                ) : (
                  <Upload className="size-5 text-[#FF6B35] dark:text-[#FF8C5A]" />
                )}
              </div>
              <div className="text-center">
                <p className="font-medium text-sm">
                  {extracting
                    ? "Reading PDF..."
                    : dragActive
                      ? "Drop your PDF here"
                      : "Drop your PDF here or tap to browse"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  .pdf files only
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processFile(file);
                }}
              />
            </div>
          )}

          {/* Step 2: Edit details & confirm */}
          {pendingInfo && (
            <div className="space-y-5">
              {/* File info card with cover preview */}
              <div className="card-lith p-4 flex gap-4">
                {/* Cover preview */}
                <div className="w-16 h-20 rounded-xl overflow-hidden bg-[#F7FAFC] dark:bg-[#2D221C] shrink-0">
                  {pendingInfo.coverImage ? (
                    <img
                      src={pendingInfo.coverImage}
                      alt="Cover"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FileText className="size-5 text-[#CBD5E0] dark:text-[#9A8A82]" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-sm font-medium truncate">{pendingFile?.name}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {pendingInfo.totalPages} page{pendingInfo.totalPages !== 1 ? "s" : ""}
                  </p>
                  <p className="text-[11px] text-muted-foreground/70">
                    {pendingInfo.author
                      ? `by ${pendingInfo.author}`
                      : "No author in PDF metadata"}
                  </p>
                </div>
              </div>

              {/* Editable fields */}
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="book-title"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Book title
                  </Label>
                  <div className="search-lith">
                    <Pencil className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground/50" />
                    <Input
                      id="book-title"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Enter book title..."
                      className="pl-9 h-10 rounded-[12px] border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
                      autoFocus
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="book-author"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Author
                  </Label>
                  <div className="search-lith">
                    <Input
                      id="book-author"
                      value={editAuthor}
                      onChange={(e) => setEditAuthor(e.target.value)}
                      placeholder="Enter author name..."
                      className="h-10 rounded-[12px] border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={resetUploadDialog}
                  className="flex-1 rounded-xl h-10 font-medium text-sm"
                >
                  Change file
                </Button>
                <Button
                  onClick={handleConfirmUpload}
                  disabled={uploading || !editTitle.trim()}
                  className="flex-1 brand-gradient text-white rounded-xl h-10 font-medium text-sm hover:opacity-90 transition-opacity"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="size-4 mr-1.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus className="size-4 mr-1.5" />
                      Add to Library
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Mobile spacer */}
      <div className="h-4 lg:hidden" />
    </div>
  );
}
