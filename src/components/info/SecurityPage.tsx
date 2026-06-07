"use client";

import { motion } from "framer-motion";
import { Shield, AlertTriangle, FileText, Server, BookOpen, WifiOff } from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const badgets = [
  { icon: Shield, label: "Privacy First", desc: "No data leaves your device" },
  { icon: BookOpen, label: "Local Storage Only", desc: "All data in IndexedDB" },
  { icon: FileText, label: "No PDF Uploads", desc: "Files stay on your device" },
  { icon: WifiOff, label: "Offline Ready", desc: "Works without internet" },
  { icon: AlertTriangle, label: "No Tracking", desc: "Zero analytics or monitoring" },
  { icon: Server, label: "User Data Ownership", desc: "You control everything" },
];

export default function SecurityPage() {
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
          <Shield className="size-7 text-[#7BAF8E]" />
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Security &amp; Data Protection</h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          How Reading OS protects your data and what you should know about browser-based security.
        </p>
      </motion.div>

      {/* Trust Badges */}
      <motion.div variants={item} className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {badgets.map((b) => {
          const Icon = b.icon;
          return (
            <div key={b.label} className="card-lith p-3 space-y-1.5">
              <Icon className="size-4 text-[#7BAF8E]" />
              <p className="text-[12px] font-semibold leading-tight">{b.label}</p>
              <p className="text-[10px] text-muted-foreground leading-tight">{b.desc}</p>
            </div>
          );
        })}
      </motion.div>

      {/* How Data Is Stored */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <BookOpen className="size-4 text-[#7BAF8E]" />
          How Your Data Is Stored
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Reading OS uses the <strong className="text-foreground">IndexedDB</strong> API built into modern web browsers to store all application data. 
          IndexedDB is a client-side, NoSQL storage system that keeps structured data directly on your device. 
          Unlike localStorage (which has a 5MB limit), IndexedDB can store large binary files — including your PDFs — 
          efficiently and performantly.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Your data is stored in a browser-specific database. This means data stored in Chrome is not accessible 
          from Firefox, and data on one device is not accessible from another. This is a security feature — 
          your data is isolated to the specific browser and device you use.
        </p>
      </motion.div>

      {/* Local-First Architecture */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <Server className="size-4 text-[#7BAF8E]" />
          Local-First Architecture
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Reading OS follows a <strong className="text-foreground">local-first</strong> architecture. Every operation — PDF rendering, text extraction, 
          highlight management, bookmark creation, note taking, and analytics calculation — happens entirely 
          within your browser using client-side JavaScript. There are no backend servers, no remote APIs, 
          and no data transmission.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          PDF parsing and rendering are performed by PDF.js, a JavaScript library that runs entirely in your 
          browser. All text layer extraction, highlight positioning, and annotation rendering is done client-side. 
          Your files are never sent to an external service for processing.
        </p>
      </motion.div>

      {/* Browser Sandbox */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <Shield className="size-4 text-[#7BAF8E]" />
          Browser Sandbox Protections
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Reading OS runs within your browser's <strong className="text-foreground">security sandbox</strong>. Modern browsers enforce strict 
          isolation between web applications and the underlying operating system. This means:
        </p>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">•</span>
            <span>The application cannot access files outside its designated storage area</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">•</span>
            <span>Other websites cannot access Reading OS's data (same-origin policy)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">•</span>
            <span>The application runs over HTTPS in production, preventing data interception</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#7BAF8E] mt-1">•</span>
            <span>Automatic browser updates ensure you always have the latest security patches</span>
          </li>
        </ul>
      </motion.div>

      {/* No Cloud Sync */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <WifiOff className="size-4 text-[#7BAF8E]" />
          No Cloud Synchronization
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Reading OS does not include any cloud synchronization features. Your data is not replicated to 
          external servers, cloud storage, or other devices. If you need to transfer data between devices, 
          use the built-in Export feature in Settings to download a JSON backup, then transfer the file 
          manually and use Import on the other device. You are responsible for your own backups.
        </p>
      </motion.div>

      {/* Security Limitations */}
      <motion.div variants={item} className="card-lith p-5 md:p-6 space-y-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <AlertTriangle className="size-4 text-amber-500" />
          Security Limitations &amp; Your Responsibility
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          While Reading OS is designed with privacy and security as core principles, please be aware of 
          the following limitations:
        </p>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="text-amber-500 mt-1">•</span>
            <span>Data is tied to your browser. Clearing browser data will remove all Reading OS data.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-amber-500 mt-1">•</span>
            <span>If you use multiple devices, your data does not automatically sync between them.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-amber-500 mt-1">•</span>
            <span>The security of your device (passcode, encryption, malware) determines the security of your data.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-amber-500 mt-1">•</span>
            <span>PDF.js rendering quality depends on your browser's capabilities and PDF file structure.</span>
          </li>
        </ul>
      </motion.div>

      <div className="h-4" />
    </motion.div>
  );
}
