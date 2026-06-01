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
} from "lucide-react";
import HomePage from "@/components/home/HomePage";
import LibraryPage from "@/components/library/LibraryPage";
import ReaderPage from "@/components/reader/ReaderPage";
import DashboardPage from "@/components/dashboard/DashboardPage";
import StatisticsPage from "@/components/statistics/StatisticsPage";
import SettingsPage from "@/components/settings/SettingsPage";

// ─── Navigation Config ─────────────────────────────────────────────
interface NavItem {
  id: ViewPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DESKTOP_NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "library", label: "Library", icon: Library },
  { id: "dashboard", label: "Dashboard", icon: BarChart3 },
  { id: "statistics", label: "Statistics", icon: TrendingUp },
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

  // Prevent hydration mismatch for theme-dependent UI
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
          DESKTOP SIDEBAR (≥1024px)
          ═══════════════════════════════════════════════════════════ */}
      <aside className="hidden lg:flex flex-col w-[260px] min-h-screen bg-card border-r border-border/40 shrink-0 sticky top-0 h-screen overflow-y-auto">
        {/* ── Logo / Brand ── */}
        <div className="flex items-center gap-3 px-6 pt-7 pb-2">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm">
            <BookOpen className="size-[18px] text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-semibold text-[15px] tracking-tight text-foreground leading-none">
              ReadFlow
            </h1>
            <p className="text-[11px] text-muted-foreground mt-0.5 font-medium">
              Your reading companion
            </p>
          </div>
        </div>

        {/* ── Navigation ── */}
        <nav className="flex-1 px-4 pt-6 space-y-1">
          {DESKTOP_NAV_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 rounded-xl px-4 py-[10px] text-[13.5px] transition-all duration-150",
                  isActive
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground font-medium"
                )}
              >
                <Icon
                  className={cn(
                    "size-[18px] shrink-0 transition-colors",
                    isActive && "text-primary"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* ── Bottom: Quick Stats ── */}
        <div className="px-4 pb-3">
          <div className="grid grid-cols-2 gap-2 px-1">
            <div className="rounded-xl bg-muted/50 px-3 py-3">
              <p className="text-lg font-bold tracking-tight text-foreground leading-none">
                {books.length}
              </p>
              <p className="text-[10.5px] text-muted-foreground font-medium mt-0.5">
                Books
              </p>
            </div>
            <div className="rounded-xl bg-muted/50 px-3 py-3">
              <p className="text-lg font-bold tracking-tight text-foreground leading-none">
                {streak.currentStreak}
              </p>
              <p className="text-[10.5px] text-muted-foreground font-medium mt-0.5">
                Day streak
              </p>
            </div>
          </div>
        </div>

        {/* ── Dark Mode Toggle ── */}
        <div className="px-4 pb-6 pt-1">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 rounded-xl px-4 py-[10px] text-[13.5px] text-muted-foreground hover:bg-muted/60 hover:text-foreground font-medium transition-all duration-150"
          >
            {mounted && (
              isDark ? (
                <Sun className="size-[18px] shrink-0" />
              ) : (
                <Moon className="size-[18px] shrink-0" />
              )
            )}
            <span>{isDark ? "Light mode" : "Dark mode"}</span>
          </button>
        </div>
      </aside>

      {/* ═══════════════════════════════════════════════════════════
          MOBILE LAYOUT (<1024px)
          ═══════════════════════════════════════════════════════════ */}

      {/* ── Mobile Top Header ── */}
      <header className="lg:hidden sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border/30">
        <div className="flex items-center justify-between px-5 h-[52px]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-sm">
              <BookOpen className="size-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-[15px] tracking-tight text-primary">
              ReadFlow
            </span>
          </div>
          <div className="flex items-center">
            {mounted && (
              <button
                onClick={toggleTheme}
                className="size-9 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                aria-label="Toggle theme"
              >
                {isDark ? (
                  <Sun className="size-[17px]" />
                ) : (
                  <Moon className="size-[17px]" />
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
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-xl border-t border-border/30 rounded-t-2xl shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-around h-[60px] px-2 pb-[env(safe-area-inset-bottom)]">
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
                    "size-[21px] transition-colors",
                    isActive ? "tab-active" : "tab-inactive"
                  )}
                />
                <span
                  className={cn(
                    "text-[10px] transition-colors",
                    isActive
                      ? "font-bold tab-active"
                      : "font-medium tab-inactive"
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
