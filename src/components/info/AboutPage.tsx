"use client";

import { motion } from "framer-motion";
import { BookOpen, Shield, HardDrive, Brain, Target, Sparkles } from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

export default function AboutPage() {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-5 md:p-8 lg:p-10 max-w-3xl mx-auto space-y-6"
    >
      {/* Hero */}
      <motion.div variants={item} className="text-center space-y-4 pb-4">
        <div className="w-14 h-14 rounded-2xl bg-[#7BAF8E]/10 flex items-center justify-center mx-auto">
          <BookOpen className="size-7 text-[#7BAF8E]" />
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">About Reading OS</h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
          A personal reading operating system designed to help you finish what you start reading —
          not just collect more PDFs.
        </p>
      </motion.div>

      {/* Problem */}
      <motion.div variants={item} className="card-lith p-6 space-y-3">
        <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
          <Brain className="size-4 text-[#7BAF8E]" />
          The Problem
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Most people download books, research papers, and articles they genuinely intend to read. 
          But without a system, those PDFs accumulate — bookmarks buried, progress forgotten, insights lost. 
          This phenomenon has a name: <strong className="text-foreground">reading debt</strong>. 
          The gap between what you've collected and what you've actually finished.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Traditional PDF readers treat every file as a one-time document. They don't help you 
          build a reading practice, remember what you've learned, or make progress across multiple books.
        </p>
      </motion.div>

      {/* Solution */}
      <motion.div variants={item} className="card-lith p-6 space-y-3">
        <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
          <Target className="size-4 text-[#7BAF8E]" />
          The Solution
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Reading OS reimagines the PDF reader as a <strong className="text-foreground">personal reading operating system</strong>. 
          It's built around three core principles:
        </p>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">•</span>
            <span><strong className="text-foreground">Organize</strong> — Your library, your way. Categories, queues, and smart filters keep your reading list manageable.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">•</span>
            <span><strong className="text-foreground">Remember</strong> — Highlights, notes, bookmarks, and reflections form a Knowledge Vault that captures what you learn.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">•</span>
            <span><strong className="text-foreground">Finish</strong> — Reading momentum, daily goals, finish predictors, and reading debt tracking keep you accountable.</span>
          </li>
        </ul>
      </motion.div>

      {/* Philosophy */}
      <motion.div variants={item} className="card-lith p-6 space-y-3">
        <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
          <Shield className="size-4 text-[#7BAF8E]" />
          Our Philosophy
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-secondary/50 rounded-xl p-4 space-y-2">
            <HardDrive className="size-4 text-[#7BAF8E]" />
            <h3 className="text-sm font-semibold">Privacy First</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your PDFs never leave your device. No accounts, no uploads, no cloud. Reading is a private act.
            </p>
          </div>
          <div className="bg-secondary/50 rounded-xl p-4 space-y-2">
            <Shield className="size-4 text-[#7BAF8E]" />
            <h3 className="text-sm font-semibold">Local First</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Everything runs in your browser. Your data is stored in IndexedDB — you own it, always.
            </p>
          </div>
          <div className="bg-secondary/50 rounded-xl p-4 space-y-2">
            <Sparkles className="size-4 text-[#7BAF8E]" />
            <h3 className="text-sm font-semibold">Reader Focused</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Clean typography, distraction-free reading, realistic ink highlights, and natural page navigation.
            </p>
          </div>
          <div className="bg-secondary/50 rounded-xl p-4 space-y-2">
            <Target className="size-4 text-[#7BAF8E]" />
            <h3 className="text-sm font-semibold">Completion Oriented</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Every feature is designed to help you finish books — not just start them.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Mission */}
      <motion.div variants={item} className="card-lith p-6 space-y-3">
        <h2 className="text-base font-semibold tracking-tight">Mission &amp; Vision</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          <strong className="text-foreground">Mission:</strong> To transform how people read digital books by building a reading 
          environment that respects privacy, values completion, and makes knowledge retention natural.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          <strong className="text-foreground">Vision:</strong> A world where every PDF you download becomes something you actually 
          read, understand, and remember — not another file in an ever-growing digital pile.
        </p>
      </motion.div>

      {/* Bottom spacer */}
      <div className="h-4" />
    </motion.div>
  );
}
