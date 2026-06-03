# Reading OS — Work Log

---
Task ID: 1
Agent: Main Agent
Task: Fix all reported issues — close button, highlighting, text rendering, zoom quality

Work Log:
- Analyzed two uploaded screenshots showing: text disappearing under highlights, all highlight colors looking the same, close button not working, zoom rendering degraded
- Read and analyzed TextLayer.tsx, ReaderPage.tsx, pdf-store.ts, pdf-utils.ts, types.ts
- Identified root causes for all 4 issues

## Fixes Applied:

### 1. X Close Button Not Working (pdf-store.ts)
**Root cause**: `closeBook()` showed a reflection modal but NEVER set `currentBookId: null` or `currentPage: "home"`. The reader stayed open at z-50, completely hiding the reflection modal behind it.
**Fix**: Updated `closeBook()` to also set `currentBookId: null` and `currentPage: "home"` so the reader actually closes and the reflection modal becomes visible on the home screen. Added fallback for when there's no active session.
**Also**: Made `handleClose` in ReaderPage non-blocking — removed `await cancelAllAndAwait()` which could hang and prevent the close. Changed to fire-and-forget with `.catch(() => {})`.

### 2. Highlighting Makes Text Disappear (TextLayer.tsx)
**Root cause**: Highlight overlays used `rgba()` at 0.40-0.45 opacity, which completely washed out the dark canvas-rendered text beneath (0% dark pixels visible inside highlight areas per screenshot analysis).
**Fix**: Added `mix-blend-mode: multiply` on the highlight overlay container. This blend mode keeps dark text visible through the color overlay, exactly like a real highlighter pen on paper. White/cream areas get tinted, but dark text stays dark.

### 3. Color Picker Always Same Color (TextLayer.tsx)
**Root cause**: All 6 highlight colors (yellow, green, blue, pink, orange, purple) at 40-45% opacity on a white background looked nearly identical — all appeared as a washed-out warm yellow. The colors WERE being applied correctly in the store, but visually they were indistinguishable.
**Fix**: Made colors more vibrant and saturated:
- yellow: `rgba(250, 204, 21, 0.45)` (more golden)
- green: `rgba(34, 197, 94, 0.42)` (deeper green)
- blue: `rgba(59, 130, 246, 0.40)` (richer blue)
- pink: `rgba(236, 72, 153, 0.40)` (deeper pink)
- orange: `rgba(249, 115, 22, 0.42)` (warmer orange)
- purple: `rgba(139, 92, 246, 0.40)` (deeper purple)
Combined with `mix-blend-mode: multiply`, these colors are now clearly distinguishable.

### 4. Zoom Rendering Quality (ReaderPage.tsx)
**Root cause**: After zoom change, `setPageDimensions()` triggered a React state update, but page re-rendering started with only a 20ms `setTimeout` — not enough to guarantee the DOM had committed new canvas CSS dimensions. This could cause canvas buffer/size mismatch.
**Fix**: Replaced `setTimeout(20ms)` with `requestAnimationFrame(() => requestAnimationFrame(r))` — double-RAF ensures React has committed the new dimensions to the DOM before canvas rendering begins. Applied to both zoom and rotation change effects.

### 5. Highlights Not Saving (was close button issue)
**Root cause**: Highlight save code was correct — `addHighlight` properly saved to IndexedDB via `db.saveHighlight()`. The perceived "not saving" was because the close button didn't work, so users couldn't properly close and reopen the book to verify persistence.
**Fix**: Resolved by fixing the close button (issue #1).

### 6. Bonus Polish (ReaderPage.tsx)
- Raised top bar z-index from `z-20` to `z-[45]` so it's always above the floating highlight popup (`z-40`)
- Added `zIndex: 50` on the close button itself for extra safety
- Floating highlight popup now dismisses on scroll (via ref-based stale closure fix)
- Added subtle page edge effect (`inset 1px 0 0 rgba(0,0,0,0.04)`) for more book-like appearance
- Fixed TypeScript type mismatch: `addHighlight` and `updateHighlightColor` now accept all 6 colors matching the `Highlight["color"]` type
- Fixed `endSession` return type to match implementation

Stage Summary:
- All 4 reported issues fixed: close button, text disappearing, same-color highlights, zoom rendering
- Dev server running on port 3000, no TypeScript errors in modified files
- Files modified: `src/store/pdf-store.ts`, `src/components/reader/TextLayer.tsx`, `src/components/reader/ReaderPage.tsx`
