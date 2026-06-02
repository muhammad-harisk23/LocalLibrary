"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { extractPDFInfo } from "@/lib/pdf-utils";
import { savePDFFile } from "@/lib/pdf-db";
import { toast } from "sonner";
import { Upload, FileText, Loader2, Plus } from "lucide-react";

interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function UploadDialog({ open, onOpenChange }: UploadDialogProps) {
  const addBook = useAppStore((s) => s.addBook);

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
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      setPendingFile(null);
      setPendingInfo(null);
      setEditTitle("");
      setEditAuthor("");
      setExtracting(false);
      setUploading(false);
      setDragActive(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [open]);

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
      const bookId = await addBook(
        title,
        editAuthor.trim() || "Unknown Author",
        pendingInfo.totalPages,
        pendingInfo.coverImage
      );
      await savePDFFile(bookId, arrayBuffer);
      toast.success(`"${title}" added to your library`);
      onOpenChange(false);
    } catch (err) {
      console.error("Upload error:", err);
      toast.error("Failed to upload PDF. Please try again.");
    } finally {
      setUploading(false);
    }
  }, [pendingFile, pendingInfo, editTitle, editAuthor, addBook, onOpenChange]);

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

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) resetUploadDialog();
        onOpenChange(o);
      }}
    >
      <DialogContent
        className="rounded-2xl p-0 gap-0 overflow-hidden max-h-[92dvh]"
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        {/* Inner scrollable content area with proper padding */}
        <div className="px-4 pt-4 pb-2 overflow-y-auto max-h-[calc(92dvh-1px)]">
          <DialogHeader className="space-y-0.5">
            <DialogTitle className="text-[15px] font-semibold">
              Add a book
            </DialogTitle>
            <DialogDescription className="text-[11px]">
              Upload a PDF to add it to your library
            </DialogDescription>
          </DialogHeader>

          {/* Step 1: File selection — drag and drop zone */}
          {!pendingInfo && (
            <div
              className={cn(
                "rounded-xl border-2 border-dashed py-6 px-4 flex flex-col items-center gap-2 transition-all duration-200 mt-2.5",
                dragActive
                  ? "border-[#7BAF8E]/60 bg-[#7BAF8E]/5"
                  : extracting
                    ? "border-border/60 bg-muted/30"
                    : "border-border hover:border-foreground/20 cursor-pointer"
              )}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleFileDrop}
              onClick={() => !extracting && fileInputRef.current?.click()}
            >
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center">
                {extracting ? (
                  <Loader2 className="size-4.5 text-foreground animate-spin" />
                ) : (
                  <Upload className="size-4.5 text-foreground" />
                )}
              </div>
              <div className="text-center">
                <p className="font-medium text-[13px]">
                  {extracting
                    ? "Reading PDF..."
                    : dragActive
                      ? "Drop your PDF here"
                      : "Drop PDF or tap to browse"}
                </p>
                <p className="text-[10px] text-muted-foreground">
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
            <div className="space-y-2.5 mt-2.5">
              {/* File info card with cover preview */}
              <div className="rounded-lg border border-border p-2 flex gap-2 items-center">
                {/* Cover preview */}
                <div className="w-10 h-14 rounded-md overflow-hidden bg-muted/50 shrink-0">
                  {pendingInfo.coverImage ? (
                    <img
                      src={pendingInfo.coverImage}
                      alt="Cover"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FileText className="size-3.5 text-muted-foreground/50" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-0.5">
                  <p className="text-[13px] font-semibold truncate leading-snug">
                    {editTitle || "Untitled"}
                  </p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {pendingInfo.totalPages} page
                    {pendingInfo.totalPages !== 1 ? "s" : ""}
                  </p>
                  <p className="text-[10px] text-muted-foreground/60 truncate">
                    {editAuthor || "No author set"}
                  </p>
                </div>
              </div>

              {/* Editable fields — compact, properly contained */}
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label
                    htmlFor="book-title"
                    className="text-[11px] font-medium text-muted-foreground"
                  >
                    Book title
                  </Label>
                  <Input
                    id="book-title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Enter book title..."
                    className="w-full h-9 rounded-lg border border-border bg-muted/30 text-[13px]"
                    autoFocus
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="book-author"
                    className="text-[11px] font-medium text-muted-foreground"
                  >
                    Author
                  </Label>
                  <Input
                    id="book-author"
                    value={editAuthor}
                    onChange={(e) => setEditAuthor(e.target.value)}
                    placeholder="Enter author name..."
                    className="w-full h-9 rounded-lg border border-border bg-muted/30 text-[13px]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions pinned to bottom — always visible, never truncated */}
        {pendingInfo && (
          <div className="border-t border-border px-4 py-2.5 bg-background">
            <Button
              variant="outline"
              onClick={resetUploadDialog}
              className="w-full rounded-lg h-8 font-medium text-[12px] mb-1.5"
            >
              Change file
            </Button>
            <Button
              onClick={handleConfirmUpload}
              disabled={uploading || !editTitle.trim()}
              className="w-full rounded-lg h-9 font-medium text-[13px] bg-[#5D8E72] hover:bg-[#4E7A61] text-white"
            >
              {uploading ? (
                <>
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Plus className="size-3.5 mr-1.5" />
                  Add to Library
                </>
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
