"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";
import type { Highlight, Note } from "@/lib/types";
import {
  BookMarked,
  StickyNote,
  Highlighter,
  Bookmark,
  MessageSquare,
  FileText,
  Trash2,
  BookOpen,
  Clock,
  Search,
  X,
} from "lucide-react";

// ─── Highlight color map for swatches ───
const HIGHLIGHT_COLORS: Record<Highlight["color"], string> = {
  yellow: "#FFE53C",
  green: "#50DC78",
  blue: "#46A0FF",
  pink: "#FF69B4",
  orange: "#FFAA32",
  purple: "#AA82FF",
};

const NOTE_TYPE_CONFIG: Record<Note["type"], { label: string; className: string }> = {
  quick: { label: "Quick", className: "pill" },
  chapter: { label: "Chapter", className: "pill-green pill" },
  idea: { label: "Idea", className: "pill-blue pill" },
  question: { label: "Question", className: "pill-orange pill" },
  thought: { label: "Thought", className: "pill" },
};

// ─── Type for unified feed items ───
// Note: item.type uses PLURAL names to match VaultTab values so filtering works cleanly
type VaultItem = {
  id: string;
  type: "highlights" | "notes" | "bookmarks" | "reflections";
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  coverImage: string;
  pageNumber: number;
  createdAt: number;
  preview: string;
  // Type-specific data
  highlightColor?: Highlight["color"];
  /** Note directly attached to the annotation (Kindle/Moon Reader style) */
  highlightNote?: string;
  noteType?: Note["type"];
  bookmarkColor?: string;
  bookmarkLabel?: string;
};

type VaultTab = "all" | "highlights" | "notes" | "bookmarks" | "reflections";

// ═══════════════════════════════════════════════════════════════════
// ─── Item Card Component ───
// ═══════════════════════════════════════════════════════════════════
function VaultItemCard({
  item,
  isDark,
  onOpen,
  onDelete,
}: {
  item: VaultItem;
  isDark: boolean;
  onOpen: (bookId: string, page: number, item?: VaultItem) => void;
  onDelete: (id: string, type: VaultItem["type"]) => void;
}) {
  const typeConfig = {
    highlights: {
      icon: Highlighter,
      color: HIGHLIGHT_COLORS[item.highlightColor || "yellow"],
      label: "Highlight",
      badgeBg: isDark ? "rgba(255,229,60,0.15)" : "rgba(255,229,60,0.2)",
    },
    notes: {
      icon: StickyNote,
      color: "#7BAF8E",
      label: item.noteType ? (NOTE_TYPE_CONFIG[item.noteType]?.label || item.noteType) : "Note",
      badgeBg: isDark ? "rgba(123,175,142,0.15)" : "rgba(123,175,142,0.12)",
    },
    bookmarks: {
      icon: Bookmark,
      color: item.bookmarkColor || "#eab308",
      label: "Bookmark",
      badgeBg: isDark ? "rgba(234,179,8,0.15)" : "rgba(234,179,8,0.12)",
    },
    reflections: {
      icon: MessageSquare,
      color: "#8A6FA3",
      label: "Reflection",
      badgeBg: isDark ? "rgba(138,111,163,0.15)" : "rgba(138,111,163,0.1)",
    },
  };

  const tc = typeConfig[item.type];
  const Icon = tc.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }}
      transition={{ type: "spring", damping: 22, stiffness: 280 }}
      className="card-lith-vault overflow-hidden"
    >
      <div className="flex items-start gap-3 p-3 sm:p-4">
        {/* Book cover thumbnail */}
        {item.coverImage ? (
          <img
            src={item.coverImage}
            alt={item.bookTitle}
            className="w-9 h-[50px] rounded-md object-cover shrink-0 shadow-sm"
          />
        ) : (
          <div className="w-9 h-[50px] rounded-md shrink-0 flex items-center justify-center bg-muted">
            <FileText className="size-3.5 text-muted-foreground" />
          </div>
        )}

        <div className="flex-1 min-w-0">
          {/* Top row: Book name + author + type badge */}
          <div className="flex items-center gap-2 flex-wrap mb-0.5">
            <p className="text-[12px] font-semibold text-foreground truncate max-w-[130px] sm:max-w-[200px]">
              {item.bookTitle}
            </p>
            <span className="text-[10px] text-muted-foreground/60 truncate max-w-[80px] sm:max-w-[120px]">
              {item.bookAuthor}
            </span>
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold"
              style={{ backgroundColor: tc.badgeBg, color: tc.color }}
            >
              <Icon className="size-2.5" />
              {tc.label}
            </span>
          </div>

          {/* Preview text */}
          {item.type === "highlights" && item.highlightColor ? (
            <div
              className="rounded-md px-2 py-1.5 mb-1.5"
              style={{
                backgroundColor: isDark
                  ? `${HIGHLIGHT_COLORS[item.highlightColor]}15`
                  : `${HIGHLIGHT_COLORS[item.highlightColor]}25`,
                borderLeft: `3px solid ${HIGHLIGHT_COLORS[item.highlightColor]}`,
              }}
            >
              <p className="text-[12px] leading-relaxed text-foreground/90 line-clamp-2">
                &ldquo;{item.preview}&rdquo;
              </p>
              {item.highlightNote && (
                <p
                  className="text-[11px] leading-relaxed text-foreground/70 mt-1 pt-1 line-clamp-2"
                  style={{
                    borderTop: `1px solid ${isDark
                      ? `${HIGHLIGHT_COLORS[item.highlightColor]}30`
                      : `${HIGHLIGHT_COLORS[item.highlightColor]}40`}`,
                  }}
                >
                  <span className="text-[9px] font-semibold opacity-60">note — </span>
                  {item.highlightNote}
                </p>
              )}
            </div>
          ) : item.type === "notes" ? (
            <div className="mb-1.5 px-2 py-1.5 rounded-md bg-muted/40">
              <p className="text-[12px] leading-relaxed text-foreground/90 line-clamp-3">
                {item.preview}
              </p>
            </div>
          ) : item.type === "bookmarks" ? (
            <p className="text-[12px] font-medium text-foreground/70 mb-1.5 truncate">
              {item.bookmarkLabel || "Untitled bookmark"}
            </p>
          ) : (
            <div className="mb-1.5 px-2 py-1.5 rounded-md" style={{ backgroundColor: isDark ? "rgba(138,111,163,0.06)" : "rgba(138,111,163,0.04)" }}>
              <p className="text-[12px] leading-relaxed italic text-foreground/80 line-clamp-2">
                &ldquo;{item.preview}&rdquo;
              </p>
            </div>
          )}

          {/* Meta row: Page + Date — hide page for reflections (session-level) */}
          <div className="flex items-center gap-2 flex-wrap">
            {item.type !== "reflections" && (
              <>
                <span className="text-[10px] font-semibold text-muted-foreground/70 tabular-nums">
                  Page {item.pageNumber}
                </span>
                <span className="text-[10px] text-muted-foreground/40">·</span>
              </>
            )}
            <span className="text-[10px] text-muted-foreground/50 flex items-center gap-1">
              <Clock className="size-2.5" />
              {format(item.createdAt, "MMM d, h:mm a")}
            </span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col gap-1 shrink-0 pt-0.5">
          <Button
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(item.bookId, item.pageNumber, item);
            }}
            className="h-7 text-[10px] font-semibold rounded-lg px-2 brand-gradient gap-1 whitespace-nowrap"
          >
            <BookOpen className="size-3" />
            <span className="hidden sm:inline">Open</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item.id, item.type);
            }}
            className="size-7 rounded-lg text-destructive/60 hover:text-destructive hover:bg-destructive/5 opacity-60 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
          >
            <Trash2 className="size-3" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// ─── Main Vault Page ───
// ═══════════════════════════════════════════════════════════════════
export default function VaultPage() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const books = useAppStore((s) => s.books);
  const highlights = useAppStore((s) => s.highlights);
  const notes = useAppStore((s) => s.notes);
  const bookmarks = useAppStore((s) => s.bookmarks);
  const reflections = useAppStore((s) => s.reflections);
  const getKnowledgeVault = useAppStore((s) => s.getKnowledgeVault);
  const getLifeArchiveStats = useAppStore((s) => s.getLifeArchiveStats);
  const deleteHighlight = useAppStore((s) => s.deleteHighlight);
  const deleteNote = useAppStore((s) => s.deleteNote);
  const removeBookmark = useAppStore((s) => s.removeBookmark);
  const deleteReflection = useAppStore((s) => s.deleteReflection);
  const openBookAtPage = useAppStore((s) => s.openBookAtPage);
  const setFocusHighlightId = useAppStore((s) => s.setFocusHighlightId);

  const [activeTab, setActiveTab] = useState<VaultTab>("all");
  const [selectedBookId, setSelectedBookId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const vault = useMemo(() => getKnowledgeVault(), [getKnowledgeVault, books, highlights, notes, bookmarks, reflections]);
  const stats = useMemo(() => getLifeArchiveStats(), [getLifeArchiveStats, books, highlights, notes, bookmarks, reflections]);

  // Build a book lookup map for fast access
  const bookMap = useMemo(() => {
    const map = new Map(books.map((b) => [b.id, b]));
    return map;
  }, [books]);

  // ─── Build unified feed of all vault items ───
  const allItems = useMemo((): VaultItem[] => {
    const items: VaultItem[] = [];

    for (const hl of highlights) {
      const book = bookMap.get(hl.bookId);
      if (!book) continue;
      items.push({
        id: hl.id,
        type: "highlights",
        bookId: hl.bookId,
        bookTitle: book.title,
        bookAuthor: book.author,
        coverImage: book.coverImage,
        pageNumber: hl.pageNumber,
        createdAt: hl.createdAt,
        preview: hl.text,
        highlightColor: hl.color,
        highlightNote: hl.note,
      });
    }

    for (const note of notes) {
      const book = bookMap.get(note.bookId);
      if (!book) continue;
      items.push({
        id: note.id,
        type: "notes",
        bookId: note.bookId,
        bookTitle: book.title,
        bookAuthor: book.author,
        coverImage: book.coverImage,
        pageNumber: note.pageNumber,
        createdAt: note.createdAt,
        preview: note.text,
        noteType: note.type,
      });
    }

    for (const bm of bookmarks) {
      const book = bookMap.get(bm.bookId);
      if (!book) continue;
      items.push({
        id: bm.id,
        type: "bookmarks",
        bookId: bm.bookId,
        bookTitle: book.title,
        bookAuthor: book.author,
        coverImage: book.coverImage,
        pageNumber: bm.pageNumber,
        createdAt: bm.createdAt,
        preview: bm.label || `Page ${bm.pageNumber}`,
        bookmarkColor: bm.color,
        bookmarkLabel: bm.label,
      });
    }

    for (const ref of reflections) {
      const book = bookMap.get(ref.bookId);
      if (!book) continue;
      items.push({
        id: ref.id,
        type: "reflections",
        bookId: ref.bookId,
        bookTitle: book.title,
        bookAuthor: book.author,
        coverImage: book.coverImage,
        pageNumber: 0, // Reflections aren't page-specific
        createdAt: ref.createdAt,
        preview: ref.text,
      });
    }

    return items.sort((a, b) => b.createdAt - a.createdAt);
  }, [highlights, notes, bookmarks, reflections, bookMap]);

  // ─── Filter items based on active tab, book, and search ───
  const filteredItems = useMemo(() => {
    let items = allItems;

    // Tab filter
    if (activeTab !== "all") {
      items = items.filter((item) => item.type === activeTab);
    }

    // Book filter
    if (selectedBookId !== "all") {
      items = items.filter((item) => item.bookId === selectedBookId);
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(
        (item) =>
          item.preview.toLowerCase().includes(q) ||
          item.bookTitle.toLowerCase().includes(q) ||
          item.bookAuthor.toLowerCase().includes(q)
      );
    }

    return items;
  }, [allItems, activeTab, selectedBookId, searchQuery]);

  // ─── Books that have vault items (for filter dropdown) ───
  const booksWithItems = useMemo(() => {
    const bookIds = new Set(allItems.map((item) => item.bookId));
    return books.filter((b) => bookIds.has(b.id));
  }, [allItems, books]);

  // ─── Delete handlers ───
  const handleDelete = useCallback(async (id: string, type: VaultItem["type"]) => {
    if (type === "highlights") await deleteHighlight(id);
    else if (type === "notes") await deleteNote(id);
    else if (type === "bookmarks") await removeBookmark(id);
    else if (type === "reflections") await deleteReflection(id);
  }, [deleteHighlight, deleteNote, removeBookmark, deleteReflection]);

  // ─── Open in reader handler ───
  // For reflections (page=0), navigate to the book's currentPage instead
  const handleOpenInReader = useCallback(async (bookId: string, page: number, item?: VaultItem) => {
    if (page <= 0) {
      const book = bookMap.get(bookId);
      page = book?.currentPage || 1;
    }
    // Set focus highlight ID so the reader can flash the annotation
    if (item?.type === "highlights") {
      setFocusHighlightId(item.id);
    }
    await openBookAtPage(bookId, Math.max(1, page));
  }, [bookMap, openBookAtPage, setFocusHighlightId]);

  // ─── Stat cards (existing) ───
  const statCards = [
    { label: "Notes", value: stats.totalNotes, icon: StickyNote, color: "#5D8E72" },
    { label: "Highlights", value: stats.totalHighlights, icon: Highlighter, color: "#4A7BA3" },
    { label: "Bookmarks", value: stats.totalBookmarks, icon: Bookmark, color: "#A38E4A" },
    { label: "Reflections", value: stats.totalReflections, icon: MessageSquare, color: "#8A6FA3" },
  ];

  // ─── Tab config ───
  const tabs: { key: VaultTab; label: string; count: number }[] = [
    { key: "all", label: "All Items", count: allItems.length },
    { key: "highlights", label: "Highlights", count: stats.totalHighlights },
    { key: "notes", label: "Notes", count: stats.totalNotes },
    { key: "bookmarks", label: "Bookmarks", count: stats.totalBookmarks },
    { key: "reflections", label: "Reflections", count: stats.totalReflections },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ── */}
      <div className="px-5 pt-6 pb-4">
        <div className="flex items-center gap-3 mb-1">
          <div
            className="size-9 rounded-xl flex items-center justify-center"
            style={{
              backgroundColor: isDark
                ? "rgba(123,175,142,0.15)"
                : "rgba(93,142,114,0.1)",
            }}
          >
            <BookMarked className="size-4.5" style={{ color: "#7BAF8E" }} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Knowledge Vault</h1>
            <p className="text-sm text-muted-foreground">
              Your personal library of insights
            </p>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1 px-5 pb-8">
        {/* ── Insight Summary ── */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-lith rounded-xl p-4 mb-4"
          style={{
            backgroundColor: isDark
              ? "rgba(123,175,142,0.08)"
              : "rgba(93,142,114,0.04)",
            borderColor: isDark
              ? "rgba(123,175,142,0.15)"
              : "rgba(93,142,114,0.1)",
          }}
        >
          <div className="flex items-center gap-3">
            <BookMarked className="size-5" style={{ color: "#7BAF8E" }} />
            <div>
              <p className="text-xs font-semibold text-foreground">
                {stats.totalHighlights + stats.totalNotes + stats.totalBookmarks + stats.totalReflections} insights captured
              </p>
              <p className="text-[11px] text-muted-foreground/70 mt-0.5">
                Across {vault.length} book{vault.length !== 1 ? "s" : ""} · Reading since {stats.readingSince}
              </p>
            </div>
          </div>
        </motion.div>

        {/* ── Stats Grid ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          {statCards.map((stat) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="card-lith-stat p-4"
            >
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="size-7 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: isDark
                      ? `${stat.color}20`
                      : `${stat.color}15`,
                  }}
                >
                  <stat.icon className="size-3.5" style={{ color: stat.color }} />
                </div>
              </div>
              <p className="text-xl font-bold tabular-nums">{stat.value}</p>
              <p className="text-[11px] font-medium text-muted-foreground mt-0.5">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>

        {/* ── Tab Navigation — wraps instead of scrolling ── */}
        <div className="flex flex-wrap items-center gap-1.5 mb-4">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "text-xs font-semibold rounded-full px-3 h-7 sm:px-3.5 sm:h-8 transition-all duration-200 whitespace-nowrap",
                activeTab === tab.key
                  ? "bg-[#7BAF8E] text-white shadow-sm"
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              {tab.label}
              <span className="ml-1 opacity-70 tabular-nums">({tab.count})</span>
            </button>
          ))}
        </div>

        {/* ── Filter Row — stacks vertically on small screens ── */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-4">
          {/* Book filter */}
          <select
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
            className={cn(
              "h-9 rounded-xl text-xs font-semibold px-3 border transition-colors appearance-none cursor-pointer",
              "bg-transparent text-foreground",
              "border-border hover:border-muted-foreground/30 focus:outline-none focus:ring-1 focus:ring-[#7BAF8E]"
            )}
          >
            <option value="all">All Books</option>
            {booksWithItems.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>

          {/* Search */}
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground/60" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search insights..."
              className="pl-8 h-9 rounded-xl text-xs border-border bg-transparent focus-visible:ring-1 focus-visible:ring-[#7BAF8E]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        </div>

        {/* ── Items List ── */}
        {filteredItems.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-lith rounded-xl p-8 text-center"
          >
            <div
              className="size-14 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{
                backgroundColor: isDark
                  ? "rgba(255,255,255,0.05)"
                  : "rgba(0,0,0,0.03)",
              }}
            >
              <BookMarked className="size-6 text-muted-foreground/40" />
            </div>
            <p className="text-sm font-semibold text-muted-foreground/70">
              {searchQuery || selectedBookId !== "all"
                ? "No matching results"
                : activeTab === "all"
                  ? "Your vault is empty"
                  : `No ${tabs.find((t) => t.key === activeTab)?.label.toLowerCase() || "items"} yet`}
            </p>
            <p className="text-xs text-muted-foreground/50 mt-1.5 max-w-[280px] mx-auto leading-relaxed">
              {searchQuery || selectedBookId !== "all"
                ? "Try adjusting your filters or search terms"
                : "Start reading and adding highlights, notes, and bookmarks to build your personal knowledge library"}
            </p>
          </motion.div>
        ) : (
          <motion.div layout className="space-y-2.5">
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item) => (
                <VaultItemCard
                  key={`${item.type}-${item.id}`}
                  item={item}
                  isDark={isDark}
                  onOpen={handleOpenInReader}
                  onDelete={handleDelete}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </ScrollArea>
    </div>
  );
}
