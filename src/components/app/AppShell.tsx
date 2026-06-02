"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "next-themes";
import { useAppStore } from "@/store/pdf-store";
import type { ViewPage } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  Home,
  Library,
  BarChart3,
  TrendingUp,
  Settings,
  BookOpen,
  Moon,
  Sun,
  Loader2,
  BookMarked,
  Calendar,
} from "lucide-react";
import HomePage from "@/components/home/HomePage";
import LibraryPage from "@/components/library/LibraryPage";
import ReaderPage from "@/components/reader/ReaderPage";
import DashboardPage from "@/components/dashboard/DashboardPage";
import StatisticsPage from "@/components/statistics/StatisticsPage";
import SettingsPage from "@/components/settings/SettingsPage";
import VaultPage from "@/components/vault/VaultPage";
import TimelinePage from "@/components/timeline/TimelinePage";
import CalendarPage from "@/components/calendar/CalendarPage";
import ReflectionModal from "@/components/memory/ReflectionModal";

// ─── Navigation Config ─────────────────────────────────────────────
interface NavItem {
  id: ViewPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DESKTOP_NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "library", label: "Library", icon: Library },
  { id: "vault", label: "Vault", icon: BookMarked },
  { id: "timeline", label: "Timeline", icon: TrendingUp },
  { id: "calendar", label: "Calendar", icon: Calendar },
  { id: "dashboard", label: "Dashboard", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
];

const MOBILE_TAB_ITEMS: NavItem[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "library", label: "Library", icon: Library },
  { id: "dashboard", label: "Dashboard", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
];

// ─── Page transition variants ──────────────────────────────────────
const pageVariants = {
  initial: { opacity: 0, y: 5 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -5 },
};
const pageTransition = { duration: 0.2 };

// ═══════════════════════════════════════════════════════════════════
export default function AppShell() {
  const currentPage = useAppStore((s) => s.currentPage);
  const setCurrentPage = useAppStore((s) => s.setCurrentPage);
  const isLoading = useAppStore((s) => s.isLoading);
  const books = useAppStore((s) => s.books);
  const streak = useAppStore((s) => s.streak);

  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const handleNav = (page: ViewPage) => {
    setCurrentPage(page);
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const isDark = mounted && theme === "dark";

  // ─── Reader Mode: full screen, zero chrome ─────────────────────
  if (currentPage === "reader") {
    return (
      <main className="min-h-screen">
        <AnimatePresence mode="wait">
          <motion.div
            key="reader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <ReaderPage />
          </motion.div>
        </AnimatePresence>
      </main>
    );
  }

  // ─── Render Page Content ────────────────────────────────────────
  const renderPage = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-full min-h-[60vh]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="size-9 text-primary animate-spin" />
            <p className="text-muted-foreground text-sm font-medium">
              Loading your library...
            </p>
          </div>
        </div>
      );
    }

    return (
      <AnimatePresence mode="wait">
        <motion.div
          key={currentPage}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={pageTransition}
        >
          {currentPage === "home" && <HomePage />}
          {currentPage === "library" && <LibraryPage />}
          {currentPage === "vault" && <VaultPage />}
          {currentPage === "timeline" && <TimelinePage />}
          {currentPage === "calendar" && <CalendarPage />}
          {currentPage === "dashboard" && <DashboardPage />}
          {currentPage === "statistics" && <StatisticsPage />}
          {currentPage === "settings" && <SettingsPage />}
        </motion.div>
      </AnimatePresence>
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* ═══════════════════════════════════════════════════════════
          DESKTOP SIDEBAR — Narrow icon-only
          ═══════════════════════════════════════════════════════════ */}
      <aside className="hidden lg:flex flex-col w-[56px] min-h-screen bg-sidebar border-r border-border shrink-0 sticky top-0 h-screen overflow-y-auto items-center py-4">
        {/* ── Logo icon ── */}
        <div className="w-9 h-9 rounded-xl bg-[#7BAF8E] flex items-center justify-center mb-6">
          <BookOpen className="size-[18px] text-white" />
        </div>

        {/* ── Navigation icons ── */}
        <nav className="flex-1 flex flex-col items-center gap-1">
          {DESKTOP_NAV_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                title={item.label}
                className={cn(
                  "w-10 h-10 flex items-center justify-center rounded-lg transition-colors duration-150",
                  isActive
                    ? "bg-secondary text-[#7BAF8E]"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className="size-[18px]" />
              </button>
            );
          })}
        </nav>

        {/* ── Bottom stats ── */}
        <div className="flex flex-col items-center gap-1 mb-4">
          <div className="text-center">
            <p className="text-[14px] font-bold text-foreground leading-none">
              {books.length}
            </p>
            <p className="text-[8px] text-muted-foreground font-medium mt-0.5">
              Books
            </p>
          </div>
          <div className="w-6 h-px bg-border" />
          <div className="text-center">
            <p className="text-[14px] font-bold text-[#7BAF8E] leading-none">
              {streak.currentStreak}
            </p>
            <p className="text-[8px] text-muted-foreground font-medium mt-0.5">
              Streak
            </p>
          </div>
        </div>

        {/* ── Dark Mode Toggle ── */}
        <button
          onClick={toggleTheme}
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="w-10 h-10 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors duration-150"
        >
          {mounted && (
            isDark ? (
              <Sun className="size-[18px]" />
            ) : (
              <Moon className="size-[18px]" />
            )
          )}
        </button>
      </aside>

      {/* ═══════════════════════════════════════════════════════════
          MOBILE LAYOUT (<1024px)
          ═══════════════════════════════════════════════════════════ */}

      {/* ── Mobile Top Header ── */}
      <header className="lg:hidden sticky top-0 z-40 bg-background border-b border-border">
        <div className="flex items-center justify-between px-4 h-[48px]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#7BAF8E] flex items-center justify-center">
              <BookOpen className="size-3.5 text-white" />
            </div>
            <span className="font-semibold text-[14px] tracking-tight text-foreground">
              Reading OS
            </span>
          </div>
          <div className="flex items-center">
            {mounted && (
              <button
                onClick={toggleTheme}
                className="size-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Toggle theme"
              >
                {isDark ? (
                  <Sun className="size-4" />
                ) : (
                  <Moon className="size-4" />
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── Main Content (shared) ── */}
      <main className="flex-1 min-w-0 pb-20 lg:pb-0">
        {renderPage()}
      </main>

      {/* ═══════════════════════════════════════════════════════════
          MOBILE BOTTOM TAB BAR (<1024px)
          ═══════════════════════════════════════════════════════════ */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-sidebar border-t border-border">
        <div className="flex items-center justify-around h-[56px] px-2 pb-[env(safe-area-inset-bottom)]">
          {MOBILE_TAB_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className="flex flex-col items-center gap-0.5 py-1 px-4 min-w-[56px] transition-colors duration-150"
              >
                <Icon
                  className={cn(
                    "size-[20px] transition-colors",
                    isActive ? "text-[#7BAF8E]" : "text-muted-foreground"
                  )}
                />
                <span
                  className={cn(
                    "text-[10px] transition-colors",
                    isActive
                      ? "font-bold text-[#7BAF8E]"
                      : "font-medium text-muted-foreground"
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
      {/* ── Reflection Modal (global) ── */}
      <ReflectionModal />
    </div>
  );
}
