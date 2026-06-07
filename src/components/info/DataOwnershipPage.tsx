"use client";

import { motion } from "framer-motion";
import { Shield, UserCheck, FileText, Bookmark, Highlighter, StickyNote, MessageSquare, Lock } from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const ownershipItems = [
  { icon: FileText, label: "Uploaded PDFs", desc: "You own the PDF files you upload. Reading OS claims no copyright or ownership over your documents." },
  { icon: Highlighter, label: "Highlights", desc: "Every highlight you create — the text, color, and position — belongs to you. We do not access or store them elsewhere." },
  { icon: StickyNote, label: "Notes", desc: "Your notes, annotations, and insights are your intellectual property. Reading OS is simply the tool that helps you create and organize them." },
  { icon: Bookmark, label: "Bookmarks", desc: "Bookmarked pages, labels, and personal tags are your reading metadata. You control them entirely." },
  { icon: MessageSquare, label: "Reflections", desc: "Session reflections and reading thoughts are personal records. They stay on your device and are never shared." },
  { icon: UserCheck, label: "All Reading Data", desc: "Reading progress, session history, goals, and statistics — all of it belongs to you. You can export or delete it at any time." },
];

export default function DataOwnershipPage() {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-5 md:p-8 lg:p-10 max-w-3xl mx-auto space-y-6"
    >
      {/* Header */}
      <motion.div variants={item} className="text-center space-y-4 pb-2">
        <div className="w-14 h-14 rounded-2xl bg-[#7BAF8E]/10 flex items-center justify-center mx-auto">
          <UserCheck className="size-7 text-[#7BAF8E]" />
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Data Ownership &amp; Local Storage</h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          Your data belongs to you. Always has. Always will.
        </p>
      </motion.div>

      {/* Principle */}
      <motion.div variants={item} className="card-lith p-6 space-y-3 text-center">
        <Lock className="size-8 text-[#7BAF8E] mx-auto" />
        <h2 className="text-base font-semibold">You Own Your Data</h2>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-lg mx-auto">
          Reading OS operates on a simple principle: <strong className="text-foreground">you own everything you create</strong>. 
          We provide the tools to read, annotate, and organize — but we never claim ownership, 
          access, or control over your content.
        </p>
      </motion.div>

      {/* What You Own */}
      <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ownershipItems.map((o) => {
          const Icon = o.icon;
          return (
            <div key={o.label} className="card-lith p-4 space-y-2">
              <Icon className="size-5 text-[#7BAF8E]" />
              <h3 className="text-sm font-semibold">{o.label}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{o.desc}</p>
            </div>
          );
        })}
      </motion.div>

      {/* What Reading OS Claims */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <h2 className="text-sm font-semibold">What Reading OS Claims</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Reading OS claims <strong className="text-foreground">no ownership</strong> over any user content. We do not:
        </p>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">✓</span>
            <span>Claim copyright or intellectual property rights to your uploaded PDFs</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">✓</span>
            <span>Access, view, or process your reading data on any server</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">✓</span>
            <span>Share, sell, or distribute your personal reading information</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">✓</span>
            <span>Retain any data if you clear your browser storage</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">✓</span>
            <span>Require you to grant any data licenses or permissions</span>
          </li>
        </ul>
      </motion.div>

      {/* Your Control */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <h2 className="text-sm font-semibold">Your Control Over Data</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          You can exercise full control over your data at any time:
        </p>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">→</span>
            <span><strong className="text-foreground">Export:</strong> Download all your data as a JSON file via Settings → Data Management → Export</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">→</span>
            <span><strong className="text-foreground">Import:</strong> Restore previously exported data from a JSON backup file</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">→</span>
            <span><strong className="text-foreground">Delete:</strong> Remove individual books or clear all data through Settings</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">→</span>
            <span><strong className="text-foreground">Browser:</strong> Clear Reading OS data through your browser's storage developer tools</span>
          </li>
        </ul>
      </motion.div>

      <div className="h-4" />
    </motion.div>
  );
}
