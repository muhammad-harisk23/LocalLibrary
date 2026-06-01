"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "next-themes";
import { useAppStore } from "@/store/pdf-store";
import type { ViewPage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Home,
  BookOpen,
  BarChart3,
  TrendingUp,
  Settings,
  Moon,
  Sun,
  Menu,
  X,
  BookMarked,
} from "lucide-react";
import HomePage from "@/components/home/HomePage";
import LibraryPage from "@/components/library/LibraryPage";
import ReaderPage from "@/components/reader/ReaderPage";
import DashboardPage from "@/components/dashboard/DashboardPage";
import StatisticsPage from "@/components/statistics/StatisticsPage";
import SettingsPage from "@/components/settings/SettingsPage";

interface NavItem {
  id: ViewPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "library", label: "Library", icon: BookOpen },
  { id: "dashboard", label: "Dashboard", icon: BarChart3 },
  { id: "statistics", label: "Statistics", icon: TrendingUp },
  { id: "settings", label: "Settings", icon: Settings },
];

const MOBILE_NAV_ITEMS = NAV_ITEMS.filter((item) =>
  ["home", "library", "dashboard", "statistics"].includes(item.id)
);

export default function AppShell() {
  const currentPage = useAppStore((s) => s.currentPage);
  const setCurrentPage = useAppStore((s) => s.setCurrentPage);
  const isLoading = useAppStore((s) => s.isLoading);
  const { theme, setTheme } = useTheme();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const handleNav = (page: ViewPage) => {
    setCurrentPage(page);
    setMobileMenuOpen(false);
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const isDark = theme === "dark";

  // Reader mode - full screen, no nav
  if (currentPage === "reader") {
    return (
      <main className="min-h-screen">
        <AnimatePresence mode="wait">
          <motion.div
            key="reader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <ReaderPage />
          </motion.div>
        </AnimatePresence>
      </main>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* ─── Mobile Header ─── */}
      <header className="lg:hidden sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm shadow-amber-500/20">
              <BookOpen className="size-4 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight">ReadFlow</span>
          </div>
          <div className="flex items-center gap-1">
            {mounted && (
              <Button variant="ghost" size="icon" onClick={toggleTheme} className="size-9 rounded-xl">
                {isDark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(true)}
              className="size-9 rounded-xl"
            >
              <Menu className="size-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* ─── Desktop Sidebar ─── */}
        <aside className="hidden lg:flex flex-col w-64 border-r border-border/50 bg-background/60 backdrop-blur-xl sticky top-0 h-screen">
          {/* Logo Area */}
          <div className="flex flex-col px-5 pt-6 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-md shadow-amber-500/25">
                <BookOpen className="size-5 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-lg tracking-tight leading-none">ReadFlow</h2>
                <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                  Your Reading Companion
                </p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-2 space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 shadow-sm"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  <item.icon
                    className={cn(
                      "size-5 shrink-0 transition-colors",
                      isActive ? "text-amber-500" : ""
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                  {isActive && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </nav>

          <Separator className="mx-4 mb-3 opacity-50" />

          {/* Dark Mode Toggle */}
          <div className="px-5 pb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {mounted && (
                  isDark ? (
                    <Moon className="size-5 text-amber-400" />
                  ) : (
                    <Sun className="size-5 text-amber-500" />
                  )
                )}
                <span className="text-sm font-medium">Dark Mode</span>
              </div>
              {mounted && (
                <Switch
                  checked={isDark}
                  onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                />
              )}
            </div>
          </div>
        </aside>

        {/* ─── Mobile Menu Overlay ─── */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.aside
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                transition={{ type: "spring", damping: 30, stiffness: 300 }}
                className="fixed left-0 top-0 bottom-0 z-50 w-72 bg-background border-r shadow-2xl lg:hidden"
              >
                <div className="flex items-center justify-between px-5 h-16 border-b">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm">
                      <BookOpen className="size-4 text-white" />
                    </div>
                    <span className="font-bold text-lg tracking-tight">ReadFlow</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setMobileMenuOpen(false)}
                    className="size-9 rounded-xl"
                  >
                    <X className="size-4" />
                  </Button>
                </div>

                <nav className="py-4 px-3 space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const isActive = currentPage === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleNav(item.id)}
                        className={cn(
                          "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                          isActive
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        )}
                      >
                        <item.icon
                          className={cn("size-5", isActive && "text-amber-500")}
                        />
                        <span>{item.label}</span>
                        {isActive && (
                          <div className="ml-auto w-1.5 h-1.5 rounded-full bg-amber-500" />
                        )}
                      </button>
                    );
                  })}
                </nav>

                <Separator className="mx-4 opacity-50" />

                <div className="px-5 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {mounted && (
                        isDark ? (
                          <Moon className="size-5 text-amber-400" />
                        ) : (
                          <Sun className="size-5 text-amber-500" />
                        )
                      )}
                      <span className="text-sm font-medium">Dark Mode</span>
                    </div>
                    {mounted && (
                      <Switch
                        checked={isDark}
                        onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                      />
                    )}
                  </div>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* ─── Main Content ─── */}
        <main className="flex-1 min-w-0">
          {isLoading ? (
            <div className="flex items-center justify-center h-full min-h-[60vh]">
              <div className="flex flex-col items-center gap-5">
                <div className="relative">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/25">
                    <BookMarked className="size-7 text-white animate-pulse" />
                  </div>
                  <div className="absolute -inset-3 bg-amber-500/15 rounded-3xl animate-ping" />
                </div>
                <p className="text-muted-foreground text-sm font-medium">Loading ReadFlow...</p>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={currentPage}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
              >
                {currentPage === "home" && <HomePage />}
                {currentPage === "library" && <LibraryPage />}
                {currentPage === "dashboard" && <DashboardPage />}
                {currentPage === "statistics" && <StatisticsPage />}
                {currentPage === "settings" && <SettingsPage />}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* ─── Mobile Bottom Navigation ─── */}
      <nav className="lg:hidden sticky bottom-0 z-40 bg-background/80 backdrop-blur-xl border-t border-border/50 safe-area-bottom">
        <div className="flex items-center justify-around h-16 px-2">
          {MOBILE_NAV_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className="relative flex flex-col items-center gap-1 py-1 px-4 rounded-2xl transition-all duration-200 min-w-[60px]"
              >
                <item.icon
                  className={cn(
                    "size-5 transition-colors",
                    isActive ? "text-amber-500 drop-shadow-sm" : "text-muted-foreground"
                  )}
                />
                <span
                  className={cn(
                    "text-[10px] font-semibold transition-colors",
                    isActive ? "text-amber-500" : "text-muted-foreground"
                  )}
                >
                  {item.label}
                </span>
                {isActive && (
                  <motion.div
                    layoutId="bottomNavIndicator"
                    className="absolute -bottom-0.5 w-6 h-0.5 bg-amber-500 rounded-full shadow-sm shadow-amber-500/50"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
