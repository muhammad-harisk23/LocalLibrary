"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { extractPDFInfo } from "@/lib/pdf-utils";
import { savePDFFile } from "@/lib/pdf-db";
import { format } from "date-fns";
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
  Sparkles,
} from "lucide-react";
import type { LibraryFilter } from "@/lib/types";

const FILTERS: { value: LibraryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "reading", label: "Reading" },
  { value: "finished", label: "Finished" },
  { value: "unread", label: "Unread" },
  { value: "archived", label: "Archived" },
];

function formatLastRead(timestamp: number): string {
  return format(new Date(timestamp), "MMM d, yyyy");
}

function getStatusBadge(status: string) {
  switch (status) {
    case "reading":
      return (
        <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[11px] font-semibold">
          Reading
        </Badge>
      );
    case "finished":
      return (
        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[11px] font-semibold">
          <CheckCircle2 className="size-3 mr-1" /> Done
        </Badge>
      );
    case "unread":
      return (
        <Badge variant="secondary" className="text-[11px] font-semibold">
          Unread
        </Badge>
      );
    case "archived":
      return (
        <Badge variant="outline" className="text-[11px] font-semibold">
          Archived
        </Badge>
      );
    default:
      return null;
  }
}

export default function LibraryPage() {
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
  const getFilteredBooks = useAppStore((s) => s.getFilteredBooks);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredBooks = getFilteredBooks();

  const handleUpload = useCallback(
    async (file: File) => {
      if (!file || !file.name.endsWith(".pdf")) {
        toast.error("Please select a valid PDF file");
        return;
      }

      setUploading(true);
      try {
        const arrayBuffer = await file.arrayBuffer();
        const { title, author, totalPages, coverImage } = await extractPDFInfo(arrayBuffer);
        const bookId = await addBook(title, author, totalPages, coverImage);
        await savePDFFile(bookId, arrayBuffer);
        toast.success(`"${title}" added to your library`);
        setUploadOpen(false);
      } catch (err) {
        console.error("Upload error:", err);
        toast.error("Failed to upload PDF. Please try again.");
      } finally {
        setUploading(false);
      }
    },
    [addBook]
  );

  const handleFileDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      const file = e.dataTransfer.files[0];
      handleUpload(file);
    },
    [handleUpload]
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

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* ─── Header ─── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">My Library</h1>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-muted-foreground text-sm">
              {filteredBooks.length} book{filteredBooks.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <Button
          onClick={() => setUploadOpen(true)}
          className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl shadow-md shadow-amber-500/20 h-10 font-semibold"
        >
          <Plus className="size-4 mr-1.5" />
          Add Book
        </Button>
      </div>

      {/* ─── Search & Filters ─── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search books by title or author..."
            value={librarySearch}
            onChange={(e) => setLibrarySearch(e.target.value)}
            className="pl-10 rounded-xl h-11 bg-background border-border/50 focus:border-amber-500/50"
          />
        </div>
        <div className="flex items-center gap-2">
          <ScrollArea className="max-w-[280px]">
            <div className="flex gap-1 bg-muted/50 rounded-xl p-1">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setLibraryFilter(f.value)}
                  className={cn(
                    "px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 whitespace-nowrap",
                    libraryFilter === f.value
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </ScrollArea>
          <div className="flex bg-muted/50 rounded-xl p-1">
            <button
              onClick={() => setLibraryView("grid")}
              className={cn(
                "p-2 rounded-lg transition-all duration-200",
                libraryView === "grid"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Grid3X3 className="size-4" />
            </button>
            <button
              onClick={() => setLibraryView("list")}
              className={cn(
                "p-2 rounded-lg transition-all duration-200",
                libraryView === "list"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ─── Content ─── */}
      {filteredBooks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-20 gap-5"
        >
          <div className="relative">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/25">
              <BookOpen className="size-9 text-white" />
            </div>
            <div className="absolute -inset-3 bg-amber-500/10 rounded-[1.75rem]" />
          </div>
          <div className="text-center">
            <h3 className="text-xl font-bold">
              {librarySearch || libraryFilter !== "all"
                ? "No matching books"
                : "No books yet"}
            </h3>
            <p className="text-muted-foreground text-sm mt-1.5">
              {librarySearch || libraryFilter !== "all"
                ? "Try adjusting your search or filters"
                : "Upload a PDF to get started"}
            </p>
          </div>
          {!librarySearch && libraryFilter === "all" && (
            <Button
              onClick={() => setUploadOpen(true)}
              className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl shadow-md shadow-amber-500/20 h-11 font-semibold"
            >
              <Upload className="size-4 mr-2" />
              Upload PDF
            </Button>
          )}
        </motion.div>
      ) : libraryView === "grid" ? (
        <AnimatePresence>
          <motion.div
            layout
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
          >
            {filteredBooks.map((book) => (
              <motion.div
                key={book.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.25, type: "spring", stiffness: 300, damping: 25 }}
              >
                <Card
                  className="overflow-hidden cursor-pointer border-0 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group"
                  onClick={() => openBook(book.id)}
                >
                  <CardContent className="p-0">
                    <div className="w-full aspect-[3/4] bg-muted/50 relative overflow-hidden">
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
                          <FileText className="size-10 text-muted-foreground/20" />
                        </div>
                      )}
                      {/* Actions overlay */}
                      <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button
                              variant="secondary"
                              size="icon"
                              className="size-8 bg-background/80 backdrop-blur-sm rounded-lg shadow-sm"
                            >
                              <MoreVertical className="size-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenuItem
                              onClick={() => handleArchive(book.id, book.title)}
                              className="text-muted-foreground"
                            >
                              <Archive className="size-4 mr-2" />
                              Archive
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDelete(book.id, book.title)}
                              className="text-destructive"
                            >
                              <Trash2 className="size-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      {book.status === "finished" && (
                        <div className="absolute top-2.5 left-2.5">
                          <CheckCircle2 className="size-5 text-emerald-500 drop-shadow-md" />
                        </div>
                      )}
                    </div>
                    <div className="p-3 space-y-2">
                      <p className="text-sm font-semibold truncate">{book.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{book.author}</p>
                      {book.status === "reading" && (
                        <Progress value={book.progress} className="h-1.5 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-amber-400 [&>div]:to-orange-500 [&>div]:rounded-full" />
                      )}
                      <div className="flex items-center justify-between">
                        {getStatusBadge(book.status)}
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {formatLastRead(book.lastReadAt)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      ) : (
        <ScrollArea className="h-[calc(100vh-18rem)]">
          <div className="space-y-2">
            <AnimatePresence>
              {filteredBooks.map((book) => (
                <motion.div
                  key={book.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card
                    className="cursor-pointer border-0 shadow-sm hover:shadow-md transition-all duration-200 group"
                    onClick={() => openBook(book.id)}
                  >
                    <CardContent className="p-3.5 flex items-center gap-4">
                      {/* Thumbnail */}
                      <div className="w-12 h-16 rounded-xl overflow-hidden bg-muted/50 shrink-0 shadow-sm">
                        {book.coverImage ? (
                          <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
                            <FileText className="size-5 text-muted-foreground/20" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{book.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{book.author}</p>
                        {book.status === "reading" && (
                          <div className="flex items-center gap-2 mt-1.5">
                            <Progress value={book.progress} className="h-1.5 flex-1 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-amber-400 [&>div]:to-orange-500 [&>div]:rounded-full" />
                            <span className="text-xs text-muted-foreground font-medium">{book.progress}%</span>
                          </div>
                        )}
                      </div>

                      {/* Meta */}
                      <div className="flex items-center gap-2 shrink-0">
                        {getStatusBadge(book.status)}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="icon" className="size-8 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                              <MoreVertical className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenuItem
                              onClick={() => handleArchive(book.id, book.title)}
                              className="text-muted-foreground"
                            >
                              <Archive className="size-4 mr-2" />
                              Archive
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDelete(book.id, book.title)}
                              className="text-destructive"
                            >
                              <Trash2 className="size-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </ScrollArea>
      )}

      {/* ─── Upload Dialog ─── */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Add a Book</DialogTitle>
            <DialogDescription>
              Upload a PDF file to add it to your library
            </DialogDescription>
          </DialogHeader>

          <div
            className={cn(
              "relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center gap-5 transition-all duration-300 overflow-hidden",
              dragActive
                ? "border-amber-500 bg-gradient-to-br from-amber-500/10 to-orange-500/5 scale-[1.01]"
                : "border-border/50 hover:border-amber-500/50 hover:bg-muted/30"
            )}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleFileDrop}
            onClick={() => !uploading && fileInputRef.current?.click()}
          >
            {/* Decorative gradient */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl" />

            <div className="relative">
              {uploading ? (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/25">
                  <Loader2 className="size-8 text-white animate-spin" />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/25">
                  <Upload className="size-7 text-white" />
                </div>
              )}
            </div>
            <div className="relative text-center">
              <p className="font-semibold text-base">
                {dragActive ? "Drop PDF here" : "Drag & drop your PDF here"}
              </p>
              <p className="text-xs text-muted-foreground mt-1.5">
                or click to browse files
              </p>
              <div className="flex items-center justify-center gap-1.5 mt-3 text-[11px] text-muted-foreground">
                <Sparkles className="size-3 text-amber-500" />
                <span>Supports .pdf files</span>
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
              }}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Spacer for mobile bottom nav */}
      <div className="h-4 lg:hidden" />
    </div>
  );
}
