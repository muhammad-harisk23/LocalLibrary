/**
 * Deterministic proof of the `getCurrentGoal` ordering bug.
 *
 * We do NOT use the store's setGoal() (which would pick a random id).
 * Instead we put() two goals into IndexedDB directly with carefully
 * chosen ids so that the second one is lex-smaller than the first.
 *
 * Concretely:
 *   - "aaaa..."  → type=pages,   target=15, updatedAt=1000  (older)
 *   - "0000..."  → type=minutes, target=15, updatedAt=2000  (newer)
 *
 * If getCurrentGoal() were correct, it would return the
 * newer "minutes" goal. The implementation, however, sorts by
 * key (id), so it returns "aaaa..." (the lex-last entry) which is
 * the OLDER "pages" goal. The UI loads the old goal type.
 */

import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
(globalThis as any).indexedDB = new IDBFactory();

import * as db from "../src/lib/pdf-db";

async function putRawGoal(goal: any) {
  return new Promise<void>((resolve, reject) => {
    const req = indexedDB.open("pdfReaderDB");
    req.onsuccess = () => {
      const tx = req.result.transaction("goals", "readwrite");
      tx.objectStore("goals").put(goal);
      tx.oncomplete = () => {
        req.result.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  });
}

async function getAllRaw(): Promise<any[]> {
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

async function main() {
  // Reset
  await new Promise<void>((res) => {
    const r = indexedDB.deleteDatabase("pdfReaderDB");
    r.onsuccess = () => res();
    r.onerror = () => res();
    r.onblocked = () => res();
  });

  // Open the DB so the upgrade creates the "goals" store
  await new Promise<void>((res, rej) => {
    const r = indexedDB.open("pdfReaderDB", 6);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("goals")) {
        db.createObjectStore("goals", { keyPath: "id" });
      }
    };
    r.onsuccess = () => {
      r.result.close();
      res();
    };
    r.onerror = () => rej(r.error);
  });

  // Inject two goals:
  //   1) id="aaaa..." → older pages goal
  //   2) id="0000..." → newer minutes goal (but lex first!)
  await putRawGoal({
    id: "aaaa_pushed_first_aaaa",
    type: "pages",
    dailyTarget: 15,
    createdAt: 1000,
    updatedAt: 1000,
  });
  await putRawGoal({
    id: "0000_pushed_second_0000",
    type: "minutes",
    dailyTarget: 15,
    createdAt: 2000,
    updatedAt: 2000,
  });

  console.log("\n=== Raw IDB order (key order, NOT insertion order) ===");
  const all = await getAllRaw();
  for (const g of all) {
    console.log(`  id=${g.id}  type=${g.type}  target=${g.dailyTarget}  updatedAt=${g.updatedAt}`);
  }

  console.log("\n=== Call getCurrentGoal() ===");
  const current = await db.getCurrentGoal();
  console.log("  Returns:", current);

  console.log("\n=== Call again to confirm it is deterministic ===");
  const current2 = await db.getCurrentGoal();
  console.log("  Returns:", current2);

  console.log("\n=== Verdict ===");
  if (current?.type === "minutes" && current?.updatedAt === 2000) {
    console.log("  PASS — getCurrentGoal() returns the most recently updated goal.");
  } else {
    console.log("  FAIL — getCurrentGoal() returned the WRONG goal.");
    console.log("    Expected: type=minutes, updatedAt=2000, id starts with 0000");
    console.log(`    Got:      type=${current?.type}, updatedAt=${current?.updatedAt}, id=${current?.id}`);
    console.log("    Reason:   'goals[goals.length - 1]' picks by key (id) order, not insertion time.");
    console.log("    User impact: after switching the goal, a page refresh can");
    console.log("                load the old goal type and compute progress with the");
    console.log("                wrong field, e.g. 28 pages displayed as '28 minutes'.");
  }
}

main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
