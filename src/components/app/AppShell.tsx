"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "next-themes";
import { useAppStore } from "@/store/pdf-store";
import type { ViewPage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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

const SIDEBAR_WIDTH = 240;
const SIDEBAR_COLLAPSED = 64;

export default function AppShell() {
  const currentPage = useAppStore((s) => s.currentPage);
  const setCurrentPage = useAppStore((s) => s.setCurrentPage);
  const isLoading = useAppStore((s) => s.isLoading);
  const { theme, setTheme } = useTheme();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleNav = (page: ViewPage) => {
    setCurrentPage(page);
    setSidebarOpen(false);
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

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
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2">
            <BookOpen className="size-5 text-amber-500" />
            <span className="font-bold text-lg">ReadFlow</span>
          </div>
          <div className="flex items-center gap-1">
            {mounted && (
              <Button variant="ghost" size="icon" onClick={toggleTheme} className="size-9">
                {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} className="size-9">
              <Menu className="size-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "hidden lg:flex flex-col border-r bg-background/80 backdrop-blur-lg transition-all duration-300 sticky top-0 h-screen",
            sidebarCollapsed ? "w-16" : "w-60"
          )}
        >
          {/* Logo */}
          <div className="flex items-center gap-2 px-4 h-16 border-b">
            <BookOpen className="size-5 text-amber-500 shrink-0" />
            {!sidebarCollapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                className="font-bold text-lg overflow-hidden whitespace-nowrap"
              >
                ReadFlow
              </motion.span>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 py-4 px-2 space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                    isActive
                      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <item.icon className={cn("size-5 shrink-0", isActive && "text-amber-500")} />
                  {!sidebarCollapsed && <span className="overflow-hidden whitespace-nowrap">{item.label}</span>}
                  {!sidebarCollapsed && isActive && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-amber-500" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Bottom Actions */}
          <div className="p-2 border-t space-y-1">
            {mounted && (
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleTheme}
                className="w-full justify-start gap-3 px-3"
              >
                {theme === "dark" ? <Sun className="size-4 shrink-0" /> : <Moon className="size-4 shrink-0" />}
                {!sidebarCollapsed && <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="w-full justify-start gap-3 px-3"
            >
              <Menu className="size-4 shrink-0" />
              {!sidebarCollapsed && <span>Collapse</span>}
            </Button>
          </div>
        </aside>

        {/* Mobile Sidebar Overlay */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-black/50 lg:hidden"
                onClick={() => setSidebarOpen(false)}
              />
              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="fixed left-0 top-0 bottom-0 z-50 w-64 bg-background border-r shadow-xl lg:hidden"
              >
                <div className="flex items-center justify-between px-4 h-16 border-b">
                  <div className="flex items-center gap-2">
                    <BookOpen className="size-5 text-amber-500" />
                    <span className="font-bold text-lg">ReadFlow</span>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)} className="size-9">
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
                          "w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                          isActive
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <item.icon className={cn("size-5", isActive && "text-amber-500")} />
                        <span>{item.label}</span>
                        {isActive && (
                          <div className="ml-auto w-1.5 h-1.5 rounded-full bg-amber-500" />
                        )}
                      </button>
                    );
                  })}
                </nav>

                <Separator className="mx-4" />

                {mounted && (
                  <div className="p-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={toggleTheme}
                      className="w-full justify-start gap-3"
                    >
                      {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                      <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                    </Button>
                  </div>
                )}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          {isLoading ? (
            <div className="flex items-center justify-center h-full min-h-[60vh]">
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <BookOpen className="size-12 text-amber-500 animate-pulse" />
                  <div className="absolute -inset-4 bg-amber-500/10 rounded-full animate-ping" />
                </div>
                <p className="text-muted-foreground text-sm">Loading ReadFlow...</p>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={currentPage}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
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

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden sticky bottom-0 z-40 bg-background/80 backdrop-blur-lg border-t">
        <div className="flex items-center justify-around h-16 px-2">
          {NAV_ITEMS.slice(0, 4).map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={cn(
                  "flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all min-w-[56px]",
                  isActive
                    ? "text-amber-500"
                    : "text-muted-foreground"
                )}
              >
                <item.icon className={cn("size-5", isActive && "drop-shadow-sm")} />
                <span className="text-[10px] font-medium">{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="bottomNav"
                    className="absolute bottom-0 w-8 h-0.5 bg-amber-500 rounded-full"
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
