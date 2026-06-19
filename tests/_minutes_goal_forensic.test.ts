/**
 * Forensic test for the Minutes Goal bug (updated for live reading time + multi-goal).
 *
 * Run with:  npx tsx tests/_minutes_goal_forensic.test.ts
 */

import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";

(globalThis as any).indexedDB = new IDBFactory();

import { useAppStore } from "../src/store/pdf-store";

async function main() {
  const store = useAppStore.getState();
  console.log("\n══════════════════════════════════════════════════════════════════════");
  console.log("  Minutes-Goal Forensic Test (v2 — live reading + multi-goal)");
  console.log("══════════════════════════════════════════════════════════════════════");

  // ─── Step 1: reset ──────────────────────────────────────────────
  console.log("\n── Step 1: reset (clear DB) ──");
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase("pdfReaderDB");
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
  console.log("  DB cleared");
  await store.initialize();

  // ─── Step 2: set global goal = 3 minutes ────────────────────────
  console.log("\n── Step 2: setGoal('minutes', 3, 'global') ──");
  await store.setGoal("minutes", 3, "global");
  console.log("  [store.goals]", useAppStore.getState().goals.length);
  const goal = useAppStore.getState().goal;
  console.log("  [store.goal]", goal ? `type=${goal.type} target=${goal.dailyTarget} scope=${goal.scope}` : "null");

  // ─── Step 3: add a per-book goal (DDIA → 20 min) ───────────────
  console.log("\n── Step 3: add book goal 'DDIA' → 20 min/day ──");
  const ddiaId = await store.addBook("DDIA", "Martin Kleppmann", 600, "");
  await store.setGoal("minutes", 20, "book", ddiaId, "DDIA");
  console.log("  [store.goals]", useAppStore.getState().goals.length);

  // ─── Step 4: simulate reading without closing the reader ────────
  console.log("\n── Step 4: simulate live reading (75 seconds) ──");
  store.openBook(ddiaId);
  store.updateLiveReadingTime(ddiaId, 30);
  console.log("  After 30s: liveReadingSeconds =", useAppStore.getState().liveReadingSeconds);

  let progress = useAppStore.getState().getTodayGoalProgress();
  console.log("  getTodayGoalProgress() after 30s:", `current=${progress.current.toFixed(2)} target=${progress.target}`);

  // Live reading reactivity test (during active session)
  const liveBefore = useAppStore.getState().liveReadingSeconds;
  store.updateLiveReadingTime(ddiaId, 120);
  const liveAfter = useAppStore.getState().liveReadingSeconds;
  if (liveAfter === 120 && liveAfter > liveBefore) {
    console.log("  ✅ updateLiveReadingTime() updates store reactively");
  } else {
    console.log("  ❌ Store reactivity failed");
    process.exit(1);
  }

  // Reset to 75s
  store.updateLiveReadingTime(ddiaId, 75);

  progress = useAppStore.getState().getTodayGoalProgress();
  console.log("  getTodayGoalProgress() after 75s:", `current=${progress.current.toFixed(2)} target=${progress.target}`);

  // ─── Step 5: check all goals progress ───────────────────────────
  console.log("\n── Step 5: getAllGoalsProgress() ──");
  const allProgress = useAppStore.getState().getAllGoalsProgress();
  for (const gp of allProgress) {
    console.log(`  Goal: scope=${gp.goal.scope} type=${gp.goal.type} target=${gp.goal.dailyTarget}`);
    console.log(`    current=${gp.current.toFixed(2)} min, percent=${gp.percent}%, achieved=${gp.achieved}`);
  }

  // ─── Step 6: end session → persist to IndexedDB ─────────────────
  console.log("\n── Step 6: endSession with 75 seconds ──");
  await useAppStore.getState().endSession(ddiaId, 5, 75);
  console.log("  session ended. liveReadingSeconds =", useAppStore.getState().liveReadingSeconds);

  progress = useAppStore.getState().getTodayGoalProgress();
  console.log("  getTodayGoalProgress() after endSession:", `current=${progress.current.toFixed(2)} target=${progress.target}`);

  // ─── Step 7: verify ─────────────────────────────────────────────
  console.log("\n── Step 7: Verdict ──");
  let passed = true;

  // Test 1: Live reading time reflected in goal progress
  console.log("\n  Test 1: Live reading time display:");
  const expectedMinutes = 1.25;
  const actualCurrent = useAppStore.getState().getTodayGoalProgress().current;
  if (Math.abs(actualCurrent - expectedMinutes) < 0.1) {
    console.log("    ✅ 75 sec reading shows as ~1.3 min in goal progress");
  } else {
    console.log(`    ❌ Expected ~${expectedMinutes}, got ${actualCurrent}`);
    passed = false;
  }

  // Test 2: Multiple goals
  console.log("\n  Test 2: Multiple goals:");
  const goals = useAppStore.getState().goals;
  if (goals.length >= 2) {
    console.log(`    ✅ ${goals.length} goals active (global + per-book)`);
  } else {
    console.log(`    ❌ Expected >=2 goals, got ${goals.length}`);
    passed = false;
  }

  // Test 3: Per-book goal tracking
  console.log("\n  Test 3: Per-book goal tracking:");
  const allGp = useAppStore.getState().getAllGoalsProgress();
  const bookGoal = allGp.find((g) => g.goal.scope === "book");
  if (bookGoal && bookGoal.goal.bookTitle === "DDIA") {
    console.log(`    ✅ Per-book goal for "${bookGoal.goal.bookTitle}" found`);
    console.log(`       Current: ${bookGoal.current.toFixed(2)} min / Target: ${bookGoal.target} min`);
  } else {
    console.log("    ❌ Per-book goal not found");
    passed = false;
  }

  console.log("\n══════════════════════════════════════════════════════════════════════");
  console.log(passed ? "  ✅ ALL TESTS PASSED" : "  ❌ SOME TESTS FAILED");
  console.log("══════════════════════════════════════════════════════════════════════\n");
  process.exit(passed ? 0 : 1);
}

main().then(
  () => process.exit(0),
  (err) => { console.error(err); process.exit(1); }
);