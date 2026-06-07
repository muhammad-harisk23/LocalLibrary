"use client";

import { motion } from "framer-motion";
import { Github, Code, Shield, ExternalLink } from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const principles = [
  {
    title: "Fully Visible Source",
    desc: "Every line of code that runs Reading OS is visible in the public repository. There are no closed-source components, proprietary tracking scripts, or hidden data processing.",
    icon: Code,
  },
  {
    title: "Auditable Privacy",
    desc: "Because the source is open, anyone can verify that PDFs never leave the browser, no data is transmitted to servers, and no tracking code exists.",
    icon: Shield,
  },
  {
    title: "Community Driven",
    desc: "Reading OS welcomes contributions from the community — bug reports, feature suggestions, code contributions, and documentation improvements.",
    icon: Github,
  },
];

export default function OpenSourcePage() {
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
          <Code className="size-7 text-[#7BAF8E]" />
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Open Source &amp; Transparency</h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          Reading OS is built in the open. Our source code is available for anyone to inspect, 
          contribute to, and learn from.
        </p>
      </motion.div>

      {/* Principles */}
      <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {principles.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.title} className="card-lith p-4 space-y-2 text-center">
              <Icon className="size-5 text-[#7BAF8E] mx-auto" />
              <h3 className="text-sm font-semibold">{p.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
            </div>
          );
        })}
      </motion.div>

      {/* Repository */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <Github className="size-4" />
          Source Code
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          The complete source code for Reading OS is hosted on GitHub. You can browse, fork, 
          and contribute to the project:
        </p>
        <a
          href="https://github.com/reading-os/reading-os"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#7BAF8E] hover:underline"
        >
          <Github className="size-4" />
          github.com/reading-os/reading-os
          <ExternalLink className="size-3" />
        </a>
      </motion.div>

      {/* Technologies */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <h2 className="text-sm font-semibold">Built With</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Reading OS is built on modern, open-source technologies:
        </p>
        <div className="flex flex-wrap gap-2">
          {["Next.js", "React", "TypeScript", "Tailwind CSS", "PDF.js", "Zustand", "IndexedDB", "Framer Motion", "Recharts", "date-fns"].map((tech) => (
            <span key={tech} className="pill pill-green text-[11px]">
              {tech}
            </span>
          ))}
        </div>
      </motion.div>

      {/* License */}
      <motion.div variants={item} className="card-lith p-5 space-y-2 text-center">
        <p className="text-sm text-muted-foreground">
          Reading OS is released under the <strong className="text-foreground">MIT License</strong> — 
          free to use, modify, and distribute.
        </p>
      </motion.div>

      <div className="h-4" />
    </motion.div>
  );
}
