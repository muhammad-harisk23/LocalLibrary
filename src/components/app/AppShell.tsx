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
import { ScrollArea } from "@/components/ui/scroll-area";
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
  const books = useAppStore((s) => s.books);
  const streak = useAppStore((s) => s.streak);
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

  // Reader mode — full screen, no nav
  if (currentPage === "reader") {
    return (
      <main className="min-h-screen">
        <AnimatePresence mode="wait">
          <motion.div
            key="reader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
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
      <header className="lg:hidden sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border/40">
        <div className="flex items-center justify-between px-5 h-14">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center">
              <BookOpen className="size-4 text-background" />
            </div>
            <span className="font-semibold text-lg tracking-tight">ReadFlow</span>
          </div>
          <div className="flex items-center gap-1">
            {mounted && (
              <Button variant="ghost" size="icon" onClick={toggleTheme} className="size-9 rounded-xl">
                {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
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
        <aside className="hidden lg:flex flex-col w-[260px] border-r border-border/40 bg-background sticky top-0 h-screen">
          {/* Logo */}
          <div className="flex items-center gap-3 px-6 pt-6 pb-2">
            <div className="w-9 h-9 rounded-lg bg-foreground flex items-center justify-center">
              <BookOpen className="size-4.5 text-background" />
            </div>
            <div>
              <h2 className="font-semibold text-base tracking-tight leading-none">ReadFlow</h2>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Your reading companion
              </p>
            </div>
          </div>

          <Separator className="mx-4 mt-4 mb-2" />

          {/* Navigation */}
          <nav className="flex-1 px-3 py-2 space-y-0.5">
            <div className="px-3 pb-2">
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-widest">Menu</p>
            </div>
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors duration-150",
                    isActive
                      ? "bg-secondary text-foreground font-semibold"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground font-medium"
                  )}
                >
                  <item.icon className="size-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <Separator className="mx-4 mb-3" />

          {/* Quick Stats */}
          <div className="px-4 pb-2">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-widest mb-2 px-2">Overview</p>
            <div className="grid grid-cols-2 gap-2 px-2">
              <div className="rounded-lg bg-secondary/50 px-3 py-2">
                <p className="text-lg font-semibold tracking-tight leading-none">{books.length}</p>
                <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Books</p>
              </div>
              <div className="rounded-lg bg-secondary/50 px-3 py-2">
                <p className="text-lg font-semibold tracking-tight leading-none">{streak.currentStreak}</p>
                <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Day streak</p>
              </div>
            </div>
          </div>

          <Separator className="mx-4 mt-3 mb-3" />

          {/* Dark Mode */}
          <div className="px-5 pb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {mounted && (
                  isDark ? (
                    <Moon className="size-4 text-muted-foreground" />
                  ) : (
                    <Sun className="size-4 text-muted-foreground" />
                  )
                )}
                <span className="text-sm font-medium">Dark mode</span>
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

        {/* ─── Mobile Drawer ─── */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm lg:hidden"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ type: "spring", damping: 30, stiffness: 300 }}
                className="fixed left-0 top-0 bottom-0 z-50 w-[280px] bg-background border-r border-border/40 lg:hidden"
              >
                <div className="flex items-center justify-between px-5 h-14">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center">
                      <BookOpen className="size-4 text-background" />
                    </div>
                    <span className="font-semibold text-base tracking-tight">ReadFlow</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setMobileMenuOpen(false)}
                    className="size-8 rounded-lg"
                  >
                    <X className="size-4" />
                  </Button>
                </div>

                <ScrollArea className="flex-1 h-[calc(100vh-3.5rem)]">
                  <nav className="py-4 px-3 space-y-0.5">
                    {NAV_ITEMS.map((item) => {
                      const isActive = currentPage === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleNav(item.id)}
                          className={cn(
                            "w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors duration-150",
                            isActive
                              ? "bg-secondary text-foreground font-semibold"
                              : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground font-medium"
                          )}
                        >
                          <item.icon className="size-[18px]" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                  <Separator className="mx-4" />
                  <div className="px-5 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        {mounted && (
                          isDark ? (
                            <Moon className="size-4 text-muted-foreground" />
                          ) : (
                            <Sun className="size-4 text-muted-foreground" />
                          )
                        )}
                        <span className="text-sm font-medium">Dark mode</span>
                      </div>
                      {mounted && (
                        <Switch
                          checked={isDark}
                          onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                        />
                      )}
                    </div>
                  </div>
                </ScrollArea>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* ─── Main Content ─── */}
        <main className="flex-1 min-w-0">
          {isLoading ? (
            <div className="flex items-center justify-center h-full min-h-[60vh]">
              <div className="flex flex-col items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-foreground flex items-center justify-center">
                  <BookMarked className="size-5 text-background animate-pulse" />
                </div>
                <p className="text-muted-foreground text-sm font-medium">Loading...</p>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={currentPage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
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
      <nav className="lg:hidden sticky bottom-0 z-40 bg-background/80 backdrop-blur-xl border-t border-border/40">
        <div className="flex items-center justify-around h-14 px-2">
          {MOBILE_NAV_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={cn(
                  "flex flex-col items-center gap-0.5 py-1 px-4 rounded-xl transition-colors duration-150 min-w-[56px]",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground"
                )}
              >
                <item.icon className="size-[20px]" />
                <span className={cn(
                  "text-[10px] transition-colors",
                  isActive ? "font-semibold" : "font-medium"
                )}>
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
