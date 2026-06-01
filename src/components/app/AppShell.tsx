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
            transition={{ duration: 0.15 }}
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
      <header className="lg:hidden sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border/30">
        <div className="flex items-center justify-between px-4 h-[52px]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center shadow-sm">
              <BookOpen className="size-4 text-background" />
            </div>
            <span className="font-semibold text-[15px] tracking-tight">ReadFlow</span>
          </div>
          <div className="flex items-center gap-0.5">
            {mounted && (
              <Button variant="ghost" size="icon" onClick={toggleTheme} className="size-8 rounded-lg">
                {isDark ? <Sun className="size-[15px]" /> : <Moon className="size-[15px]" />}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(true)}
              className="size-8 rounded-lg"
            >
              <Menu className="size-[15px]" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* ─── Desktop Sidebar ─── */}
        <aside className="hidden lg:flex flex-col w-[252px] border-r border-border/30 bg-background/60 sticky top-0 h-screen">
          {/* Logo */}
          <div className="flex items-center gap-3 px-5 pt-6 pb-2">
            <div className="w-9 h-9 rounded-[10px] bg-foreground flex items-center justify-center shadow-sm">
              <BookOpen className="size-[17px] text-background" />
            </div>
            <div>
              <h2 className="font-semibold text-[15px] tracking-tight leading-none">ReadFlow</h2>
              <p className="text-[10.5px] text-muted-foreground mt-0.5 font-medium">
                Your reading companion
              </p>
            </div>
          </div>

          <Separator className="mx-4 mt-4 mb-3 opacity-60" />

          {/* Navigation */}
          <nav className="flex-1 px-3 py-1 space-y-0.5">
            <div className="px-3 pb-2">
              <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-[0.08em]">
                Menu
              </p>
            </div>
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-lg px-3 py-[7px] text-[13px] transition-all duration-150",
                    isActive
                      ? "bg-secondary text-foreground font-semibold shadow-sm"
                      : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground font-medium"
                  )}
                >
                  <item.icon className={cn("size-[17px] shrink-0", isActive && "opacity-90")} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <Separator className="mx-4 mb-3 opacity-60" />

          {/* Quick Stats */}
          <div className="px-4 pb-3">
            <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-[0.08em] mb-2 px-1">
              Overview
            </p>
            <div className="grid grid-cols-2 gap-1.5 px-1">
              <div className="rounded-lg bg-secondary/40 px-3 py-2.5 transition-colors">
                <p className="text-lg font-semibold tracking-tight leading-none">{books.length}</p>
                <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Books</p>
              </div>
              <div className="rounded-lg bg-secondary/40 px-3 py-2.5 transition-colors">
                <p className="text-lg font-semibold tracking-tight leading-none">{streak.currentStreak}</p>
                <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Day streak</p>
              </div>
            </div>
          </div>

          <Separator className="mx-4 mb-3 opacity-60" />

          {/* Dark Mode Toggle */}
          <div className="px-4 pb-5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2.5">
                {mounted && (
                  isDark ? (
                    <Moon className="size-[15px] text-muted-foreground" />
                  ) : (
                    <Sun className="size-[15px] text-muted-foreground" />
                  )
                )}
                <span className="text-[13px] font-medium">Dark mode</span>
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
                className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ type: "spring", damping: 30, stiffness: 300 }}
                className="fixed left-0 top-0 bottom-0 z-50 w-[272px] bg-background border-r border-border/30 lg:hidden"
              >
                <div className="flex items-center justify-between px-4 h-[52px]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center">
                      <BookOpen className="size-4 text-background" />
                    </div>
                    <span className="font-semibold text-[15px] tracking-tight">ReadFlow</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setMobileMenuOpen(false)}
                    className="size-7 rounded-lg"
                  >
                    <X className="size-[15px]" />
                  </Button>
                </div>

                <ScrollArea className="flex-1 h-[calc(100vh-52px)]">
                  <nav className="py-3 px-3 space-y-0.5">
                    {NAV_ITEMS.map((item) => {
                      const isActive = currentPage === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleNav(item.id)}
                          className={cn(
                            "w-full flex items-center gap-3 rounded-lg px-3 py-[7px] text-[13px] transition-all duration-150",
                            isActive
                              ? "bg-secondary text-foreground font-semibold"
                              : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground font-medium"
                          )}
                        >
                          <item.icon className="size-[17px]" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                  <Separator className="mx-4 my-3 opacity-60" />
                  <div className="px-4 py-3">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2.5">
                        {mounted && (
                          isDark ? (
                            <Moon className="size-[15px] text-muted-foreground" />
                          ) : (
                            <Sun className="size-[15px] text-muted-foreground" />
                          )
                        )}
                        <span className="text-[13px] font-medium">Dark mode</span>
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
                <motion.div
                  className="w-10 h-10 rounded-xl bg-foreground flex items-center justify-center"
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                >
                  <BookMarked className="size-5 text-background" />
                </motion.div>
                <p className="text-muted-foreground text-sm font-medium">Loading...</p>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={currentPage}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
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
      <nav className="lg:hidden sticky bottom-0 z-40 bg-background/80 backdrop-blur-xl border-t border-border/30">
        <div className="flex items-center justify-around h-[52px] px-2">
          {MOBILE_NAV_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={cn(
                  "flex flex-col items-center gap-0.5 py-1 px-4 rounded-lg transition-all duration-150 min-w-[52px]",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground"
                )}
              >
                <item.icon className={cn("size-[19px] transition-colors", isActive && "opacity-90")} />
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
