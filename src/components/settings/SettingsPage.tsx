"use client";

import { useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/store/pdf-store";
import { useTheme } from "next-themes";
import { Card, CardContent } from "@/components/ui/card";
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
import { importDB, exportDB, clearAllData } from "@/lib/pdf-db";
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
  Shield,
  FileText,
  HelpCircle,
  Mail,
  MessageSquare,
  Lock,
  Database,
  BookOpen,
} from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },
  },
};

const item = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.3 } },
};

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const goal = useAppStore((s) => s.goal);
  const libraryView = useAppStore((s) => s.libraryView);
  const books = useAppStore((s) => s.books);
  const setGoal = useAppStore((s) => s.setGoal);
  const setLibraryView = useAppStore((s) => s.setLibraryView);
  const deleteBook = useAppStore((s) => s.deleteBook);
  const setCurrentPage = useAppStore((s) => s.setCurrentPage);

  const [goalType, setGoalType] = useState<"pages" | "minutes">("pages");
  const [goalTarget, setGoalTarget] = useState("30");
  const [mounted, setMounted] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // ─── Sync local state with persisted goal after it loads ───
  useEffect(() => {
    if (goal) {
      setGoalType(goal.type);
      setGoalTarget(String(goal.dailyTarget));
    }
  }, [goal]);

  const isDark = theme === "dark";

  const handleSaveGoal = useCallback(async () => {
    const target = parseInt(goalTarget, 10);
    if (isNaN(target) || target <= 0) {
      toast.error("Please enter a valid target number");
      return;
    }
    await setGoal(goalType, target);
    toast.success("Goal updated");
  }, [goalType, goalTarget, setGoal]);

  const handleExport = useCallback(async () => {
    try {
      const data = await exportDB();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `reading-os-backup-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Data exported");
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
        toast.success("Data imported. Refresh to see changes.");
      } catch (err) {
        console.error("Import error:", err);
        toast.error("Failed to import data. Invalid file.");
      }
    };
    input.click();
  }, []);

  const handleClearData = useCallback(async () => {
    try {
      await clearAllData();
      // Reset zustand store to initial state by re-initializing from empty DB
      await useAppStore.getState().initialize();
      toast.success("All data cleared");
      setClearDialogOpen(false);
    } catch (err) {
      console.error("Clear error:", err);
      toast.error("Failed to clear data");
    }
  }, []);

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-5 md:p-8 lg:p-10 max-w-2xl mx-auto space-y-6"
    >
      {/* Page Title */}
      <motion.div variants={item}>
        <h1 className="text-2xl font-semibold tracking-tighter">Settings</h1>
        <p className="text-muted-foreground text-sm font-medium mt-0.5">Customize your reading experience</p>
      </motion.div>

      {/* ─── Reading Goal ─── */}
      <motion.div variants={item}>
        <Card className="bg-card border-border">
          <CardContent className="p-5 md:p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                <Target className="size-4 text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">Reading goal</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Set a daily target to stay motivated</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Goal type</Label>
                <Select value={goalType} onValueChange={(v) => setGoalType(v as "pages" | "minutes")}>
                  <SelectTrigger className="w-full h-10 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pages">Pages</SelectItem>
                    <SelectItem value="minutes">Minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Daily target</Label>
                <Input
                  type="number"
                  min="1"
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  placeholder="30"
                  className="h-10 rounded-xl"
                />
              </div>
            </div>

            <Button onClick={handleSaveGoal} className="w-full rounded-xl h-10 font-medium text-sm">
              Save goal
            </Button>

            {goal && (
              <div className="flex items-center gap-2 bg-[#34C759]/10 text-[#34C759] px-3 py-2 rounded-xl text-sm font-medium">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>Current goal: {goal.dailyTarget} {goal.type} per day</span>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Appearance ─── */}
      <motion.div variants={item}>
        <Card className="bg-card border-border">
          <CardContent className="p-5 md:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                {mounted && isDark ? (
                  <Moon className="size-4 text-muted-foreground" />
                ) : (
                  <Sun className="size-4 text-muted-foreground" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-semibold">Appearance</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Theme and layout preferences</p>
              </div>
            </div>

            {/* Dark Mode */}
            <div className="flex items-center justify-between py-1">
              <div>
                <p className="text-sm font-medium">Dark mode</p>
                <p className="text-xs text-muted-foreground">Switch between light and dark</p>
              </div>
              {mounted && (
                <Switch
                  checked={isDark}
                  onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                />
              )}
            </div>

            <Separator />

            {/* Library View */}
            <div className="flex items-center justify-between py-1">
              <div>
                <p className="text-sm font-medium">Library view</p>
                <p className="text-xs text-muted-foreground">Default layout</p>
              </div>
              <div className="flex border border-border rounded-xl p-0.5">
                <button
                  onClick={() => setLibraryView("grid")}
                  className={`p-1.5 rounded-lg transition-colors duration-150 ${
                    libraryView === "grid"
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Grid3X3 className="size-3.5" />
                </button>
                <button
                  onClick={() => setLibraryView("list")}
                  className={`p-1.5 rounded-lg transition-colors duration-150 ${
                    libraryView === "list"
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <List className="size-3.5" />
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Data Management ─── */}
      <motion.div variants={item}>
        <Card className="bg-card border-border">
          <CardContent className="p-5 md:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                <Download className="size-4 text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">Data management</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Export, import, or clear your data</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button variant="outline" onClick={handleExport} className="h-10 rounded-xl font-medium text-sm">
                <Download className="size-4 mr-2" />
                Export
              </Button>
              <Button variant="outline" onClick={handleImport} className="h-10 rounded-xl font-medium text-sm">
                <Upload className="size-4 mr-2" />
                Import
              </Button>
            </div>

            <Separator />

            <Button
              variant="destructive"
              onClick={() => setClearDialogOpen(true)}
              className="w-full h-10 rounded-xl font-medium text-sm"
            >
              <Trash2 className="size-4 mr-2" />
              Clear all data
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── About ─── */}
      <motion.div variants={item}>
        <Card className="bg-card border-border">
          <CardContent className="p-5 md:p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                <Info className="size-4 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-semibold">About</h3>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-secondary">
                <span className="text-sm text-muted-foreground">App</span>
                <span className="text-sm font-medium">Reading OS</span>
              </div>
              <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-secondary">
                <span className="text-sm text-muted-foreground">Version</span>
                <span className="text-sm font-medium">1.0.0</span>
              </div>
              <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-secondary">
                <div className="flex items-center gap-2">
                  <Shield className="size-3.5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Storage</span>
                </div>
                <span className="text-sm font-medium">Local (IndexedDB)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Help & Legal ─── */}
      <motion.div variants={item}>
        <Card className="bg-card border-border">
          <CardContent className="p-5 md:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                <BookOpen className="size-4 text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">Help & Legal</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Information, support, and policies</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setCurrentPage("about")}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-secondary/50 hover:bg-secondary border border-border/50 hover:border-border transition-all text-left"
              >
                <Info className="size-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs font-medium">About</span>
              </button>
              <button
                onClick={() => setCurrentPage("privacy")}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-secondary/50 hover:bg-secondary border border-border/50 hover:border-border transition-all text-left"
              >
                <Shield className="size-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs font-medium">Privacy</span>
              </button>
              <button
                onClick={() => setCurrentPage("terms")}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-secondary/50 hover:bg-secondary border border-border/50 hover:border-border transition-all text-left"
              >
                <FileText className="size-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs font-medium">Terms</span>
              </button>
              <button
                onClick={() => setCurrentPage("security")}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-secondary/50 hover:bg-secondary border border-border/50 hover:border-border transition-all text-left"
              >
                <Lock className="size-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs font-medium">Security</span>
              </button>
              <button
                onClick={() => setCurrentPage("data-ownership")}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-secondary/50 hover:bg-secondary border border-border/50 hover:border-border transition-all text-left"
              >
                <Database className="size-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs font-medium">Data</span>
              </button>
              <button
                onClick={() => setCurrentPage("faq")}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-secondary/50 hover:bg-secondary border border-border/50 hover:border-border transition-all text-left"
              >
                <HelpCircle className="size-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs font-medium">FAQ</span>
              </button>
              <button
                onClick={() => setCurrentPage("contact")}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-secondary/50 hover:bg-secondary border border-border/50 hover:border-border transition-all text-left"
              >
                <Mail className="size-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs font-medium">Contact</span>
              </button>
              <button
                onClick={() => setCurrentPage("support")}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-secondary/50 hover:bg-secondary border border-border/50 hover:border-border transition-all text-left"
              >
                <MessageSquare className="size-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs font-medium">Support</span>
              </button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Clear Dialog ─── */}
      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Clear all data</DialogTitle>
            <DialogDescription className="text-sm">
              This will permanently delete all your books, reading sessions, and statistics. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setClearDialogOpen(false)} className="rounded-xl">
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleClearData} className="rounded-xl">
              Clear everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mobile spacer */}
      <div className="h-4 lg:hidden" />
    </motion.div>
  );
}
