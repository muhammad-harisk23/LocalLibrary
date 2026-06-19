/**
 * Unit test for clearAllData().
 *
 * Seeds all 10 IndexedDB stores with sample records, calls clearAllData(),
 * then verifies:
 *   - Every store is empty (getAll().length === 0)
 *   - getTodayGoalProgress() returns { current: 0, target: 0, unit: "minutes" }
 *
 * Run with:  npx tsx reports/_clear_all_data.test.ts
 */

import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
(globalThis as any).indexedDB = new IDBFactory();

import * as db from "../src/lib/pdf-db";
import { useAppStore } from "../src/store/pdf-store";

const STORE_NAMES = [
  "pdfFiles",
  "books",
  "sessions",
  "goals",
  "dailyStats",
  "settings",
  "bookmarks",
  "highlights",
  "notes",
  "reflections",
] as const;

// ─── Helpers: raw IndexedDB access ─────────────────────────────

async function getRawCount(storeName: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("pdfReaderDB");
    req.onsuccess = () => {
      const tx = req.result.transaction(storeName, "readonly");
      const all = tx.objectStore(storeName).getAll();
      all.onsuccess = () => {
        req.result.close();
        resolve(all.result.length);
      };
      all.onerror = () => reject(all.error);
    };
    req.onerror = () => reject(req.error);
  });
}

async function getRawAll(storeName: string): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("pdfReaderDB");
    req.onsuccess = () => {
      const tx = req.result.transaction(storeName, "readonly");
      const all = tx.objectStore(storeName).getAll();
      all.onsuccess = () => {
        req.result.close();
        resolve(all.result);
      };
      all.onerror = () => reject(all.error);
    };
    req.onerror = () => reject(req.error);
  });
}

function line(label: string, value: any) {
  console.log(`  ${(label + ":").padEnd(42)} ${value}`);
}

// ─── Seed helper: put raw data into any store ──────────────────

async function putRaw(storeName: string, data: any, key?: IDBValidKey) {
  return new Promise<void>((resolve, reject) => {
    const req = indexedDB.open("pdfReaderDB");
    req.onsuccess = () => {
      const tx = req.result.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(data, key);
      tx.oncomplete = () => { req.result.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  });
}

// ─── Main test ────────────────────────────────────────────────

async function main() {
  console.log("\n══════════════════════════════════════════════════════════════════════");
  console.log("  clearAllData() Unit Test");
  console.log("══════════════════════════════════════════════════════════════════════\n");

  // ─── Step 1: Reset ─────────────────────────────────────────
  console.log("── Step 1: Reset IndexedDB ──");
  await new Promise<void>((res) => {
    const r = indexedDB.deleteDatabase("pdfReaderDB");
    r.onsuccess = () => res();
    r.onerror = () => res();
    r.onblocked = () => res();
  });
  console.log("  DB deleted\n");

  // ─── Step 2: Open DB (trigger upgrade to create stores) ────
  console.log("── Step 2: Open DB (create all stores) ──");
  const store = useAppStore.getState();
  await store.initialize();
  console.log("  Store initialized\n");

  // ─── Step 3: Seed every store with sample data ─────────────
  console.log("── Step 3: Seed 10 stores with sample data ──");

  // (a) pdfFiles — stores ArrayBuffer, put with explicit key
  await putRaw("pdfFiles", new ArrayBuffer(8), "book-1");
  const pdfFileKey = await getRawAll("pdfFiles");
  line("pdfFiles seeded", `${pdfFileKey.length} record(s)`);

  // (b) books
  await db.saveBook({
    id: "book-1",
    title: "Clear Test Book",
    author: "QA",
    totalPages: 200,
    currentPage: 42,
    progress: 21,
    coverImage: "",
    readingTime: 10,
    lastReadAt: Date.now(),
    addedAt: Date.now(),
    finishedAt: null,
    status: "reading",
    queueOrder: 0,
  });
  line("books seeded", `${(await getRawCount("books"))} record(s)`);

  // (c) sessions
  await db.saveSession({
    id: "session-1",
    bookId: "book-1",
    startedAt: Date.now() - 60000,
    endedAt: Date.now(),
    duration: 60,
    pagesRead: 5,
    startPage: 0,
    endPage: 5,
  });
  line("sessions seeded", `${(await getRawCount("sessions"))} record(s)`);

  // (d) goals
  await db.saveGoal({
    id: "goal-1",
    scope: "global",
    type: "pages",
    dailyTarget: 30,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  line("goals seeded", `${(await getRawCount("goals"))} record(s)`);

  // (e) dailyStats
  const today = new Date().toISOString().slice(0, 10);
  await db.saveDailyStats({
    date: today,
    readingTime: 5,
    pagesRead: 28,
    sessionsCount: 3,
  });
  line("dailyStats seeded", `${(await getRawCount("dailyStats"))} record(s)`);

  // (f) settings
  await db.saveSetting("darkMode", true);
  await db.saveSetting("defaultView", "grid");
  line("settings seeded", `${(await getRawCount("settings"))} record(s)`);

  // (g) bookmarks
  await db.saveBookmark({
    id: "bm-1",
    bookId: "book-1",
    pageNumber: 10,
    label: "Important",
    createdAt: Date.now(),
    color: "#eab308",
  });
  line("bookmarks seeded", `${(await getRawCount("bookmarks"))} record(s)`);

  // (h) highlights
  await db.saveHighlight({
    id: "hl-1",
    bookId: "book-1",
    pageNumber: 15,
    text: "This is a test highlight",
    color: "yellow",
    style: "highlight",
    createdAt: Date.now(),
  });
  line("highlights seeded", `${(await getRawCount("highlights"))} record(s)`);

  // (i) notes
  await db.saveNote({
    id: "note-1",
    bookId: "book-1",
    pageNumber: 20,
    text: "This is a test note",
    type: "quick",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  line("notes seeded", `${(await getRawCount("notes"))} record(s)`);

  // (j) reflections
  await db.saveReflection({
    id: "ref-1",
    bookId: "book-1",
    sessionId: "session-1",
    text: "This is a test reflection",
    createdAt: Date.now(),
  });
  line("reflections seeded", `${(await getRawCount("reflections"))} record(s)`);

  // ─── Step 4: Reload store into memory ──────────────────────
  console.log("\n── Step 4: Reload store from seeded DB ──");
  await store.initialize();
  const progressBefore = useAppStore.getState().getTodayGoalProgress();
  line("store.goal before clear", `${useAppStore.getState().goal?.type} target=${useAppStore.getState().goal?.dailyTarget}`);
  line("getTodayGoalProgress() before clear", `current=${progressBefore.current} target=${progressBefore.target} unit=${progressBefore.unit}`);

  // ─── Step 5: Call clearAllData() ──────────────────────────
  console.log("\n── Step 5: Call clearAllData() ──");
  await db.clearAllData();
  console.log("  clearAllData() completed\n");

  // ─── Step 6: Verify ALL stores are empty ──────────────────
  console.log("── Step 6: Verify all 10 stores are empty ──");

  let allEmpty = true;
  const counts: Record<string, number> = {};

  for (const name of STORE_NAMES) {
    const count = await getRawCount(name);
    counts[name] = count;
    const empty = count === 0;
    if (!empty) allEmpty = false;
    console.log(`  ${(name + ":").padEnd(20)} ${empty ? "✅ EMPTY" : `❌ ${count} records remain`}`);
  }

  console.log("");

  // ─── Step 7: Verify getTodayGoalProgress() returns zeros ──
  console.log("── Step 7: Verify getTodayGoalProgress() after clear ──");

  await store.initialize();
  const progressAfter = useAppStore.getState().getTodayGoalProgress();
  line("store.goal after clear", `${useAppStore.getState().goal}`);
  line("getTodayGoalProgress().current", progressAfter.current);
  line("getTodayGoalProgress().target", progressAfter.target);
  line("getTodayGoalProgress().unit", progressAfter.unit);

  const progressZero =
    progressAfter.current === 0 &&
    progressAfter.target === 0 &&
    progressAfter.unit === "minutes";

  // ─── Step 8: Verdict ──────────────────────────────────────
  console.log("\n═══ VERDICT ═══");
  if (allEmpty && progressZero) {
    console.log("  ✅ PASS — All 10 stores empty, goal progress reset to zeros.");
    process.exit(0);
  }

  if (!allEmpty) {
    console.log("  ❌ FAIL — Some stores still contain data:");
    for (const name of STORE_NAMES) {
      if (counts[name] > 0) {
        console.log(`         ${name}: ${counts[name]} record(s)`);
      }
    }
  }
  if (!progressZero) {
    console.log(`  ❌ FAIL — getTodayGoalProgress() = { current: ${progressAfter.current}, target: ${progressAfter.target}, unit: "${progressAfter.unit}" }`);
    console.log(`         Expected: { current: 0, target: 0, unit: "minutes" }`);
  }
  process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
