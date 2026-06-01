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
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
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
    setMounted(true);
  }, []);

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
        <h1 className="text-2xl md:text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">Customize your reading experience</p>
      </motion.div>

      {/* Reading Goal */}
      <motion.div variants={item}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="size-5 text-amber-500" />
              Reading Goal
            </CardTitle>
            <CardDescription>
              Set a daily reading target to keep yourself motivated
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-[1fr_1fr_auto] gap-3 items-end">
              <div className="space-y-2">
                <Label>Goal Type</Label>
                <Select value={goalType} onValueChange={(v) => setGoalType(v as "pages" | "minutes")}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pages">Pages</SelectItem>
                    <SelectItem value="minutes">Minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Daily Target</Label>
                <Input
                  type="number"
                  min="1"
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  placeholder="30"
                />
              </div>
              <Button onClick={handleSaveGoal} className="bg-amber-500 hover:bg-amber-600 text-white">
                Save
              </Button>
            </div>
            {goal && (
              <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                Current goal: {goal.dailyTarget} {goal.type} per day
              </p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Appearance */}
      <motion.div variants={item}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              {mounted && theme === "dark" ? (
                <Moon className="size-5 text-amber-500" />
              ) : (
                <Sun className="size-5 text-amber-500" />
              )}
              Appearance
            </CardTitle>
            <CardDescription>Customize the look and feel</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Dark Mode */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Dark Mode</p>
                <p className="text-xs text-muted-foreground">
                  Toggle between light and dark theme
                </p>
              </div>
              {mounted && (
                <Switch
                  checked={theme === "dark"}
                  onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                />
              )}
            </div>

            <Separator />

            {/* Library View */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Library View</p>
                <p className="text-xs text-muted-foreground">
                  Default layout for your library
                </p>
              </div>
              <div className="flex bg-muted rounded-lg p-0.5">
                <button
                  onClick={() => setLibraryView("grid")}
                  className={`p-1.5 rounded-md transition-all ${
                    libraryView === "grid"
                      ? "bg-background shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Grid3X3 className="size-4" />
                </button>
                <button
                  onClick={() => setLibraryView("list")}
                  className={`p-1.5 rounded-md transition-all ${
                    libraryView === "list"
                      ? "bg-background shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <List className="size-4" />
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Data Management */}
      <motion.div variants={item}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Download className="size-5 text-amber-500" />
              Data Management
            </CardTitle>
            <CardDescription>Export, import, or clear your reading data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <Button variant="outline" onClick={handleExport} className="flex-1">
                <Download className="size-4 mr-2" />
                Export Data
              </Button>
              <Button variant="outline" onClick={handleImport} className="flex-1">
                <Upload className="size-4 mr-2" />
                Import Data
              </Button>
            </div>
            <Separator />
            <Button
              variant="destructive"
              onClick={() => setClearDialogOpen(true)}
              className="w-full"
            >
              <Trash2 className="size-4 mr-2" />
              Clear All Data
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* About */}
      <motion.div variants={item}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Info className="size-5 text-amber-500" />
              About
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">App</span>
                <span className="text-sm font-medium">ReadFlow</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Version</span>
                <span className="text-sm font-medium">1.0.0</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Storage</span>
                <span className="text-sm font-medium">Local (IndexedDB)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Clear Data Dialog */}
      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear All Data</DialogTitle>
            <DialogDescription>
              This will permanently delete all your books, reading sessions, and statistics. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClearDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleClearData}>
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
