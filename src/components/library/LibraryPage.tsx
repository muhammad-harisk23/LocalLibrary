"use client";

import { useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { Separator } from "@/components/ui/separator";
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
  Pencil,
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
        <Badge variant="secondary" className="text-[11px] font-medium">
          Reading
        </Badge>
      );
    case "finished":
      return (
        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[11px] font-medium">
          <CheckCircle2 className="size-3 mr-1" /> Done
        </Badge>
      );
    case "unread":
      return (
        <Badge variant="outline" className="text-[11px] font-medium">
          Unread
        </Badge>
      );
    case "archived":
      return (
        <Badge variant="outline" className="text-[11px] font-medium text-muted-foreground">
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

  // Upload dialog state — two-step: select file → edit details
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

  const filteredBooks = getFilteredBooks();

  // ─── Process selected file: extract info and show edit form ───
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

  // ─── Final upload: save with user-edited name ───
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

  // ─── Reset upload dialog state ───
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

  return (
    <div className="p-5 md:p-8 lg:p-10 max-w-6xl mx-auto space-y-6">
      {/* ─── Header ─── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tighter">Library</h1>
          <p className="text-muted-foreground text-sm font-medium mt-0.5">
            {filteredBooks.length} book{filteredBooks.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button
          onClick={() => { resetUploadDialog(); setUploadOpen(true); }}
          className="rounded-xl h-10 font-medium text-sm"
        >
          <Plus className="size-4 mr-1.5" />
          Add book
        </Button>
      </div>

      {/* ─── Search & Filters ─── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search by title or author..."
            value={librarySearch}
            onChange={(e) => setLibrarySearch(e.target.value)}
            className="pl-10 rounded-xl h-10 bg-card border-border/60"
          />
        </div>
        <div className="flex items-center gap-2">
          <Tabs value={libraryFilter} onValueChange={(v) => setLibraryFilter(v as LibraryFilter)}>
            <TabsList className="rounded-xl h-10">
              {FILTERS.map((f) => (
                <TabsTrigger key={f.value} value={f.value} className="text-xs font-medium rounded-lg px-3">
                  {f.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex border border-border/60 rounded-xl p-0.5">
            <button
              onClick={() => setLibraryView("grid")}
              className={cn(
                "p-2 rounded-lg transition-colors duration-150",
                libraryView === "grid"
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Grid3X3 className="size-3.5" />
            </button>
            <button
              onClick={() => setLibraryView("list")}
              className={cn(
                "p-2 rounded-lg transition-colors duration-150",
                libraryView === "list"
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ─── Content ─── */}
      {filteredBooks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 gap-4"
        >
          <div className="w-14 h-14 rounded-2xl bg-muted/60 flex items-center justify-center">
            <BookOpen className="size-6 text-muted-foreground/40" />
          </div>
          <div className="text-center space-y-1">
            <h3 className="text-base font-semibold">
              {librarySearch || libraryFilter !== "all"
                ? "No matching books"
                : "No books yet"}
            </h3>
            <p className="text-muted-foreground text-sm">
              {librarySearch || libraryFilter !== "all"
                ? "Try adjusting your search or filters"
                : "Upload a PDF to get started"}
            </p>
          </div>
          {!librarySearch && libraryFilter === "all" && (
            <Button
              onClick={() => { resetUploadDialog(); setUploadOpen(true); }}
              variant="outline"
              className="rounded-xl h-10 font-medium text-sm"
            >
              <Upload className="size-4 mr-2" />
              Upload PDF
            </Button>
          )}
        </motion.div>
      ) : libraryView === "grid" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredBooks.map((book) => (
            <Card
              key={book.id}
              className="overflow-hidden cursor-pointer border border-border/60 bg-card/70 backdrop-blur-sm transition-shadow duration-200 hover:shadow-sm group"
              onClick={() => openBook(book.id)}
            >
              <CardContent className="p-0">
                <div className="w-full aspect-[3/4] bg-muted/60 relative overflow-hidden">
                  {book.coverImage ? (
                    <img
                      src={book.coverImage}
                      alt={book.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FileText className="size-8 text-muted-foreground/15" />
                    </div>
                  )}
                  {/* Actions */}
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="secondary"
                          size="icon"
                          className="size-7 bg-background/80 backdrop-blur-sm rounded-md shadow-sm"
                        >
                          <MoreVertical className="size-3" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenuItem onClick={() => handleArchive(book.id, book.title)}>
                          <Archive className="size-4 mr-2" />
                          Archive
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDelete(book.id, book.title)} className="text-destructive">
                          <Trash2 className="size-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  {book.status === "finished" && (
                    <div className="absolute top-2 left-2">
                      <CheckCircle2 className="size-4 text-emerald-500" />
                    </div>
                  )}
                </div>
                <div className="p-3 space-y-1.5">
                  <p className="text-sm font-medium truncate">{book.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{book.author}</p>
                  {book.status === "reading" && (
                    <Progress value={book.progress} className="h-1" />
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
          ))}
        </div>
      ) : (
        <ScrollArea className="h-[calc(100vh-18rem)]">
          <div className="space-y-2">
            {filteredBooks.map((book) => (
              <Card
                key={book.id}
                className="cursor-pointer border border-border/60 bg-card/70 transition-colors duration-150 hover:bg-card/100 group"
                onClick={() => openBook(book.id)}
              >
                <CardContent className="p-3 flex items-center gap-4">
                  {/* Thumbnail */}
                  <div className="w-11 h-14 rounded-lg overflow-hidden bg-muted/60 shrink-0">
                    {book.coverImage ? (
                      <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <FileText className="size-4 text-muted-foreground/15" />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{book.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{book.author}</p>
                    {book.status === "reading" && (
                      <div className="flex items-center gap-2 mt-1">
                        <Progress value={book.progress} className="h-1 flex-1" />
                        <span className="text-xs text-muted-foreground font-medium">{book.progress}%</span>
                      </div>
                    )}
                  </div>

                  {/* Meta */}
                  <div className="flex items-center gap-2 shrink-0">
                    {getStatusBadge(book.status)}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="size-7 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreVertical className="size-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenuItem onClick={() => handleArchive(book.id, book.title)}>
                          <Archive className="size-4 mr-2" />
                          Archive
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDelete(book.id, book.title)} className="text-destructive">
                          <Trash2 className="size-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      )}

      {/* ─── Upload Dialog (two-step) ─── */}
      <Dialog open={uploadOpen} onOpenChange={(open) => { if (!open) resetUploadDialog(); setUploadOpen(open); }}>
        <DialogContent className="sm:max-w-md rounded-2xl" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Add a book</DialogTitle>
            <DialogDescription className="text-sm">
              Upload a PDF file to add it to your library
            </DialogDescription>
          </DialogHeader>

          {/* Step 1: File selection */}
          {!pendingInfo && (
            <div
              className={cn(
                "relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center gap-4 transition-colors duration-200",
                dragActive
                  ? "border-foreground/30 bg-muted/50"
                  : extracting
                  ? "border-muted-foreground/20 bg-muted/20"
                  : "border-border hover:border-border/80 hover:bg-muted/30 cursor-pointer"
              )}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleFileDrop}
              onClick={() => !extracting && fileInputRef.current?.click()}
            >
              <div className="w-12 h-12 rounded-xl bg-muted/60 flex items-center justify-center">
                {extracting ? (
                  <Loader2 className="size-5 text-muted-foreground animate-spin" />
                ) : (
                  <Upload className="size-5 text-muted-foreground" />
                )}
              </div>
              <div className="text-center">
                <p className="font-medium text-sm">
                  {extracting ? "Reading PDF..." : dragActive ? "Drop PDF here" : "Drag & drop your PDF"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  or click to browse files · .pdf only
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
              {/* File info card */}
              <div className="flex gap-4">
                {/* Cover preview */}
                <div className="w-16 h-20 rounded-lg overflow-hidden bg-muted/60 shrink-0 border border-border/40">
                  {pendingInfo.coverImage ? (
                    <img src={pendingInfo.coverImage} alt="Cover" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FileText className="size-5 text-muted-foreground/30" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-sm font-medium truncate">{pendingFile?.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {pendingInfo.totalPages} page{pendingInfo.totalPages !== 1 ? "s" : ""}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {pendingInfo.author ? `by ${pendingInfo.author}` : "No author in PDF metadata"}
                  </p>
                </div>
              </div>

              <Separator />

              {/* Editable fields */}
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="book-title" className="text-xs font-medium text-muted-foreground">
                    Book title
                  </Label>
                  <div className="relative">
                    <Pencil className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground/50" />
                    <Input
                      id="book-title"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Enter book title..."
                      className="pl-9 rounded-xl h-10"
                      autoFocus
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="book-author" className="text-xs font-medium text-muted-foreground">
                    Author
                  </Label>
                  <Input
                    id="book-author"
                    value={editAuthor}
                    onChange={(e) => setEditAuthor(e.target.value)}
                    placeholder="Enter author name..."
                    className="rounded-xl h-10"
                  />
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
                  className="flex-1 rounded-xl h-10 font-medium text-sm"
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
