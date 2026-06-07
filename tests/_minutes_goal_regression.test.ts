/**
 * Regression test for the full user-reported flow.
 *
 * Scenario (after a page refresh):
 *   - IndexedDB "goals" contains TWO records:
 *       (a) an OLDER pages 15 goal  (the user's previous goal)
 *       (b) a NEWER minutes 15 goal (the user's current goal)
 *   - IndexedDB "dailyStats" for today has:
 *       pagesRead: 28
 *       readingTime: 3
 *
 * Expected (per the user's spec):
 *   - getCurrentGoal() should return (b), the minutes/15 goal.
 *   - getTodayGoalProgress() should return { current: 3, target: 15, unit: 'minutes' }.
 *   - The displayed text should be "3 / 15 minutes", NOT "28 / 15 minutes".
 *
 * Before the fix:
 *   - getCurrentGoal() returned (a) (the pages/15 goal) because IndexedDB
 *     getAll() returns records in key order, and the random id of (a)
 *     sorted after the random id of (b).
 *   - getTodayGoalProgress() returned { current: 28, target: 15, unit: 'pages' }
 *   - The displayed text was "28 / 15 pages" — but on the dashboard/HomePage
 *     the "Today" card still showed "<duration> · 28 pages" and the user
 *     mistook the goal progress for "minutes" (or, in the live app, the
 *     label was wrong because the goal loaded was wrong).
 */

import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
(globalThis as any).indexedDB = new IDBFactory();

import * as db from "../src/lib/pdf-db";
import { useAppStore } from "../src/store/pdf-store";

async function putRaw(goal: any) {
  return new Promise<void>((resolve, reject) => {
    const req = indexedDB.open("pdfReaderDB");
    req.onsuccess = () => {
      const tx = req.result.transaction("goals", "readwrite");
      tx.objectStore("goals").put(goal);
      tx.oncomplete = () => { req.result.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  });
}

async function putStat(stat: any) {
  return new Promise<void>((resolve, reject) => {
    const req = indexedDB.open("pdfReaderDB");
    req.onsuccess = () => {
      const tx = req.result.transaction("dailyStats", "readwrite");
      tx.objectStore("dailyStats").put(stat);
      tx.oncomplete = () => { req.result.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  });
}

async function main() {
  // Reset
  await new Promise<void>((res) => {
    const r = indexedDB.deleteDatabase("pdfReaderDB");
    r.onsuccess = () => res();
    r.onerror = () => res();
    r.onblocked = () => res();
  });

  // Open DB with upgrade so stores exist
  await new Promise<void>((res, rej) => {
    const r = indexedDB.open("pdfReaderDB", 6);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains("goals")) d.createObjectStore("goals", { keyPath: "id" });
      if (!d.objectStoreNames.contains("dailyStats")) {
        const ss = d.createObjectStore("dailyStats", { keyPath: "date" });
        ss.createIndex("date", "date");
      }
      if (!d.objectStoreNames.contains("books")) {
        const bs = d.createObjectStore("books", { keyPath: "id" });
        bs.createIndex("status", "status");
        bs.createIndex("lastReadAt", "lastReadAt");
        bs.createIndex("queueOrder", "queueOrder");
      }
      if (!d.objectStoreNames.contains("sessions")) {
        const ss = d.createObjectStore("sessions", { keyPath: "id" });
        ss.createIndex("bookId", "bookId");
        ss.createIndex("startedAt", "startedAt");
      }
      if (!d.objectStoreNames.contains("settings")) d.createObjectStore("settings", { keyPath: "key" });
      if (!d.objectStoreNames.contains("bookmarks")) {
        const bs = d.createObjectStore("bookmarks", { keyPath: "id" });
        bs.createIndex("bookId", "bookId");
        bs.createIndex("bookId_pageNumber", ["bookId", "pageNumber"]);
      }
      if (!d.objectStoreNames.contains("highlights")) {
        const hs = d.createObjectStore("highlights", { keyPath: "id" });
        hs.createIndex("bookId", "bookId");
        hs.createIndex("bookId_pageNumber", ["bookId", "pageNumber"]);
      }
      if (!d.objectStoreNames.contains("notes")) {
        const ns = d.createObjectStore("notes", { keyPath: "id" });
        ns.createIndex("bookId", "bookId");
        ns.createIndex("bookId_pageNumber", ["bookId", "pageNumber"]);
        ns.createIndex("createdAt", "createdAt");
      }
      if (!d.objectStoreNames.contains("reflections")) {
        const rs = d.createObjectStore("reflections", { keyPath: "id" });
        rs.createIndex("bookId", "bookId");
        rs.createIndex("createdAt", "createdAt");
      }
    };
    r.onsuccess = () => { r.result.close(); res(); };
    r.onerror = () => rej(r.error);
  });

  // Seed two goals: OLDER "pages/15" (lex-larger id) + NEWER "minutes/15" (lex-smaller id)
  // This is the exact pattern that triggered the bug for the user.
  await putRaw({
    id: "zzz_old_pages_goal",           // lex-last → would be picked by buggy code
    type: "pages",
    dailyTarget: 15,
    createdAt: 1000,
    updatedAt: 1000,
  });
  await putRaw({
    id: "aaa_new_minutes_goal",         // lex-first → dropped by buggy code
    type: "minutes",
    dailyTarget: 15,
    createdAt: 2000,
    updatedAt: 2000,
  });

  // Seed today's dailyStats
  const today = new Date().toISOString().slice(0, 10);
  await putStat({
    date: today,
    readingTime: 3,
    pagesRead: 28,
    sessionsCount: 3,
  });

  console.log("\n=== Simulating a page refresh ===");
  console.log("  IndexedDB seeded with:");
  console.log("    OLD goal: id=zzz_old_pages_goal, type=pages, updatedAt=1000");
  console.log("    NEW goal: id=aaa_new_minutes_goal, type=minutes, updatedAt=2000");
  console.log(`    dailyStats[${today}]: pagesRead=28, readingTime=3`);

  // Run the real store initialize (the path the browser takes on refresh)
  await useAppStore.getState().initialize();

  const goal = useAppStore.getState().goal;
  const progress = useAppStore.getState().getTodayGoalProgress();

  console.log("\n=== After initialize() ===");
  console.log("  store.goal       =", goal);
  console.log("  getTodayGoalProgress() =", progress);

  const displayText = `${progress.current} / ${progress.target} ${progress.unit}`;
  const expectedText = `3 / 15 minutes`;

  console.log("\n=== Verdict ===");
  console.log(`  Expected display: "${expectedText}"`);
  console.log(`  Actual display:   "${displayText}"`);
  if (
    goal?.type === "minutes" &&
    progress.current === 3 &&
    progress.target === 15 &&
    progress.unit === "minutes"
  ) {
    console.log("\n  PASS — The minutes goal is loaded and progress is computed from readingTime.");
    process.exit(0);
  } else {
    console.log("\n  FAIL — Either the wrong goal was loaded or the wrong field was used.");
    process.exit(1);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
