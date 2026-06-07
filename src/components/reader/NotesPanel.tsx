"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type React from "react";
import { useAppStore } from "@/store/pdf-store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import { format } from "date-fns";
import type { Note } from "@/lib/types";
import { X, Plus, Check, Trash2, StickyNote, Edit3, Save, ChevronRight } from "lucide-react";

const NOTE_TYPES: { value: Note["type"]; label: string; className: string }[] = [
  { value: "quick", label: "Quick", className: "pill" },
  { value: "chapter", label: "Chapter", className: "pill-green pill" },
  { value: "idea", label: "Idea", className: "pill-blue pill" },
  { value: "question", label: "Question", className: "pill-orange pill" },
  { value: "thought", label: "Thought", className: "pill" },
];

interface NotesPanelProps {
  visible: boolean;
  onClose: () => void;
  bookId: string | null;
  currentPage: number;
  onJumpToPage?: (page: number) => void;
}

export default function NotesPanel({
  visible,
  onClose,
  bookId,
  currentPage,
  onJumpToPage,
}: NotesPanelProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const addNote = useAppStore((s) => s.addNote);
  const updateNote = useAppStore((s) => s.updateNote);
  const deleteNote = useAppStore((s) => s.deleteNote);
  const notes = useAppStore((s) => s.notes);

  const [showForm, setShowForm] = useState(false);
  const [formText, setFormText] = useState("");
  const [selectedType, setSelectedType] = useState<Note["type"]>("quick");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);

  const bookNotes = useMemo(() => {
    if (!bookId) return [];
    return useAppStore.getState().getNotesForBook(bookId);
  }, [bookId, notes]);

  // Group notes by page number
  const groupedNotes = useMemo(() => {
    const groups: Map<number, Note[]> = new Map();
    for (const note of bookNotes) {
      const existing = groups.get(note.pageNumber) || [];
      existing.push(note);
      groups.set(note.pageNumber, existing);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  }, [bookNotes]);

  const handleSaveNote = async () => {
    if (!bookId || !formText.trim()) return;
    const newNote = await addNote(bookId, currentPage, formText.trim(), selectedType);
    setSavedNoteId(newNote || "saved");
    setTimeout(() => {
      setFormText("");
      setSelectedType("quick");
      if (!showForm) setShowForm(false);
      setSavedNoteId(null);
    }, 600);
  };

  const handleDelete = async (id: string) => {
    await deleteNote(id);
    if (editingId === id) {
      setEditingId(null);
      setEditText("");
    }
  };

  const handleStartEdit = useCallback((note: Note) => {
    setEditingId(note.id);
    setEditText(note.text);
  }, []);

  const handleCommitEdit = useCallback(async () => {
    if (!editingId || !editText.trim()) return;
    await updateNote(editingId, editText.trim());
    setEditingId(null);
    setEditText("");
  }, [editingId, editText, updateNote]);

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setEditText("");
  }, []);

  return (
    <motion.div
      initial={false}
      animate={visible ? { x: 0, opacity: 1, y: 0 } : { x: 340, opacity: 0, y: 400 }}
      transition={{ type: "spring", damping: 28, stiffness: 300 }}
      className="fixed sm:absolute right-0 bottom-0 sm:bottom-auto sm:top-[46px] z-[55] flex flex-col w-full sm:w-[320px] rounded-t-2xl sm:rounded-t-none"
      style={{
        backgroundColor: isDark ? "#1C1C20" : "#FFFFFF",
        borderLeft: `1px solid ${isDark ? "#333338" : "#DDDDD8"}`,
        borderTop: `1px solid ${isDark ? "#333338" : "#DDDDD8"}`,
        boxShadow: isDark
          ? "0 -8px 32px rgba(0,0,0,0.4)"
          : "0 -8px 32px rgba(0,0,0,0.1)",
        maxHeight: "min(100vh - 100px, 480px)",
        overflow: "hidden",
        pointerEvents: visible ? 'auto' as const : 'none' as const,
      } as React.CSSProperties}
    >
          {/* Mobile handle */}
          <div className="sm:hidden flex justify-center pt-2 pb-1">
            <div className="w-8 h-1 rounded-full bg-muted-foreground/30" />
          </div>

          <div className="flex items-center justify-between px-4 pt-2 pb-3">
            <div className="flex items-center gap-2">
              <div
                className="size-7 rounded-lg flex items-center justify-center"
                style={{
                  backgroundColor: isDark
                    ? "rgba(255,255,255,0.08)"
                    : "rgba(0,0,0,0.05)",
                }}
              >
                <StickyNote className="size-3.5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold">Notes</h3>
                  {bookNotes.length > 0 && (
                    <span className="pill-green pill" style={{ padding: "1px 6px", fontSize: "10px" }}>
                      {bookNotes.length}
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-medium text-muted-foreground">
                  {bookNotes.length} saved
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="size-7 rounded-md">
              <X className="size-3.5" />
            </Button>
          </div>

          <Separator className="opacity-50" />

          {/* ─── Add Note Form ─── */}
          <div className="px-3 pt-3 pb-1">
            {!showForm ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowForm(true)}
                className="w-full justify-start gap-2 text-xs font-medium rounded-lg h-9"
              >
                <Plus className="size-3.5" />
                Add Note
              </Button>
            ) : (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2.5 pb-1"
              >
                {/* Success animation */}
                <AnimatePresence>
                  {savedNoteId && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="flex items-center gap-2 py-2 px-3 rounded-lg bg-[#7BAF8E]/10 text-[#7BAF8E]"
                    >
                      <Check className="size-3.5" />
                      <span className="text-xs font-semibold">Note saved!</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Type selector */}
                <div className="flex flex-wrap gap-1">
                  {NOTE_TYPES.map((type) => (
                    <button
                      key={type.value}
                      className={cn(
                        type.className,
                        "cursor-pointer transition-all text-[10px] font-semibold",
                        selectedType === type.value &&
                          "ring-1 ring-primary/30 ring-offset-1 ring-offset-background"
                      )}
                      onClick={() => setSelectedType(type.value)}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
                <Textarea
                  autoFocus
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  placeholder="Write your note..."
                  className="min-h-[60px] text-xs rounded-lg resize-none p-2"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setShowForm(false);
                      setFormText("");
                    }
                    if (e.key === "Enter" && e.metaKey) {
                      handleSaveNote();
                    }
                  }}
                />
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowForm(false);
                      setFormText("");
                    }}
                    className="h-7 text-[11px] rounded-md px-2"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSaveNote}
                    disabled={!formText.trim()}
                    className="h-7 text-[11px] rounded-md px-2.5 brand-gradient"
                  >
                    <Check className="size-3 mr-0.5" />
                    Save
                  </Button>
                </div>
              </motion.div>
            )}
          </div>

          {/* ─── Notes List ─── */}
          <ScrollArea className="flex-1 px-3 pb-4">
            <div className="space-y-1 pt-2">
              {bookNotes.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div
                    className="size-12 rounded-full flex items-center justify-center mb-3"
                    style={{
                      backgroundColor: isDark
                        ? "rgba(255,255,255,0.05)"
                        : "rgba(0,0,0,0.03)",
                    }}
                  >
                    <StickyNote className="size-5 text-muted-foreground/50" />
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground/70">
                    No notes yet
                  </p>
                  <p className="text-[11px] text-muted-foreground/50 mt-1 max-w-[220px]">
                    Add notes to capture your thoughts, questions, and ideas while reading
                  </p>
                </div>
              ) : (
                groupedNotes.map(([pageNum, items]) => (
                  <div key={pageNum}>
                    {/* Page group header */}
                    <div className="flex items-center gap-1 px-1 py-1">
                      <ChevronRight className="size-2.5 text-muted-foreground/40" />
                      <span className="text-[10px] font-semibold text-muted-foreground/60 tabular-nums">
                        Page {pageNum}
                      </span>
                      <span className="text-[10px] text-muted-foreground/40">
                        ({items.length})
                      </span>
                    </div>
                    {items.map((note) => (
                      <motion.div
                        key={note.id}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn(
                          "group relative rounded-lg p-2.5 cursor-pointer transition-colors",
                          note.pageNumber === currentPage ? "bg-white/8" : "hover:bg-white/5"
                        )}
                        onClick={() => onJumpToPage?.(note.pageNumber)}
                      >
                        <div className="flex items-start gap-2.5">
                          {/* Type badge */}
                          <div className="shrink-0 pt-0.5">
                            {(() => {
                              const typeConfig = NOTE_TYPES.find((t) => t.value === note.type);
                              return (
                                <span className={cn(typeConfig?.className || "pill", "text-[9px] font-semibold")}>
                                  {typeConfig?.label || note.type}
                                </span>
                              );
                            })()}
                          </div>
                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            {editingId === note.id ? (
                              <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
                                <Textarea
                                  autoFocus
                                  value={editText}
                                  onChange={(e) => setEditText(e.target.value)}
                                  className="min-h-[40px] text-[11px] rounded-md resize-none p-1.5"
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                      e.preventDefault();
                                      handleCommitEdit();
                                    }
                                    if (e.key === "Escape") handleCancelEdit();
                                  }}
                                />
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleCancelEdit}
                                    className="h-6 text-[10px] rounded-md px-1.5"
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={handleCommitEdit}
                                    disabled={!editText.trim()}
                                    className="h-6 text-[10px] rounded-md px-1.5 brand-gradient"
                                  >
                                    <Save className="size-2.5 mr-0.5" />
                                    Save
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <p className="text-[11px] font-medium leading-relaxed line-clamp-3">
                                  {note.text}
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-[10px] text-muted-foreground/60 tabular-nums">
                                    Page {note.pageNumber}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground/40">·</span>
                                  <span className="text-[10px] text-muted-foreground/50">
                                    {format(note.createdAt, "MMM d, h:mm a")}
                                  </span>
                                </div>
                              </>
                            )}
                          </div>
                          {/* Actions */}
                          {editingId !== note.id && (
                            <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-6 rounded-md"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStartEdit(note);
                                }}
                              >
                                <Edit3 className="size-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-6 rounded-md text-destructive/70 hover:text-destructive"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDelete(note.id);
                                }}
                              >
                                <Trash2 className="size-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                        {/* Active page indicator */}
                        {note.pageNumber === currentPage && (
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-foreground/60" />
                        )}
                      </motion.div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
    </motion.div>
  );
}
