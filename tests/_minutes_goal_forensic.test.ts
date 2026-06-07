/**
 * Forensic test for the Minutes Goal bug.
 *
 *   - Loads the REAL src/store/pdf-store.ts and src/lib/pdf-db.ts
 *   - Backs them with `fake-indexeddb` (the only browser API they touch)
 *   - Forces the zustand store to use that fake IndexedDB
 *   - Exercises the exact scenario the user reported
 *
 * Run with:  npx tsx reports/_minutes_goal_forensic.test.ts
 */

import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";

// Each test process gets its own fresh fake IndexedDB so re-running the
// script is deterministic.
(globalThis as any).indexedDB = new IDBFactory();

// --- Imports: real, unmodified production modules ---------------------
import { useAppStore } from "../src/store/pdf-store";
import * as db from "../src/lib/pdf-db";

// --- Pretty printer ---------------------------------------------------
const pad = (s: string, n: number) => (s + " ".repeat(n)).slice(0, n);
const line = (a: any, b: any, c?: any) =>
  console.log(`  ${pad(String(a), 36)} ${pad(String(b), 14)} ${c ?? ""}`);

async function dumpGoalsRaw(): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("pdfReaderDB");
    req.onsuccess = () => {
      const tx = req.result.transaction("goals", "readonly");
      const all = tx.objectStore("goals").getAll();
      all.onsuccess = () => {
        req.result.close();
        resolve(all.result);
      };
      all.onerror = () => reject(all.error);
    };
    req.onerror = () => reject(req.error);
  });
}

async function dumpTodayStatsRaw(): Promise<any | undefined> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("pdfReaderDB");
    req.onsuccess = () => {
      const today = new Date().toISOString().slice(0, 10);
      const tx = req.result.transaction("dailyStats", "readonly");
      const all = tx.objectStore("dailyStats").getAll();
      all.onsuccess = () => {
        req.result.close();
        const found = all.result.find((s: any) => s.date === today);
        resolve(found);
      };
      all.onerror = () => reject(all.error);
    };
    req.onerror = () => reject(req.error);
  });
}

async function dumpGoal(label: string) {
  const goals = await dumpGoalsRaw();
  console.log(`\n  [${label}] IndexedDB "goals" store: ${goals.length} record(s)`);
  for (const g of goals) {
    line("    goal.id", g.id);
    line("    goal.type", g.type);
    line("    goal.dailyTarget", g.dailyTarget);
    line("    goal.createdAt", g.createdAt);
    line("    goal.updatedAt", g.updatedAt);
  }
  return goals[goals.length - 1];
}

async function dumpTodayStats(label: string) {
  const today = new Date().toISOString().slice(0, 10);
  const s = await dumpTodayStatsRaw();
  console.log(`\n  [${label}] IndexedDB "dailyStats" for ${today}:`);
  if (!s) {
    line("    (no record)", "");
    return s;
  }
  line("    date", s.date);
  line("    readingTime", `${s.readingTime} (type=${typeof s.readingTime})`);
  line("    pagesRead", `${s.pagesRead} (type=${typeof s.pagesRead})`);
  line("    sessionsCount", `${s.sessionsCount} (type=${typeof s.sessionsCount})`);
  return s;
}

async function main() {
  const store = useAppStore.getState();
  console.log("\n══════════════════════════════════════════════════════════════════════");
  console.log("  Minutes-Goal Forensic Test");
  console.log("══════════════════════════════════════════════════════════════════════");

  // ─── Step 1: reset everything ───────────────────────────────────────
  console.log("\n── Step 1: reset (clear DB) ──");
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase("pdfReaderDB");
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
  console.log("  DB cleared");

  // Re-initialize the store from empty DB
  await store.initialize();

  // ─── Step 2: set goal = 15 pages ────────────────────────────────────
  console.log("\n── Step 2: setGoal('pages', 15) ──");
  await store.setGoal("pages", 15);
  await dumpGoal("after step 2");
  await dumpTodayStats("after step 2");
  console.log("\n  [store.goal]", useAppStore.getState().goal);

  // ─── Step 3: read 28 pages (navigate + end short sessions) ─────────
  //
  // The real ReaderPage flow is:
  //   openBook() → startSession()
  //   goToPage(N)  ← user flips pages, this is what writes pagesRead to dailyStats
  //   closeBook(actualSeconds) → endSession(...)
  console.log("\n── Step 3: read 28 pages across 3 short sessions ──");
  const bookId = await store.addBook("Forensic Test Book", "QA", 200, "");
  console.log(`  added book id=${bookId}`);

  // Session 1: navigate 0→10 (10 pages), then end (45s)
  store.openBook(bookId);
  await store.goToPage(10);
  await store.endSession(bookId, 10, 45);

  // Session 2: navigate 10→20 (10 pages), end (45s)
  store.openBook(bookId);
  await store.goToPage(20);
  await store.endSession(bookId, 20, 45);

  // Session 3: navigate 20→28 (8 pages), end (30s)
  store.openBook(bookId);
  await store.goToPage(28);
  await store.endSession(bookId, 28, 30);

  await dumpTodayStats("after step 3");
  const allBooks = await db.getAllBooks();
  const bookAfterStep3 = allBooks.find((b) => b.id === bookId);
  console.log("\n  [book.readingTime]", bookAfterStep3?.readingTime);
  console.log("  [book.currentPage]", bookAfterStep3?.currentPage);

  // ─── Step 4: change goal = 15 minutes, no further reading ───────────
  console.log("\n── Step 4: setGoal('minutes', 15) — no further reading ──");
  await store.setGoal("minutes", 15);
  await dumpGoal("after step 4");
  await dumpTodayStats("after step 4");
  console.log("\n  [store.goal]", useAppStore.getState().goal);

  // ─── Step 5: ask the store for the goal progress the UI will see ───
  console.log("\n── Step 5: getTodayGoalProgress() — what the UI uses ──");
  const progress = useAppStore.getState().getTodayGoalProgress();
  console.log("\n  Raw getTodayGoalProgress() result:");
  line("    current", progress.current, `type=${typeof progress.current}`);
  line("    target", progress.target, `type=${typeof progress.target}`);
  line("    unit", progress.unit, `type=${typeof progress.unit}`);

  console.log("\n  Inputs at this moment:");
  line("    store.goal.type", useAppStore.getState().goal?.type);
  line("    store.goal.dailyTarget", useAppStore.getState().goal?.dailyTarget);
  const todayStats = useAppStore
    .getState()
    .dailyStats.find((s) => s.date === new Date().toISOString().slice(0, 10));
  line("    todayStats.pagesRead", todayStats?.pagesRead);
  line("    todayStats.readingTime", todayStats?.readingTime);
  line("    todayStats.sessionsCount", todayStats?.sessionsCount);

  const displayText = `${progress.current} / ${progress.target} ${progress.unit}`;
  const percent =
    progress.target > 0
      ? Math.min(100, Math.round((progress.current / progress.target) * 100))
      : 0;

  console.log("\n  ╔══════════════════════════════════════════════════════════════╗");
  console.log("  ║ UI DISPLAY                                                   ║");
  console.log(`  ║   <HomePage>  ring label      = "${displayText}"`);
  console.log(`  ║   <Dashboard> goal-card text  = "${displayText}"`);
  console.log(`  ║   <Dashboard> percent         = ${percent}%`);
  console.log("  ╚══════════════════════════════════════════════════════════════╝");

  // ─── Step 6: verdict ────────────────────────────────────────────────
  console.log("\n── Step 6: verdict ──");
  const expectedCurrent =
    useAppStore.getState().goal?.type === "minutes"
      ? todayStats?.readingTime ?? 0
      : todayStats?.pagesRead ?? 0;
  const expectedDisplay = `${expectedCurrent} / ${progress.target} ${progress.unit}`;
  console.log(`  Expected:  "${expectedDisplay}"`);
  console.log(`  Actual:    "${displayText}"`);

  if (displayText === expectedDisplay) {
    console.log("\n  PASS: getTodayGoalProgress() returns the right value for the active goal type.");
  } else {
    console.log("\n  FAIL: getTodayGoalProgress() leaks pagesRead into a minutes goal.");
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  }
);
