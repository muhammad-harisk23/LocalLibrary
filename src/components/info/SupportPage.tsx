"use client";

import { motion } from "framer-motion";
import { Bug, Lightbulb, MessageSquare, Mail, ExternalLink } from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

export default function SupportPage() {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-5 md:p-8 lg:p-10 max-w-3xl mx-auto space-y-6"
    >
      {/* Header */}
      <motion.div variants={item} className="text-center space-y-3 pb-2">
        <div className="w-14 h-14 rounded-2xl bg-[#7BAF8E]/10 flex items-center justify-center mx-auto">
          <MessageSquare className="size-7 text-[#7BAF8E]" />
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Support</h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          Get help, report issues, suggest features, or share feedback.
        </p>
      </motion.div>

      {/* Bug Report */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/20 flex items-center justify-center shrink-0">
            <Bug className="size-5 text-red-500" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-semibold">Report a Bug</h2>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              Found something broken? Include the following details for the fastest resolution:
            </p>
            <ul className="text-xs text-muted-foreground space-y-1 mt-2">
              <li>• Your browser name and version (e.g., Chrome 125)</li>
              <li>• Your operating system and device</li>
              <li>• Steps to reproduce the issue</li>
              <li>• What you expected to happen vs. what actually happened</li>
              <li>• Any error messages from the browser console (if available)</li>
            </ul>
            <a
              href="mailto:support@readingos.app"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7BAF8E] hover:underline mt-3"
            >
              <Mail className="size-3.5" />
              support@readingos.app
            </a>
          </div>
        </div>
      </motion.div>

      {/* Feature Request */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/20 flex items-center justify-center shrink-0">
            <Lightbulb className="size-5 text-blue-500" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-semibold">Feature Request</h2>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              Have an idea for improving Reading OS? Let us know what feature you'd like to see and 
              how it would benefit your reading workflow. We carefully review every suggestion.
            </p>
            <a
              href="mailto:contact@readingos.app"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7BAF8E] hover:underline mt-3"
            >
              <Mail className="size-3.5" />
              contact@readingos.app
            </a>
          </div>
        </div>
      </motion.div>

      {/* Feedback */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#7BAF8E]/10 flex items-center justify-center shrink-0">
            <MessageSquare className="size-5 text-[#7BAF8E]" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-semibold">General Feedback</h2>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              We'd love to hear about your experience with Reading OS. Whether it's something you 
              love, something you find confusing, or a suggestion for improvement — your feedback 
              helps make the application better for everyone.
            </p>
            <a
              href="mailto:contact@readingos.app"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7BAF8E] hover:underline mt-3"
            >
              <Mail className="size-3.5" />
              contact@readingos.app
            </a>
          </div>
        </div>
      </motion.div>

      {/* Quick Tips */}
      <motion.div variants={item} className="card-lith p-5 space-y-2">
        <h2 className="text-sm font-semibold">Before Contacting Support</h2>
        <ul className="text-xs text-muted-foreground space-y-1">
          <li>• Check the <strong className="text-foreground">FAQ</strong> page — your question may already be answered</li>
          <li>• Try clearing your browser cache and reloading the application</li>
          <li>• Check if you're using the latest version of your browser</li>
          <li>• Export your data as a backup before troubleshooting</li>
        </ul>
      </motion.div>

      <div className="h-4" />
    </motion.div>
  );
}
