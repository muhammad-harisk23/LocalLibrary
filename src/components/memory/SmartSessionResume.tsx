"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import {
  Clock,
  BookOpen,
  Highlighter,
  Bookmark,
  Brain,
  ArrowRight,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAppStore } from "@/store/pdf-store";
import { cn } from "@/lib/utils";

interface SmartSessionResumeProps {
  bookId: string;
  bookTitle: string;
  coverImage: string;
  onContinue: () => void;
}

export default function SmartSessionResume({
  bookId,
  bookTitle,
  coverImage,
  onContinue,
}: SmartSessionResumeProps) {
  const getLastSessionForBook = useAppStore((s) => s.getLastSessionForBook);
  const getHighlightsForBook = useAppStore((s) => s.getHighlightsForBook);
  const getBookmarksForBook = useAppStore((s) => s.getBookmarksForBook);
  const getReflectionsForBook = useAppStore((s) => s.getReflectionsForBook);

  const sessionData = useMemo(() => {
    const lastSession = getLastSessionForBook(bookId);
    if (!lastSession) return null;

    const allHighlights = getHighlightsForBook(bookId);
    const allBookmarks = getBookmarksForBook(bookId);

    // Highlights created during or after this session
    const sessionHighlights = allHighlights.filter(
      (h) => h.createdAt >= lastSession.startedAt && h.createdAt <= lastSession.endedAt
    ).length;

    // Bookmarks created during or after this session
    const sessionBookmarks = allBookmarks.filter(
      (b) => b.createdAt >= lastSession.startedAt && b.createdAt <= lastSession.endedAt
    ).length;

    const reflections = getReflectionsForBook(bookId);
    const lastReflection = reflections.length > 0 ? reflections[0] : null;

    return {
      date: lastSession.endedAt ? format(lastSession.endedAt, "MMMM d") : "",
      startPage: lastSession.startPage,
      endPage: lastSession.endPage,
      duration: lastSession.duration,
      highlights: sessionHighlights,
      bookmarks: sessionBookmarks,
      reflection: lastReflection?.text || "",
    };
  }, [bookId, getLastSessionForBook, getHighlightsForBook, getBookmarksForBook, getReflectionsForBook]);

  if (!sessionData) return null;

  return (
    <motion.div
      className="card-lith card-hover overflow-hidden"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Header stripe */}
      <div className="h-1 bg-brand/30" />

      <div className="p-4 sm:p-5">
        {/* Top row: label + date */}
        <div className="flex items-center justify-between mb-4">
          <span className="pill-green pill">
            <CalendarDays className="size-3" />
            Last Session
          </span>
          <span className="text-sm font-medium text-muted-foreground">
            {sessionData.date}
          </span>
        </div>

        {/* Book info row */}
        <div className="flex items-center gap-3 mb-4">
          {coverImage && (
            <div className="shrink-0 w-10 h-14 rounded-md overflow-hidden shadow-sm border border-border">
              <img
                src={coverImage}
                alt={bookTitle}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground truncate">
              {bookTitle}
            </h3>
            <p className="text-sm text-muted-foreground">
              Pages{" "}
              <span className="font-medium text-foreground">
                {sessionData.startPage} → {sessionData.endPage}
              </span>
            </p>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="flex items-center gap-2 rounded-lg bg-secondary/50 px-3 py-2">
            <Clock className="size-3.5 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Time Spent</p>
              <p className="text-sm font-semibold text-foreground">
                {sessionData.duration} Minutes
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-secondary/50 px-3 py-2">
            <BookOpen className="size-3.5 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Stopped At</p>
              <p className="text-sm font-semibold text-foreground">
                Page {sessionData.endPage}
              </p>
            </div>
          </div>
        </div>

        {/* Session notes */}
        {(sessionData.highlights > 0 || sessionData.bookmarks > 0) && (
          <>
            <Separator className="my-3" />
            <div className="flex items-center gap-4">
              {sessionData.highlights > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Highlighter className="size-3 text-brand" />
                  <span>
                    <span className="font-semibold text-foreground">{sessionData.highlights}</span> highlight
                    {sessionData.highlights !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              {sessionData.bookmarks > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Bookmark className="size-3 text-brand" />
                  <span>
                    <span className="font-semibold text-foreground">{sessionData.bookmarks}</span> bookmark
                    {sessionData.bookmarks !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        {/* Reflection from last session */}
        {sessionData.reflection && (
          <>
            <Separator className="my-3" />
            <div className="rounded-lg bg-secondary/50 px-3 py-2.5">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Brain className="size-3 text-brand" />
                <p className="text-xs font-medium text-muted-foreground">Last Reflection</p>
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed line-clamp-3">
                {sessionData.reflection}
              </p>
            </div>
          </>
        )}

        {/* Continue button */}
        <Button
          onClick={onContinue}
          className={cn(
            "w-full mt-4 brand-gradient border-0 rounded-lg",
            "h-10 text-sm font-semibold"
          )}
        >
          Continue Reading
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </motion.div>
  );
}
