"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const faqs = [
  {
    q: "Where are my PDFs stored?",
    a: "Your PDFs are stored in your browser's IndexedDB database — a secure, client-side storage system built into modern web browsers. Your files never leave your device. They exist only in the specific browser where you uploaded them.",
  },
  {
    q: "Can Reading OS see my books?",
    a: "No. Reading OS cannot see your books, your highlights, your notes, or any other data. Everything runs locally in your browser. There are no backend servers, no cloud storage, and no remote processing. Your reading is completely private.",
  },
  {
    q: "Does Reading OS upload my files?",
    a: "Absolutely not. Your PDFs are processed entirely within your browser using PDF.js, a JavaScript PDF rendering library. No file data is ever transmitted over a network. This is a fundamental design principle of Reading OS.",
  },
  {
    q: "Can I use Reading OS offline?",
    a: "Yes. Reading OS is a Progressive Web App (PWA) that works fully offline. Once loaded, you can upload PDFs, read, highlight, take notes, and track your reading progress without any internet connection.",
  },
  {
    q: "Can I transfer my data between devices?",
    a: "Since Reading OS stores data locally, automatic syncing between devices is not available. However, you can use the Export feature in Settings to download your data as a JSON file, transfer it to another device, and use the Import feature to restore it.",
  },
  {
    q: "What happens if I clear my browser storage?",
    a: "Clearing your browser's site data, cookies, or IndexedDB storage will permanently delete all Reading OS data — including your uploaded PDFs, highlights, notes, bookmarks, and reading history. We strongly recommend using the Export feature regularly to create backups.",
  },
  {
    q: "Is my reading history private?",
    a: "Yes. Your reading history — including pages read, session duration, completed books, and reading streaks — is stored exclusively on your device. No reading activity data is shared externally, tracked by analytics services, or accessible to anyone else.",
  },
  {
    q: "Can I export my notes and highlights?",
    a: "Yes. The Export feature in Settings downloads all your data (books, sessions, highlights, notes, bookmarks, reflections, goals, and statistics) as a structured JSON file. This file can be imported back into Reading OS or used for your own record-keeping.",
  },
  {
    q: "Can I backup my data?",
    a: "Yes. Use the Export feature in Settings to download a JSON backup at any time. We recommend doing this regularly, especially before clearing browser data or switching devices. You can also manually copy the exported file to your preferred backup location.",
  },
  {
    q: "Does Reading OS have user accounts?",
    a: "No. Reading OS does not have any user account system, login portal, or registration process. You do not need to provide an email address, create a password, or share any personal information to use the application.",
  },
  {
    q: "Can I use Reading OS on multiple devices?",
    a: "Reading OS works on any device with a modern web browser. However, your data is stored per-device, per-browser. To use Reading OS on multiple devices, you'll need to export your data from one device and import it on the other manually.",
  },
  {
    q: "How do I delete my data?",
    a: "You can delete individual books from the Library page (using the trash icon) or clear all data from Settings → Data Management → Clear All Data. You can also clear Reading OS's site storage through your browser's developer tools or settings.",
  },
  {
    q: "What file formats does Reading OS support?",
    a: "Reading OS currently supports PDF files. Future versions may include support for EPUB and other ebook formats. The application uses PDF.js to render PDF files with high-quality text and preserve the original layout.",
  },
  {
    q: "Is Reading OS free?",
    a: "Yes, Reading OS is completely free to use. There are no paid plans, subscriptions, premium features, or in-app purchases. The application is open-source and built with a commitment to accessible reading tools for everyone.",
  },
  {
    q: "How do I report a bug or suggest a feature?",
    a: "You can report bugs or suggest features by visiting the Support page or emailing support@readingos.app. Include your browser version, device type, and steps to reproduce the issue for the fastest response.",
  },
];

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-border last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-3 py-4 px-1 text-left transition-colors hover:text-foreground"
      >
        <span className="text-sm font-medium">{question}</span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="text-sm text-muted-foreground leading-relaxed pb-4 px-1">
              {answer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FAQPage() {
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
          <HelpCircle className="size-7 text-[#7BAF8E]" />
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Frequently Asked Questions</h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          Everything you need to know about Reading OS, privacy, and data management.
        </p>
      </motion.div>

      {/* FAQ List */}
      <motion.div variants={item} className="card-lith px-4 md:px-6 divide-y divide-border">
        {faqs.map((faq) => (
          <FAQItem key={faq.q} question={faq.q} answer={faq.a} />
        ))}
      </motion.div>

      <div className="h-4" />
    </motion.div>
  );
}
