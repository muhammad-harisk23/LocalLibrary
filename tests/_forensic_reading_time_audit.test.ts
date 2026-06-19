/**
 * FORENSIC READING TIME AUDIT
 *
 * Traces the full lifecycle:
 *   openBook() → startSession() → goToPage() → endSession()
 *
 * Tests each claim individually with logs at every step.
 * Also simulates the EXACT race conditions from the real UI.
 *
 * Run: npx tsx tests/_forensic_reading_time_audit.test.ts
 */

import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";

(globalThis as any).indexedDB = new IDBFactory();

import { useAppStore } from "../src/store/pdf-store";
import * as db from "../src/lib/pdf-db";
import { format } from "date-fns";

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string) {
  if (condition) {
    console.log(`  ✅ ${label}`);
    passed++;
  } else {
    console.log(`  ❌ ${label}`);
    failed++;
  }
}

async function resetDB() {
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase("pdfReaderDB");
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

async function main() {
  console.log("\n╔══════════════════════════════════════════════════════════════════════╗");
  console.log("║        FORENSIC READING TIME AUDIT                                  ║");
  console.log("╚══════════════════════════════════════════════════════════════════════╝\n");

  // ═══════════════════════════════════════════════════════════
  // SCENARIO 1: Normal direct endSession call
  // ═══════════════════════════════════════════════════════════
  console.log("─── SCENARIO 1: Direct endSession call (baseline) ───\n");
  await resetDB();
  await useAppStore.getState().initialize();

  const bookId1 = await useAppStore.getState().addBook("Test Book", "Test Author", 100, "");
  await useAppStore.getState().setGoal("minutes", 10, "global");
  await useAppStore.getState().openBook(bookId1);
  await useAppStore.getState().goToPage(10);
  useAppStore.getState().updateLiveReadingTime(bookId1, 75);
  
  const statsBeforeEnd = await db.getDailyStats(format(new Date(), "yyyy-MM-dd"));
  console.log(`  DB BEFORE endSession: pagesRead=${statsBeforeEnd?.pagesRead} readingTime=${statsBeforeEnd?.readingTime} sessionsCount=${statsBeforeEnd?.sessionsCount}`);

  const sessionResult = await useAppStore.getState().endSession(bookId1, 10, 75);
  assert(!!sessionResult, "endSession returns session object");
  assert(sessionResult!.duration === 75, `duration = 75 (got ${sessionResult!.duration})`);

  const statsAfterEnd = await db.getDailyStats(format(new Date(), "yyyy-MM-dd"));
  console.log(`  DB AFTER endSession: pagesRead=${statsAfterEnd?.pagesRead} readingTime=${statsAfterEnd?.readingTime} sessionsCount=${statsAfterEnd?.sessionsCount}`);
  assert(statsAfterEnd!.readingTime > 0, `readingTime > 0 in DB (got ${statsAfterEnd?.readingTime})`);
  assert(statsAfterEnd!.sessionsCount === 1, `sessionsCount = 1 (got ${statsAfterEnd?.sessionsCount})`);

  const todayStats = useAppStore.getState().dailyStats.find(s => s.date === format(new Date(), "yyyy-MM-dd"));
  assert(todayStats!.readingTime > 0, `readingTime > 0 in store (got ${todayStats?.readingTime})`);

  const progress = useAppStore.getState().getTodayGoalProgress();
  assert(progress.current > 0, `goal current > 0 (got ${progress.current})`);

  // ═══════════════════════════════════════════════════════════
  // SCENARIO 2: SIMULATING THE EXACT UI RACE CONDITION
  // 
  // In the real app, handleClose() does:
  //   goToPage(currentPage).catch(() => {});
  //   closeBook(seconds).catch(() => {});
  //
  // Both run concurrently. closeBook() does set({ currentBookId: null })
  // which triggers Reader unmount, whose cleanup also calls endSession.
  //
  // The cleanup's endSession runs alongside closeBook's endSession,
  // AND the cleanup does:
  //   useAppStore.setState({ ..., activeSession: null, sessionStartTime: null })
  // SYNCHRONOUSLY after calling endSession.
  //
  // This means closeBook's endSession may see activeSession as null.
  // ═══════════════════════════════════════════════════════════
  console.log(`\n\n─── SCENARIO 2: Simulating closeBook + cleanup race (goToPage + closeBook + cleanup endSession) ───\n`);

  await resetDB();
  await useAppStore.getState().initialize();

  const bookId2 = await useAppStore.getState().addBook("Race Book", "Author", 100, "");
  await useAppStore.getState().setGoal("minutes", 10, "global");
  await useAppStore.getState().openBook(bookId2);
  await useAppStore.getState().goToPage(5);
  useAppStore.getState().updateLiveReadingTime(bookId2, 75);

  // Simulate handleClose:
  // Step 1: Fire goToPage (fire-and-forget)
  const goToPagePromise = useAppStore.getState().goToPage(10).catch(() => {});

  // Step 2: Simulate what closeBook does
  const closeBookPromise = (async () => {
    const state = useAppStore.getState();
    const bookId = state.currentBookId;
    const activeSession = state.activeSession;
    const sessionStartTime = state.sessionStartTime;
    const liveReadingSeconds = state.liveReadingSeconds;
    const book = state.books.find(b => b.id === bookId);
    const endPage = book?.currentPage || 1;

    let finalDuration = liveReadingSeconds; // 75
    // actualDurationSeconds not passed here, so skip

    // Simulate closeBook's set() that triggers unmount
    useAppStore.setState({
      currentBookId: null,
      currentPage: "home" as any,
    });

    // SIMULATE CLEANUP: This is what the ReaderPage cleanup effect does
    // It fires because currentBookId was set to null
    const cleanupPromise = (async () => {
      const cleanupState = useAppStore.getState();
      const cleanupBookId = cleanupState.currentBookId; // null now
      // But cleanup uses a ref: currentBookIdRef.current
      // We pass bookId directly
      if (bookId && activeSession) {
        const seconds = finalDuration > 0 ? finalDuration : Math.max(1, Math.round((Date.now() - sessionStartTime) / 1000));
        try {
          await cleanupState.endSession(bookId, endPage, seconds > 0 ? seconds : undefined);
        } catch (e) {
          console.error("Cleanup endSession failed:", e);
        }
        // This is the CRITICAL part — cleanup clears activeSession SYNCHRONOUSLY
        useAppStore.setState({
          currentBookId: null,
          currentPage: "home",
          activeSession: null,
          sessionStartTime: null,
        });
      }
    })();

    // Now closeBook's own endSession call (the one that might see null)
    if (bookId && activeSession) {
      const duration = finalDuration > 0 ? finalDuration : Math.max(1, Math.round((Date.now() - sessionStartTime) / 1000));
      try {
        const completedSession = await useAppStore.getState().endSession(bookId, endPage, duration > 0 ? duration : undefined);
      } catch (err) {
        console.error("closeBook endSession failed:", err);
      }
    }

    await cleanupPromise;
  })();

  await Promise.all([goToPagePromise, closeBookPromise]);

  // Check results
  const todayStr2 = format(new Date(), "yyyy-MM-dd");
  const statsRace = await db.getDailyStats(todayStr2);
  console.log(`\n  [RACE RESULT] DB dailyStats:`);
  console.log(`     pagesRead: ${statsRace?.pagesRead}`);
  console.log(`     readingTime: ${statsRace?.readingTime}`);
  console.log(`     sessionsCount: ${statsRace?.sessionsCount}`);

  const storeState = useAppStore.getState();
  const storeDaily = storeState.dailyStats.find(s => s.date === todayStr2);
  console.log(`  [RACE RESULT] Store dailyStats:`);
  console.log(`     pagesRead: ${storeDaily?.pagesRead}`);
  console.log(`     readingTime: ${storeDaily?.readingTime}`);
  console.log(`     sessionsCount: ${storeDaily?.sessionsCount}`);

  if (statsRace && statsRace.readingTime > 0 && statsRace.sessionsCount >= 1) {
    assert(true, "Data correctly persisted despite race");
  } else {
    assert(false, `DATA LOST — readingTime=${statsRace?.readingTime} sessionsCount=${statsRace?.sessionsCount}`);
  }

  // ═══════════════════════════════════════════════════════════
  // SCENARIO 3: goToPage OVERWRITES endSession's dailyStats
  //
  // The most dangerous race: what if goToPage's saveDailyStats
  // runs AFTER endSession's saveDailyStats and overwrites
  // readingTime back to 0?
  // ═══════════════════════════════════════════════════════════
  console.log(`\n\n─── SCENARIO 3: goToPage after endSession (overwrite test) ───\n`);

  await resetDB();
  await useAppStore.getState().initialize();

  const bookId3 = await useAppStore.getState().addBook("Overwrite Book", "Author", 100, "");
  await useAppStore.getState().openBook(bookId3);
  await useAppStore.getState().goToPage(5);

  // First endSession writes readingTime=1.25
  await useAppStore.getState().endSession(bookId3, 5, 75);
  
  const statsAfterEndSession = await db.getDailyStats(format(new Date(), "yyyy-MM-dd"));
  console.log(`  After endSession: readingTime=${statsAfterEndSession?.readingTime}`);
  
  // Then goToPage runs after — simulates race where goToPage's 
  // fire-and-forget completes AFTER endSession
  await useAppStore.getState().goToPage(10);
  
  const statsAfterGoToPage = await db.getDailyStats(format(new Date(), "yyyy-MM-dd"));
  console.log(`  After goToPage: readingTime=${statsAfterGoToPage?.readingTime} pagesRead=${statsAfterGoToPage?.pagesRead}`);
  assert(statsAfterGoToPage!.readingTime > 0, "readingTime stays > 0 after goToPage overwrite");
  assert(statsAfterGoToPage!.pagesRead >= 10, `pagesRead >= 10 (got ${statsAfterGoToPage?.pagesRead})`);

  // ═══════════════════════════════════════════════════════════
  // SCENARIO 4: What if BOTH endSessions succeed and double-count?
  // ═══════════════════════════════════════════════════════════
  console.log(`\n\n─── SCENARIO 4: Double endSession (simulating both cleanup AND closeBook both writing) ───\n`);

  await resetDB();
  await useAppStore.getState().initialize();

  const bookId4 = await useAppStore.getState().addBook("Double Book", "Author", 100, "");
  await useAppStore.getState().openBook(bookId4);
  await useAppStore.getState().goToPage(5);

  // Both endSession calls read the same activeSession
  const promise1 = useAppStore.getState().endSession(bookId4, 10, 75);
  const promise2 = useAppStore.getState().endSession(bookId4, 10, 75);
  await Promise.all([promise1, promise2]);

  const statsDouble = await db.getDailyStats(format(new Date(), "yyyy-MM-dd"));
  console.log(`  DB after double endSession: readingTime=${statsDouble?.readingTime} sessionsCount=${statsDouble?.sessionsCount}`);
  // If double-counted, readingTime = 1.25 + 1.25 = 2.5, sessionsCount = 1 + 1 = 2
  console.log(`  Expected if single write: readingTime=1.25 sessionsCount=1`);
  console.log(`  Expected if double write: readingTime=2.5 sessionsCount=2`);
  console.log(`  Actual:                 readingTime=${statsDouble?.readingTime} sessionsCount=${statsDouble?.sessionsCount}`);
  
  if (statsDouble!.sessionsCount > 1 || statsDouble!.readingTime > 1.3) {
    console.log(`  ⚠️ DOUBLE-COUNT DETECTED! This means both endSession calls completed without any abortion.`);
  }

  // ═══════════════════════════════════════════════════════════
  // SCENARIO 5: goToPage overwrites dailyStats with readingTime=0
  // This is the KEY scenario: if goToPage reads dailyStats BEFORE
  // endSession writes readingTime, then goToPage's save OVERWRITES
  // endSession's readingTime with 0.
  // ═══════════════════════════════════════════════════════════
  console.log(`\n\n─── SCENARIO 5: FORCE race — goToPage reads BEFORE endSession writes ───\n`);
  
  await resetDB();
  await useAppStore.getState().initialize();

  const bookId5 = await useAppStore.getState().addBook("Race 2", "Author", 100, "");
  await useAppStore.getState().openBook(bookId5);
  await useAppStore.getState().goToPage(5);

  // Simulate the EXACT race from handleClose:
  // goToPage reads dailyStats (readingTime=0)
  // endSession writes dailyStats (readingTime=1.25)
  // goToPage writes dailyStats (readingTime=0) — OVERWRITE!
  
  // Step 1: goToPage reads dailyStats (simulating early read before endSession)
  const todayStr5 = format(new Date(), "yyyy-MM-dd");
  const existingStats5 = await db.getDailyStats(todayStr5);
  console.log(`  goToPage read dailyStats: readingTime=${existingStats5?.readingTime} pagesRead=${existingStats5?.pagesRead}`);
  
  const statsCopy = existingStats5 || { date: todayStr5, readingTime: 0, pagesRead: 0, sessionsCount: 0 };
  
  // Step 2: endSession reads and writes dailyStats
  await useAppStore.getState().endSession(bookId5, 5, 75);
  const statsAfter5 = await db.getDailyStats(todayStr5);
  console.log(`  After endSession: readingTime=${statsAfter5?.readingTime} pagesRead=${statsAfter5?.pagesRead}`);
  
  // Step 3: goToPage writes using the STALE statsCopy (readingTime=0!)
  const pagesRead5 = 5;
  statsCopy.pagesRead += pagesRead5;
  statsCopy.sessionsCount = statsCopy.sessionsCount || 0;
  await db.saveDailyStats(statsCopy);
  
  const statsFinal5 = await db.getDailyStats(todayStr5);
  console.log(`  After goToPage overwrite: readingTime=${statsFinal5?.readingTime} pagesRead=${statsFinal5?.pagesRead}`);
  console.log(`  ⚠️  goToPage overwrite critical: readingTime is now ${statsFinal5?.readingTime === 0 ? "0 (DATA LOST!)" : "preserved"}`);
  
  if (statsFinal5?.readingTime === 0) {
    assert(false, "SCENARIO 5 CONFIRMED: goToPage overwrites dailyStats.readingTime to 0 when it reads stale data");
  } else {
    assert(true, "No overwrite (data preserved)");
  }

  // ═══════════════════════════════════════════════════════════
  // SUMMARY
  // ═══════════════════════════════════════════════════════════
  console.log(`\n\n══════════════════════════════════════════════════════════════════════`);
  console.log(`  TRACE ANALYSIS`);
  console.log(`══════════════════════════════════════════════════════════════════════`);
  
  console.log(`\n  Call flow in real app:`);
  console.log(`  1. handleClose()`);
  console.log(`     ├── goToPage(currentPage)  (fire-and-forget)`);
  console.log(`     │    ├── Updates book.currentPage`);
  console.log(`     │    ├── Reads dailyStats from DB`);
  console.log(`     │    ├── Saves dailyStats with readingTime (stale or current)`);
  console.log(`     │    └── Updates store dailyStats`);
  console.log(`     └── closeBook(seconds)  (fire-and-forget)`);
  console.log(`          ├── set({ currentBookId: null })  ← triggers React unmount`);
  console.log(`          │                                    Reader cleanup fires:`);
  console.log(`          │                                      ├── endSession() (async)`);
  console.log(`          │                                      └── setState({ activeSession: null })`);
  console.log(`          └── endSession(bookId, endPage, duration)`);
  console.log(`               ├── Reads activeSession from store`);
  console.log(`               ├── If null → ABORT (cleanup already cleared it)`);
  console.log(`               └── If exists → saves session + dailyStats`);

  console.log(`\n  CRITICAL RACE WINDOWS:`);
  console.log(`  [A] goToPage's dailyStats read vs endSession's dailyStats write:`);
  console.log(`      If goToPage reads BEFORE endSession writes,`);
  console.log(`      goToPage saves stale data (readingTime=0) INTO the DB.`);
  console.log(`      RESULT: readingTime = 0 in dailyStats ✅ CONFIRMED as possibility`);
  
  console.log(`  [B] Cleanup's setState({ activeSession: null }) vs closeBook's endSession:`);
  console.log(`      If cleanup runs setState BEFORE closeBook's endSession reads,`);
  console.log(`      closeBook's endSession sees activeSession=null and ABORTS.`);
  console.log(`      RESULT: endSession aborted, session might not be saved`);
  
  console.log(`  [C] Both endSession calls write to DB:`);
  console.log(`      If both succeed, session is DOUBLE-SAVED and dailyStats is DOUBLE-COUNTED.`);
  
  const total = passed + failed;
  console.log(`\n  Passed: ${passed}/${total}, Failed: ${failed}/${total}`);
  console.log(`══════════════════════════════════════════════════════════════════════\n`);
  
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});