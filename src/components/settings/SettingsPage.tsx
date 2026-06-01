"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { useTheme } from "next-themes";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { importDB, exportDB } from "@/lib/pdf-db";
import {
  Target,
  Moon,
  Sun,
  Grid3X3,
  List,
  Download,
  Upload,
  Trash2,
  Info,
  CheckCircle2,
  Sparkles,
  Shield,
} from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const goal = useAppStore((s) => s.goal);
  const libraryView = useAppStore((s) => s.libraryView);
  const books = useAppStore((s) => s.books);
  const setGoal = useAppStore((s) => s.setGoal);
  const setLibraryView = useAppStore((s) => s.setLibraryView);
  const deleteBook = useAppStore((s) => s.deleteBook);

  const [goalType, setGoalType] = useState<"pages" | "minutes">(goal?.type || "pages");
  const [goalTarget, setGoalTarget] = useState(String(goal?.dailyTarget || 30));
  const [mounted, setMounted] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const isDark = theme === "dark";

  const handleSaveGoal = useCallback(async () => {
    const target = parseInt(goalTarget, 10);
    if (isNaN(target) || target <= 0) {
      toast.error("Please enter a valid target number");
      return;
    }
    await setGoal(goalType, target);
    toast.success("Goal updated successfully");
  }, [goalType, goalTarget, setGoal]);

  const handleExport = useCallback(async () => {
    try {
      const data = await exportDB();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `readflow-backup-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Data exported successfully");
    } catch (err) {
      console.error("Export error:", err);
      toast.error("Failed to export data");
    }
  }, []);

  const handleImport = useCallback(async () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        await importDB(data);
        toast.success("Data imported successfully. Refresh to see changes.");
      } catch (err) {
        console.error("Import error:", err);
        toast.error("Failed to import data. Invalid file.");
      }
    };
    input.click();
  }, []);

  const handleClearData = useCallback(async () => {
    try {
      for (const book of books) {
        await deleteBook(book.id);
      }
      toast.success("All data cleared");
      setClearDialogOpen(false);
    } catch (err) {
      console.error("Clear error:", err);
      toast.error("Failed to clear data");
    }
  }, [books, deleteBook]);

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 md:p-6 lg:p-8 max-w-2xl mx-auto space-y-6"
    >
      {/* Page Title */}
      <motion.div variants={item}>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Customize your reading experience</p>
      </motion.div>

      {/* ─── Reading Goal ─── */}
      <motion.div variants={item}>
        <Card className="border-0 shadow-md overflow-hidden">
          <CardContent className="p-0">
            <div className="relative border-l-[3px] border-l-amber-500 bg-gradient-to-br from-amber-500/5 to-transparent">
              <div className="p-6">
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm shadow-amber-500/20">
                    <Target className="size-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base">Reading Goal</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Set a daily reading target to stay motivated
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr] gap-3">
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold uppercase tracking-wider">Goal Type</Label>
                      <Select value={goalType} onValueChange={(v) => setGoalType(v as "pages" | "minutes")}>
                        <SelectTrigger className="w-full h-11 rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pages">Pages</SelectItem>
                          <SelectItem value="minutes">Minutes</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold uppercase tracking-wider">Daily Target</Label>
                      <Input
                        type="number"
                        min="1"
                        value={goalTarget}
                        onChange={(e) => setGoalTarget(e.target.value)}
                        placeholder="30"
                        className="h-11 rounded-xl"
                      />
                    </div>
                  </div>
                  <Button
                    onClick={handleSaveGoal}
                    className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl h-11 font-semibold shadow-md shadow-amber-500/20"
                  >
                    <Sparkles className="size-4 mr-2" />
                    Save Goal
                  </Button>
                  {goal && (
                    <div className="flex items-center gap-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-3.5 py-2 rounded-xl text-sm font-medium">
                      <CheckCircle2 className="size-4 shrink-0" />
                      <span>Current goal: {goal.dailyTarget} {goal.type} per day</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Appearance ─── */}
      <motion.div variants={item}>
        <Card className="border-0 shadow-md">
          <CardContent className="p-0">
            <div className="relative border-l-[3px] border-l-violet-500 bg-gradient-to-br from-violet-500/5 to-transparent">
              <div className="p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-400 to-violet-500 flex items-center justify-center shadow-sm">
                    {mounted && isDark ? (
                      <Moon className="size-5 text-white" />
                    ) : (
                      <Sun className="size-5 text-white" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-base">Appearance</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Customize the look and feel
                    </p>
                  </div>
                </div>

                {/* Dark Mode */}
                <div className="flex items-center justify-between bg-background/50 rounded-xl px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold">Dark Mode</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Toggle between light and dark theme
                    </p>
                  </div>
                  {mounted && (
                    <Switch
                      checked={isDark}
                      onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                    />
                  )}
                </div>

                <Separator className="opacity-50" />

                {/* Library View */}
                <div className="flex items-center justify-between bg-background/50 rounded-xl px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold">Library View</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Default layout for your library
                    </p>
                  </div>
                  <div className="flex bg-muted/50 rounded-xl p-1">
                    <button
                      onClick={() => setLibraryView("grid")}
                      className={`p-1.5 rounded-lg transition-all duration-200 ${
                        libraryView === "grid"
                          ? "bg-background shadow-sm text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Grid3X3 className="size-4" />
                    </button>
                    <button
                      onClick={() => setLibraryView("list")}
                      className={`p-1.5 rounded-lg transition-all duration-200 ${
                        libraryView === "list"
                          ? "bg-background shadow-sm text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <List className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Data Management ─── */}
      <motion.div variants={item}>
        <Card className="border-0 shadow-md">
          <CardContent className="p-0">
            <div className="relative border-l-[3px] border-l-emerald-500 bg-gradient-to-br from-emerald-500/5 to-transparent">
              <div className="p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-500 flex items-center justify-center shadow-sm">
                    <Download className="size-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base">Data Management</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Export, import, or clear your reading data
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Button
                    variant="outline"
                    onClick={handleExport}
                    className="h-11 rounded-xl font-medium hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30"
                  >
                    <Download className="size-4 mr-2" />
                    Export Data
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleImport}
                    className="h-11 rounded-xl font-medium hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30"
                  >
                    <Upload className="size-4 mr-2" />
                    Import Data
                  </Button>
                </div>

                <Separator className="opacity-50" />

                <Button
                  variant="destructive"
                  onClick={() => setClearDialogOpen(true)}
                  className="w-full h-11 rounded-xl font-semibold"
                >
                  <Trash2 className="size-4 mr-2" />
                  Clear All Data
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── About ─── */}
      <motion.div variants={item}>
        <Card className="border-0 shadow-md">
          <CardContent className="p-0">
            <div className="relative border-l-[3px] border-l-orange-500 bg-gradient-to-br from-orange-500/5 to-transparent">
              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center shadow-sm">
                    <Info className="size-5 text-white" />
                  </div>
                  <h3 className="font-bold text-base">About</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between bg-background/50 rounded-xl px-4 py-2.5">
                    <span className="text-sm text-muted-foreground">App</span>
                    <span className="text-sm font-semibold">ReadFlow</span>
                  </div>
                  <div className="flex items-center justify-between bg-background/50 rounded-xl px-4 py-2.5">
                    <span className="text-sm text-muted-foreground">Version</span>
                    <span className="text-sm font-semibold">1.0.0</span>
                  </div>
                  <div className="flex items-center justify-between bg-background/50 rounded-xl px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <Shield className="size-3.5 text-emerald-500" />
                      <span className="text-sm text-muted-foreground">Storage</span>
                    </div>
                    <span className="text-sm font-semibold">Local (IndexedDB)</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Clear Data Dialog ─── */}
      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent className="rounded-2xl border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Clear All Data</DialogTitle>
            <DialogDescription>
              This will permanently delete all your books, reading sessions, and statistics. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setClearDialogOpen(false)} className="rounded-xl">
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleClearData} className="rounded-xl">
              Clear Everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Spacer for mobile bottom nav */}
      <div className="h-4 lg:hidden" />
    </motion.div>
  );
}
