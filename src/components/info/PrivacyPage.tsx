"use client";

import { motion } from "framer-motion";
import { Shield, Eye, Lock, Server, FileText, WifiOff, Database, UserCheck } from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const trustBadges = [
  { icon: Shield, label: "Privacy First", color: "#7BAF8E" },
  { icon: Database, label: "Local Storage Only", color: "#7BAF8E" },
  { icon: FileText, label: "No PDF Uploads", color: "#7BAF8E" },
  { icon: WifiOff, label: "Offline Ready", color: "#7BAF8E" },
  { icon: Eye, label: "No Tracking", color: "#7BAF8E" },
  { icon: UserCheck, label: "User Data Ownership", color: "#7BAF8E" },
];

const sections = [
  {
    id: "overview",
    title: "Privacy Overview",
    icon: Shield,
    content: `Reading OS is designed from the ground up as a privacy-first, local-first application. 
    We fundamentally believe that your reading data belongs to you and only you. 
    Unlike cloud-based reading platforms, Reading OS does not have servers that store your files, 
    does not maintain user accounts, and does not track your reading behaviour. This Privacy Policy 
    explains in detail how your data is handled.`,
  },
  {
    id: "no-accounts",
    title: "No Accounts or Registration",
    icon: UserCheck,
    content: `Reading OS does not require you to create an account, register an email address, 
    choose a username, or provide any personal information. There is no login system, no password 
    storage, and no profile creation. You begin using the application immediately upon loading it 
    in your browser. This is by design — reading should not require you to surrender your identity.`,
  },
  {
    id: "local-storage",
    title: "Local Data Storage (IndexedDB)",
    icon: Database,
    content: `All data in Reading OS — including your uploaded PDFs, reading progress, bookmarks, 
    highlights, notes, reflections, and reading statistics — is stored exclusively in your 
    browser's IndexedDB database. IndexedDB is a client-side storage technology that keeps data 
    on your device. No data is transmitted to any external server, API, or cloud service. 
    Your data persists in your browser until you choose to clear it.`,
  },
  {
    id: "no-pdf-upload",
    title: "Your PDFs Never Leave Your Device",
    icon: FileText,
    content: `When you upload a PDF to Reading OS, the file is read entirely within your browser 
    using the PDF.js library. The file is stored in your browser's IndexedDB and is never 
    transmitted over a network. There are no remote PDF processing services, no cloud storage 
    integrations, and no server-side rendering. Reading OS cannot access your PDFs, your highlights, 
    your notes, or any other data you create within the application.`,
  },
  {
    id: "no-tracking",
    title: "No Tracking, Analytics, or Advertising",
    icon: Eye,
    content: `Reading OS does not include any tracking scripts, analytics services, advertising 
    networks, or third-party monitoring tools. We do not collect page views, session recordings, 
    click heatmaps, or any other form of usage analytics. There are no cookies used for tracking 
    purposes. The only data that exists is what you choose to store locally on your device.`,
  },
  {
    id: "offline",
    title: "Offline Functionality",
    icon: WifiOff,
    content: `Reading OS is a Progressive Web App (PWA) that works fully offline. Once loaded, 
    the application and your data are available without an internet connection. No data is 
    transmitted to or from any server during normal use. The application does not require 
    network access to function.`,
  },
  {
    id: "third-party",
    title: "Third-Party Services",
    icon: Server,
    content: `Reading OS does not integrate with any third-party services, APIs, or cloud platforms. 
    There are no social logins, no cloud sync providers, no analytics services, and no external 
    content delivery networks that process your data. The only network request made by the 
    application is to load the application itself from your web server.`,
  },
  {
    id: "user-rights",
    title: "Your Rights",
    icon: Lock,
    content: `Because Reading OS stores all data locally on your device, you have full control 
    over your information. You can export your data at any time using the built-in export feature 
    in Settings. You can clear all data from the application through your browser's storage 
    settings or the Clear Data option in Settings. Since we do not store any data on servers, 
    there is no data for us to delete on your behalf. You are in complete control.`,
  },
  {
    id: "changes",
    title: "Changes to This Policy",
    icon: Shield,
    content: `This Privacy Policy may be updated from time to time. Any changes will be reflected 
    on this page. Since Reading OS does not collect your contact information, we cannot notify 
    you of changes directly. We encourage you to review this policy periodically. The effective 
    date of the most recent update is noted at the bottom of this page.`,
  },
];

export default function PrivacyPage() {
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
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          Last updated: June 2026
        </p>
      </motion.div>

      {/* Trust Badges */}
      <motion.div variants={item} className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {trustBadges.map((badge) => {
          const Icon = badge.icon;
          return (
            <div
              key={badge.label}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-secondary/50 border border-border"
            >
              <Icon className="size-4 shrink-0" style={{ color: badge.color }} />
              <span className="text-[11px] font-semibold text-foreground">{badge.label}</span>
            </div>
          );
        })}
      </motion.div>

      {/* Policy Sections */}
      {sections.map((section) => {
        const Icon = section.icon;
        return (
          <motion.div key={section.id} variants={item} id={section.id} className="card-lith p-5 md:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                <Icon className="size-4 text-[#7BAF8E]" />
              </div>
              <h2 className="text-sm font-semibold">{section.title}</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
              {section.content}
            </p>
          </motion.div>
        );
      })}

      {/* Contact */}
      <motion.div variants={item} className="card-lith p-5 space-y-2">
        <p className="text-sm text-muted-foreground leading-relaxed">
          If you have questions about this Privacy Policy, please contact us at{" "}
          <a href="mailto:privacy@readingos.app" className="text-[#7BAF8E] font-medium hover:underline">
            privacy@readingos.app
          </a>
        </p>
      </motion.div>

      <div className="h-4" />
    </motion.div>
  );
}
