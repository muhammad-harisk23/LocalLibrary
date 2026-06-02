import { motion } from "framer-motion";
import { BookOpen, Sparkles, CheckCircle2, Archive, Wind } from "lucide-react";

export default function ReadingDebtBar({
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
        <span className="pill tabular-nums bg-secondary text-muted-foreground">
          <Archive className="size-3" />
          Archived {archived}
        </span>
      )}
      {debt > 0 && (
        <span className="pill pill-orange tabular-nums">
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

