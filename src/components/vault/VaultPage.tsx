"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  BookMarked,
  StickyNote,
  Highlighter,
  Bookmark,
  MessageSquare,
  ChevronDown,
  ChevronRight,
  Sparkles,
  FileText,
} from "lucide-react";
import type { Highlight, Note, Reflection, Bookmark as BookmarkType } from "@/lib/types";

const HIGHLIGHT_COLORS: Record<Highlight["color"], string> = {
  yellow: "#FEF08A",
  green: "#BBF7D0",
  blue: "#BFDBFE",
  pink: "#FBCFE8",
  orange: "#FEDBA9",
  purple: "#DDD6FE",
};

const NOTE_TYPE_CONFIG: Record<Note["type"], { label: string; className: string }> = {
  quick: { label: "Quick", className: "pill" },
  chapter: { label: "Chapter", className: "pill-green pill" },
  idea: { label: "Idea", className: "pill-blue pill" },
  question: { label: "Question", className: "pill-orange pill" },
  thought: { label: "Thought", className: "pill" },
};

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

  const [expandedBooks, setExpandedBooks] = useState<Set<string>>(new Set());

  const vault = useMemo(() => getKnowledgeVault(), [getKnowledgeVault, books, highlights, notes, bookmarks, reflections]);
  const stats = useMemo(() => getLifeArchiveStats(), [getLifeArchiveStats, books, highlights, notes, bookmarks, reflections]);

  const toggleBook = (bookId: string) => {
    setExpandedBooks((prev) => {
      const next = new Set(prev);
      if (next.has(bookId)) {
        next.delete(bookId);
      } else {
        next.add(bookId);
      }
      return next;
    });
  };

  // Get full items for a specific book
  const getBookHighlights = (bookId: string) =>
    highlights.filter((h) => h.bookId === bookId).sort((a, b) => a.pageNumber - b.pageNumber);
  const getBookNotes = (bookId: string) =>
    notes.filter((n) => n.bookId === bookId).sort((a, b) => b.createdAt - a.createdAt);
  const getBookBookmarks = (bookId: string) =>
    bookmarks.filter((b) => b.bookId === bookId).sort((a, b) => a.pageNumber - b.pageNumber);
  const getBookReflections = (bookId: string) =>
    reflections.filter((r) => r.bookId === bookId).sort((a, b) => b.createdAt - a.createdAt);

  const statCards = [
    {
      label: "Notes",
      value: stats.totalNotes,
      icon: StickyNote,
      color: "#5D8E72",
    },
    {
      label: "Highlights",
      value: stats.totalHighlights,
      icon: Highlighter,
      color: "#4A7BA3",
    },
    {
      label: "Bookmarks",
      value: stats.totalBookmarks,
      icon: Bookmark,
      color: "#A38E4A",
    },
    {
      label: "Reflections",
      value: stats.totalReflections,
      icon: MessageSquare,
      color: "#8A6FA3",
    },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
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
        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {statCards.map((stat) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="card-lith card-hover p-4 rounded-xl"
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
                  <stat.icon
                    className="size-3.5"
                    style={{ color: stat.color }}
                  />
                </div>
              </div>
              <p className="text-xl font-bold tabular-nums">{stat.value}</p>
              <p className="text-[11px] font-medium text-muted-foreground mt-0.5">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Books */}
        {vault.length === 0 ? (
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
              <Sparkles className="size-6 text-muted-foreground/40" />
            </div>
            <p className="text-sm font-semibold text-muted-foreground/70">
              Your vault is empty
            </p>
            <p className="text-xs text-muted-foreground/50 mt-1.5 max-w-[280px] mx-auto leading-relaxed">
              Start reading and adding highlights, notes, and bookmarks to build your
              personal knowledge library
            </p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {vault.map((book, index) => {
              const isExpanded = expandedBooks.has(book.bookId);
              const bookObj = books.find((b) => b.id === book.bookId);
              const bookHighlights = getBookHighlights(book.bookId);
              const bookNotes = getBookNotes(book.bookId);
              const bookBookmarks = getBookBookmarks(book.bookId);
              const bookReflections = getBookReflections(book.bookId);

              return (
                <motion.div
                  key={book.bookId}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="card-lith card-hover rounded-xl overflow-hidden"
                >
                  {/* Book Header */}
                  <button
                    className="w-full flex items-center gap-3 p-4 text-left cursor-pointer"
                    onClick={() => toggleBook(book.bookId)}
                  >
                    {/* Cover */}
                    {book.coverImage ? (
                      <img
                        src={book.coverImage}
                        alt={book.bookTitle}
                        className="w-10 h-14 rounded-md object-cover shrink-0 shadow-sm"
                      />
                    ) : (
                      <div className="w-10 h-14 rounded-md shrink-0 flex items-center justify-center bg-muted">
                        <FileText className="size-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {book.bookTitle}
                      </p>
                      {bookObj && (
                        <p className="text-[11px] text-muted-foreground truncate">
                          {bookObj.author}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="pill text-[9px]">{book.notes} Notes</span>
                        <span className="pill text-[9px]">{book.highlights} Highlights</span>
                        <span className="pill text-[9px]">{book.bookmarks} Bookmarks</span>
                        <span className="pill text-[9px]">{book.reflections} Reflections</span>
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="size-4 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                    )}
                  </button>

                  {/* Expanded Content */}
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      transition={{ duration: 0.2 }}
                    >
                      <Separator className="opacity-50" />
                      <div className="p-4">
                        <Tabs defaultValue="highlights" className="w-full">
                          <TabsList className="w-full h-8 bg-muted/50 rounded-lg">
                            <TabsTrigger value="highlights" className="text-[11px] h-7 rounded-md flex-1 gap-1">
                              <Highlighter className="size-3" />
                              Highlights ({bookHighlights.length})
                            </TabsTrigger>
                            <TabsTrigger value="notes" className="text-[11px] h-7 rounded-md flex-1 gap-1">
                              <StickyNote className="size-3" />
                              Notes ({bookNotes.length})
                            </TabsTrigger>
                            <TabsTrigger value="bookmarks" className="text-[11px] h-7 rounded-md flex-1 gap-1">
                              <Bookmark className="size-3" />
                              BM ({bookBookmarks.length})
                            </TabsTrigger>
                            <TabsTrigger value="reflections" className="text-[11px] h-7 rounded-md flex-1 gap-1">
                              <MessageSquare className="size-3" />
                              Ref ({bookReflections.length})
                            </TabsTrigger>
                          </TabsList>

                          <TabsContent value="highlights" className="mt-3">
                            {bookHighlights.length === 0 ? (
                              <p className="text-xs text-muted-foreground/60 text-center py-4">
                                No highlights in this book
                              </p>
                            ) : (
                              <div className="space-y-2 max-h-64 overflow-y-auto">
                                {bookHighlights.map((hl) => (
                                  <div
                                    key={hl.id}
                                    className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-muted/30"
                                  >
                                    <div
                                      className="w-3 h-3 rounded-full shrink-0 mt-1"
                                      style={{ backgroundColor: HIGHLIGHT_COLORS[hl.color] }}
                                    />
                                    <div className="flex-1 min-w-0">
                                      <p className="text-[11px] font-medium leading-relaxed line-clamp-2">
                                        &ldquo;{hl.text}&rdquo;
                                      </p>
                                      <p className="text-[10px] text-muted-foreground/50 mt-0.5 tabular-nums">
                                        Page {hl.pageNumber}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </TabsContent>

                          <TabsContent value="notes" className="mt-3">
                            {bookNotes.length === 0 ? (
                              <p className="text-xs text-muted-foreground/60 text-center py-4">
                                No notes in this book
                              </p>
                            ) : (
                              <div className="space-y-2 max-h-64 overflow-y-auto">
                                {bookNotes.map((note) => {
                                  const config = NOTE_TYPE_CONFIG[note.type];
                                  return (
                                    <div
                                      key={note.id}
                                      className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-muted/30"
                                    >
                                      <span className={cn(config?.className || "pill", "text-[9px] shrink-0 mt-0.5")}>
                                        {config?.label || note.type}
                                      </span>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-[11px] font-medium leading-relaxed line-clamp-3">
                                          {note.text}
                                        </p>
                                        <p className="text-[10px] text-muted-foreground/50 mt-0.5">
                                          Page {note.pageNumber}
                                        </p>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </TabsContent>

                          <TabsContent value="bookmarks" className="mt-3">
                            {bookBookmarks.length === 0 ? (
                              <p className="text-xs text-muted-foreground/60 text-center py-4">
                                No bookmarks in this book
                              </p>
                            ) : (
                              <div className="space-y-2 max-h-64 overflow-y-auto">
                                {bookBookmarks.map((bm) => (
                                  <div
                                    key={bm.id}
                                    className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-muted/30"
                                  >
                                    <div
                                      className="w-3 h-3 rounded-full shrink-0"
                                      style={{ backgroundColor: bm.color }}
                                    />
                                    <div className="flex-1 min-w-0">
                                      <p className="text-[11px] font-medium">
                                        {bm.label || "Untitled bookmark"}
                                      </p>
                                      <p className="text-[10px] text-muted-foreground/50 tabular-nums">
                                        Page {bm.pageNumber}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </TabsContent>

                          <TabsContent value="reflections" className="mt-3">
                            {bookReflections.length === 0 ? (
                              <p className="text-xs text-muted-foreground/60 text-center py-4">
                                No reflections in this book
                              </p>
                            ) : (
                              <div className="space-y-2 max-h-64 overflow-y-auto">
                                {bookReflections.map((ref) => (
                                  <div
                                    key={ref.id}
                                    className="p-2.5 rounded-lg hover:bg-muted/30"
                                  >
                                    <p className="text-[11px] font-medium leading-relaxed italic">
                                      &ldquo;{ref.text}&rdquo;
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </TabsContent>
                        </Tabs>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
