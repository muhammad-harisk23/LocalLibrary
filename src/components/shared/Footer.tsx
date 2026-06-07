"use client";

import { useAppStore } from "@/store/pdf-store";
import { BookOpen, Shield, HardDrive, FileText, WifiOff, Eye } from "lucide-react";

const badgeItems = [
  { icon: Shield, label: "Privacy First" },
  { icon: HardDrive, label: "Local Storage" },
  { icon: FileText, label: "No PDF Uploads" },
  { icon: WifiOff, label: "Works Offline" },
  { icon: Eye, label: "No Tracking" },
];

const navLinks = [
  { id: "about" as const, label: "About Us" },
  { id: "privacy" as const, label: "Privacy Policy" },
  { id: "security" as const, label: "Security" },
  { id: "terms" as const, label: "Terms" },
  { id: "data-ownership" as const, label: "Data Ownership" },
  { id: "faq" as const, label: "FAQ" },
  { id: "contact" as const, label: "Contact" },
  { id: "support" as const, label: "Support" },
  { id: "changelog" as const, label: "Changelog" },
  { id: "open-source" as const, label: "Open Source" },
];

export default function Footer() {
  const setCurrentPage = useAppStore((s) => s.setCurrentPage);

  return (
    <footer className="border-t border-border bg-card mt-8">
      <div className="max-w-5xl mx-auto px-5 md:px-8 lg:px-10 py-8 space-y-8">
        {/* Trust Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {badgeItems.map((badge) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.label}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-secondary/50 border border-border"
              >
                <Icon className="size-3 text-[#7BAF8E]" />
                <span className="text-[10px] font-semibold text-foreground whitespace-nowrap">
                  {badge.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Navigation Links */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => setCurrentPage(link.id)}
              className="text-[12px] text-muted-foreground hover:text-[#7BAF8E] transition-colors font-medium"
            >
              {link.label}
            </button>
          ))}
        </div>

        {/* Divider */}
        <div className="h-px bg-border" />

        {/* Bottom Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-[#7BAF8E] flex items-center justify-center">
              <BookOpen className="size-3 text-white" />
            </div>
            <span className="text-[13px] font-semibold text-foreground">Reading OS</span>
          </div>
          <p className="text-[11px] text-muted-foreground text-center">
            Built with privacy at its core. Your data stays on your device, always.
          </p>
          <p className="text-[10px] text-muted-foreground">
            &copy; {new Date().getFullYear()} Reading OS
          </p>
        </div>
      </div>
    </footer>
  );
}
