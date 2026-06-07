"use client";

import { motion } from "framer-motion";
import { GitCommit, Rocket, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const releases = [
  {
    version: "1.0.0",
    date: "June 2026",
    icon: Rocket,
    color: "#7BAF8E",
    changes: [
      { type: "feature", text: "Complete Reading OS launch with PDF reader, library management, and Knowledge Vault" },
      { type: "feature", text: "Knowledge Vault with highlights, notes, bookmarks, and reflections" },
      { type: "feature", text: "Realistic marker-style highlight rendering with 6 colors" },
      { type: "feature", text: "Rich bookmark panel with labels, colors, and timestamps" },
      { type: "feature", text: "Reading settings: theme (Light/Sepia/Dark), page fit, margins" },
      { type: "feature", text: "Mobile-responsive reader with bottom sheets and dedicated toolbar" },
      { type: "feature", text: "Scroll-to-highlight-position navigation from Vault to reader" },
      { type: "feature", text: "Local-only storage via IndexedDB — no servers, no accounts" },
      { type: "feature", text: "Reading momentum tracking, daily goals, and streak system" },
      { type: "feature", text: "PDF Graveyard for abandoned books and finish predictor" },
      { type: "feature", text: "Reading analytics dashboard with weekly charts and heatmap" },
      { type: "feature", text: "Full dark mode support with warm dark theme" },
      { type: "feature", text: "PWA support for offline reading" },
      { type: "feature", text: "Data export/import for backup and transfer" },
    ],
  },
  {
    version: "0.9.0",
    date: "May 2026",
    icon: Sparkles,
    color: "#6B9EC4",
    changes: [
      { type: "feature", text: "Beta release — core reader functionality" },
      { type: "feature", text: "PDF.js integration with canvas rendering" },
      { type: "feature", text: "Text layer for text selection and highlights" },
      { type: "feature", text: "Reading session tracking and timer" },
    ],
  },
  {
    version: "0.5.0",
    date: "April 2026",
    icon: GitCommit,
    color: "#8A6FA3",
    changes: [
      { type: "feature", text: "Initial prototype — basic PDF upload and reading" },
      { type: "feature", text: "IndexedDB data persistence" },
    ],
  },
];

const changeLabels: Record<string, { label: string; className: string }> = {
  feature: { label: "Feature", className: "pill-green" },
  fix: { label: "Fix", className: "pill-orange" },
  security: { label: "Security", className: "pill-blue" },
};

export default function ChangelogPage() {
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
          <GitCommit className="size-7 text-[#7BAF8E]" />
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Changelog</h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          Release notes and version history for Reading OS.
        </p>
      </motion.div>

      {releases.map((release) => {
        const Icon = release.icon;
        return (
          <motion.div key={release.version} variants={item} className="card-lith p-5 md:p-6 space-y-4">
            {/* Version header */}
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${release.color}15` }}
              >
                <Icon className="size-5" style={{ color: release.color }} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold tracking-tight">v{release.version}</h2>
                  <span className="pill">{release.date}</span>
                </div>
              </div>
            </div>

            {/* Changes */}
            <div className="space-y-2">
              {release.changes.map((change, i) => {
                const info = changeLabels[change.type] || changeLabels.feature;
                return (
                  <div key={i} className="flex items-start gap-2">
                    <span className={cn("pill shrink-0 mt-0.5", info.className)}>
                      {info.label}
                    </span>
                    <span className="text-sm text-muted-foreground leading-relaxed">
                      {change.text}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        );
      })}

      <div className="h-4" />
    </motion.div>
  );
}
