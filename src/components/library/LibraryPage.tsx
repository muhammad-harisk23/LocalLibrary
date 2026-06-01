"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { getPDFMetadata, generateThumbnail } from "@/lib/pdf-utils";
import { savePDFFile } from "@/lib/pdf-db";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Grid3X3,
  List,
  Filter,
  Upload,
  BookOpen,
  Trash2,
  Archive,
  MoreVertical,
  FileText,
  CheckCircle2,
  Loader2,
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
      return <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">Reading</Badge>;
    case "finished":
      return <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"><CheckCircle2 className="size-3 mr-1" /> Done</Badge>;
    case "unread":
      return <Badge variant="secondary">Unread</Badge>;
    case "archived":
      return <Badge variant="outline">Archived</Badge>;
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
        const { title, author, totalPages } = await getPDFMetadata(arrayBuffer);
        const coverImage = await generateThumbnail(arrayBuffer);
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
    <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">My Library</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {filteredBooks.length} book{filteredBooks.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button
          onClick={() => setUploadOpen(true)}
          className="bg-amber-500 hover:bg-amber-600 text-white"
        >
          <Plus className="size-4 mr-1" />
          Add Book
        </Button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search books..."
            value={librarySearch}
            onChange={(e) => setLibrarySearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-muted rounded-lg p-0.5">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setLibraryFilter(f.value)}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                  libraryFilter === f.value
                    ? "bg-background shadow-sm text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setLibraryView(libraryView === "grid" ? "list" : "grid")}
          >
            {libraryView === "grid" ? <List className="size-4" /> : <Grid3X3 className="size-4" />}
          </Button>
        </div>
      </div>

      {/* Content */}
      {filteredBooks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-16 gap-4"
        >
          <div className="w-20 h-20 rounded-2xl bg-muted flex items-center justify-center">
            <BookOpen className="size-10 text-muted-foreground/40" />
          </div>
          <div className="text-center">
            <h3 className="text-lg font-semibold">
              {librarySearch || libraryFilter !== "all"
                ? "No matching books"
                : "Your library is empty"}
            </h3>
            <p className="text-muted-foreground text-sm mt-1">
              {librarySearch || libraryFilter !== "all"
                ? "Try adjusting your search or filters"
                : "Upload a PDF to get started"}
            </p>
          </div>
          {!librarySearch && libraryFilter === "all" && (
            <Button
              onClick={() => setUploadOpen(true)}
              className="bg-amber-500 hover:bg-amber-600 text-white"
            >
              <Upload className="size-4 mr-2" />
              Upload PDF
            </Button>
          )}
        </motion.div>
      ) : libraryView === "grid" ? (
        <LayoutGroup>
          <motion.div
            layout
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
          >
            <AnimatePresence>
              {filteredBooks.map((book) => (
                <motion.div
                  key={book.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card
                    className="overflow-hidden cursor-pointer hover:shadow-lg transition-all group"
                    onClick={() => openBook(book.id)}
                  >
                    <CardContent className="p-0">
                      <div className="w-full aspect-[3/4] bg-muted relative overflow-hidden">
                        {book.coverImage ? (
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <FileText className="size-10 text-muted-foreground/30" />
                          </div>
                        )}
                        {/* Actions overlay */}
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button
                                variant="secondary"
                                size="icon"
                                className="size-8 bg-background/80 backdrop-blur-sm"
                              >
                                <MoreVertical className="size-3" />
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
                          <div className="absolute top-2 left-2">
                            <CheckCircle2 className="size-5 text-emerald-500 drop-shadow" />
                          </div>
                        )}
                      </div>
                      <div className="p-3 space-y-2">
                        <p className="text-sm font-medium truncate">{book.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{book.author}</p>
                        {book.status === "reading" && (
                          <Progress value={book.progress} className="h-1.5 [&>div]:bg-amber-500" />
                        )}
                        <div className="flex items-center justify-between">
                          {getStatusBadge(book.status)}
                          <span className="text-[10px] text-muted-foreground">
                            {formatLastRead(book.lastReadAt)}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </LayoutGroup>
      ) : (
        <ScrollArea className="h-[calc(100vh-16rem)]">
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
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => openBook(book.id)}
                  >
                    <CardContent className="p-3 flex items-center gap-4">
                      {/* Thumbnail */}
                      <div className="w-12 h-16 rounded-lg overflow-hidden bg-muted shrink-0">
                        {book.coverImage ? (
                          <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <FileText className="size-5 text-muted-foreground/30" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{book.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{book.author}</p>
                        {book.status === "reading" && (
                          <div className="flex items-center gap-2 mt-1">
                            <Progress value={book.progress} className="h-1 flex-1 [&>div]:bg-amber-500" />
                            <span className="text-xs text-muted-foreground">{book.progress}%</span>
                          </div>
                        )}
                      </div>

                      {/* Meta */}
                      <div className="flex items-center gap-2 shrink-0">
                        {getStatusBadge(book.status)}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="icon" className="size-8">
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

      {/* Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add a Book</DialogTitle>
            <DialogDescription>
              Upload a PDF file to add it to your library
            </DialogDescription>
          </DialogHeader>

          <div
            className={cn(
              "border-2 border-dashed rounded-xl p-8 flex flex-col items-center gap-4 transition-colors",
              dragActive
                ? "border-amber-500 bg-amber-500/5"
                : "border-muted-foreground/25 hover:border-amber-500/50"
            )}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleFileDrop}
          >
            {uploading ? (
              <>
                <Loader2 className="size-10 text-amber-500 animate-spin" />
                <p className="text-sm text-muted-foreground">Processing PDF...</p>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center">
                  <Upload className="size-8 text-amber-500" />
                </div>
                <div className="text-center">
                  <p className="font-medium">Drop PDF here or click to browse</p>
                  <p className="text-xs text-muted-foreground mt-1">Supports .pdf files</p>
                </div>
              </>
            )}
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
            {!uploading && (
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                Select File
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Spacer for mobile bottom nav */}
      <div className="h-4 lg:hidden" />
    </div>
  );
}
