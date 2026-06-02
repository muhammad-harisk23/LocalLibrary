"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAppStore } from "@/store/pdf-store";
import { cn } from "@/lib/utils";

const EXAMPLE_PROMPTS = [
  "Learned JavaScript closures",
  "Need revision on Async/Await",
  "Important quote from Chapter 3",
];

export default function ReflectionModal() {
  const showReflectionModal = useAppStore((s) => s.showReflectionModal);
  const saveReflectionAndClose = useAppStore((s) => s.saveReflectionAndClose);
  const [text, setText] = useState("");

  const handleSave = useCallback(async () => {
    if (!text.trim()) return;
    await saveReflectionAndClose(text);
    setText("");
  }, [text, saveReflectionAndClose]);

  const handleSkip = useCallback(() => {
    // skipReflectionAndClose is defined on the store but not in the TS interface
    const store = useAppStore.getState() as any;
    if (store.skipReflectionAndClose) {
      store.skipReflectionAndClose();
    }
    setText("");
  }, []);

  const handlePromptClick = useCallback((prompt: string) => {
    setText((prev) => {
      if (prev.trim()) return prev.trim() + ", " + prompt;
      return prompt;
    });
  }, []);

  return (
    <AnimatePresence>
      {showReflectionModal && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleSkip}
          />

          {/* Modal Card */}
          <motion.div
            className="relative z-10 w-full max-w-md card-lith p-6 sm:p-8 shadow-xl"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Close button */}
            <button
              onClick={handleSkip}
              className="absolute top-4 right-4 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 mb-5">
              <div className="flex items-center justify-center size-10 rounded-xl bg-brand/10">
                <Brain className="size-5 text-brand" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground leading-tight">
                  What did you learn today?
                </h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Capture your thoughts while they&apos;re fresh
                </p>
              </div>
            </div>

            {/* Text area */}
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write your thoughts... Example: Learned JavaScript closures, Need to revise callbacks"
              className="min-h-[100px] resize-none mb-4"
              autoFocus
            />

            {/* Example prompts */}
            <div className="mb-6">
              <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                <Sparkles className="size-3" />
                Quick prompts
              </p>
              <div className="flex flex-wrap gap-1.5">
                {EXAMPLE_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => handlePromptClick(prompt)}
                    className={cn(
                      "pill cursor-pointer transition-colors hover:opacity-80",
                      text.includes(prompt) && "ring-1 ring-brand/30"
                    )}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 justify-end">
              <Button
                variant="ghost"
                onClick={handleSkip}
                className="text-muted-foreground"
              >
                Skip
              </Button>
              <Button
                onClick={handleSave}
                disabled={!text.trim()}
                className="brand-gradient border-0 rounded-lg px-5"
              >
                Save Reflection
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
