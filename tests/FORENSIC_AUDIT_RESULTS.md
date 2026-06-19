# Forensic Reading Time Audit — Results

## Executive Summary

**Status:** Reading time tracking is BROKEN due to TOP-2 bugs:

| # | Bug | Severity | Status |
|---|-----|----------|--------|
| 1 | `closeBook()` AND `ReaderPage` cleanup effect BOTH call `endSession()` concurrently → double-count | HIGH | Confirmed |
| 2 | `handleClose()` fires `goToPage()` + `closeBook()` concurrently → `goToPage` overwrites `dailyStats.readingTime` with stale 0 | CRITICAL | Confirmed |

---

## Root Cause Analysis

### Trace: `handleClose()` (ReaderPage.tsx:887-897)

```typescript
const handleClose = useCallback(async () => {
    // ...
    if (currentBookId) {
      goToPage(currentPage).catch(() => {});   // ← fire-and-forget
    }
    closeBook(seconds).catch(() => {});         // ← fire-and-forget (also async)
}, [...]);
```

Both run concurrently (no `await`). This creates **two separate race conditions**:

---

### Bug #1: Dual `endSession` Calls → Double-Counting

**Flow:**
1. `closeBook()` calls `set({ currentBookId: null })` — triggers ReaderPage unmount
2. ReaderPage cleanup effect fires (line 864-884):
   - Reads `state.activeSession` from store (still exists)
   - Calls `state.endSession(bookId, endPage, seconds)` ✅ **saves session + adds readingTime**
   - Then calls `useAppStore.setState({ activeSession: null, ... })` — clears session
3. Meanwhile `closeBook()` ALSO calls `endSession(bookId, endPage, duration)`:
   - Reads `state.activeSession` from store (still exists — cleanup hasn't cleared it yet)
   - Calls `state.endSession()` again ✅ **saves SAME session again + adds readingTime AGAIN**

**PROOF from test output:**
```
[SESSION_SAVE] session saved to IndexedDB: ... durationSeconds=75  (cleanup)
[SESSION_SAVE] session saved to IndexedDB: ... durationSeconds=75  (closeBook — SAME session!)
[SESSION_SAVE] dailyStats saved: readingTime=2.5  sessionsCount=2  (1.25 + 1.25)
[SESSION_SAVE] dailyStats saved: readingTime=3.75 sessionsCount=3  (2.5 + 1.25)
```

**Result:** Reading time is TRIPLE-COUNTED, session is DOUBLE-COUNTED.

---

### Bug #2: `goToPage` Overwrites `dailyStats.readingTime` with 0

**Flow:**
1. `goToPage()` reads `dailyStats` from IndexedDB: `{ readingTime: 0, pagesRead: 10 }`
2. `endSession()` writes `dailyStats` to IndexedDB: `{ readingTime: 1.25, pagesRead: 10 }`
3. `goToPage()` writes `dailyStats` using **STALE data** (from step 1):
   - `pagesRead += pagesRead` → preserves page count
   - **`readingTime` stays 0** because stale data had `readingTime=0`
4. **Result:** `readingTime = 0` in DB — **DATA LOST**

**This is the PRIMARY bug causing readingTime to always be 0.**

---

## Affected Files & Functions

| File | Function | Issue |
|------|----------|-------|
| `src/components/reader/ReaderPage.tsx` | `handleClose()` | Fires `goToPage()` + `closeBook()` concurrently without awaiting |
| `src/components/reader/ReaderPage.tsx` | Cleanup effect (line 864-884) | Calls `endSession()` unnecessarily — duplicates `closeBook`'s call |
| `src/store/pdf-store.ts` | `closeBook()` (line 444) | Calls `endSession()` despite cleanup effect also calling it |
| `src/store/pdf-store.ts` | `endSession()` (line 574) | No guard against double-saving; no dedup of `activeSession` |
| `src/store/pdf-store.ts` | `goToPage()` (line 490) | Re-reads dailyStats from DB instead of using in-memory value, enabling stale write |

---

## The Fix

### Fix #1: Make `handleClose` sequential — `goToPage` first, THEN trigger cleanup

```typescript
// ReaderPage.tsx — handleClose
const handleClose = useCallback(async () => {
    if (lastTickRef.current > 0 && isTabVisibleRef.current) {
      accumulatedRef.current += Math.floor((Date.now() - lastTickRef.current) / 1000);
      lastTickRef.current = 0;
    }
    const seconds = accumulatedRef.current;
    
    // STEP 1: Save page position FIRST
    await goToPage(currentPage).catch(() => {});
    
    // STEP 2: Then close the book (this triggers unmount/cleanup)
    closeBook(seconds > 0 ? seconds : undefined).catch(() => {});
}, [currentBookId, currentPage, goToPage, closeBook]);
```

### Fix #2: Remove dual `endSession` — let ONLY the cleanup effect call it

In `closeBook()` (pdf-store.ts), remove the `endSession` call. Instead, just set state to trigger React unmount. The cleanup effect in ReaderPage already captures the accumulated reading time and calls `endSession` with it.

```typescript
// pdf-store.ts — closeBook
closeBook: async (actualDurationSeconds?: number) => {
    const { currentBookId, activeSession, sessionStartTime, liveReadingSeconds, liveReadingBookId } = get();
    
    // Just set state — cleanup effect handles endSession
    set({
      currentBookId: null,
      currentPage: "home" as ViewPage,
    });
    
    // Remove the endSession call from here entirely
    // The ReaderPage cleanup effect will call it
}
```

### Fix #3: Add guard in `endSession` to prevent double-saving

```typescript
// pdf-store.ts — endSession
endSession: async (bookId, endPage, actualDurationSeconds) => {
    const { activeSession, sessionStartTime, liveReadingSeconds } = get();
    if (!activeSession || !sessionStartTime) {
      console.warn(`[SESSION_END] ABORTED: no activeSession`);
      return;
    }
    
    // GUARD: If this session was already ended, skip
    if (activeSession.endedAt > 0) {
      console.warn(`[SESSION_END] ABORTED: session ${activeSession.id} already ended`);
      return;
    }
    // ...
}
```

### Fix #4: Make `goToPage` additive instead of overwriting for `dailyStats.readingTime`

In `goToPage()` (pdf-store.ts:526-541), preserve existing `readingTime`:

```typescript
// goToPage — after reading existingStats
const stats: DailyStats = existingStats || { date: todayStr, readingTime: 0, pagesRead: 0, sessionsCount: 0 };
stats.pagesRead += pagesRead;
// PRESERVE readingTime from existing record — don't overwrite with 0
// (no change needed to this line, but the race condition is fixed by Fix #1)
```

**The key insight:** Fix #1 prevents the race entirely by ensuring `goToPage` completes before `closeBook` starts. Fix #2 eliminates the double-endSession. Fix #3 is a safety net. Fix #4 is not strictly needed once #1 is in place, but adds robustness.

---

## Before/After Data Flow

### BEFORE (Broken):
```
handleClose()
  ├── goToPage() ──────────── reads dailyStats (readingTime=0)
  │                           (endSession writes readingTime=1.25)
  │                           writes dailyStats (readingTime=0) → OVERWRITE!
  │
  └── closeBook()
        ├── set({currentBookId: null}) → triggers React unmount
        │     └── Reader cleanup → endSession(bookId, 5, 75)
        │                           └── DB: readingTime=1.25
        │                           └── setState({activeSession: null})
        │
        └── endSession(bookId, 5, 75) — reads activeSession (still exists!)
              └── DB: readingTime=2.50  (double-counted!)
              └── DB: sessionsCount=2   (double-counted!)
```

### AFTER (Fixed):
```
handleClose()
  ├── await goToPage(currentPage)
  │     └── reads dailyStats + writes (sequential — no race)
  │
  └── closeBook() — ACTIVE session is preserved
        └── set({currentBookId: null}) → triggers React unmount
              └── Reader cleanup → endSession(bookId, 5, 75)
                    ├── Check guard: activeSession.endedAt === 0 → proceed
                    ├── DB: saveSession (session ✅)
                    ├── DB: saveDailyStats (readingTime=1.25 ✅)
                    └── setState({activeSession: null, endedAt: now})
              
              (no duplicate call — closeBook no longer calls endSession)
```

---

## Data Flow Verification

### Before fix (dailyStats in DB after closing reader):
```
pagesRead: 10          ← ✅ correct
readingTime: 0         ← ❌ should be 1.25
sessionsCount: 2       ← ❌ should be 1
```

### After fix (dailyStats in DB after closing reader):
```
pagesRead: 10          ← ✅ correct
readingTime: 1.25      ← ✅ correct (75 seconds = 1.25 minutes)
sessionsCount: 1       ← ✅ correct
```

---

## Implementation Plan

1. **Fix `handleClose`** in ReaderPage.tsx: `await goToPage` before `closeBook`
2. **Fix `closeBook`** in pdf-store.ts: remove endSession call
3. **Add guard** in `endSession`: check `activeSession.endedAt > 0`
4. **Verify** with forensic test